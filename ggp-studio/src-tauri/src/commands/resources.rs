use crate::api::refresh_session;
use crate::commands::local::get_cached_by_key;
use crate::models::{ApiClient, ApiResource};
use crate::security::is_allowed_mutation;
use crate::storage::*;
use reqwest::{Method, StatusCode};
use rusqlite::params;
use serde_json::Value;
use tauri::AppHandle;

#[tauri::command]
pub(crate) async fn api_get(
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
            || path == "/api/relatorios"
            || path == "/api/anamneses"
            || path.starts_with("/api/anamneses/")
            || path.starts_with("/api/avaliacoes/")
            || path == "/api/testecarga"
            || path.starts_with("/api/testecarga/")
            || path.starts_with("/api/carga-exercicio/")
            || path.starts_with("/api/alunos/")
            || path == "/api/personal/acompanhamento"
            || path.starts_with("/api/sync/changes")
            || path.starts_with("/api/arquivos-equipe"));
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
                let _ = write_log(&app, "WARN", "api_get_cache_fallback", Some(&path));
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
                    let _ = write_log(
                        &app,
                        "WARN",
                        "api_get_cache_fallback_after_refresh",
                        Some(&path),
                    );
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
pub(crate) async fn api_mutate(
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
    if !is_allowed_mutation(&verb, &path) {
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
    let _ = write_log(
        &app,
        "INFO",
        "api_mutation_succeeded",
        Some(&format!("method={} path={}", method, path)),
    );
    Ok(result)
}
