mod media;

use media::{ControlAction, SessionInfo, SourceMode, TrackInfo};
use std::sync::Mutex;
use tauri::menu::{CheckMenuItem, Menu, MenuItem, PredefinedMenuItem, Submenu};
use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
use tauri::{AppHandle, Emitter, Manager, State};

const TRAY_ID: &str = "nowbar-tray";
const MENU_TOGGLE_VISIBILITY: &str = "toggle-visibility";
const MENU_PIN_ON_TOP: &str = "pin-on-top";
const MENU_SOURCE_AUTO: &str = "source-auto";
const MENU_SOURCE_PREFIX: &str = "source-app:";
const MENU_QUIT: &str = "quit";

struct AppState {
    source_mode: Mutex<SourceMode>,
    always_on_top: Mutex<bool>,
    last_sessions: Mutex<Vec<SessionInfo>>,
}

impl Default for AppState {
    fn default() -> Self {
        Self {
            source_mode: Mutex::new(SourceMode::Auto),
            always_on_top: Mutex::new(true),
            last_sessions: Mutex::new(Vec::new()),
        }
    }
}

fn current_source_mode(state: &AppState) -> SourceMode {
    state
        .source_mode
        .lock()
        .map(|g| g.clone())
        .unwrap_or(SourceMode::Auto)
}

fn build_tray_menu(
    app: &AppHandle,
    is_visible: bool,
    always_on_top: bool,
    source_mode: &SourceMode,
    sessions: &[SessionInfo],
) -> tauri::Result<Menu<tauri::Wry>> {
    let visibility_label = if is_visible { "Hide Bar" } else { "Show Bar" };
    let toggle_item = MenuItem::with_id(app, MENU_TOGGLE_VISIBILITY, visibility_label, true, None::<&str>)?;
    let pin_item = CheckMenuItem::with_id(
        app,
        MENU_PIN_ON_TOP,
        "Pin on Top",
        true,
        always_on_top,
        None::<&str>,
    )?;

    let auto_checked = matches!(source_mode, SourceMode::Auto);
    let auto_item = CheckMenuItem::with_id(
        app,
        MENU_SOURCE_AUTO,
        "Auto (Active Player)",
        true,
        auto_checked,
        None::<&str>,
    )?;

    let source_submenu = Submenu::new(app, "Source Mode", true)?;
    source_submenu.append(&auto_item)?;

    if !sessions.is_empty() {
        source_submenu.append(&PredefinedMenuItem::separator(app)?)?;
        for session in sessions {
            let checked = matches!(source_mode, SourceMode::Locked(id) if id == &session.id);
            let label = if session.is_playing {
                format!("{} (Playing)", session.name)
            } else {
                session.name.clone()
            };
            let id = format!("{MENU_SOURCE_PREFIX}{}", session.id);
            let item = CheckMenuItem::with_id(app, id, label, true, checked, None::<&str>)?;
            source_submenu.append(&item)?;
        }
    }

    let separator_top = PredefinedMenuItem::separator(app)?;
    let separator_bottom = PredefinedMenuItem::separator(app)?;
    let quit_item = MenuItem::with_id(app, MENU_QUIT, "Quit nowbar", true, None::<&str>)?;

    Menu::with_items(
        app,
        &[
            &toggle_item,
            &pin_item,
            &separator_top,
            &source_submenu,
            &separator_bottom,
            &quit_item,
        ],
    )
}

fn refresh_tray_menu(app: &AppHandle) {
    let Some(tray) = app.tray_by_id(TRAY_ID) else {
        return;
    };
    let state = app.state::<AppState>();
    let is_visible = app
        .get_webview_window("main")
        .and_then(|w| w.is_visible().ok())
        .unwrap_or(true);
    let always_on_top = state.always_on_top.lock().map(|g| *g).unwrap_or(true);
    let source_mode = current_source_mode(&state);
    let sessions = state
        .last_sessions
        .lock()
        .map(|g| g.clone())
        .unwrap_or_default();

    if let Ok(menu) = build_tray_menu(app, is_visible, always_on_top, &source_mode, &sessions) {
        let _ = tray.set_menu(Some(menu));
    }
}

fn toggle_window_visibility(app: &AppHandle) {
    if let Some(window) = app.get_webview_window("main") {
        let visible = window.is_visible().unwrap_or(true);
        if visible {
            let _ = window.hide();
        } else {
            let _ = window.show();
            let _ = window.set_focus();
        }
    }
    refresh_tray_menu(app);
}

fn setup_tray(app: &AppHandle) -> tauri::Result<()> {
    let state = app.state::<AppState>();
    let source_mode = current_source_mode(&state);
    let menu = build_tray_menu(app, true, true, &source_mode, &[])?;

    let mut builder = TrayIconBuilder::with_id(TRAY_ID)
        .menu(&menu)
        .tooltip("nowbar")
        .show_menu_on_left_click(false)
        .on_menu_event(|app, event| {
            let id = event.id().as_ref();
            match id {
                MENU_TOGGLE_VISIBILITY => toggle_window_visibility(app),
                MENU_PIN_ON_TOP => {
                    let state = app.state::<AppState>();
                    let next = {
                        let mut guard = state.always_on_top.lock().unwrap();
                        *guard = !*guard;
                        *guard
                    };
                    if let Some(window) = app.get_webview_window("main") {
                        let _ = window.set_always_on_top(next);
                    }
                    refresh_tray_menu(app);
                }
                MENU_SOURCE_AUTO => {
                    let state = app.state::<AppState>();
                    if let Ok(mut guard) = state.source_mode.lock() {
                        *guard = SourceMode::Auto;
                    }
                    let _ = app.emit("source-mode-changed", SourceMode::Auto);
                    refresh_tray_menu(app);
                }
                MENU_QUIT => {
                    app.exit(0);
                }
                other if other.starts_with(MENU_SOURCE_PREFIX) => {
                    let app_id = other.trim_start_matches(MENU_SOURCE_PREFIX).to_string();
                    let next_mode = SourceMode::Locked(app_id);
                    let state = app.state::<AppState>();
                    if let Ok(mut guard) = state.source_mode.lock() {
                        *guard = next_mode.clone();
                    }
                    let _ = app.emit("source-mode-changed", next_mode);
                    refresh_tray_menu(app);
                }
                _ => {}
            }
        })
        .on_tray_icon_event(|tray, event| {
            if let TrayIconEvent::Click {
                button: MouseButton::Left,
                button_state: MouseButtonState::Up,
                ..
            } = event
            {
                toggle_window_visibility(tray.app_handle());
            }
        });

    if let Some(icon) = app.default_window_icon() {
        builder = builder.icon(icon.clone());
    }

    builder.build(app)?;
    Ok(())
}

// ============================================================================
// Tauri Commands
// ============================================================================

#[tauri::command]
async fn get_track(app: AppHandle, state: State<'_, AppState>) -> Result<Option<TrackInfo>, String> {
    let mode = current_source_mode(&state);
    let (track, sessions) = tauri::async_runtime::spawn_blocking(move || {
        let track = media::get_track(&mode);
        let sessions = media::get_sessions().unwrap_or_default();
        (track, sessions)
    })
    .await
    .map_err(|e| format!("Task join error: {e}"))?;

    // Rebuild the tray submenu only when the detected session list changes.
    let changed = {
        let mut last = state.last_sessions.lock().unwrap();
        if *last != sessions {
            *last = sessions;
            true
        } else {
            false
        }
    };
    if changed {
        refresh_tray_menu(&app);
    }

    track
}

#[tauri::command]
async fn get_sessions(app: AppHandle, state: State<'_, AppState>) -> Result<Vec<SessionInfo>, String> {
    let sessions = tauri::async_runtime::spawn_blocking(media::get_sessions)
        .await
        .map_err(|e| format!("Task join error: {e}"))??;

    let changed = {
        let mut last = state.last_sessions.lock().unwrap();
        if *last != sessions {
            *last = sessions.clone();
            true
        } else {
            false
        }
    };
    if changed {
        refresh_tray_menu(&app);
    }

    Ok(sessions)
}

#[tauri::command]
fn set_source_mode(
    app: AppHandle,
    state: State<'_, AppState>,
    mode: SourceMode,
) -> Result<(), String> {
    let mut guard = state
        .source_mode
        .lock()
        .map_err(|_| "State lock poisoned".to_string())?;
    *guard = mode.clone();
    drop(guard);

    let _ = app.emit("source-mode-changed", mode);
    refresh_tray_menu(&app);
    Ok(())
}

#[tauri::command]
async fn toggle_play(state: State<'_, AppState>) -> Result<bool, String> {
    let mode = current_source_mode(&state);
    tauri::async_runtime::spawn_blocking(move || media::send_control(&mode, ControlAction::TogglePlay))
        .await
        .map_err(|e| format!("Task join error: {e}"))?
}

#[tauri::command]
async fn next_track(state: State<'_, AppState>) -> Result<bool, String> {
    let mode = current_source_mode(&state);
    tauri::async_runtime::spawn_blocking(move || media::send_control(&mode, ControlAction::NextTrack))
        .await
        .map_err(|e| format!("Task join error: {e}"))?
}

#[tauri::command]
async fn prev_track(state: State<'_, AppState>) -> Result<bool, String> {
    let mode = current_source_mode(&state);
    tauri::async_runtime::spawn_blocking(move || media::send_control(&mode, ControlAction::PrevTrack))
        .await
        .map_err(|e| format!("Task join error: {e}"))?
}

#[tauri::command]
async fn seek_to(state: State<'_, AppState>, position_ms: u64) -> Result<bool, String> {
    let mode = current_source_mode(&state);
    tauri::async_runtime::spawn_blocking(move || {
        media::send_control(&mode, ControlAction::SeekTo(position_ms))
    })
    .await
    .map_err(|e| format!("Task join error: {e}"))?
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .manage(AppState::default())
        .setup(|app| {
            setup_tray(app.handle())?;
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            get_track,
            get_sessions,
            set_source_mode,
            toggle_play,
            next_track,
            prev_track,
            seek_to,
        ])
        .run(tauri::generate_context!())
        .expect("error while running nowbar application");
}
