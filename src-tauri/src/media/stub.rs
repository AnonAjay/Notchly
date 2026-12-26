use super::types::{ControlAction, SessionInfo, SourceMode, TrackInfo};

pub fn get_sessions() -> Result<Vec<SessionInfo>, String> {
    Ok(Vec::new())
}

pub fn get_track(_mode: &SourceMode) -> Result<Option<TrackInfo>, String> {
    Ok(None)
}

pub fn send_control(_mode: &SourceMode, _action: ControlAction) -> Result<bool, String> {
    Ok(false)
}

pub fn open_app(_source_id: &str) -> Result<bool, String> {
    Ok(false)
}
