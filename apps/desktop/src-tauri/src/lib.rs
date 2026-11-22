use rusqlite::{params, Connection};
use serde::{Deserialize, Serialize};
use std::sync::Mutex;
use tauri::State;

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct LocalDraft {
    pub id: String,
    pub title: String,
    pub description: String,
    pub category: String,
    pub severity: String,
    pub address: String,
    pub ward: String,
    pub lat: f64,
    pub lng: f64,
    pub created_at: String,
    pub sync_status: String,
}

pub struct DbState {
    pub conn: Mutex<Connection>,
}

fn init_db() -> Result<Connection, rusqlite::Error> {
    let conn = Connection::open("cityfix_offline.db")?;

    conn.execute(
        "CREATE TABLE IF NOT EXISTS drafts (
            id TEXT PRIMARY KEY,
            title TEXT NOT NULL,
            description TEXT NOT NULL,
            category TEXT NOT NULL,
            severity TEXT NOT NULL,
            address TEXT NOT NULL,
            ward TEXT NOT NULL,
            lat REAL NOT NULL,
            lng REAL NOT NULL,
            created_at TEXT NOT NULL,
            sync_status TEXT NOT NULL
        )",
        [],
    )?;

    conn.execute(
        "CREATE TABLE IF NOT EXISTS sync_queue (
            id TEXT PRIMARY KEY,
            action TEXT NOT NULL,
            payload TEXT NOT NULL,
            status TEXT NOT NULL,
            created_at TEXT NOT NULL
        )",
        [],
    )?;

    Ok(conn)
}

#[tauri::command]
fn get_offline_drafts(state: State<DbState>) -> Result<Vec<LocalDraft>, String> {
    let conn = state.conn.lock().map_err(|e| e.to_string())?;
    let mut stmt = conn
        .prepare("SELECT id, title, description, category, severity, address, ward, lat, lng, created_at, sync_status FROM drafts ORDER BY created_at DESC")
        .map_err(|e| e.to_string())?;

    let draft_iter = stmt
        .query_map([], |row| {
            Ok(LocalDraft {
                id: row.get(0)?,
                title: row.get(1)?,
                description: row.get(2)?,
                category: row.get(3)?,
                severity: row.get(4)?,
                address: row.get(5)?,
                ward: row.get(6)?,
                lat: row.get(7)?,
                lng: row.get(8)?,
                created_at: row.get(9)?,
                sync_status: row.get(10)?,
            })
        })
        .map_err(|e| e.to_string())?;

    let mut drafts = Vec::new();
    for draft in draft_iter {
        if let Ok(d) = draft {
            drafts.push(d);
        }
    }
    Ok(drafts)
}

#[tauri::command]
fn save_offline_draft(draft: LocalDraft, state: State<DbState>) -> Result<bool, String> {
    let conn = state.conn.lock().map_err(|e| e.to_string())?;
    conn.execute(
        "INSERT OR REPLACE INTO drafts (id, title, description, category, severity, address, ward, lat, lng, created_at, sync_status)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11)",
        params![
            draft.id,
            draft.title,
            draft.description,
            draft.category,
            draft.severity,
            draft.address,
            draft.ward,
            draft.lat,
            draft.lng,
            draft.created_at,
            draft.sync_status
        ],
    )
    .map_err(|e| e.to_string())?;

    Ok(true)
}

#[tauri::command]
fn delete_offline_draft(id: String, state: State<DbState>) -> Result<bool, String> {
    let conn = state.conn.lock().map_err(|e| e.to_string())?;
    conn.execute("DELETE FROM drafts WHERE id = ?1", params![id])
        .map_err(|e| e.to_string())?;
    Ok(true)
}

#[tauri::command]
fn get_desktop_system_info() -> serde_json::Value {
    serde_json::json!({
        "app_name": "CityFix Desktop",
        "version": "1.0.0",
        "platform": "windows",
        "sqlite_storage": "cityfix_offline.db",
        "sync_engine": "active",
        "status": "ready"
    })
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let conn = match init_db() {
        Ok(c) => c,
        Err(e) => {
            eprintln!("Failed to initialize local SQLite database: {}", e);
            // In-memory fallback
            Connection::open_in_memory().unwrap()
        }
    };

    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .manage(DbState {
            conn: Mutex::new(conn),
        })
        .invoke_handler(tauri::generate_handler![
            get_offline_drafts,
            save_offline_draft,
            delete_offline_draft,
            get_desktop_system_info
        ])
        .run(tauri::generate_context!())
        .expect("error while running CityFix Desktop application");
}
