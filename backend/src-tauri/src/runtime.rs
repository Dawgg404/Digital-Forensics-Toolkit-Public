// SPDX-License-Identifier: Apache-2.0

use rusqlite::Connection;
use serde::Serialize;

#[derive(Serialize)]
pub struct DesktopStatus {
    version: &'static str,
    platform: &'static str,
    architecture: &'static str,
    sqlite_version: String,
}

#[tauri::command]
pub async fn desktop_status() -> Result<DesktopStatus, String> {
    tauri::async_runtime::spawn_blocking(read_desktop_status)
        .await
        .map_err(|_| "Could not complete the local runtime check.".to_owned())?
        .map_err(|_| "Could not query the bundled SQLite runtime.".to_owned())
}

fn read_desktop_status() -> rusqlite::Result<DesktopStatus> {
    let connection = Connection::open_in_memory()?;
    let sqlite_version = connection.query_row("SELECT sqlite_version()", [], |row| row.get(0))?;
    Ok(DesktopStatus {
        version: env!("CARGO_PKG_VERSION"),
        platform: std::env::consts::OS,
        architecture: std::env::consts::ARCH,
        sqlite_version,
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn runtime_check_queries_sqlite_on_windows_x64() {
        let status = read_desktop_status().expect("bundled SQLite should open and answer a query");

        assert_eq!(status.version, env!("CARGO_PKG_VERSION"));
        assert_eq!(status.platform, "windows");
        assert_eq!(status.architecture, "x86_64");
        assert_eq!(status.sqlite_version, rusqlite::version());
        assert!(status.sqlite_version.starts_with("3."));
    }
}
