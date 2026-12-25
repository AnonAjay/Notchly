use crate::state::AppState;
use std::thread;
use std::time::Duration;
use tauri::{AppHandle, Emitter, Manager};

const HIT_TEST_INTERVAL: Duration = Duration::from_millis(32);

/// Polls cursor coordinates and dynamically toggles OS click-through so only the
/// active notch / expanded drawer intercepts clicks while the wings stay pass-through.
pub fn start(app: AppHandle) {
    // Default to click-through until the cursor enters the active hitbox.
    if let Some(win) = app.get_webview_window("main") {
        let _ = win.set_ignore_cursor_events(true);
    }

    thread::Builder::new()
        .name("nowbar-hit-test".to_string())
        .spawn(move || {
            let mut last_inside = false;

            loop {
                thread::sleep(HIT_TEST_INTERVAL);

                let Some(win) = app.get_webview_window("main") else {
                    continue;
                };
                if !win.is_visible().unwrap_or(false) {
                    if last_inside {
                        last_inside = false;
                        let _ = win.set_ignore_cursor_events(true);
                        let _ = app.emit("notch-hover", false);
                    }
                    continue;
                }

                let (Ok(cursor), Ok(win_pos), Ok(scale)) = (
                    win.cursor_position(),
                    win.outer_position(),
                    win.scale_factor(),
                ) else {
                    continue;
                };

                let scale = scale.max(0.5);
                let rel_x = (cursor.x - win_pos.x as f64) / scale;
                let rel_y = (cursor.y - win_pos.y as f64) / scale;

                let hb = app.state::<AppState>().hitbox();
                let inside = rel_x >= hb.x
                    && rel_x <= hb.x + hb.width
                    && rel_y >= hb.y
                    && rel_y <= hb.y + hb.height;

                if inside != last_inside {
                    last_inside = inside;
                    let _ = win.set_ignore_cursor_events(!inside);
                    let _ = app.emit("notch-hover", inside);
                }
            }
        })
        .ok();
}
