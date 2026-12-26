mod audio;
mod commands;
mod hit_test;
mod media;
mod state;
mod tray;
mod window;

use state::AppState;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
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
