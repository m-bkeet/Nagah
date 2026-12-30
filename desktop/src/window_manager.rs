use tauri::{AppHandle, Manager, WebviewUrl, WebviewWindowBuilder};
use crate::state::OverlayMode;

pub struct WindowManager;

impl WindowManager {
    pub fn ensure_toolbar_window(app: &AppHandle) -> Result<(), String> {
        if app.get_webview_window("smart-toolbar").is_none() {
            WebviewWindowBuilder::new(
                app,
                "smart-toolbar",
                WebviewUrl::App("/index.html?window=toolbar".into())
            )
            .title("Nagah Smart Toolbar")
            .inner_size(420.0, 70.0)
            .resizable(false)
            .always_on_top(true)
            .decorations(false)
            .transparent(true)
            .build()
            .map_err(|e| e.to_string())?;
        }
        Ok(())
    }

    pub fn ensure_overlay_window(app: &AppHandle) -> Result<(), String> {
        if app.get_webview_window("screen-overlay").is_none() {
            WebviewWindowBuilder::new(
                app,
                "screen-overlay",
                WebviewUrl::App("/index.html?window=overlay".into())
            )
            .title("Nagah Screen Overlay")
            .fullscreen(true)
            .always_on_top(true)
            .decorations(false)
            .transparent(true)
            .skip_taskbar(true)
            .build()
            .map_err(|e| e.to_string())?;
        }
        Ok(())
    }

    pub fn toggle_toolbar(app: &AppHandle, show: bool) -> Result<(), String> {
        Self::ensure_toolbar_window(app)?;
        if let Some(window) = app.get_webview_window("smart-toolbar") {
            if show {
                window.show().map_err(|e| e.to_string())?;
                window.set_always_on_top(true).map_err(|e| e.to_string())?;
            } else {
                window.hide().map_err(|e| e.to_string())?;
            }
        }
        Ok(())
    }

    pub fn toggle_overlay(app: &AppHandle, show: bool, mode: &OverlayMode) -> Result<(), String> {
        Self::ensure_overlay_window(app)?;
        if let Some(window) = app.get_webview_window("screen-overlay") {
            if show {
                window.show().map_err(|e| e.to_string())?;
                window.set_always_on_top(true).map_err(|e| e.to_string())?;
                
                match mode {
                    OverlayMode::ClickThrough => {
                        let _ = window.set_ignore_cursor_events(true);
                    }
                    _ => {
                        let _ = window.set_ignore_cursor_events(false);
                    }
                }
            } else {
                window.hide().map_err(|e| e.to_string())?;
            }
        }
        Ok(())
    }
}
