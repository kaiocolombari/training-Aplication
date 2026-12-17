use crate::models::SessionUser;
pub(crate) const SERVICE: &str = "br.com.ggp.studio";
pub(crate) const ACCESS_KEY: &str = "access-token";
pub(crate) const REFRESH_KEY: &str = "refresh-token";
use aes_gcm::{Aes256Gcm, KeyInit, Nonce, aead::Aead};
use base64::{Engine, engine::general_purpose::STANDARD as BASE64};
use keyring::Entry;
use rand::{RngCore, rngs::OsRng};
use rusqlite::{Connection, OptionalExtension, params};
use std::path::PathBuf;
use tauri::{AppHandle, Manager};

pub(crate) fn database_path(app: &AppHandle) -> Result<PathBuf, String> {
    let directory = app
        .path()
        .app_data_dir()
        .map_err(|error| error.to_string())?;
    std::fs::create_dir_all(&directory).map_err(|error| error.to_string())?;
    Ok(directory.join("ggp-studio.sqlite3"))
}

pub(crate) fn open_database(app: &AppHandle) -> Result<Connection, String> {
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
             CREATE INDEX IF NOT EXISTS ix_cached_resources_fetched_at ON cached_resources(fetched_at);
             CREATE TABLE IF NOT EXISTS app_logs (
                 id INTEGER PRIMARY KEY AUTOINCREMENT,
                 level TEXT NOT NULL,
                 event TEXT NOT NULL,
                 details TEXT NULL,
                 created_at TEXT NOT NULL
             );
             CREATE INDEX IF NOT EXISTS ix_app_logs_created_at ON app_logs(created_at DESC);",
        )
        .map_err(|error| error.to_string())?;
    Ok(connection)
}

pub(crate) fn write_log(
    app: &AppHandle,
    level: &str,
    event: &str,
    details: Option<&str>,
) -> Result<(), String> {
    let normalized_level = level.to_ascii_uppercase();
    if !matches!(normalized_level.as_str(), "INFO" | "WARN" | "ERROR") {
        return Err("Nível de log inválido.".into());
    }
    let event = event.trim();
    if event.is_empty() || event.len() > 100 {
        return Err("Evento de log inválido.".into());
    }
    let safe_details = details.map(|value| value.chars().take(1000).collect::<String>());
    let connection = open_database(app)?;
    connection
        .execute(
            "INSERT INTO app_logs(level, event, details, created_at) VALUES(?1, ?2, ?3, ?4)",
            params![
                normalized_level,
                event,
                safe_details,
                chrono::Utc::now().to_rfc3339()
            ],
        )
        .map_err(|error| error.to_string())?;
    connection.execute(
        "DELETE FROM app_logs WHERE id NOT IN (SELECT id FROM app_logs ORDER BY id DESC LIMIT 5000)",
        [],
    ).map_err(|error| error.to_string())?;
    Ok(())
}

pub(crate) fn read_setting(app: &AppHandle, key: &str) -> Result<Option<String>, String> {
    let connection = open_database(app)?;
    connection
        .query_row("SELECT value FROM settings WHERE key = ?1", [key], |row| {
            row.get(0)
        })
        .optional()
        .map_err(|error| error.to_string())
}

pub(crate) fn save_setting(app: &AppHandle, key: &str, value: &str) -> Result<(), String> {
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

pub(crate) fn api_base_url(app: &AppHandle) -> Result<String, String> {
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

pub(crate) fn credential(key: &str) -> Result<Entry, String> {
    Entry::new(SERVICE, key).map_err(|error| error.to_string())
}

pub(crate) fn read_token(key: &str) -> Result<String, String> {
    credential(key)?
        .get_password()
        .map_err(|_| "Sessão não encontrada. Conecte-se novamente.".to_string())
}

pub(crate) fn save_tokens(access: &str, refresh: &str) -> Result<(), String> {
    credential(ACCESS_KEY)?
        .set_password(access)
        .map_err(|error| error.to_string())?;
    credential(REFRESH_KEY)?
        .set_password(refresh)
        .map_err(|error| error.to_string())?;
    Ok(())
}

pub(crate) fn clear_tokens() {
    let _ = credential(ACCESS_KEY)
        .and_then(|entry| entry.delete_credential().map_err(|error| error.to_string()));
    let _ = credential(REFRESH_KEY)
        .and_then(|entry| entry.delete_credential().map_err(|error| error.to_string()));
}

pub(crate) fn cache_cipher() -> Result<Aes256Gcm, String> {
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

pub(crate) fn encrypt_cache(payload: &str) -> Result<String, String> {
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

pub(crate) fn decrypt_cache(payload: &str) -> Result<String, String> {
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

pub(crate) fn save_cached_user(app: &AppHandle, user: &SessionUser) -> Result<(), String> {
    let payload = serde_json::to_string(user).map_err(|error| error.to_string())?;
    save_setting(app, "last_session_user", &encrypt_cache(&payload)?)?;
    save_setting(app, "session_user_id", &user.usuario_id)?;
    save_setting(
        app,
        "last_session_validated_at",
        &chrono::Utc::now().to_rfc3339(),
    )
}
