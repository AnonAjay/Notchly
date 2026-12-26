mod audio;
mod commands;
mod hit_test;
mod media;
mod state;
mod tray;
mod window;

use state::AppState;
use tauri::Manager;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let mut builder = tauri::Builder::default();

    // Register single-instance first so duplicate launches exit before creating
    // another tray icon, overlay window, or audio loopback thread.
    #[cfg(desktop)]
    {
        builder = builder.plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| {
            let always_on_top = app.state::<AppState>().always_on_top();
            if let Some(win) = app.get_webview_window("main") {
                let _ = win.show();
                window::enforce_overlay_state(&win, always_on_top);
                let _ = win.set_focus();
            }
            tray::refresh_menu(app);
        }));
    }

    builder
        .manage(AppState::default())
        .setup(|app| {
            window::setup(app.handle());
            tray::setup(app.handle())?;
            hit_test::start(app.handle().clone());
            audio::start_emitter(app.handle().clone());
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            commands::get_track,
            commands::get_sessions,
            commands::set_source_mode,
            commands::toggle_play,
            commands::next_track,
            commands::prev_track,
            commands::seek_to,
            commands::set_hitbox,
            commands::get_always_on_top,
            commands::toggle_always_on_top,
            commands::open_media_app,
            commands::toggle_shuffle,
            commands::cycle_repeat,
            commands::set_volume,
            commands::toggle_mute,
            commands::open_settings_window,
            commands::emit_settings_changed,
        ])
        .run(tauri::generate_context!())
        .expect("error while running Notchly application");
}
