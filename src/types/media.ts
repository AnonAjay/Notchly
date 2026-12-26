export type RepeatMode = "off" | "all" | "one";

export interface TrackInfo {
  source_app: string;
  source_id: string;
  title: string;
  artist: string;
  album: string;
  artwork_url_or_base64: string | null;
  duration_ms: number;
  position_ms: number;
  is_playing: boolean;
  shuffle_active: boolean | null;
  repeat_mode: RepeatMode;
  can_shuffle: boolean;
  can_repeat: boolean;
  volume: number | null;
  is_muted: boolean | null;
}

export interface SessionInfo {
  id: string;
  name: string;
  is_playing: boolean;
}

export type SourceMode =
  | { mode: "auto" }
  | { mode: "locked"; value: string };

export interface Hitbox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface AudioBands {
  bass: number;
  mid: number;
  high: number;
  level: number;
}
