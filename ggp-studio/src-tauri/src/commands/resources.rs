use crate::api::refresh_session;
use crate::commands::local::get_cached_by_key;
use crate::models::{ApiClient, ApiResource};
use crate::security::{is_allowed_mutation, is_allowed_read};
use crate::storage::*;
use base64::{Engine, engine::general_purpose::STANDARD as BASE64};
use reqwest::{
    Method, StatusCode,
    multipart::{Form, Part},
};
use rusqlite::params;
use serde::{Deserialize, Serialize};
use serde_json::Value;
use tauri::AppHandle;

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub(crate) struct ApiDownload {
    bytes: Vec<u8>,
    content_type: String,
}

#[derive(Clone, Deserialize)]
pub(crate) struct UploadField {
    name: String,
    value: String,
}

#[derive(Clone, Deserialize)]
pub(crate) struct UploadFile {
    #[serde(rename = "fieldName")]
    field_name: String,
    #[serde(rename = "fileName")]
    file_name: String,
    #[serde(rename = "contentType")]
    content_type: String,
    base64: String,
}

fn build_upload_form(fields: &[UploadField], files: &[UploadFile]) -> Result<Form, String> {
    let mut form = Form::new();
    for field in fields {
        form = form.text(field.name.clone(), field.value.clone());
    }
    let mut total_bytes = 0usize;
    for file in files {
        if file.base64.len() > 70_000_000 {
            return Err("O arquivo excede o limite de envio do Studio (50 MB).".into());
        }
        let bytes = BASE64
            .decode(&file.base64)
            .map_err(|_| "Arquivo enviado em formato inválido.".to_string())?;
        total_bytes = total_bytes.saturating_add(bytes.len());
        if bytes.len() > 50 * 1024 * 1024 || total_bytes > 80 * 1024 * 1024 {
            return Err("Os anexos excedem o limite de envio do Studio.".into());
        }
        let part = Part::bytes(bytes)
            .file_name(file.file_name.clone())
            .mime_str(&file.content_type)
            .map_err(|_| "Tipo de arquivo inválido.".to_string())?;
        form = form.part(file.field_name.clone(), part);
    }
    Ok(form)
}

#[tauri::command]
pub(crate) async fn api_get(
    app: AppHandle,
    client: tauri::State<'_, ApiClient>,
    path: String,
) -> Result<ApiResource, String> {
    if !is_allowed_read(&path) {
        return Err("Rota de API inválida.".into());
    }
    let terms_route = path.split('?').next().unwrap_or(&path);
    let public_terms = terms_route == "/api/termos" || terms_route.starts_with("/api/termos/");
    let user_id = read_setting(&app, "session_user_id")?
        .filter(|value| !value.is_empty())
        .or_else(|| public_terms.then(|| "public".to_string()))
        .ok_or_else(|| "Sessão sem identidade local. Conecte-se novamente.".to_string())?;
    let base_url = api_base_url(&app)?;
    let cache_key = format!("{user_id}:{base_url}:{path}");
    let token = if public_terms {
        read_token(ACCESS_KEY).ok()
    } else {
        Some(read_token(ACCESS_KEY)?)
    };
    let url = format!("{base_url}{path}");
    let mut request = client.http.request(Method::GET, &url);
    if let Some(access_token) = token.as_deref() {
        request = request.bearer_auth(access_token);
    }
    let mut response = match request.send().await {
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
        if let Some(access_token) = token.as_deref() {
            let refreshed = refresh_session(&client, &base_url, Some(access_token)).await?;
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

#[tauri::command]
pub(crate) async fn api_upload(
    app: AppHandle,
    client: tauri::State<'_, ApiClient>,
    method: String,
    path: String,
    fields: Vec<UploadField>,
    files: Vec<UploadFile>,
) -> Result<Value, String> {
    let verb = match method.to_uppercase().as_str() {
        "POST" => Method::POST,
        "PUT" => Method::PUT,
        "PATCH" => Method::PATCH,
        "DELETE" => Method::DELETE,
        _ => return Err("Método de envio não permitido.".into()),
    };
    if !is_allowed_mutation(&verb, &path) {
        return Err("Upload fora da allowlist do GGP Studio.".into());
    }
    let base_url = api_base_url(&app)?;
    let access_token = read_token(ACCESS_KEY)?;
    let mut response = client
        .http
        .request(verb.clone(), format!("{base_url}{path}"))
        .bearer_auth(&access_token)
        .multipart(build_upload_form(&fields, &files)?)
        .send()
        .await
        .map_err(|error| {
            format!("Falha de rede. O upload não foi repetido automaticamente: {error}")
        })?;
    if response.status() == StatusCode::UNAUTHORIZED {
        let refreshed = refresh_session(&client, &base_url, Some(&access_token)).await?;
        response = client
            .http
            .request(verb, format!("{base_url}{path}"))
            .bearer_auth(refreshed)
            .multipart(build_upload_form(&fields, &files)?)
            .send()
            .await
            .map_err(|error| error.to_string())?;
    }
    if !response.status().is_success() {
        let status = response.status();
        let message = response.text().await.unwrap_or_default();
        return Err(format!(
            "API recusou o upload (HTTP {}): {}",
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
        "api_upload_succeeded",
        Some(&format!("method={} path={}", method, path)),
    );
    Ok(result)
}

#[tauri::command]
pub(crate) async fn api_download(
    app: AppHandle,
    client: tauri::State<'_, ApiClient>,
    path: String,
) -> Result<ApiDownload, String> {
    if !is_allowed_read(&path) {
        return Err("Rota de download fora da allowlist do GGP Studio.".into());
    }
    let base_url = api_base_url(&app)?;
    let access_token = read_token(ACCESS_KEY)?;
    let mut response = client
        .http
        .get(format!("{base_url}{path}"))
        .bearer_auth(&access_token)
        .send()
        .await
        .map_err(|error| error.to_string())?;
    if response.status() == StatusCode::UNAUTHORIZED {
        let refreshed = refresh_session(&client, &base_url, Some(&access_token)).await?;
        response = client
            .http
            .get(format!("{base_url}{path}"))
            .bearer_auth(refreshed)
            .send()
            .await
            .map_err(|error| error.to_string())?;
    }
    if !response.status().is_success() {
        let status = response.status();
        let message = response.text().await.unwrap_or_default();
        return Err(format!(
            "Download recusado pela API (HTTP {}): {}",
            status.as_u16(),
            message.chars().take(300).collect::<String>()
        ));
    }
    let content_type = response
        .headers()
        .get(reqwest::header::CONTENT_TYPE)
        .and_then(|value| value.to_str().ok())
        .unwrap_or("application/octet-stream")
        .to_string();
    let bytes = response.bytes().await.map_err(|error| error.to_string())?;
    if bytes.len() > 50 * 1024 * 1024 {
        return Err("O arquivo excede o limite de download do Studio (50 MB).".into());
    }
    Ok(ApiDownload {
        bytes: bytes.to_vec(),
        content_type,
    })
}
