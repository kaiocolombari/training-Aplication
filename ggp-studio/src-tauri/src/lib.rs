use aes_gcm::{Aes256Gcm, KeyInit, Nonce, aead::Aead};
use base64::{Engine, engine::general_purpose::STANDARD as BASE64};
use keyring::Entry;
use rand::{RngCore, rngs::OsRng};
use reqwest::{Client, Method, StatusCode};
use rusqlite::{Connection, OptionalExtension, params};
use serde::{Deserialize, Serialize};
use serde_json::Value;
use std::{path::PathBuf, sync::Arc, time::Duration};
use tauri::{AppHandle, Manager};
use tokio::sync::Mutex;

const SERVICE: &str = "br.com.ggp.studio";
const ACCESS_KEY: &str = "access-token";
const REFRESH_KEY: &str = "refresh-token";
const TERMS_VERSION: &str = "2026-11-28.1";

#[derive(Clone)]
struct ApiClient {
    http: Client,
    refresh_lock: Arc<Mutex<()>>,
}

impl Default for ApiClient {
    fn default() -> Self {
        Self {
            http: Client::builder()
                .connect_timeout(Duration::from_secs(5))
                .timeout(Duration::from_secs(25))
                .pool_idle_timeout(Duration::from_secs(90))
                .pool_max_idle_per_host(8)
                .user_agent(concat!("GGP-Studio/", env!("CARGO_PKG_VERSION")))
                .build()
                .expect("HTTP client initialization failed"),
            refresh_lock: Arc::new(Mutex::new(())),
        }
    }
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct Bootstrap {
    api_base_url: String,
    database_path: String,
    terms_version: &'static str,
}

#[derive(Serialize, Deserialize, Clone)]
#[serde(rename_all = "camelCase")]
struct SessionUser {
    usuario_id: String,
    email: String,
    tipo: String,
    personal_id: Option<String>,
    aluno_id: Option<String>,
    nome: String,
    status_cadastro: Option<String>,
    formulario_enviado: bool,
    controle_avancado_habilitado: bool,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct AuthResponse {
    access_token: String,
    refresh_token: String,
    usuario: SessionUser,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct RefreshResponse {
    access_token: String,
    refresh_token: String,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct ApiResource {
    data: Value,
    source: String,
    fetched_at: Option<String>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct LocalStatus {
    database_path: String,
    cached_resources: i64,
    pending_operations: i64,
    last_sync_at: Option<String>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct LocalOperation {
    id: String,
    aggregate_type: String,
    aggregate_id: String,
    operation: String,
    state: String,
    created_at: String,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct RosterAnalytics {
    total: usize,
    active: usize,
    pending: usize,
    with_name: usize,
    with_email: usize,
    with_mass: usize,
    with_height: usize,
    with_both: usize,
    completeness_percent: u8,
}

fn database_path(app: &AppHandle) -> Result<PathBuf, String> {
    let directory = app
        .path()
        .app_data_dir()
        .map_err(|error| error.to_string())?;
    std::fs::create_dir_all(&directory).map_err(|error| error.to_string())?;
    Ok(directory.join("ggp-studio.sqlite3"))
}

fn open_database(app: &AppHandle) -> Result<Connection, String> {
    let path = database_path(app)?;
    let connection = Connection::open(path).map_err(|error| error.to_string())?;
    let journal_mode: String = connection
        .query_row("PRAGMA journal_mode", [], |row| row.get(0))
        .map_err(|error| error.to_string())?;
    if !journal_mode.eq_ignore_ascii_case("wal") {
        connection
            .execute_batch("PRAGMA journal_mode = WAL;")
            .map_err(|error| error.to_string())?;
    }
    connection
        .execute_batch(
            "PRAGMA foreign_keys = ON;
             PRAGMA busy_timeout = 5000;
             PRAGMA synchronous = NORMAL;
             PRAGMA temp_store = MEMORY;
             PRAGMA cache_size = -8000;
             CREATE TABLE IF NOT EXISTS settings (
                 key TEXT PRIMARY KEY,
                 value TEXT NOT NULL,
                 updated_at TEXT NOT NULL
             );
             CREATE TABLE IF NOT EXISTS cached_resources (
                 cache_key TEXT PRIMARY KEY,
                 payload TEXT NOT NULL,
                 fetched_at TEXT NOT NULL
             );
             CREATE TABLE IF NOT EXISTS sync_outbox (
                 id TEXT PRIMARY KEY,
                 aggregate_type TEXT NOT NULL,
                 aggregate_id TEXT NOT NULL,
                 operation TEXT NOT NULL,
                 payload TEXT NOT NULL,
                 state TEXT NOT NULL DEFAULT 'pending',
                 created_at TEXT NOT NULL
             );
             CREATE INDEX IF NOT EXISTS ix_sync_outbox_state ON sync_outbox(state, created_at);
             CREATE INDEX IF NOT EXISTS ix_sync_outbox_aggregate_created ON sync_outbox(aggregate_type, created_at);
             CREATE INDEX IF NOT EXISTS ix_cached_resources_fetched_at ON cached_resources(fetched_at);",
        )
        .map_err(|error| error.to_string())?;
    Ok(connection)
}

fn read_setting(app: &AppHandle, key: &str) -> Result<Option<String>, String> {
    let connection = open_database(app)?;
    connection
        .query_row("SELECT value FROM settings WHERE key = ?1", [key], |row| {
            row.get(0)
        })
        .optional()
        .map_err(|error| error.to_string())
}

fn save_setting(app: &AppHandle, key: &str, value: &str) -> Result<(), String> {
    let connection = open_database(app)?;
    connection
        .execute(
            "INSERT INTO settings(key, value, updated_at) VALUES(?1, ?2, ?3)
             ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at",
            params![key, value, chrono::Utc::now().to_rfc3339()],
        )
        .map_err(|error| error.to_string())?;
    Ok(())
}

fn api_base_url(app: &AppHandle) -> Result<String, String> {
    let value =
        read_setting(app, "api_base_url")?.unwrap_or_else(|| "https://localhost:7285".to_string());
    let normalized = value.trim().trim_end_matches('/').to_string();
    let parsed =
        reqwest::Url::parse(&normalized).map_err(|_| "URL da API inválida.".to_string())?;
    let local_http = parsed.scheme() == "http"
        && matches!(parsed.host_str(), Some("localhost" | "127.0.0.1" | "::1"));
    if (parsed.scheme() != "https" && !local_http)
        || parsed.host_str().is_none()
        || !parsed.username().is_empty()
        || parsed.password().is_some()
        || parsed.path() != "/"
        || parsed.query().is_some()
        || parsed.fragment().is_some()
    {
        return Err("A API deve usar HTTPS. HTTP só é permitido para localhost.".into());
    }
    Ok(normalized)
}

fn credential(key: &str) -> Result<Entry, String> {
    Entry::new(SERVICE, key).map_err(|error| error.to_string())
}

fn read_token(key: &str) -> Result<String, String> {
    credential(key)?
        .get_password()
        .map_err(|_| "Sessão não encontrada. Conecte-se novamente.".to_string())
}

fn save_tokens(access: &str, refresh: &str) -> Result<(), String> {
    credential(ACCESS_KEY)?
        .set_password(access)
        .map_err(|error| error.to_string())?;
    credential(REFRESH_KEY)?
        .set_password(refresh)
        .map_err(|error| error.to_string())?;
    Ok(())
}

fn clear_tokens() {
    let _ = credential(ACCESS_KEY)
        .and_then(|entry| entry.delete_credential().map_err(|error| error.to_string()));
    let _ = credential(REFRESH_KEY)
        .and_then(|entry| entry.delete_credential().map_err(|error| error.to_string()));
}

fn cache_cipher() -> Result<Aes256Gcm, String> {
    let entry = credential("cache-encryption-key")?;
    let key = match entry.get_password() {
        Ok(encoded) => BASE64.decode(encoded).map_err(|error| error.to_string())?,
        Err(_) => {
            let mut generated = [0_u8; 32];
            OsRng.fill_bytes(&mut generated);
            entry
                .set_password(&BASE64.encode(generated))
                .map_err(|error| error.to_string())?;
            generated.to_vec()
        }
    };
    Aes256Gcm::new_from_slice(&key).map_err(|error| error.to_string())
}

fn encrypt_cache(payload: &str) -> Result<String, String> {
    let cipher = cache_cipher()?;
    let mut nonce = [0_u8; 12];
    OsRng.fill_bytes(&mut nonce);
    let encrypted = cipher
        .encrypt(Nonce::from_slice(&nonce), payload.as_bytes())
        .map_err(|_| "Não foi possível proteger o cache local.".to_string())?;
    let mut envelope = nonce.to_vec();
    envelope.extend(encrypted);
    Ok(BASE64.encode(envelope))
}

fn decrypt_cache(payload: &str) -> Result<String, String> {
    let envelope = BASE64.decode(payload).map_err(|error| error.to_string())?;
    if envelope.len() <= 12 {
        return Err("Cache local inválido.".into());
    }
    let cipher = cache_cipher()?;
    let decrypted = cipher
        .decrypt(Nonce::from_slice(&envelope[..12]), &envelope[12..])
        .map_err(|_| {
            "O cache não pôde ser aberto com a chave deste usuário do Windows.".to_string()
        })?;
    String::from_utf8(decrypted).map_err(|error| error.to_string())
}

fn save_cached_user(app: &AppHandle, user: &SessionUser) -> Result<(), String> {
    let payload = serde_json::to_string(user).map_err(|error| error.to_string())?;
    save_setting(app, "last_session_user", &encrypt_cache(&payload)?)?;
    save_setting(app, "session_user_id", &user.usuario_id)?;
    save_setting(
        app,
        "last_session_validated_at",
        &chrono::Utc::now().to_rfc3339(),
    )
}

async fn refresh_session(
    client: &ApiClient,
    base_url: &str,
    rejected_access_token: Option<&str>,
) -> Result<String, String> {
    // A burst of requests can receive 401 together. Serialize refresh rotation and
    // reuse the token another command has already refreshed instead of rotating twice.
    let _guard = client.refresh_lock.lock().await;
    let current_access_token = read_token(ACCESS_KEY).ok();
    if let (Some(rejected), Some(current)) = (rejected_access_token, current_access_token.as_ref())
    {
        if current != rejected {
            return Ok(current.clone());
        }
    }
    let refresh_token = read_token(REFRESH_KEY)?;
    let response = client
        .http
        .post(format!("{base_url}/api/auth/mobile/refresh"))
        .json(&serde_json::json!({ "refreshToken": refresh_token }))
        .send()
        .await
        .map_err(|error| format!("Não foi possível renovar a sessão: {error}"))?;

    if !response.status().is_success() {
        clear_tokens();
        return Err("Sua sessão expirou. Entre novamente.".into());
    }

    let tokens: RefreshResponse = response.json().await.map_err(|error| error.to_string())?;
    save_tokens(&tokens.access_token, &tokens.refresh_token)?;
    Ok(tokens.access_token)
}

#[tauri::command]
fn bootstrap(app: AppHandle) -> Result<Bootstrap, String> {
    let path = database_path(&app)?;
    let _ = open_database(&app)?;
    Ok(Bootstrap {
        api_base_url: api_base_url(&app)?,
        database_path: path.display().to_string(),
        terms_version: TERMS_VERSION,
    })
}

#[tauri::command]
fn set_api_base_url(app: AppHandle, url: String) -> Result<String, String> {
    let normalized = url.trim().trim_end_matches('/').to_string();
    let parsed =
        reqwest::Url::parse(&normalized).map_err(|_| "URL da API inválida.".to_string())?;
    let local_http = parsed.scheme() == "http"
        && matches!(parsed.host_str(), Some("localhost" | "127.0.0.1" | "::1"));
    if (parsed.scheme() != "https" && !local_http)
        || parsed.host_str().is_none()
        || !parsed.username().is_empty()
        || parsed.password().is_some()
        || parsed.path() != "/"
        || parsed.query().is_some()
        || parsed.fragment().is_some()
    {
        return Err("Informe uma URL HTTPS válida. HTTP é permitido apenas para localhost.".into());
    }
    save_setting(&app, "api_base_url", &normalized)?;
    Ok(normalized)
}

#[tauri::command]
async fn login(
    app: AppHandle,
    client: tauri::State<'_, ApiClient>,
    email: String,
    password: String,
) -> Result<SessionUser, String> {
    let base_url = api_base_url(&app)?;
    let response = client
        .http
        .post(format!("{base_url}/api/auth/mobile/login"))
        .json(&serde_json::json!({
            "email": email.trim(),
            "senha": password,
            "termosVersao": TERMS_VERSION
        }))
        .send()
        .await
        .map_err(|error| format!("Não foi possível acessar a API: {error}"))?;

    if !response.status().is_success() {
        let status = response.status();
        let body = response.text().await.unwrap_or_default();
        let message = serde_json::from_str::<Value>(&body)
            .ok()
            .and_then(|value| {
                value
                    .get("detail")
                    .or_else(|| value.get("message"))
                    .or_else(|| value.get("title"))
                    .and_then(Value::as_str)
                    .map(str::to_owned)
            })
            .unwrap_or_else(|| format!("Falha no login (HTTP {}).", status.as_u16()));
        return Err(message);
    }

    let session: AuthResponse = response
        .json()
        .await
        .map_err(|error| format!("Resposta de autenticação inválida: {error}"))?;
    save_tokens(&session.access_token, &session.refresh_token)?;
    save_cached_user(&app, &session.usuario)?;
    Ok(session.usuario)
}

#[tauri::command]
async fn current_session(
    app: AppHandle,
    client: tauri::State<'_, ApiClient>,
) -> Result<SessionUser, String> {
    let base_url = api_base_url(&app)?;
    let token = read_token(ACCESS_KEY)?;
    let mut response = client
        .http
        .get(format!("{base_url}/api/auth/me"))
        .bearer_auth(&token)
        .send()
        .await
        .map_err(|error| error.to_string())?;

    if response.status() == StatusCode::UNAUTHORIZED {
        let refreshed = refresh_session(&client, &base_url, Some(&token)).await?;
        response = client
            .http
            .get(format!("{base_url}/api/auth/me"))
            .bearer_auth(refreshed)
            .send()
            .await
            .map_err(|error| error.to_string())?;
    }

    if !response.status().is_success() {
        return Err("Não foi possível validar a sessão atual.".into());
    }
    let user = response
        .json::<SessionUser>()
        .await
        .map_err(|error| error.to_string())?;
    save_cached_user(&app, &user)?;
    Ok(user)
}

#[tauri::command]
fn cached_session(app: AppHandle) -> Result<Option<SessionUser>, String> {
    let Some(payload) = read_setting(&app, "last_session_user")? else {
        return Ok(None);
    };
    if payload.is_empty() {
        return Ok(None);
    }
    let validated_at = read_setting(&app, "last_session_validated_at")?
        .and_then(|value| chrono::DateTime::parse_from_rfc3339(&value).ok())
        .map(|value| value.with_timezone(&chrono::Utc));
    let still_valid = validated_at
        .map(|value| chrono::Utc::now().signed_duration_since(value).num_hours() <= 72)
        .unwrap_or(false);
    if !still_valid {
        return Ok(None);
    }
    let decrypted = decrypt_cache(&payload)?;
    serde_json::from_str(&decrypted)
        .map(Some)
        .map_err(|error| error.to_string())
}

#[tauri::command]
async fn logout(app: AppHandle, client: tauri::State<'_, ApiClient>) -> Result<(), String> {
    if let Ok(refresh_token) = read_token(REFRESH_KEY) {
        if let Ok(base_url) = api_base_url(&app) {
            let _ = client
                .http
                .post(format!("{base_url}/api/auth/mobile/logout"))
                .json(&serde_json::json!({ "refreshToken": refresh_token }))
                .send()
                .await;
        }
    }
    clear_tokens();
    let _ = save_setting(&app, "last_session_user", "");
    let _ = save_setting(&app, "session_user_id", "");
    let _ = save_setting(&app, "last_session_validated_at", "");
    let connection = open_database(&app)?;
    connection
        .execute("DELETE FROM cached_resources", [])
        .map_err(|error| error.to_string())?;
    Ok(())
}

#[tauri::command]
async fn api_get(
    app: AppHandle,
    client: tauri::State<'_, ApiClient>,
    path: String,
) -> Result<ApiResource, String> {
    let allowed = path.starts_with("/api/")
        && !path.contains("..")
        && (path == "/api/aluno"
            || path.starts_with("/api/alunos/")
            || path.starts_with("/api/periodizacoes/")
            || path.starts_with("/api/periodizacao-semanas/")
            || path.starts_with("/api/periodizacao-dias/")
            || path.starts_with("/api/treinos/")
            || path.starts_with("/api/avaliacoes/")
            || path.starts_with("/api/auditoria")
            || path.starts_with("/api/execucoes-treino/")
            || path.starts_with("/api/volume-ciclos/")
            || path == "/api/treinos"
            || path.starts_with("/api/treinos/")
            || path.starts_with("/api/exercicios/catalogo")
            || path == "/api/grupos-musculares"
            || path == "/api/relatorios");
    if !allowed || path.starts_with("//") || path.contains("..") {
        return Err("Rota de API inválida.".into());
    }
    let user_id = read_setting(&app, "session_user_id")?
        .filter(|value| !value.is_empty())
        .ok_or_else(|| "Sessão sem identidade local. Conecte-se novamente.".to_string())?;
    let cache_key = format!("{user_id}:{path}");
    let base_url = api_base_url(&app)?;
    let token = read_token(ACCESS_KEY)?;
    let url = format!("{base_url}{path}");
    let mut response = match client
        .http
        .request(Method::GET, &url)
        .bearer_auth(&token)
        .send()
        .await
    {
        Ok(response) => response,
        Err(error) => {
            if let Some(cached) = get_cached_by_key(&app, &cache_key)? {
                return Ok(cached);
            }
            return Err(if error.is_timeout() {
                "A API demorou para responder e não há cache local.".into()
            } else {
                format!("API indisponível e sem cache local: {error}")
            });
        }
    };

    if response.status() == StatusCode::UNAUTHORIZED {
        let refreshed = refresh_session(&client, &base_url, Some(&token)).await?;
        response = match client
            .http
            .request(Method::GET, &url)
            .bearer_auth(refreshed)
            .send()
            .await
        {
            Ok(response) => response,
            Err(error) => {
                if let Some(cached) = get_cached_by_key(&app, &cache_key)? {
                    return Ok(cached);
                }
                return Err(error.to_string());
            }
        };
    }

    if !response.status().is_success() {
        let status = response.status();
        let body = response.text().await.unwrap_or_default();
        return Err(format!(
            "A API retornou HTTP {}: {}",
            status.as_u16(),
            body.chars().take(220).collect::<String>()
        ));
    }

    let data: Value = response
        .json()
        .await
        .map_err(|error| format!("JSON inválido recebido da API: {error}"))?;
    let fetched_at = chrono::Utc::now().to_rfc3339();
    let connection = open_database(&app)?;
    let encrypted = encrypt_cache(&data.to_string())?;
    connection.execute(
        "INSERT INTO cached_resources(cache_key, payload, fetched_at) VALUES(?1, ?2, ?3)
         ON CONFLICT(cache_key) DO UPDATE SET payload = excluded.payload, fetched_at = excluded.fetched_at",
        params![cache_key, encrypted, fetched_at],
    ).map_err(|error| error.to_string())?;
    connection
        .execute(
            "DELETE FROM cached_resources WHERE fetched_at < datetime('now', '-30 days')",
            [],
        )
        .map_err(|error| error.to_string())?;
    connection.execute("DELETE FROM cached_resources WHERE cache_key LIKE ?1 AND cache_key NOT IN (SELECT cache_key FROM cached_resources WHERE cache_key LIKE ?1 ORDER BY fetched_at DESC LIMIT 200)", [format!("{user_id}:%")])
        .map_err(|error| error.to_string())?;

    Ok(ApiResource {
        data,
        source: "server".into(),
        fetched_at: Some(fetched_at),
    })
}

#[tauri::command]
async fn api_mutate(
    app: AppHandle,
    client: tauri::State<'_, ApiClient>,
    method: String,
    path: String,
    body: Option<Value>,
) -> Result<Value, String> {
    let verb = match method.to_uppercase().as_str() {
        "POST" => Method::POST,
        "PUT" => Method::PUT,
        "PATCH" => Method::PATCH,
        "DELETE" => Method::DELETE,
        _ => return Err("Método de alteração não permitido.".into()),
    };
    if !path.starts_with("/api/") || path.contains("..") || path.contains('?') {
        return Err("Rota de escrita inválida.".into());
    }
    let segments: Vec<&str> = path.trim_matches('/').split('/').collect();
    let valid_guid = |value: &str| uuid::Uuid::parse_str(value).is_ok();
    let allowed = match (verb.clone(), segments.as_slice()) {
        (Method::POST, ["api", "treinos", aluno_id]) => valid_guid(aluno_id),
        (Method::POST, ["api", "treinos", treino_id, "exercicios"]) => valid_guid(treino_id),
        (Method::POST, ["api", "alunos", aluno_id, "avaliacoes"]) => valid_guid(aluno_id),
        (Method::POST, ["api", "alunos", aluno_id, "periodizacoes"]) => valid_guid(aluno_id),
        (Method::POST, ["api", "periodizacoes", periodizacao_id, "semanas"]) => {
            valid_guid(periodizacao_id)
        }
        (Method::POST, ["api", "periodizacao-semanas", semana_id, "dias"]) => valid_guid(semana_id),
        (Method::POST, ["api", "periodizacao-dias", dia_id, "treinos"]) => valid_guid(dia_id),
        (Method::POST, ["api", "periodizacao-semanas", semana_id, "volumes"]) => {
            valid_guid(semana_id)
        }
        (Method::PUT, ["api", "periodizacoes", id]) => valid_guid(id),
        (Method::PUT, ["api", "avaliacoes", id]) => valid_guid(id),
        (Method::PATCH, ["api", "aluno", id]) => valid_guid(id),
        (Method::DELETE, ["api", "periodizacoes", id]) => valid_guid(id),
        (Method::DELETE, ["api", "avaliacoes", id]) => valid_guid(id),
        (Method::DELETE, ["api", "treinos", id]) => valid_guid(id),
        (Method::PUT, ["api", "treinos", id]) => valid_guid(id),
        (Method::PUT, ["api", "treinos", treino_id, "execucoes", "atual"]) => valid_guid(treino_id),
        (Method::PUT, ["api", "volumes-semanais", id]) => valid_guid(id),
        _ => false,
    };
    if !allowed {
        return Err("Operação fora da allowlist do GGP Studio.".into());
    }

    let base_url = api_base_url(&app)?;
    let access_token = read_token(ACCESS_KEY)?;
    let mut request = client
        .http
        .request(verb.clone(), format!("{base_url}{path}"))
        .bearer_auth(&access_token);
    if let Some(payload) = body.clone() {
        request = request.json(&payload);
    }
    let mut response = request.send().await.map_err(|error| {
        format!("Falha de rede. A alteração não foi repetida automaticamente: {error}")
    })?;
    if response.status() == StatusCode::UNAUTHORIZED {
        let refreshed = refresh_session(&client, &base_url, Some(&access_token)).await?;
        let mut retry = client
            .http
            .request(verb, format!("{base_url}{path}"))
            .bearer_auth(refreshed);
        if let Some(payload) = body.clone() {
            retry = retry.json(&payload);
        }
        response = retry.send().await.map_err(|error| error.to_string())?;
    }
    if !response.status().is_success() {
        let status = response.status();
        let message = response.text().await.unwrap_or_default();
        return Err(format!(
            "API recusou a alteração (HTTP {}): {}",
            status.as_u16(),
            message.chars().take(300).collect::<String>()
        ));
    }
    let result = if response.status() == StatusCode::NO_CONTENT {
        Value::Null
    } else {
        response.json::<Value>().await.unwrap_or(Value::Null)
    };
    let user_id = read_setting(&app, "session_user_id")?.unwrap_or_default();
    let connection = open_database(&app)?;
    connection
        .execute(
            "DELETE FROM cached_resources WHERE cache_key LIKE ?1",
            [format!("{user_id}:%")],
        )
        .map_err(|error| error.to_string())?;
    Ok(result)
}

#[tauri::command]
fn get_cached_resource(app: AppHandle, path: String) -> Result<Option<ApiResource>, String> {
    let user_id = read_setting(&app, "session_user_id")?
        .filter(|value| !value.is_empty())
        .ok_or_else(|| "Sessão sem identidade local.".to_string())?;
    let cache_key = format!("{user_id}:{path}");
    get_cached_by_key(&app, &cache_key)
}

fn get_cached_by_key(app: &AppHandle, cache_key: &str) -> Result<Option<ApiResource>, String> {
    let connection = open_database(&app)?;
    let cached = connection.query_row(
        "SELECT payload, fetched_at FROM cached_resources WHERE cache_key = ?1",
        [cache_key],
        |row| Ok((row.get::<_, String>(0)?, row.get::<_, String>(1)?)),
    );
    match cached {
        Ok((payload, fetched_at)) => {
            let fresh = chrono::DateTime::parse_from_rfc3339(&fetched_at)
                .map(|value| {
                    chrono::Utc::now()
                        .signed_duration_since(value.with_timezone(&chrono::Utc))
                        .num_days()
                        <= 30
                })
                .unwrap_or(false);
            if !fresh {
                connection
                    .execute(
                        "DELETE FROM cached_resources WHERE cache_key = ?1",
                        [cache_key],
                    )
                    .map_err(|error| error.to_string())?;
                return Ok(None);
            }
            let decrypted = decrypt_cache(&payload)?;
            let data = serde_json::from_str(&decrypted).map_err(|error| error.to_string())?;
            Ok(Some(ApiResource {
                data,
                source: "local-cache".into(),
                fetched_at: Some(fetched_at),
            }))
        }
        Err(rusqlite::Error::QueryReturnedNoRows) => Ok(None),
        Err(error) => Err(error.to_string()),
    }
}

#[tauri::command]
fn local_status(app: AppHandle) -> Result<LocalStatus, String> {
    let path = database_path(&app)?;
    let connection = open_database(&app)?;
    let user_id = read_setting(&app, "session_user_id")?.unwrap_or_default();
    let user_cache_prefix = format!("{user_id}:%");
    let cached_resources = connection
        .query_row(
            "SELECT COUNT(*) FROM cached_resources WHERE cache_key LIKE ?1",
            [&user_cache_prefix],
            |row| row.get(0),
        )
        .map_err(|error| error.to_string())?;
    let pending_operations = connection.query_row("SELECT COUNT(*) FROM sync_outbox WHERE state IN ('pending', 'unknown', 'conflict') AND aggregate_type LIKE ?1", [format!("{user_id}:%")], |row| row.get(0))
        .map_err(|error| error.to_string())?;
    let last_sync_at = connection
        .query_row(
            "SELECT MAX(fetched_at) FROM cached_resources WHERE cache_key LIKE ?1",
            [&user_cache_prefix],
            |row| row.get(0),
        )
        .map_err(|error| error.to_string())?;
    Ok(LocalStatus {
        database_path: path.display().to_string(),
        cached_resources,
        pending_operations,
        last_sync_at,
    })
}

#[tauri::command]
fn queue_local_operation(
    app: AppHandle,
    aggregate_type: String,
    aggregate_id: String,
    operation: String,
    payload: Value,
    state: String,
) -> Result<String, String> {
    if aggregate_type.trim().is_empty()
        || aggregate_id.trim().is_empty()
        || operation.trim().is_empty()
    {
        return Err("Metadados da operação local incompletos.".into());
    }
    if state != "pending" && state != "unknown" {
        return Err("Estado de fila local inválido.".into());
    }
    let user_id = read_setting(&app, "session_user_id")?
        .filter(|value| !value.is_empty())
        .ok_or_else(|| {
            "É necessário ter uma identidade profissional validada para criar um rascunho offline."
                .to_string()
        })?;
    let id = uuid::Uuid::new_v4().to_string();
    let envelope = serde_json::json!({ "userId": user_id, "payload": payload });
    let serialized = envelope.to_string();
    if serialized.len() > 1_048_576 {
        return Err("O rascunho excede o limite local de 1 MB.".into());
    }
    let encrypted = encrypt_cache(&serialized)?;
    let connection = open_database(&app)?;
    let current_count: i64 = connection
        .query_row(
            "SELECT COUNT(*) FROM sync_outbox WHERE aggregate_type LIKE ?1",
            [format!("{user_id}:%")],
            |row| row.get(0),
        )
        .map_err(|error| error.to_string())?;
    if current_count >= 100 {
        return Err(
            "Limite de 100 operações locais atingido. Revise a fila antes de adicionar novas."
                .into(),
        );
    }
    connection.execute(
        "INSERT INTO sync_outbox(id, aggregate_type, aggregate_id, operation, payload, state, created_at) VALUES(?1, ?2, ?3, ?4, ?5, ?6, ?7)",
        params![id, format!("{user_id}:{aggregate_type}"), aggregate_id, operation, encrypted, state, chrono::Utc::now().to_rfc3339()],
    ).map_err(|error| error.to_string())?;
    Ok(id)
}

#[tauri::command]
fn list_local_operations(app: AppHandle) -> Result<Vec<LocalOperation>, String> {
    let user_id = read_setting(&app, "session_user_id")?.unwrap_or_default();
    let connection = open_database(&app)?;
    let mut statement = connection.prepare(
        "SELECT id, substr(aggregate_type, length(?1) + 2), aggregate_id, operation, state, created_at FROM sync_outbox WHERE aggregate_type LIKE ?2 ORDER BY created_at DESC LIMIT 100"
    ).map_err(|error| error.to_string())?;
    let rows = statement
        .query_map(params![user_id, format!("{user_id}:%")], |row| {
            Ok(LocalOperation {
                id: row.get(0)?,
                aggregate_type: row.get(1)?,
                aggregate_id: row.get(2)?,
                operation: row.get(3)?,
                state: row.get(4)?,
                created_at: row.get(5)?,
            })
        })
        .map_err(|error| error.to_string())?;
    rows.collect::<Result<Vec<_>, _>>()
        .map_err(|error| error.to_string())
}

#[tauri::command]
fn discard_local_operation(app: AppHandle, operation_id: String) -> Result<(), String> {
    let user_id = read_setting(&app, "session_user_id")?.unwrap_or_default();
    let connection = open_database(&app)?;
    connection
        .execute(
            "DELETE FROM sync_outbox WHERE id = ?1 AND aggregate_type LIKE ?2",
            params![operation_id, format!("{user_id}:%")],
        )
        .map_err(|error| error.to_string())?;
    Ok(())
}

#[tauri::command]
fn analyze_roster(students: Vec<Value>) -> RosterAnalytics {
    let total = students.len();
    let mut active = 0;
    let mut pending = 0;
    let mut with_name = 0;
    let mut with_email = 0;
    let mut with_both = 0;
    for student in &students {
        let status = student
            .get("statusCadastro")
            .and_then(Value::as_str)
            .unwrap_or("APROVADO");
        if status == "APROVADO" {
            active += 1;
        }
        if status == "PENDENTE" {
            pending += 1;
        }
        let name = student
            .get("nomeCompleto")
            .and_then(Value::as_str)
            .map(|value| !value.trim().is_empty())
            .unwrap_or(false);
        let email = student
            .get("email")
            .and_then(Value::as_str)
            .map(|value| !value.trim().is_empty())
            .unwrap_or(false);
        if name {
            with_name += 1;
        }
        if email {
            with_email += 1;
        }
        if name && email {
            with_both += 1;
        }
    }
    RosterAnalytics {
        total,
        active,
        pending,
        with_name,
        with_email,
        with_mass: 0,
        with_height: 0,
        with_both,
        completeness_percent: if total == 0 {
            0
        } else {
            ((with_both * 100) / total) as u8
        },
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .manage(ApiClient::default())
        .invoke_handler(tauri::generate_handler![
            bootstrap,
            set_api_base_url,
            login,
            current_session,
            cached_session,
            logout,
            api_get,
            api_mutate,
            get_cached_resource,
            local_status,
            queue_local_operation,
            list_local_operations,
            discard_local_operation,
            analyze_roster
        ])
        .run(tauri::generate_context!())
        .expect("error while running GGP Studio");
}
