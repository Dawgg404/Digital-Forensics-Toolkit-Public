// SPDX-License-Identifier: Apache-2.0

fn main() {
    let manifest = tauri_build::AppManifest::new().commands(&["desktop_status"]);
    tauri_build::try_build(tauri_build::Attributes::new().app_manifest(manifest))
        .expect("failed to prepare the Tauri build");
}
