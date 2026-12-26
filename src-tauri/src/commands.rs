use crate::media::{self, ControlAction, SessionInfo, SourceMode, TrackInfo};
use crate::state::{AppState, Hitbox};
use crate::{tray, window};
use tauri::{AppHandle, Emitter, State};

#[tauri::command]
pub async fn get_track(
    app: AppHandle,
    state: State<'_, AppState>,
) -> Result<Option<TrackInfo>, String> {
    let mode = state.source_mode();
    let (track, sessions) = tauri::async_runtime::spawn_blocking(move || {
        let track = media::get_track(&mode);
        let sessions = media::get_sessions().unwrap_or_default();
        (track, sessions)
    })
    .await
    .map_err(|e| format!("Task join error: {e}"))?;

    if state.update_sessions(sessions) {
        tray::refresh_menu(&app);
    }

    track
}

#[tauri::command]
pub async fn get_sessions(
    app: AppHandle,
    state: State<'_, AppState>,
) -> Result<Vec<SessionInfo>, String> {
    let sessions = tauri::async_runtime::spawn_blocking(media::get_sessions)
        .await
        .map_err(|e| format!("Task join error: {e}"))??;

    if state.update_sessions(sessions.clone()) {
        tray::refresh_menu(&app);
    }

    Ok(sessions)
}

#[tauri::command]
pub fn set_source_mode(
    app: AppHandle,
    state: State<'_, AppState>,
    mode: SourceMode,
) -> Result<(), String> {
    state.set_source_mode(mode.clone())?;
    let _ = app.emit("source-mode-changed", mode);
    tray::refresh_menu(&app);
    Ok(())
}

#[tauri::command]
pub async fn toggle_play(state: State<'_, AppState>) -> Result<bool, String> {
    let mode = state.source_mode();
    tauri::async_runtime::spawn_blocking(move || {
        media::send_control(&mode, ControlAction::TogglePlay)
    })
    .await
    .map_err(|e| format!("Task join error: {e}"))?
}

#[tauri::command]
pub async fn next_track(state: State<'_, AppState>) -> Result<bool, String> {
    let mode = state.source_mode();
    tauri::async_runtime::spawn_blocking(move || {
        media::send_control(&mode, ControlAction::NextTrack)
    })
    .await
    .map_err(|e| format!("Task join error: {e}"))?
}

#[tauri::command]
pub async fn prev_track(state: State<'_, AppState>) -> Result<bool, String> {
    let mode = state.source_mode();
    tauri::async_runtime::spawn_blocking(move || {
        media::send_control(&mode, ControlAction::PrevTrack)
    })
    .await
    .map_err(|e| format!("Task join error: {e}"))?
}

#[tauri::command]
pub async fn seek_to(state: State<'_, AppState>, position_ms: u64) -> Result<bool, String> {
    let mode = state.source_mode();
    tauri::async_runtime::spawn_blocking(move || {
        media::send_control(&mode, ControlAction::SeekTo(position_ms))
    })
    .await
    .map_err(|e| format!("Task join error: {e}"))?
}

#[tauri::command]
pub fn set_hitbox(state: State<'_, AppState>, hitbox: Hitbox) {
    state.set_hitbox(hitbox);
}

#[tauri::command]
pub fn get_always_on_top(state: State<'_, AppState>) -> bool {
    state.always_on_top()
}

#[tauri::command]
pub fn toggle_always_on_top(app: AppHandle, state: State<'_, AppState>) -> bool {
    let next = state.toggle_always_on_top();
    window::apply_to_main(&app, next);
    let _ = app.emit("always-on-top-changed", next);
    tray::refresh_menu(&app);
    next
}

#[tauri::command]
pub fn open_media_app(source_id: String) -> Result<bool, String> {
    media::open_app(&source_id)
}

#[tauri::command]
pub async fn toggle_shuffle(state: State<'_, AppState>) -> Result<bool, String> {
    let mode = state.source_mode();
    tauri::async_runtime::spawn_blocking(move || {
        media::send_control(&mode, ControlAction::ToggleShuffle)
    })
    .await
    .map_err(|e| format!("Task join error: {e}"))?
}

#[tauri::command]
pub async fn cycle_repeat(state: State<'_, AppState>) -> Result<bool, String> {
    let mode = state.source_mode();
    tauri::async_runtime::spawn_blocking(move || {
        media::send_control(&mode, ControlAction::CycleRepeat)
    })
    .await
    .map_err(|e| format!("Task join error: {e}"))?
}

#[tauri::command]
pub async fn set_volume(state: State<'_, AppState>, volume: f32) -> Result<bool, String> {
    let mode = state.source_mode();
    tauri::async_runtime::spawn_blocking(move || {
        media::send_control(&mode, ControlAction::SetVolume(volume))
    })
    .await
    .map_err(|e| format!("Task join error: {e}"))?
}

#[tauri::command]
pub async fn toggle_mute(state: State<'_, AppState>) -> Result<bool, String> {
    let mode = state.source_mode();
    tauri::async_runtime::spawn_blocking(move || {
        media::send_control(&mode, ControlAction::ToggleMute)
    })
    .await
    .map_err(|e| format!("Task join error: {e}"))?
}

#[tauri::command]
pub async fn open_settings_window(app: AppHandle) -> Result<(), String> {
    // Spawn on a helper thread? WebviewWindowBuilder works cleanly in async commands on Tauri v2.
    window::open_settings(&app)
}

#[tauri::command]
pub fn emit_settings_changed(app: AppHandle, settings: serde_json::Value) {
    let _ = app.emit("settings-changed", settings);
}
