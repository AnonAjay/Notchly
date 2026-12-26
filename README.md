# Notchly

A sleek, frameless, always-on-top desktop media overlay for **Windows** and **macOS**.

`Notchly` reads playback metadata and dispatches transport controls directly through OS-level media APIs—no Web APIs, no OAuth, and no API keys required.

## Features

- **Universal OS Media Control**
  - **Windows**: Uses WinRT `GlobalSystemMediaTransportControlsSessionManager` (SMTC) to control Spotify, Apple Music, browsers (YouTube, etc.), VLC, and any other SMTC-compatible app. Prioritizes actively playing sessions and dedicated music players over browsers in `Auto` mode.
  - **macOS**: Zero-dependency `osascript` backend for **Spotify** and **Apple Music** out of the box, structured cleanly with a `try_nowplaying_cli_fallback()` extension point for MediaRemote / `nowplaying-cli` browser support.
- **Expandable Top-Edge Notch & Reactive Wings**:
  - Anchored flush at `0px` from the top border, spanning `min(80% of screen width, screen width - 320px)` so `- □ ×` and macOS traffic lights are never overlapped.
  - Stays click-through everywhere except the active notch or expanded drawer via a dynamic Rust cursor hit-test loop.
  - Shows up to **3 active app icons** (with a `+N` overflow badge when more are active; click any icon to lock/switch source).
  - Sleek straight side lines colored by the active app expand and contract horizontally with real **WASAPI loopback** bass energy on Windows (smooth rhythmic fallback on macOS), retracting smoothly while paused or expanded.
  - Hovering the center notch opens the flush frosted-glass drawer with album art, marquee metadata, hover-reveal controls, and interactive seek bar.
- **System Tray Controls**: Show/Hide bar, Pin on Top toggle, dynamic `Source Mode` submenu (`Auto` or lock to any detected active app), and Quit.
- **Ready for Dynamic Glow**: Ambient CSS radial glow behind the card driven by `--glow-primary` and `--glow-secondary` CSS custom properties.

## Development

### Prerequisites

- [Node.js](https://nodejs.org/) 20+
- [Rust](https://www.rust-lang.org/tools/install) (stable)
- Platform prerequisites for [Tauri v2](https://v2.tauri.app/start/prerequisites/) (WebView2 / MSVC Build Tools on Windows, Xcode Command Line Tools on macOS)

### Commands

```bash
# Install frontend dependencies
npm install

# Run the desktop app in dev mode
npm run tauri dev

# Type-check and build the frontend only
npm run build

# Build a release installer for the current platform
npm run tauri build
```

## Installing Unsigned Builds

Release artifacts are published automatically when a `v*` git tag is pushed (via `.github/workflows/release.yml`). Because open-source builds are not code-signed yet, your OS will show a first-run warning:

### Windows (SmartScreen)

1. Run the downloaded `.exe` (NSIS) or `.msi` installer.
2. When **Windows protected your PC** appears, click **More info**.
3. Click **Run anyway**.

### macOS (Gatekeeper)

1. Open the downloaded `.dmg` (`aarch64` for Apple Silicon, `x64` for Intel) and drag **Notchly.app** to `/Applications`.
2. Remove the quarantine attribute in Terminal:

```bash
xattr -cr /Applications/Notchly.app
```

3. Launch **Notchly**. On first control of Spotify or Apple Music, macOS will ask for Automation permission—click **OK**.

## Project Structure

```text
├── .github/workflows/release.yml   # Windows + macOS (arm64/x64) release pipeline
├── src/
│   ├── components/
│   │   ├── AlbumArtwork.tsx        # Thumbnail with graceful disc/note fallbacks
│   │   ├── AmbientGlow.tsx         # Blurred CSS radial glow behind the card
│   │   ├── EqualizerBars.tsx       # Resting live waveform / paused label
│   │   ├── MarqueeText.tsx         # Overflow-aware horizontal text marquee
│   │   ├── MediaCard.tsx           # Composition shell for the floating bar
│   │   ├── PlaybackControls.tsx    # Hover-reveal prev / play-pause / next buttons
│   │   ├── ProgressBar.tsx         # Interactive seek bar & hover timestamp
│   │   └── TrackInfoDisplay.tsx    # Title + artist marquee / idle prompt
│   ├── hooks/
│   │   ├── useMediaSession.ts      # OS polling, tray sync & control actions
│   │   └── usePlaybackProgress.ts  # 200ms anchor-based progress interpolation
│   ├── services/
│   │   └── mediaApi.ts             # Typed Tauri IPC command/event wrappers
│   ├── types/media.ts              # Shared TrackInfo, SessionInfo, SourceMode types
│   ├── utils/
│   │   ├── formatTime.ts           # M:SS timestamp formatter
│   │   └── isTauri.ts              # Runtime WebView detection guard
│   └── App.tsx
└── src-tauri/
    ├── capabilities/default.json   # Tauri v2 window dragging & tray permissions
    ├── tauri.conf.json             # Frameless transparent always-on-top config
    └── src/
        ├── lib.rs                  # App bootstrap wiring state, tray, and commands
        ├── main.rs                 # Binary entry point
        ├── state.rs                # Shared thread-safe AppState helpers
        ├── commands.rs             # #[tauri::command] IPC handlers
        ├── tray.rs                 # System tray icon, menu builder & events
        ├── window.rs               # Fixed top-center positioning & always-on-top lock
        └── media/
            ├── mod.rs              # Platform dispatch & public re-exports
            ├── types.rs            # TrackInfo, SessionInfo, SourceMode, ControlAction
            ├── app_names.rs        # Friendly app labels & player/browser classifiers
            ├── windows.rs          # WinRT SMTC backend
            ├── macos.rs            # osascript AppleScript backend
            └── stub.rs             # Fallback stub for unsupported platforms
```
