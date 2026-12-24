/// Returns a clean, human-readable label from a platform app identifier.
#[cfg_attr(not(target_os = "windows"), allow(dead_code))]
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
        // Strip `.exe` or UWP package suffix for a cleaner fallback label.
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
pub fn is_dedicated_music_player(raw_id: &str) -> bool {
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
pub fn is_browser(raw_id: &str) -> bool {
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
