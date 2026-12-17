use crate::api::refresh_session;
use crate::models::*;
use crate::storage::*;
use reqwest::StatusCode;
use serde_json::Value;
use tauri::AppHandle;

#[tauri::command]
pub(crate) fn bootstrap(app: AppHandle) -> Result<Bootstrap, String> {
    let path = database_path(&app)?;
    let _ = open_database(&app)?;
    let _ = write_log(&app, "INFO", "app_bootstrap", None);
    Ok(Bootstrap {
        api_base_url: api_base_url(&app)?,
        database_path: path.display().to_string(),
        terms_version: TERMS_VERSION,
    })
}

#[tauri::command]
pub(crate) fn set_api_base_url(app: AppHandle, url: String) -> Result<String, String> {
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
pub(crate) async fn login(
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
        let _ = write_log(
            &app,
            "WARN",
            "auth_login_rejected",
            Some(&format!("http_status={}", status.as_u16())),
        );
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
    let _ = write_log(
        &app,
        "INFO",
        "auth_login_succeeded",
        Some(&format!("role={}", session.usuario.tipo)),
    );
    Ok(session.usuario)
}

#[tauri::command]
pub(crate) async fn current_session(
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
pub(crate) fn cached_session(app: AppHandle) -> Result<Option<SessionUser>, String> {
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
pub(crate) async fn logout(
    app: AppHandle,
    client: tauri::State<'_, ApiClient>,
) -> Result<(), String> {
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
    let _ = write_log(&app, "INFO", "auth_logout", None);
    let _ = save_setting(&app, "last_session_user", "");
    let _ = save_setting(&app, "session_user_id", "");
    let _ = save_setting(&app, "last_session_validated_at", "");
    let connection = open_database(&app)?;
    connection
        .execute("DELETE FROM cached_resources", [])
        .map_err(|error| error.to_string())?;
    Ok(())
}
