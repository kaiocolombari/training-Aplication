mod analytics;
mod api;
pub(crate) mod commands;
mod models;
mod security;
mod storage;

use models::ApiClient;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .manage(ApiClient::default())
        .invoke_handler(tauri::generate_handler![
            commands::auth::bootstrap,
            commands::auth::set_api_base_url,
            commands::auth::login,
            commands::auth::current_session,
            commands::auth::cached_session,
            commands::auth::logout,
            commands::resources::api_get,
            commands::resources::api_mutate,
            commands::resources::api_upload,
            commands::resources::api_download,
            commands::local::get_cached_resource,
            commands::local::local_status,
            commands::local::get_sync_cursor,
            commands::local::set_sync_cursor,
            commands::local::list_app_logs,
            commands::local::queue_local_operation,
            commands::local::list_local_operations,
            commands::local::discard_local_operation,
            analytics::analyze_roster
        ])
        .run(tauri::generate_context!())
        .expect("error while running GGP Studio");
}
