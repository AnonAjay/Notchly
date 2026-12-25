#[cfg(target_os = "windows")]
mod analyzer;
#[cfg(target_os = "windows")]
mod windows;
#[cfg(target_os = "windows")]
use windows as platform;

#[cfg(not(target_os = "windows"))]
mod stub;
#[cfg(not(target_os = "windows"))]
use stub as platform;

use tauri::AppHandle;

/// Starts background FFT spectrum emission (`audio-bands` events).
pub fn start_emitter(app: AppHandle) {
    platform::start_emitter(app);
}
