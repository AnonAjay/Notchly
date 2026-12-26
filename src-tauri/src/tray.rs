use crate::media::{SessionInfo, SourceMode};
use crate::state::AppState;
use crate::window;
use tauri::menu::{CheckMenuItem, Menu, MenuItem, PredefinedMenuItem, Submenu};
use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
use tauri::{AppHandle, Emitter, Manager};

const TRAY_ID: &str = "notchly-tray";
const MENU_TOGGLE_VISIBILITY: &str = "toggle-visibility";
const MENU_PIN_ON_TOP: &str = "pin-on-top";
const MENU_SOURCE_AUTO: &str = "source-auto";
const MENU_SOURCE_PREFIX: &str = "source-app:";
const MENU_SETTINGS: &str = "open-settings";
const MENU_QUIT: &str = "quit";

fn build_menu(
    app: &AppHandle,
    is_visible: bool,
    always_on_top: bool,
    source_mode: &SourceMode,
    sessions: &[SessionInfo],
) -> tauri::Result<Menu<tauri::Wry>> {
    let visibility_label = if is_visible { "Hide Bar" } else { "Show Bar" };
    let toggle_item =
        MenuItem::with_id(app, MENU_TOGGLE_VISIBILITY, visibility_label, true, None::<&str>)?;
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
    let settings_item =
        MenuItem::with_id(app, MENU_SETTINGS, "Settings…", true, None::<&str>)?;
    let quit_item = MenuItem::with_id(app, MENU_QUIT, "Quit Notchly", true, None::<&str>)?;

    Menu::with_items(
        app,
        &[
            &toggle_item,
            &pin_item,
            &separator_top,
            &source_submenu,
            &separator_bottom,
            &settings_item,
            &quit_item,
        ],
    )
}

/// Rebuilds the tray menu to reflect current visibility, pin state, source mode, and active apps.
pub fn refresh_menu(app: &AppHandle) {
    let Some(tray) = app.tray_by_id(TRAY_ID) else {
        return;
    };
    let state = app.state::<AppState>();
    let is_visible = app
        .get_webview_window("main")
        .and_then(|w| w.is_visible().ok())
        .unwrap_or(true);
    let always_on_top = state.always_on_top();
    let source_mode = state.source_mode();
    let sessions = state.sessions();

    if let Ok(menu) = build_menu(app, is_visible, always_on_top, &source_mode, &sessions) {
        let _ = tray.set_menu(Some(menu));
    }
}

fn toggle_window_visibility(app: &AppHandle) {
    if let Some(win) = app.get_webview_window("main") {
        let visible = win.is_visible().unwrap_or(true);
        if visible {
            let _ = win.hide();
        } else {
            let _ = win.show();
            let always_on_top = app.state::<AppState>().always_on_top();
            window::enforce_overlay_state(&win, always_on_top);
            let _ = win.set_focus();
        }
    }
    refresh_menu(app);
}

fn handle_menu_event(app: &AppHandle, id: &str) {
    match id {
        MENU_TOGGLE_VISIBILITY => toggle_window_visibility(app),
        MENU_PIN_ON_TOP => {
            let next = app.state::<AppState>().toggle_always_on_top();
            window::apply_to_main(app, next);
            let _ = app.emit("always-on-top-changed", next);
            refresh_menu(app);
        }
        MENU_SOURCE_AUTO => {
            let _ = app.state::<AppState>().set_source_mode(SourceMode::Auto);
            let _ = app.emit("source-mode-changed", SourceMode::Auto);
            refresh_menu(app);
        }
        MENU_SETTINGS => {
            let _ = window::open_settings(app);
        }
        MENU_QUIT => app.exit(0),
        other if other.starts_with(MENU_SOURCE_PREFIX) => {
            let app_id = other.trim_start_matches(MENU_SOURCE_PREFIX).to_string();
            let next_mode = SourceMode::Locked(app_id);
            let _ = app.state::<AppState>().set_source_mode(next_mode.clone());
            let _ = app.emit("source-mode-changed", next_mode);
            refresh_menu(app);
        }
        _ => {}
    }
}

/// Initializes the system tray icon, menu actions, and left-click visibility toggle.
pub fn setup(app: &AppHandle) -> tauri::Result<()> {
    let source_mode = app.state::<AppState>().source_mode();
    let menu = build_menu(app, true, true, &source_mode, &[])?;

    let mut builder = TrayIconBuilder::with_id(TRAY_ID)
        .menu(&menu)
        .tooltip("Notchly")
        .show_menu_on_left_click(false)
        .on_menu_event(|app, event| handle_menu_event(app, event.id().as_ref()))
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

    if let Ok(icon) = tauri::image::Image::from_bytes(include_bytes!("../icons/tray.png")) {
        builder = builder.icon(icon);
    } else if let Some(icon) = app.default_window_icon() {
        builder = builder.icon(icon.clone());
    }

    builder.build(app)?;
    Ok(())
}
