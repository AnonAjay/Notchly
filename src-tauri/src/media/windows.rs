use super::app_names::{friendly_app_name, is_browser, is_dedicated_music_player};
use super::types::{ControlAction, SessionInfo, SourceMode, TrackInfo};
use super::volume_windows;
use base64::{engine::general_purpose::STANDARD as BASE64, Engine as _};
use std::process::Command;
use std::time::{SystemTime, UNIX_EPOCH};
use windows::core::Interface;
use windows::Media::Control::{
    GlobalSystemMediaTransportControlsSession as SmtcSession,
    GlobalSystemMediaTransportControlsSessionManager as SmtcManager,
    GlobalSystemMediaTransportControlsSessionMediaProperties as SmtcMediaProps,
    GlobalSystemMediaTransportControlsSessionPlaybackStatus as PlaybackStatus,
};
use windows::Media::MediaPlaybackAutoRepeatMode as RepeatMode;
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

fn read_thumbnail_data_url(props: &SmtcMediaProps) -> Option<String> {
    let thumb_ref = props.Thumbnail().ok()?;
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

fn read_playback_extras(session: &SmtcSession, source_id: &str) -> (Option<bool>, String, bool, bool, Option<f32>, Option<bool>) {
    let mut shuffle_active = None;
    let mut repeat_mode = "off".to_string();
    let mut can_shuffle = false;
    let mut can_repeat = false;

    if let Ok(info) = session.GetPlaybackInfo() {
        if let Ok(controls) = info.Controls() {
            can_shuffle = controls.IsShuffleEnabled().unwrap_or(false);
            can_repeat = controls.IsRepeatEnabled().unwrap_or(false);
        }
        if let Ok(shuffle_ref) = info.IsShuffleActive() {
            shuffle_active = shuffle_ref.Value().ok();
        }
        if let Ok(repeat_ref) = info.AutoRepeatMode() {
            if let Ok(mode) = repeat_ref.Value() {
                repeat_mode = match mode {
                    RepeatMode::List => "all".to_string(),
                    RepeatMode::Track => "one".to_string(),
                    _ => "off".to_string(),
                };
            }
        }
    }

    let (volume, is_muted) = volume_windows::get_volume_state(source_id);
    (shuffle_active, repeat_mode, can_shuffle, can_repeat, volume, is_muted)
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
    let (shuffle_active, repeat_mode, can_shuffle, can_repeat, volume, is_muted) =
        read_playback_extras(&session, &source_id);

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
        shuffle_active,
        repeat_mode,
        can_shuffle,
        can_repeat,
        volume,
        is_muted,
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
        ControlAction::ToggleShuffle => {
            let current = session
                .GetPlaybackInfo()
                .ok()
                .and_then(|info| info.IsShuffleActive().ok())
                .and_then(|r| r.Value().ok())
                .unwrap_or(false);
            session
                .TryChangeShuffleActiveAsync(!current)
                .map_err(|e| format!("TryChangeShuffleActiveAsync failed: {e}"))?
                .get()
                .map_err(|e| format!("ToggleShuffle failed: {e}"))?
        }
        ControlAction::CycleRepeat => {
            let current = session
                .GetPlaybackInfo()
                .ok()
                .and_then(|info| info.AutoRepeatMode().ok())
                .and_then(|r| r.Value().ok())
                .unwrap_or(RepeatMode::None);
            let next = match current {
                RepeatMode::None => RepeatMode::List,
                RepeatMode::List => RepeatMode::Track,
                _ => RepeatMode::None,
            };
            session
                .TryChangeAutoRepeatModeAsync(next)
                .map_err(|e| format!("TryChangeAutoRepeatModeAsync failed: {e}"))?
                .get()
                .map_err(|e| format!("CycleRepeat failed: {e}"))?
        }
        ControlAction::SetVolume(volume) => {
            let source_id = session
                .SourceAppUserModelId()
                .map(|s| s.to_string())
                .unwrap_or_default();
            volume_windows::set_volume(&source_id, volume)?
        }
        ControlAction::ToggleMute => {
            let source_id = session
                .SourceAppUserModelId()
                .map(|s| s.to_string())
                .unwrap_or_default();
            volume_windows::toggle_mute(&source_id)?
        }
    };

    Ok(ok)
}

/// Brings a known media application to the foreground or launches it safely via Windows shell.
pub fn open_app(source_id: &str) -> Result<bool, String> {
    let trimmed = source_id.trim();
    if trimmed.is_empty() {
        return Ok(false);
    }

    let lower = trimmed.to_lowercase();
    let target = if trimmed.contains('!') {
        // UWP / MSIX AppUserModelId works directly with shell:AppsFolder.
        format!(r"shell:AppsFolder\{trimmed}")
    } else if lower.contains("spotify") {
        "spotify:".to_string()
    } else if lower.contains("applemusic") || lower.contains("zunemusic") {
        "mswindowsmusic:".to_string()
    } else if lower.contains("brave") {
        "brave.exe".to_string()
    } else if lower.contains("chrome") {
        "chrome.exe".to_string()
    } else if lower.contains("msedge") || lower.contains("microsoft.edge") {
        "msedge.exe".to_string()
    } else if lower.contains("firefox") {
        "firefox.exe".to_string()
    } else if lower.contains("vlc") {
        "vlc.exe".to_string()
    } else {
        format!(r"shell:AppsFolder\{trimmed}")
    };

    Command::new("explorer.exe")
        .arg(target)
        .spawn()
        .map_err(|e| format!("Failed to open app: {e}"))?;
    Ok(true)
}
