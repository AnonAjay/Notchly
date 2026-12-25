import type { SessionInfo, TrackInfo } from "../types/media";

export type BrandKind =
  | "spotify"
  | "youtube"
  | "apple-music"
  | "vlc"
  | "tidal"
  | "deezer"
  | "soundcloud"
  | "chrome"
  | "edge"
  | "firefox"
  | "brave"
  | "safari"
  | "generic";

export interface AppBrand {
  kind: BrandKind;
  color: string;
  glow: string;
  label: string;
}

const BRAND_MAP: Record<BrandKind, Omit<AppBrand, "kind">> = {
  spotify: {
    color: "#1DB954",
    glow: "rgba(29, 185, 84, 0.55)",
    label: "Spotify",
  },
  youtube: {
    color: "#FF0033",
    glow: "rgba(255, 0, 51, 0.55)",
    label: "YouTube",
  },
  "apple-music": {
    color: "#FA2D48",
    glow: "rgba(250, 45, 72, 0.55)",
    label: "Apple Music",
  },
  vlc: {
    color: "#FF8800",
    glow: "rgba(255, 136, 0, 0.55)",
    label: "VLC",
  },
  tidal: {
    color: "#E2E8F0",
    glow: "rgba(226, 232, 240, 0.5)",
    label: "TIDAL",
  },
  deezer: {
    color: "#A238FF",
    glow: "rgba(162, 56, 255, 0.55)",
    label: "Deezer",
  },
  soundcloud: {
    color: "#FF5500",
    glow: "rgba(255, 85, 0, 0.55)",
    label: "SoundCloud",
  },
  chrome: {
    color: "#4285F4",
    glow: "rgba(66, 133, 244, 0.5)",
    label: "Chrome",
  },
  edge: {
    color: "#00A4EF",
    glow: "rgba(0, 164, 239, 0.5)",
    label: "Edge",
  },
  firefox: {
    color: "#FF7139",
    glow: "rgba(255, 113, 57, 0.5)",
    label: "Firefox",
  },
  brave: {
    color: "#FB542B",
    glow: "rgba(251, 84, 43, 0.5)",
    label: "Brave",
  },
  safari: {
    color: "#38BDF8",
    glow: "rgba(56, 189, 248, 0.5)",
    label: "Safari",
  },
  generic: {
    color: "#A5B4FC",
    glow: "rgba(165, 180, 252, 0.45)",
    label: "Media",
  },
};

function isBrowserId(lower: string): boolean {
  return (
    lower.includes("chrome") ||
    lower.includes("edge") ||
    lower.includes("firefox") ||
    lower.includes("brave") ||
    lower.includes("opera") ||
    lower.includes("vivaldi") ||
    lower.includes("arc") ||
    lower.includes("safari") ||
    lower.includes("zen")
  );
}

/**
 * Resolves brand identity (icon key + wing color) for an OS media session.
 * Performs best-effort YouTube detection when metadata is supplied from a browser.
 */
export function resolveAppBrand(
  sourceId: string,
  sourceName?: string,
  activeTrack?: TrackInfo | null
): AppBrand {
  const lower = `${sourceId} ${sourceName ?? ""}`.toLowerCase();

  // Best-effort web player detection for active browser sessions.
  if (isBrowserId(lower) && activeTrack && activeTrack.source_id === sourceId) {
    const meta = `${activeTrack.title} ${activeTrack.artist} ${activeTrack.album}`.toLowerCase();
    if (meta.includes("youtube")) {
      return { kind: "youtube", ...BRAND_MAP.youtube };
    }
    if (meta.includes("spotify")) {
      return { kind: "spotify", ...BRAND_MAP.spotify };
    }
    if (meta.includes("soundcloud")) {
      return { kind: "soundcloud", ...BRAND_MAP.soundcloud };
    }
  }

  let kind: BrandKind = "generic";
  if (lower.includes("spotify")) kind = "spotify";
  else if (lower.includes("youtube")) kind = "youtube";
  else if (lower.includes("applemusic") || lower.includes("apple music") || lower === "music" || lower.includes("itunes")) kind = "apple-music";
  else if (lower.includes("vlc")) kind = "vlc";
  else if (lower.includes("tidal")) kind = "tidal";
  else if (lower.includes("deezer")) kind = "deezer";
  else if (lower.includes("soundcloud")) kind = "soundcloud";
  else if (lower.includes("msedge") || lower.includes("edge")) kind = "edge";
  else if (lower.includes("chrome")) kind = "chrome";
  else if (lower.includes("firefox")) kind = "firefox";
  else if (lower.includes("brave")) kind = "brave";
  else if (lower.includes("safari")) kind = "safari";

  return { kind, ...BRAND_MAP[kind] };
}

/**
 * Orders active sessions so the active/playing source stays visible, then caps
 * rendered icons at `maxVisible` (3 by default) with an overflow count.
 */
export function capSessions(
  sessions: SessionInfo[],
  activeSourceId: string | null,
  maxVisible = 3
): { visible: SessionInfo[]; overflowCount: number } {
  const sorted = [...sessions].sort((a, b) => {
    const aActive = a.id === activeSourceId ? 1 : 0;
    const bActive = b.id === activeSourceId ? 1 : 0;
    if (aActive !== bActive) return bActive - aActive;
    if (a.is_playing !== b.is_playing) return a.is_playing ? -1 : 1;
    return 0;
  });

  if (sorted.length <= maxVisible) {
    return { visible: sorted, overflowCount: 0 };
  }

  return {
    visible: sorted.slice(0, maxVisible),
    overflowCount: sorted.length - maxVisible,
  };
}
