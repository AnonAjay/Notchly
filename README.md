# nowbar

A sleek, frameless, always-on-top desktop media overlay for **Windows** and **macOS**.

`nowbar` reads playback metadata and dispatches transport controls directly through OS-level media APIs—no Web APIs, no OAuth, and no API keys required.

## Features

- **Universal OS Media Control**
  - **Windows**: Uses WinRT `GlobalSystemMediaTransportControlsSessionManager` (SMTC) to control Spotify, Apple Music, browsers (YouTube, etc.), VLC, and any other SMTC-compatible app. Prioritizes actively playing sessions and dedicated music players over browsers in `Auto` mode.
  - **macOS**: Zero-dependency `osascript` backend for **Spotify** and **Apple Music** out of the box, structured cleanly with a `try_nowplaying_cli_fallback()` extension point for MediaRemote / `nowplaying-cli` browser support.
- **Minimal Frosted-Glass UI**: Transparent, always-on-top, draggable card with album art, source badge, smart marquee scrolling, hover-reveal controls, interactive seek bar, and smooth 200ms progress interpolation.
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

1. Open the downloaded `.dmg` (`aarch64` for Apple Silicon, `x64` for Intel) and drag **nowbar.app** to `/Applications`.
2. Remove the quarantine attribute in Terminal:

```bash
xattr -cr /Applications/nowbar.app
```

3. Launch **nowbar**. On first control of Spotify or Apple Music, macOS will ask for Automation permission—click **OK**.

## Project Structure

```text
├── .github/workflows/release.yml   # Windows + macOS (arm64/x64) release pipeline
├── src/
│   ├── components/
│   │   ├── MarqueeText.tsx         # Overflow-aware horizontal text marquee
│   │   └── MediaCard.tsx           # Frosted-glass overlay, controls & seek bar
│   ├── hooks/
│   │   └── useMediaSession.ts      # 1000ms OS polling + 200ms interpolation hook
│   ├── types/media.ts
│   └── App.tsx
└── src-tauri/
    ├── capabilities/default.json   # Tauri v2 window dragging & tray permissions
    ├── tauri.conf.json             # Frameless transparent always-on-top config
    └── src/
        ├── lib.rs                  # Tauri commands & system tray menu
        ├── main.rs
        └── media.rs                # Cross-platform OS media backend
```
