mod app_names;
mod types;

#[cfg(target_os = "windows")]
mod volume_windows;
#[cfg(target_os = "windows")]
mod windows;
#[cfg(target_os = "windows")]
use windows as platform;

#[cfg(target_os = "macos")]
mod macos;
#[cfg(target_os = "macos")]
use macos as platform;

#[cfg(not(any(target_os = "windows", target_os = "macos")))]
mod stub;
#[cfg(not(any(target_os = "windows", target_os = "macos")))]
use stub as platform;

pub use types::{ControlAction, SessionInfo, SourceMode, TrackInfo};

pub fn get_track(mode: &SourceMode) -> Result<Option<TrackInfo>, String> {
    platform::get_track(mode)
}

pub fn get_sessions() -> Result<Vec<SessionInfo>, String> {
    platform::get_sessions()
}

pub fn send_control(mode: &SourceMode, action: ControlAction) -> Result<bool, String> {
    platform::send_control(mode, action)
}

pub fn open_app(source_id: &str) -> Result<bool, String> {
    platform::open_app(source_id)
}
