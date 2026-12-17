use reqwest::Client;
use serde::{Deserialize, Serialize};
use serde_json::Value;
use std::sync::Arc;
use std::time::Duration;
use tokio::sync::Mutex;

pub(crate) const TERMS_VERSION: &str = "2026-11-28.1";

#[derive(Clone)]
pub(crate) struct ApiClient {
    pub(crate) http: Client,
    pub(crate) refresh_lock: Arc<Mutex<()>>,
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
pub(crate) struct Bootstrap {
    pub(crate) api_base_url: String,
    pub(crate) database_path: String,
    pub(crate) terms_version: &'static str,
}

#[derive(Serialize, Deserialize, Clone)]
#[serde(rename_all = "camelCase")]
pub(crate) struct SessionUser {
    pub(crate) usuario_id: String,
    pub(crate) email: String,
    pub(crate) tipo: String,
    pub(crate) personal_id: Option<String>,
    pub(crate) aluno_id: Option<String>,
    pub(crate) nome: String,
    pub(crate) status_cadastro: Option<String>,
    pub(crate) formulario_enviado: bool,
    pub(crate) controle_avancado_habilitado: bool,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
pub(crate) struct AuthResponse {
    pub(crate) access_token: String,
    pub(crate) refresh_token: String,
    pub(crate) usuario: SessionUser,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
pub(crate) struct RefreshResponse {
    pub(crate) access_token: String,
    pub(crate) refresh_token: String,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub(crate) struct ApiResource {
    pub(crate) data: Value,
    pub(crate) source: String,
    pub(crate) fetched_at: Option<String>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub(crate) struct LocalStatus {
    pub(crate) database_path: String,
    pub(crate) cached_resources: i64,
    pub(crate) pending_operations: i64,
    pub(crate) last_sync_at: Option<String>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub(crate) struct LocalOperation {
    pub(crate) id: String,
    pub(crate) aggregate_type: String,
    pub(crate) aggregate_id: String,
    pub(crate) operation: String,
    pub(crate) state: String,
    pub(crate) created_at: String,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub(crate) struct AppLogEntry {
    pub(crate) id: i64,
    pub(crate) level: String,
    pub(crate) event: String,
    pub(crate) details: Option<String>,
    pub(crate) created_at: String,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub(crate) struct RosterAnalytics {
    pub(crate) total: usize,
    pub(crate) active: usize,
    pub(crate) pending: usize,
    pub(crate) with_name: usize,
    pub(crate) with_email: usize,
    pub(crate) with_mass: usize,
    pub(crate) with_height: usize,
    pub(crate) with_both: usize,
    pub(crate) completeness_percent: u8,
}
