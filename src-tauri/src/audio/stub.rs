use tauri::AppHandle;

/// Non-Windows fallback: the frontend drives a smooth rhythmic pulse while playing.
/// macOS ScreenCaptureKit loopback can be plugged in here later.
pub fn start_emitter(_app: AppHandle) {}
