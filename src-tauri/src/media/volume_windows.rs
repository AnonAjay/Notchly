use windows::core::{Interface, PWSTR};
use windows::Win32::Foundation::{CloseHandle, BOOL};
use windows::Win32::Media::Audio::Endpoints::IAudioEndpointVolume;
use windows::Win32::Media::Audio::{
    eConsole, eRender, AudioSessionStateActive, AudioSessionStateExpired, IAudioSessionControl2,
    IAudioSessionManager2, IMMDevice, IMMDeviceEnumerator, ISimpleAudioVolume, MMDeviceEnumerator,
};
use windows::Win32::System::Com::{CoCreateInstance, CLSCTX_ALL};
use windows::Win32::System::Threading::{
    OpenProcess, QueryFullProcessImageNameW, PROCESS_NAME_WIN32,
    PROCESS_QUERY_LIMITED_INFORMATION,
};

fn default_render_device() -> windows::core::Result<IMMDevice> {
    unsafe {
        let enumerator: IMMDeviceEnumerator =
            CoCreateInstance(&MMDeviceEnumerator, None, CLSCTX_ALL)?;
        enumerator.GetDefaultAudioEndpoint(eRender, eConsole)
    }
}

fn process_exe_name_lower(pid: u32) -> Option<String> {
    if pid == 0 {
        return None;
    }
    unsafe {
        let handle = OpenProcess(PROCESS_QUERY_LIMITED_INFORMATION, false, pid).ok()?;
        let mut buf = vec![0u16; 260];
        let mut len = buf.len() as u32;
        let ok = QueryFullProcessImageNameW(
            handle,
            PROCESS_NAME_WIN32,
            PWSTR(buf.as_mut_ptr()),
            &mut len,
        )
        .is_ok();
        let _ = CloseHandle(handle);
        if !ok || len == 0 {
            return None;
        }
        let path = String::from_utf16_lossy(&buf[..len as usize]);
        let name = path.rsplit(['\\', '/']).next().unwrap_or(&path);
        Some(name.to_lowercase())
    }
}

/// Extracts matching keywords from a Windows SMTC `SourceAppUserModelId`.
fn match_tokens(source_id: &str) -> Vec<String> {
    let lower = source_id.to_lowercase();
    let known = [
        "spotify",
        "applemusic",
        "itunes",
        "chrome",
        "msedge",
        "brave",
        "firefox",
        "opera",
        "vivaldi",
        "arc",
        "vlc",
        "mpv",
        "tidal",
        "deezer",
        "foobar",
        "musicbee",
        "aimp",
        "cider",
        "zunemusic",
        "amazonmusic",
    ];
    for kw in known {
        if lower.contains(kw) {
            return vec![kw.to_string()];
        }
    }
    let stem = lower
        .split('!')
        .next()
        .unwrap_or(&lower)
        .split('_')
        .next()
        .unwrap_or(&lower)
        .strip_suffix(".exe")
        .unwrap_or(&lower);
    let last = stem.rsplit(['.', '\\', '/']).next().unwrap_or(stem);
    if last.len() >= 3 {
        vec![last.to_string()]
    } else {
        Vec::new()
    }
}

/// Returns `(active_sessions, inactive_sessions)` matching the given SMTC app id.
/// Browsers and Store apps often own multiple audio sessions, so preferring Active
/// sessions (and updating all matching ones) prevents modifying a dead/idle tab.
fn find_app_volumes(source_id: &str) -> (Vec<ISimpleAudioVolume>, Vec<ISimpleAudioVolume>) {
    let tokens = match_tokens(source_id);
    if tokens.is_empty() {
        return (Vec::new(), Vec::new());
    }

    let mut active = Vec::new();
    let mut inactive = Vec::new();

    unsafe {
        let Ok(device) = default_render_device() else {
            return (active, inactive);
        };
        let Ok(manager): windows::core::Result<IAudioSessionManager2> =
            device.Activate(CLSCTX_ALL, None)
        else {
            return (active, inactive);
        };
        let Ok(enumerator) = manager.GetSessionEnumerator() else {
            return (active, inactive);
        };
        let Ok(count) = enumerator.GetCount() else {
            return (active, inactive);
        };

        for i in 0..count {
            let Ok(ctrl) = enumerator.GetSession(i) else {
                continue;
            };
            let state = ctrl.GetState().ok();
            if state == Some(AudioSessionStateExpired) {
                continue;
            }
            let Ok(ctrl2): windows::core::Result<IAudioSessionControl2> = ctrl.cast() else {
                continue;
            };
            let Ok(pid) = ctrl2.GetProcessId() else {
                continue;
            };
            let Some(exe) = process_exe_name_lower(pid) else {
                continue;
            };
            if tokens.iter().any(|t| exe.contains(t)) {
                if let Ok(vol) = ctrl.cast::<ISimpleAudioVolume>() {
                    if state == Some(AudioSessionStateActive) {
                        active.push(vol);
                    } else {
                        inactive.push(vol);
                    }
                }
            }
        }
    }

    (active, inactive)
}

fn system_endpoint_volume() -> Option<IAudioEndpointVolume> {
    unsafe {
        let device = default_render_device().ok()?;
        device.Activate(CLSCTX_ALL, None).ok()
    }
}

/// Reads per-app volume/mute (preferring active sessions, then inactive, then system master).
pub fn get_volume_state(source_id: &str) -> (Option<f32>, Option<bool>) {
    let (active, inactive) = find_app_volumes(source_id);
    unsafe {
        if let Some(vol) = active.first().or_else(|| inactive.first()) {
            let level = vol.GetMasterVolume().ok().map(|v| v.clamp(0.0, 1.0));
            let muted = vol.GetMute().ok().map(|b| b.as_bool());
            return (level, muted);
        }
        if let Some(ep) = system_endpoint_volume() {
            let level = ep
                .GetMasterVolumeLevelScalar()
                .ok()
                .map(|v| v.clamp(0.0, 1.0));
            let muted = ep.GetMute().ok().map(|b| b.as_bool());
            return (level, muted);
        }
    }
    (None, None)
}

pub fn set_volume(source_id: &str, volume: f32) -> Result<bool, String> {
    let clamped = volume.clamp(0.0, 1.0);
    let (active, inactive) = find_app_volumes(source_id);
    let targets = if !active.is_empty() { active } else { inactive };

    unsafe {
        if !targets.is_empty() {
            for vol in &targets {
                vol.SetMasterVolume(clamped, std::ptr::null())
                    .map_err(|e| format!("SetMasterVolume failed: {e}"))?;
                if clamped > 0.001 {
                    let _ = vol.SetMute(BOOL(0), std::ptr::null());
                }
            }
            return Ok(true);
        }
        if let Some(ep) = system_endpoint_volume() {
            ep.SetMasterVolumeLevelScalar(clamped, std::ptr::null())
                .map_err(|e| format!("SetMasterVolumeLevelScalar failed: {e}"))?;
            if clamped > 0.001 {
                let _ = ep.SetMute(BOOL(0), std::ptr::null());
            }
            return Ok(true);
        }
    }
    Ok(false)
}

pub fn toggle_mute(source_id: &str) -> Result<bool, String> {
    let (active, inactive) = find_app_volumes(source_id);
    let targets = if !active.is_empty() { active } else { inactive };

    unsafe {
        if !targets.is_empty() {
            let currently_muted = targets[0].GetMute().map(|b| b.as_bool()).unwrap_or(false);
            let next = BOOL((!currently_muted) as i32);
            for vol in &targets {
                vol.SetMute(next, std::ptr::null())
                    .map_err(|e| format!("SetMute failed: {e}"))?;
            }
            return Ok(true);
        }
        if let Some(ep) = system_endpoint_volume() {
            let muted = ep.GetMute().map(|b| b.as_bool()).unwrap_or(false);
            ep.SetMute(BOOL((!muted) as i32), std::ptr::null())
                .map_err(|e| format!("Endpoint SetMute failed: {e}"))?;
            return Ok(true);
        }
    }
    Ok(false)
}
