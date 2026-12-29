use tauri::{
    menu::{Menu, MenuItem},
    tray::{TrayIconBuilder, TrayIconEvent},
    AppHandle, Manager, Runtime,
};

pub fn setup_tray<R: Runtime>(app: &AppHandle<R>) -> tauri::Result<()> {
    let quit_item = MenuItem::with_id(app, "quit", "Exit Nagah Desktop", true, None::<&str>)?;
    let show_item = MenuItem::with_id(app, "show", "Open Nagah Desktop Hub", true, None::<&str>)?;
    let tools_item = MenuItem::with_id(app, "tools", "Toggle Smart Teaching Tools", true, None::<&str>)?;

    let tray_menu = Menu::with_items(app, &[&show_item, &tools_item, &quit_item])?;

    _ = TrayIconBuilder::with_id("nagah-tray")
        .tooltip("Nagah Desktop Hub & Smart Teaching Tools")
        .menu(&tray_menu)
        .on_menu_event(|app, event| match event.id.as_ref() {
            "quit" => {
                app.exit(0);
            }
            "show" => {
                if let Some(window) = app.get_webview_window("main") {
                    let _ = window.show();
                    let _ = window.set_focus();
                }
            }
            "tools" => {
                let _ = crate::window_manager::WindowManager::toggle_toolbar(app, true);
            }
            _ => {}
        })
        .on_tray_icon_event(|tray, event| {
            if let TrayIconEvent::Click { .. } = event {
                let app = tray.app_handle();
                if let Some(window) = app.get_webview_window("main") {
                    let _ = window.show();
                    let _ = window.set_focus();
                }
            }
        })
        .build(app)?;

    Ok(())
}
