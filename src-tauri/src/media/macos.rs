use super::types::{ControlAction, SessionInfo, SourceMode, TrackInfo};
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

fn parse_locale_f64(raw: &str) -> f64 {
    raw.replace(',', ".").parse::<f64>().unwrap_or(0.0).max(0.0)
}

fn clamp_pos(position_ms: u64, duration_ms: u64) -> u64 {
    if duration_ms > 0 {
        position_ms.min(duration_ms)
    } else {
        position_ms
    }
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

    // Spotify reports duration in ms and player position in seconds.
    let duration_ms = parse_locale_f64(parts[4]) as u64;
    let position_ms = (parse_locale_f64(parts[5]) * 1000.0) as u64;
    let artwork = (!parts[6].trim().is_empty()).then(|| parts[6].trim().to_string());

    Some(TrackInfo {
        source_app: "Spotify".to_string(),
        source_id: "spotify".to_string(),
        title: parts[1].to_string(),
        artist: parts[2].to_string(),
        album: parts[3].to_string(),
        artwork_url_or_base64: artwork,
        duration_ms,
        position_ms: clamp_pos(position_ms, duration_ms),
        is_playing: parts[0].eq_ignore_ascii_case("playing"),
        shuffle_active: None,
        repeat_mode: "off".to_string(),
        can_shuffle: true,
        can_repeat: true,
        volume: None,
        is_muted: None,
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

    // Apple Music reports both duration and player position in seconds.
    let duration_ms = (parse_locale_f64(parts[4]) * 1000.0) as u64;
    let position_ms = (parse_locale_f64(parts[5]) * 1000.0) as u64;

    Some(TrackInfo {
        source_app: "Apple Music".to_string(),
        source_id: "music".to_string(),
        title: parts[1].to_string(),
        artist: parts[2].to_string(),
        album: parts[3].to_string(),
        artwork_url_or_base64: None,
        duration_ms,
        position_ms: clamp_pos(position_ms, duration_ms),
        is_playing: parts[0].eq_ignore_ascii_case("playing"),
        shuffle_active: None,
        repeat_mode: "off".to_string(),
        can_shuffle: true,
        can_repeat: true,
        volume: None,
        is_muted: None,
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
        ControlAction::ToggleShuffle => "set shuffling to not shuffling".to_string(),
        ControlAction::CycleRepeat => {
            if app_name == "Spotify" {
                "set repeating to not repeating".to_string()
            } else {
                "set song repeat to one".to_string()
            }
        }
        ControlAction::SetVolume(volume) => {
            let pct = (volume.clamp(0.0, 1.0) * 100.0).round() as u32;
            format!("set sound volume to {pct}")
        }
        ControlAction::ToggleMute => "set sound volume to 0".to_string(),
    };

    let script = format!(r#"tell application "{app_name}" to {command}"#);
    run_osascript(&script)?;
    Ok(true)
}

pub fn open_app(source_id: &str) -> Result<bool, String> {
    let app_name = match source_id.trim().to_lowercase().as_str() {
        "spotify" => "Spotify",
        "music" | "apple music" | "applemusic" => "Music",
        _ => return Ok(false),
    };

    Command::new("open")
        .args(["-a", app_name])
        .spawn()
        .map_err(|e| format!("Failed to open {app_name}: {e}"))?;
    Ok(true)
}
