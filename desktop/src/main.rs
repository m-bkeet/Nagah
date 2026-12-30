// Prevents additional console window on Windows in release, DO NOT REMOVE!!
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod state;
mod window_manager;
mod tray;
mod shortcuts;
mod commands;

use commands::smart_tools::*;

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_shell::init())
        .plugin(tauri_plugin_global_shortcut::Builder::new().build())
        .invoke_handler(tauri::generate_handler![
            open_smart_toolbar,
            hide_smart_toolbar,
            toggle_smart_toolbar,
            set_overlay_mode,
            deactivate_overlay
        ])
        .setup(|app| {
            let handle = app.handle();
            tray::setup_tray(handle)?;
            shortcuts::setup_shortcuts(handle)?;
            Ok(())
        })
        .run(tauri::generate_context())
        .expect("error while running tauri application");
}
