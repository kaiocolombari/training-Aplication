use crate::models::{ApiClient, RefreshResponse};
use crate::storage::{ACCESS_KEY, REFRESH_KEY, clear_tokens, read_token, save_tokens};

pub(crate) async fn refresh_session(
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
