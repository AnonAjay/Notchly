use serde::{Deserialize, Serialize};

/// Unified track metadata returned to the frontend across all OS backends.
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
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

/// Transport control action dispatched to the active OS media session.
#[derive(Debug, Clone, Copy)]
pub enum ControlAction {
    TogglePlay,
    NextTrack,
    PrevTrack,
    SeekTo(u64),
}

/// Returns a clean, human-readable label from a platform app identifier.
pub fn friendly_app_name(raw_id: &str) -> String {
    let lower = raw_id.to_lowercase();
    if lower.contains("spotify") {
        "Spotify".to_string()
    } else if lower.contains("applemusic") || lower == "music" || lower.contains("itunes") {
        "Apple Music".to_string()
    } else if lower.contains("tidal") {
        "TIDAL".to_string()
    } else if lower.contains("deezer") {
        "Deezer".to_string()
    } else if lower.contains("qobuz") {
        "Qobuz".to_string()
    } else if lower.contains("amazonmusic") {
        "Amazon Music".to_string()
    } else if lower.contains("cider") {
        "Cider".to_string()
    } else if lower.contains("vlc") {
        "VLC".to_string()
    } else if lower.contains("foobar") {
        "foobar2000".to_string()
    } else if lower.contains("musicbee") {
        "MusicBee".to_string()
    } else if lower.contains("aimp") {
        "AIMP".to_string()
    } else if lower.contains("winamp") {
        "Winamp".to_string()
    } else if lower.contains("mpv") {
        "mpv".to_string()
    } else if lower.contains("msedge") || lower.contains("microsoft.edge") {
        "Edge".to_string()
    } else if lower.contains("chrome") {
        "Chrome".to_string()
    } else if lower.contains("firefox") {
        "Firefox".to_string()
    } else if lower.contains("brave") {
        "Brave".to_string()
    } else if lower.contains("opera") {
        "Opera".to_string()
    } else if lower.contains("vivaldi") {
        "Vivaldi".to_string()
    } else if lower.contains("arc") {
        "Arc".to_string()
    } else if lower.contains("zen") {
        "Zen".to_string()
    } else if lower.contains("safari") {
        "Safari".to_string()
    } else {
        // Strip `.exe` or UWP package suffix for a cleaner fallback badge.
        let base = raw_id.split('!').next().unwrap_or(raw_id);
        let base = base.split('_').next().unwrap_or(base);
        let base = base
            .strip_suffix(".exe")
            .or_else(|| base.strip_suffix(".EXE"))
            .unwrap_or(base);
        let last = base.rsplit(['.', '\\', '/']).next().unwrap_or(base);
        if last.is_empty() {
            "Media".to_string()
        } else {
            last.to_string()
        }
    }
}

#[cfg(target_os = "windows")]
fn is_dedicated_music_player(raw_id: &str) -> bool {
    let lower = raw_id.to_lowercase();
    [
        "spotify",
        "applemusic",
        "itunes",
        "tidal",
        "deezer",
        "qobuz",
        "amazonmusic",
        "cider",
        "foobar",
        "musicbee",
        "aimp",
        "winamp",
        "vlc",
        "mpv",
        "zunemusic",
    ]
    .iter()
    .any(|kw| lower.contains(kw))
}

#[cfg(target_os = "windows")]
fn is_browser(raw_id: &str) -> bool {
    let lower = raw_id.to_lowercase();
    [
        "chrome",
        "msedge",
        "microsoft.edge",
        "firefox",
        "brave",
        "opera",
        "vivaldi",
        "arc",
        "zen",
        "waterfox",
    ]
    .iter()
    .any(|kw| lower.contains(kw))
}

// ============================================================================
// Public cross-platform entry points
// ============================================================================

pub fn get_track(mode: &SourceMode) -> Result<Option<TrackInfo>, String> {
    platform::get_track(mode)
}

pub fn get_sessions() -> Result<Vec<SessionInfo>, String> {
    platform::get_sessions()
}

pub fn send_control(mode: &SourceMode, action: ControlAction) -> Result<bool, String> {
    platform::send_control(mode, action)
}

// ============================================================================
// Windows Backend (WinRT GlobalSystemMediaTransportControls / SMTC)
// ============================================================================

#[cfg(target_os = "windows")]
mod platform {
    use super::{
        friendly_app_name, is_browser, is_dedicated_music_player, ControlAction, SessionInfo,
        SourceMode, TrackInfo,
    };
    use base64::{engine::general_purpose::STANDARD as BASE64, Engine as _};
    use std::time::{SystemTime, UNIX_EPOCH};
    use windows::core::Interface;
    use windows::Media::Control::{
        GlobalSystemMediaTransportControlsSession as SmtcSession,
        GlobalSystemMediaTransportControlsSessionManager as SmtcManager,
        GlobalSystemMediaTransportControlsSessionPlaybackStatus as PlaybackStatus,
    };
    use windows::Storage::Streams::{DataReader, IInputStream};
    use windows::Win32::System::Com::{CoInitializeEx, COINIT_MULTITHREADED};

    const TICKS_PER_MS: i64 = 10_000;
    const FILETIME_UNIX_DIFF_SECS: i64 = 11_644_473_600;
    const MAX_THUMBNAIL_BYTES: u64 = 8 * 1024 * 1024;
    const MAX_INTERPOLATION_DRIFT_MS: i64 = 600_000;

    fn ensure_com_init() {
        // Ignore RPC_E_CHANGED_MODE if the calling thread is already initialized as STA.
        unsafe {
            let _ = CoInitializeEx(None, COINIT_MULTITHREADED);
        }
    }

    fn request_manager() -> Result<SmtcManager, String> {
        ensure_com_init();
        SmtcManager::RequestAsync()
            .map_err(|e| format!("SMTC RequestAsync failed: {e}"))?
            .get()
            .map_err(|e| format!("SMTC manager request failed: {e}"))
    }

    fn session_is_playing(session: &SmtcSession) -> bool {
        session
            .GetPlaybackInfo()
            .and_then(|info| info.PlaybackStatus())
            .map(|status| status == PlaybackStatus::Playing)
            .unwrap_or(false)
    }

    fn session_is_paused(session: &SmtcSession) -> bool {
        session
            .GetPlaybackInfo()
            .and_then(|info| info.PlaybackStatus())
            .map(|status| status == PlaybackStatus::Paused)
            .unwrap_or(false)
    }

    fn select_session(manager: &SmtcManager, mode: &SourceMode) -> Option<SmtcSession> {
        let sessions = manager.GetSessions().ok()?;
        let count = sessions.Size().ok()?;
        if count == 0 {
            return None;
        }

        match mode {
            SourceMode::Locked(target_id) => {
                let target_lower = target_id.to_lowercase();
                for i in 0..count {
                    if let Ok(session) = sessions.GetAt(i) {
                        if let Ok(id) = session.SourceAppUserModelId() {
                            if id.to_string().to_lowercase() == target_lower {
                                return Some(session);
                            }
                        }
                    }
                }
                None
            }
            SourceMode::Auto => {
                let current_id = manager
                    .GetCurrentSession()
                    .ok()
                    .and_then(|s| s.SourceAppUserModelId().ok())
                    .map(|s| s.to_string().to_lowercase());

                let mut best: Option<(i32, SmtcSession)> = None;

                for i in 0..count {
                    let Ok(session) = sessions.GetAt(i) else {
                        continue;
                    };
                    let raw_id = session
                        .SourceAppUserModelId()
                        .map(|s| s.to_string())
                        .unwrap_or_default();

                    let playing = session_is_playing(&session);
                    let paused = session_is_paused(&session);
                    let dedicated = is_dedicated_music_player(&raw_id);
                    let browser = is_browser(&raw_id);
                    let is_current = current_id
                        .as_deref()
                        .map(|c| c == raw_id.to_lowercase())
                        .unwrap_or(false);

                    let mut score = 0;
                    if playing {
                        score += 100;
                    } else if paused {
                        score += 20;
                    }

                    if dedicated {
                        score += 25;
                    } else if !browser {
                        score += 10;
                    }

                    if is_current {
                        score += 5;
                    }

                    if best.as_ref().map(|(s, _)| score > *s).unwrap_or(true) {
                        best = Some((score, session));
                    }
                }

                best.map(|(_, s)| s)
            }
        }
    }

    fn read_thumbnail_data_url(session_props: &windows::Media::Control::GlobalSystemMediaTransportControlsSessionMediaProperties) -> Option<String> {
        let thumb_ref = session_props.Thumbnail().ok()?;
        let stream_with_type = thumb_ref.OpenReadAsync().ok()?.get().ok()?;
        let size = stream_with_type.Size().ok()?;
        if size == 0 || size > MAX_THUMBNAIL_BYTES {
            return None;
        }

        let content_type = stream_with_type
            .ContentType()
            .ok()
            .map(|s| s.to_string())
            .filter(|s| !s.is_empty())
            .unwrap_or_else(|| "image/jpeg".to_string());

        let input_stream: IInputStream = stream_with_type.cast().ok()?;
        let reader = DataReader::CreateDataReader(&input_stream).ok()?;
        let size_u32 = u32::try_from(size).ok()?;
        let loaded = reader.LoadAsync(size_u32).ok()?.get().ok()?;
        if loaded == 0 {
            return None;
        }

        let mut buffer = vec![0u8; loaded as usize];
        reader.ReadBytes(&mut buffer).ok()?;
        let _ = reader.Close();

        let encoded = BASE64.encode(buffer);
        Some(format!("data:{content_type};base64,{encoded}"))
    }

    fn compute_timeline_ms(session: &SmtcSession, is_playing: bool) -> (u64, u64) {
        let Ok(timeline) = session.GetTimelineProperties() else {
            return (0, 0);
        };

        let start = timeline.StartTime().map(|t| t.Duration).unwrap_or(0);
        let end = timeline.EndTime().map(|t| t.Duration).unwrap_or(0);
        let pos = timeline.Position().map(|t| t.Duration).unwrap_or(0);

        let duration_ticks = (end - start).max(0);
        let mut position_ms = (pos - start).max(0) / TICKS_PER_MS;
        let duration_ms = (duration_ticks / TICKS_PER_MS) as u64;

        // Extrapolate elapsed time since the OS last pushed a timeline snapshot while playing.
        if is_playing {
            if let Ok(last_updated) = timeline.LastUpdatedTime() {
                let last_ticks = last_updated.UniversalTime;
                if last_ticks > 0 {
                    if let Ok(now_since_unix) = SystemTime::now().duration_since(UNIX_EPOCH) {
                        let now_filetime_ticks = (now_since_unix.as_secs() as i64
                            + FILETIME_UNIX_DIFF_SECS)
                            * 10_000_000
                            + (now_since_unix.subsec_nanos() as i64 / 100);
                        let delta_ms = (now_filetime_ticks - last_ticks) / TICKS_PER_MS;
                        if delta_ms > 0 && delta_ms < MAX_INTERPOLATION_DRIFT_MS {
                            position_ms += delta_ms;
                        }
                    }
                }
            }
        }

        let mut pos_u64 = position_ms.max(0) as u64;
        if duration_ms > 0 && pos_u64 > duration_ms {
            pos_u64 = duration_ms;
        }
        (duration_ms, pos_u64)
    }

    pub fn get_sessions() -> Result<Vec<SessionInfo>, String> {
        let manager = request_manager()?;
        let sessions = manager
            .GetSessions()
            .map_err(|e| format!("SMTC GetSessions failed: {e}"))?;
        let count = sessions.Size().unwrap_or(0);
        let mut result = Vec::with_capacity(count as usize);

        for i in 0..count {
            let Ok(session) = sessions.GetAt(i) else {
                continue;
            };
            let id = session
                .SourceAppUserModelId()
                .map(|s| s.to_string())
                .unwrap_or_default();
            if id.is_empty() {
                continue;
            }
            let name = friendly_app_name(&id);
            let is_playing = session_is_playing(&session);
            result.push(SessionInfo {
                id,
                name,
                is_playing,
            });
        }

        Ok(result)
    }

    pub fn get_track(mode: &SourceMode) -> Result<Option<TrackInfo>, String> {
        let manager = request_manager()?;
        let Some(session) = select_session(&manager, mode) else {
            return Ok(None);
        };

        let source_id = session
            .SourceAppUserModelId()
            .map(|s| s.to_string())
            .unwrap_or_default();
        let source_app = friendly_app_name(&source_id);
        let is_playing = session_is_playing(&session);

        let props = session
            .TryGetMediaPropertiesAsync()
            .map_err(|e| format!("TryGetMediaPropertiesAsync failed: {e}"))?
            .get()
            .map_err(|e| format!("Media properties fetch failed: {e}"))?;

        let title = props.Title().map(|s| s.to_string()).unwrap_or_default();
        let artist = props.Artist().map(|s| s.to_string()).unwrap_or_default();
        let album = props.AlbumTitle().map(|s| s.to_string()).unwrap_or_default();

        // Treat completely empty sessions as inactive.
        if title.is_empty() && artist.is_empty() {
            return Ok(None);
        }

        let artwork_url_or_base64 = read_thumbnail_data_url(&props);
        let (duration_ms, position_ms) = compute_timeline_ms(&session, is_playing);

        Ok(Some(TrackInfo {
            source_app,
            source_id,
            title,
            artist,
            album,
            artwork_url_or_base64,
            duration_ms,
            position_ms,
            is_playing,
        }))
    }

    pub fn send_control(mode: &SourceMode, action: ControlAction) -> Result<bool, String> {
        let manager = request_manager()?;
        let Some(session) = select_session(&manager, mode) else {
            return Ok(false);
        };

        let ok = match action {
            ControlAction::TogglePlay => session
                .TryTogglePlayPauseAsync()
                .map_err(|e| format!("TryTogglePlayPauseAsync failed: {e}"))?
                .get()
                .map_err(|e| format!("TogglePlay failed: {e}"))?,
            ControlAction::NextTrack => session
                .TrySkipNextAsync()
                .map_err(|e| format!("TrySkipNextAsync failed: {e}"))?
                .get()
                .map_err(|e| format!("NextTrack failed: {e}"))?,
            ControlAction::PrevTrack => session
                .TrySkipPreviousAsync()
                .map_err(|e| format!("TrySkipPreviousAsync failed: {e}"))?
                .get()
                .map_err(|e| format!("PrevTrack failed: {e}"))?,
            ControlAction::SeekTo(position_ms) => {
                let start_ticks = session
                    .GetTimelineProperties()
                    .ok()
                    .and_then(|t| t.StartTime().ok())
                    .map(|t| t.Duration)
                    .unwrap_or(0);
                let target_ticks = start_ticks + (position_ms as i64) * TICKS_PER_MS;
                session
                    .TryChangePlaybackPositionAsync(target_ticks)
                    .map_err(|e| format!("TryChangePlaybackPositionAsync failed: {e}"))?
                    .get()
                    .map_err(|e| format!("SeekTo failed: {e}"))?
            }
        };

        Ok(ok)
    }
}

// ============================================================================
// macOS Backend (osascript AppleScript default + pluggable nowplaying-cli hook)
// ============================================================================

#[cfg(target_os = "macos")]
mod platform {
    use super::{ControlAction, SessionInfo, SourceMode, TrackInfo};
    use std::process::Command;

    const FIELD_SEP: &str = "\x1f";
    const SUPPORTED_APPS: [(&str, &str); 2] = [("spotify", "Spotify"), ("music", "Apple Music")];

    fn run_osascript(script: &str) -> Result<String, String> {
        let output = Command::new("osascript")
            .arg("-e")
            .arg(script)
            .output()
            .map_err(|e| format!("Failed to invoke osascript: {e}"))?;

        if !output.status.success() {
            let stderr = String::from_utf8_lossy(&output.stderr);
            return Err(format!("osascript error: {}", stderr.trim()));
        }

        Ok(String::from_utf8_lossy(&output.stdout).trim().to_string())
    }

    fn is_app_running(app_name: &str) -> bool {
        let script = format!(r#"application "{app_name}" is running"#);
        run_osascript(&script)
            .map(|out| out.eq_ignore_ascii_case("true"))
            .unwrap_or(false)
    }

    fn query_spotify() -> Option<TrackInfo> {
        if !is_app_running("Spotify") {
            return None;
        }
        let script = r#"
tell application "Spotify"
  set pstate to player state as string
  if pstate is "stopped" then return ""
  set sep to ASCII character 31
  set t to name of current track
  set a to artist of current track
  set al to album of current track
  set d to duration of current track
  set p to player position
  set art to ""
  try
    set art to artwork url of current track
  end try
  return pstate & sep & t & sep & a & sep & al & sep & (d as string) & sep & (p as string) & sep & art
end tell
"#;
        let out = run_osascript(script).ok()?;
        if out.is_empty() {
            return None;
        }
        let parts: Vec<&str> = out.split(FIELD_SEP).collect();
        if parts.len() < 7 {
            return None;
        }

        let is_playing = parts[0].eq_ignore_ascii_case("playing");
        let title = parts[1].to_string();
        let artist = parts[2].to_string();
        let album = parts[3].to_string();
        // Spotify reports duration in ms and player position in seconds.
        let duration_ms = parts[4].replace(',', ".").parse::<f64>().unwrap_or(0.0).max(0.0) as u64;
        let position_ms = (parts[5].replace(',', ".").parse::<f64>().unwrap_or(0.0).max(0.0) * 1000.0) as u64;
        let artwork = (!parts[6].trim().is_empty()).then(|| parts[6].trim().to_string());

        Some(TrackInfo {
            source_app: "Spotify".to_string(),
            source_id: "spotify".to_string(),
            title,
            artist,
            album,
            artwork_url_or_base64: artwork,
            duration_ms,
            position_ms: if duration_ms > 0 {
                position_ms.min(duration_ms)
            } else {
                position_ms
            },
            is_playing,
        })
    }

    fn query_apple_music() -> Option<TrackInfo> {
        if !is_app_running("Music") {
            return None;
        }
        let script = r#"
tell application "Music"
  set pstate to player state as string
  if pstate is "stopped" then return ""
  set sep to ASCII character 31
  set t to name of current track
  set a to artist of current track
  set al to album of current track
  set d to duration of current track
  set p to player position
  return pstate & sep & t & sep & a & sep & al & sep & (d as string) & sep & (p as string)
end tell
"#;
        let out = run_osascript(script).ok()?;
        if out.is_empty() {
            return None;
        }
        let parts: Vec<&str> = out.split(FIELD_SEP).collect();
        if parts.len() < 6 {
            return None;
        }

        let is_playing = parts[0].eq_ignore_ascii_case("playing");
        let title = parts[1].to_string();
        let artist = parts[2].to_string();
        let album = parts[3].to_string();
        // Apple Music reports both duration and player position in seconds.
        let duration_ms = (parts[4].replace(',', ".").parse::<f64>().unwrap_or(0.0).max(0.0) * 1000.0) as u64;
        let position_ms = (parts[5].replace(',', ".").parse::<f64>().unwrap_or(0.0).max(0.0) * 1000.0) as u64;

        Some(TrackInfo {
            source_app: "Apple Music".to_string(),
            source_id: "music".to_string(),
            title,
            artist,
            album,
            artwork_url_or_base64: None,
            duration_ms,
            position_ms: if duration_ms > 0 {
                position_ms.min(duration_ms)
            } else {
                position_ms
            },
            is_playing,
        })
    }

    /// Extension point for plugging in `nowplaying-cli` or a native MediaRemote
    /// bridge to support browsers (YouTube, etc.) and other macOS media players.
    fn try_nowplaying_cli_fallback() -> Option<TrackInfo> {
        None
    }

    fn query_by_id(id: &str) -> Option<TrackInfo> {
        match id.to_lowercase().as_str() {
            "spotify" => query_spotify(),
            "music" | "apple music" | "applemusic" => query_apple_music(),
            _ => None,
        }
    }

    fn active_target(mode: &SourceMode) -> Option<String> {
        match mode {
            SourceMode::Locked(id) => Some(id.to_lowercase()),
            SourceMode::Auto => {
                let spotify = query_spotify();
                if spotify.as_ref().map(|t| t.is_playing).unwrap_or(false) {
                    return Some("spotify".to_string());
                }
                let music = query_apple_music();
                if music.as_ref().map(|t| t.is_playing).unwrap_or(false) {
                    return Some("music".to_string());
                }
                if spotify.is_some() {
                    Some("spotify".to_string())
                } else if music.is_some() {
                    Some("music".to_string())
                } else {
                    None
                }
            }
        }
    }

    pub fn get_sessions() -> Result<Vec<SessionInfo>, String> {
        let mut sessions = Vec::new();
        for (id, name) in SUPPORTED_APPS {
            if let Some(track) = query_by_id(id) {
                sessions.push(SessionInfo {
                    id: id.to_string(),
                    name: name.to_string(),
                    is_playing: track.is_playing,
                });
            }
        }
        Ok(sessions)
    }

    pub fn get_track(mode: &SourceMode) -> Result<Option<TrackInfo>, String> {
        match mode {
            SourceMode::Locked(id) => Ok(query_by_id(id)),
            SourceMode::Auto => {
                let spotify = query_spotify();
                if spotify.as_ref().map(|t| t.is_playing).unwrap_or(false) {
                    return Ok(spotify);
                }
                let music = query_apple_music();
                if music.as_ref().map(|t| t.is_playing).unwrap_or(false) {
                    return Ok(music);
                }
                if spotify.is_some() {
                    return Ok(spotify);
                }
                if music.is_some() {
                    return Ok(music);
                }
                Ok(try_nowplaying_cli_fallback())
            }
        }
    }

    pub fn send_control(mode: &SourceMode, action: ControlAction) -> Result<bool, String> {
        let Some(target) = active_target(mode) else {
            return Ok(false);
        };

        let app_name = match target.as_str() {
            "spotify" => "Spotify",
            "music" | "apple music" | "applemusic" => "Music",
            _ => return Ok(false),
        };

        if !is_app_running(app_name) {
            return Ok(false);
        }

        let command = match action {
            ControlAction::TogglePlay => "playpause".to_string(),
            ControlAction::NextTrack => "next track".to_string(),
            ControlAction::PrevTrack => "previous track".to_string(),
            ControlAction::SeekTo(position_ms) => {
                let secs = (position_ms as f64) / 1000.0;
                format!("set player position to {secs:.3}")
            }
        };

        let script = format!(r#"tell application "{app_name}" to {command}"#);
        run_osascript(&script)?;
        Ok(true)
    }
}

// ============================================================================
// Fallback stub for other platforms (keeps `cargo check` clean on Linux, etc.)
// ============================================================================

#[cfg(not(any(target_os = "windows", target_os = "macos")))]
mod platform {
    use super::{ControlAction, SessionInfo, SourceMode, TrackInfo};

    pub fn get_sessions() -> Result<Vec<SessionInfo>, String> {
        Ok(Vec::new())
    }

    pub fn get_track(_mode: &SourceMode) -> Result<Option<TrackInfo>, String> {
        Ok(None)
    }

    pub fn send_control(_mode: &SourceMode, _action: ControlAction) -> Result<bool, String> {
        Ok(false)
    }
}
