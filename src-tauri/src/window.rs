use tauri::{AppHandle, Manager, PhysicalPosition, WebviewWindow, WindowEvent};

/// Computes and applies the fixed top-center screen position for the overlay window.
pub fn position_top_center(window: &WebviewWindow) {
    let monitor = window
        .current_monitor()
        .ok()
        .flatten()
        .or_else(|| window.primary_monitor().ok().flatten());

    let Some(monitor) = monitor else {
        return;
    };

    let win_size = match window.outer_size() {
        Ok(size) => size,
        Err(_) => return,
    };

    let mon_pos = monitor.position();
    let mon_size = monitor.size();

    let target_x = mon_pos.x + ((mon_size.width as i32) - (win_size.width as i32)) / 2;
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
