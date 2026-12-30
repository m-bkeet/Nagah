use tauri::AppHandle;
use crate::window_manager::WindowManager;
use crate::state::OverlayMode;

#[tauri::command]
pub fn open_smart_toolbar(app: AppHandle) -> Result<(), String> {
    WindowManager::toggle_toolbar(&app, true)
}

#[tauri::command]
pub fn hide_smart_toolbar(app: AppHandle) -> Result<(), String> {
    WindowManager::toggle_toolbar(&app, false)
}

#[tauri::command]
pub fn toggle_smart_toolbar(app: AppHandle) -> Result<bool, String> {
    if let Some(window) = app.get_webview_window("smart-toolbar") {
        let is_visible = window.is_visible().unwrap_or(false);
        WindowManager::toggle_toolbar(&app, !is_visible)?;
        Ok(!is_visible)
    } else {
        WindowManager::toggle_toolbar(&app, true)?;
        Ok(true)
    }
}

#[tauri::command]
pub fn set_overlay_mode(app: AppHandle, mode: String) -> Result<(), String> {
    let overlay_mode = match mode.as_str() {
        "PRESENTATION" => OverlayMode::Presentation,
        "CLICK_THROUGH" => OverlayMode::ClickThrough,
        _ => OverlayMode::Draw,
    };
    WindowManager::toggle_overlay(&app, true, &overlay_mode)
}

#[tauri::command]
pub fn deactivate_overlay(app: AppHandle) -> Result<(), String> {
    WindowManager::toggle_overlay(&app, false, &OverlayMode::Draw)
}
