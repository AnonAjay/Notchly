use serde::{Deserialize, Serialize};

/// Unified track metadata returned to the frontend across all OS backends.
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct TrackInfo {
    pub source_app: String,
    pub source_id: String,
    pub title: String,
    pub artist: String,
    pub album: String,
    pub artwork_url_or_base64: Option<String>,
    pub duration_ms: u64,
    pub position_ms: u64,
    pub is_playing: bool,
    pub shuffle_active: Option<bool>,
    pub repeat_mode: String,
    pub can_shuffle: bool,
    pub can_repeat: bool,
    pub volume: Option<f32>,
    pub is_muted: Option<bool>,
}

/// Summary of an active media session reported by the OS.
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct SessionInfo {
    pub id: String,
    pub name: String,
    pub is_playing: bool,
}

/// Controls whether `nowbar` automatically picks the best active media session
/// or stays locked to a specific app identifier.
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq, Default)]
#[serde(tag = "mode", content = "value", rename_all = "lowercase")]
pub enum SourceMode {
    #[default]
    Auto,
    Locked(String),
}

/// Transport and per-app control actions dispatched to the active OS media session.
#[derive(Debug, Clone, Copy)]
pub enum ControlAction {
    TogglePlay,
    NextTrack,
    PrevTrack,
    SeekTo(u64),
    ToggleShuffle,
    CycleRepeat,
    SetVolume(f32),
    ToggleMute,
}
