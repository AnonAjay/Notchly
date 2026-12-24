use crate::media::{SessionInfo, SourceMode};
use std::sync::Mutex;

/// Shared, thread-safe application state managed by Tauri.
pub struct AppState {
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

impl AppState {
    pub fn source_mode(&self) -> SourceMode {
        self.source_mode
            .lock()
            .map(|g| g.clone())
            .unwrap_or(SourceMode::Auto)
    }

    pub fn set_source_mode(&self, mode: SourceMode) -> Result<(), String> {
        let mut guard = self
            .source_mode
            .lock()
            .map_err(|_| "State lock poisoned".to_string())?;
        *guard = mode;
        Ok(())
    }

    pub fn always_on_top(&self) -> bool {
        self.always_on_top.lock().map(|g| *g).unwrap_or(true)
    }

    pub fn toggle_always_on_top(&self) -> bool {
        let mut guard = self.always_on_top.lock().unwrap();
        *guard = !*guard;
        *guard
    }

    pub fn sessions(&self) -> Vec<SessionInfo> {
        self.last_sessions
            .lock()
            .map(|g| g.clone())
            .unwrap_or_default()
    }

    /// Updates cached sessions and returns `true` if the list changed.
    pub fn update_sessions(&self, next: Vec<SessionInfo>) -> bool {
        let mut last = self.last_sessions.lock().unwrap();
        if *last != next {
            *last = next;
            true
        } else {
            false
        }
    }
}
