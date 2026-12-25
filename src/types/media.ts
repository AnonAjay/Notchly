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
