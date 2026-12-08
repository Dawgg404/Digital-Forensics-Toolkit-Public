// SPDX-License-Identifier: Apache-2.0

#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

#[cfg(not(all(target_os = "windows", target_arch = "x86_64")))]
compile_error!("Digital Forensics Toolkit requires Windows x64.");

mod runtime;

fn main() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![runtime::desktop_status])
        .run(tauri::generate_context!())
        .expect("failed to start Digital Forensics Toolkit");
}
