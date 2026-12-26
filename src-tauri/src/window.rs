use tauri::{
    AppHandle, Manager, PhysicalPosition, PhysicalSize, WebviewUrl, WebviewWindow,
    WebviewWindowBuilder, WindowEvent,
};

const OVERLAY_HEIGHT_LOGICAL: f64 = 136.0;
const MAX_WIDTH_FRACTION: f64 = 0.80;
const EDGE_RESERVE_LOGICAL_PX: f64 = 320.0;
const MIN_WIDTH_LOGICAL_PX: f64 = 360.0;

const SETTINGS_LABEL: &str = "settings";
const SETTINGS_WIDTH: f64 = 580.0;
const SETTINGS_HEIGHT: f64 = 430.0;

/// Computes the capped overlay span so wings never overlap `- □ ×` or macOS traffic lights:
/// `min(80% of monitor width, monitor width - 320px)`.
fn compute_overlay_size(mon_width_px: u32, scale: f64) -> (u32, u32) {
    let scale = scale.max(0.5);
    let mon_w = mon_width_px as f64;
    let eighty_pct = mon_w * MAX_WIDTH_FRACTION;
    let reserve_cap = mon_w - (EDGE_RESERVE_LOGICAL_PX * scale);
    let min_w = MIN_WIDTH_LOGICAL_PX * scale;

    let width = eighty_pct.min(reserve_cap).max(min_w).min(mon_w).round() as u32;
    let height = (OVERLAY_HEIGHT_LOGICAL * scale).round() as u32;
    (width, height)
}

/// Resizes and locks the overlay flush to the top-center edge (`y = monitor.y`).
pub fn position_top_center(window: &WebviewWindow) {
    let monitor = window
        .current_monitor()
        .ok()
        .flatten()
        .or_else(|| window.primary_monitor().ok().flatten());

    let Some(monitor) = monitor else {
        return;
    };

    let mon_pos = monitor.position();
    let mon_size = monitor.size();
    let scale = window.scale_factor().unwrap_or(1.0);

    let (target_w, target_h) = compute_overlay_size(mon_size.width, scale);

    if let Ok(current_size) = window.outer_size() {
        if (current_size.width as i32 - target_w as i32).abs() > 1
            || (current_size.height as i32 - target_h as i32).abs() > 1
        {
            let _ = window.set_size(PhysicalSize::new(target_w, target_h));
        }
    }

    let target_x = mon_pos.x + ((mon_size.width as i32) - (target_w as i32)) / 2;
    let target_y = mon_pos.y;

    // Avoid redundant moves and prevent feedback loops inside WindowEvent::Moved.
    if let Ok(current) = window.outer_position() {
        if (current.x - target_x).abs() <= 1 && (current.y - target_y).abs() <= 1 {
            return;
        }
    }

    let _ = window.set_position(PhysicalPosition::new(target_x, target_y));
}

/// Ensures the overlay stays pinned at top-center and above other windows.
pub fn enforce_overlay_state(window: &WebviewWindow, always_on_top: bool) {
    position_top_center(window);
    let _ = window.set_always_on_top(always_on_top);
}

/// Re-asserts overlay placement when the main window exists.
pub fn apply_to_main(app: &AppHandle, always_on_top: bool) {
    if let Some(window) = app.get_webview_window("main") {
        enforce_overlay_state(&window, always_on_top);
    }
}

/// Opens or focuses the standalone frameless Settings window without disturbing the overlay.
pub fn open_settings(app: &AppHandle) -> Result<(), String> {
    if let Some(existing) = app.get_webview_window(SETTINGS_LABEL) {
        let _ = existing.show();
        let _ = existing.set_focus();
        return Ok(());
    }

    WebviewWindowBuilder::new(
        app,
        SETTINGS_LABEL,
        WebviewUrl::App("index.html?view=settings".into()),
    )
    .title("Notchly Settings")
    .inner_size(SETTINGS_WIDTH, SETTINGS_HEIGHT)
    .decorations(false)
    .transparent(true)
    .shadow(false)
    .resizable(false)
    .center()
    .build()
    .map_err(|e| format!("Failed to open settings window: {e}"))?;

    Ok(())
}

/// Positions the main window on startup and keeps it locked to top-center
/// if display scaling or OS events try to move it.
pub fn setup(app: &AppHandle) {
    let Some(window) = app.get_webview_window("main") else {
        return;
    };

    enforce_overlay_state(&window, true);

    let win_handle = window.clone();
    window.on_window_event(move |event| match event {
        WindowEvent::Moved(_) | WindowEvent::ScaleFactorChanged { .. } => {
            position_top_center(&win_handle);
        }
        _ => {}
    });
}
