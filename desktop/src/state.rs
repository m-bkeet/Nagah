use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum OverlayMode {
    Draw,
    Presentation,
    ClickThrough,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AppState {
    pub is_toolbar_visible: bool,
    pub is_overlay_visible: bool,
    pub overlay_mode: OverlayMode,
    pub active_tool: Option<String>,
    pub selected_monitor: i32,
}

impl Default for AppState {
    fn default() -> Self {
        Self {
            is_toolbar_visible: false,
            is_overlay_visible: false,
            overlay_mode: OverlayMode::Draw,
            active_tool: Some("PEN".into()),
            selected_monitor: 0,
        }
    }
}
