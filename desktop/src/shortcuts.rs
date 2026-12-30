use tauri::{AppHandle, Manager, Runtime};
use tauri_plugin_global_shortcut::{GlobalShortcutExt, Shortcut};

pub fn setup_shortcuts<R: Runtime>(app: &AppHandle<R>) -> tauri::Result<()> {
    // Register global shortcuts for smart tools: CTRL+ALT+N (toolbar), CTRL+ALT+S (overlay), ESC (exit drawing)
    let shortcut_n = "Ctrl+Alt+N".parse::<Shortcut>().unwrap();
    let shortcut_s = "Ctrl+Alt+S".parse::<Shortcut>().unwrap();

    app.global_shortcut().on_shortcut(shortcut_n, |_app, _shortcut, _event| {
        // Toggle toolbar
    })?;

    app.global_shortcut().on_shortcut(shortcut_s, |_app, _shortcut, _event| {
        // Toggle overlay
    })?;

    Ok(())
}
