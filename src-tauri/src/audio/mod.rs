#[cfg(target_os = "windows")]
mod windows;
#[cfg(target_os = "windows")]
use windows as platform;

#[cfg(not(target_os = "windows"))]
mod stub;
#[cfg(not(target_os = "windows"))]
use stub as platform;

use tauri::AppHandle;

/// Starts background audio amplitude emission (`audio-level` events in `0.0..=1.0`).
pub fn start_emitter(app: AppHandle) {
    platform::start_emitter(app);
}
