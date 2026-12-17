use crate::models::{ApiResource, AppLogEntry, LocalOperation, LocalStatus};
use crate::storage::*;
use rusqlite::params;
use serde_json::Value;
use tauri::AppHandle;

#[tauri::command]
pub(crate) fn get_cached_resource(
    app: AppHandle,
    path: String,
) -> Result<Option<ApiResource>, String> {
    let user_id = read_setting(&app, "session_user_id")?
        .filter(|value| !value.is_empty())
        .ok_or_else(|| "Sessão sem identidade local.".to_string())?;
    let cache_key = format!("{user_id}:{path}");
    get_cached_by_key(&app, &cache_key)
}

pub(crate) fn get_cached_by_key(
    app: &AppHandle,
    cache_key: &str,
) -> Result<Option<ApiResource>, String> {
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
pub(crate) fn local_status(app: AppHandle) -> Result<LocalStatus, String> {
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
pub(crate) fn get_sync_cursor(app: AppHandle) -> Result<Option<String>, String> {
    let user_id = read_setting(&app, "session_user_id")?
        .filter(|value| !value.is_empty())
        .ok_or_else(|| "Sessão sem identidade local.".to_string())?;
    read_setting(&app, &format!("sync_cursor:{user_id}"))
}

#[tauri::command]
pub(crate) fn set_sync_cursor(app: AppHandle, cursor: String) -> Result<(), String> {
    if cursor.len() > 512 || serde_json::from_str::<Value>(&cursor).is_err() {
        return Err("Cursor de sincronização inválido.".into());
    }
    let user_id = read_setting(&app, "session_user_id")?
        .filter(|value| !value.is_empty())
        .ok_or_else(|| "Sessão sem identidade local.".to_string())?;
    save_setting(&app, &format!("sync_cursor:{user_id}"), &cursor)
}

#[tauri::command]
pub(crate) fn list_app_logs(
    app: AppHandle,
    limit: Option<i64>,
) -> Result<Vec<AppLogEntry>, String> {
    let connection = open_database(&app)?;
    let limit = limit.unwrap_or(100).clamp(1, 500);
    let mut statement = connection
        .prepare(
            "SELECT id, level, event, details, created_at FROM app_logs ORDER BY id DESC LIMIT ?1",
        )
        .map_err(|error| error.to_string())?;
    let rows = statement
        .query_map([limit], |row| {
            Ok(AppLogEntry {
                id: row.get(0)?,
                level: row.get(1)?,
                event: row.get(2)?,
                details: row.get(3)?,
                created_at: row.get(4)?,
            })
        })
        .map_err(|error| error.to_string())?;
    rows.collect::<Result<Vec<_>, _>>()
        .map_err(|error| error.to_string())
}

#[tauri::command]
pub(crate) fn queue_local_operation(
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
    let _ = write_log(
        &app,
        "INFO",
        "offline_operation_queued",
        Some(&format!("type={} operation={}", aggregate_type, operation)),
    );
    Ok(id)
}

#[tauri::command]
pub(crate) fn list_local_operations(app: AppHandle) -> Result<Vec<LocalOperation>, String> {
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
pub(crate) fn discard_local_operation(app: AppHandle, operation_id: String) -> Result<(), String> {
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
