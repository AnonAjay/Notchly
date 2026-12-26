import { invoke } from "@tauri-apps/api/core";
import { listen, type UnlistenFn } from "@tauri-apps/api/event";
import { getCurrentWindow } from "@tauri-apps/api/window";
import type {
  AudioBands,
  Hitbox,
  SessionInfo,
  SourceMode,
  TrackInfo,
} from "../types/media";
import type { NowbarSettings } from "../types/settings";
import { isTauriRuntime } from "../utils/isTauri";

/**
 * Typed wrapper around all Tauri IPC commands and events for media control.
 * Centralizes backend communication so hooks/components stay transport-agnostic.
 */
export const mediaApi = {
  async getTrack(): Promise<TrackInfo | null> {
    if (!isTauriRuntime()) return null;
    return invoke<TrackInfo | null>("get_track");
  },

  async getSessions(): Promise<SessionInfo[]> {
    if (!isTauriRuntime()) return [];
    return invoke<SessionInfo[]>("get_sessions");
  },

  async setSourceMode(mode: SourceMode): Promise<void> {
    if (!isTauriRuntime()) return;
    await invoke("set_source_mode", { mode });
  },

  async togglePlay(): Promise<boolean> {
    if (!isTauriRuntime()) return false;
    return invoke<boolean>("toggle_play");
  },

  async nextTrack(): Promise<boolean> {
    if (!isTauriRuntime()) return false;
    return invoke<boolean>("next_track");
  },

  async prevTrack(): Promise<boolean> {
    if (!isTauriRuntime()) return false;
    return invoke<boolean>("prev_track");
  },

  async seekTo(positionMs: number): Promise<boolean> {
    if (!isTauriRuntime()) return false;
    return invoke<boolean>("seek_to", { positionMs });
  },

  async setHitbox(hitbox: Hitbox): Promise<void> {
    if (!isTauriRuntime()) return;
    await invoke("set_hitbox", { hitbox });
  },

  async getAlwaysOnTop(): Promise<boolean> {
    if (!isTauriRuntime()) return true;
    return invoke<boolean>("get_always_on_top");
  },

  async toggleAlwaysOnTop(): Promise<boolean> {
    if (!isTauriRuntime()) return true;
    return invoke<boolean>("toggle_always_on_top");
  },

  async openMediaApp(sourceId: string): Promise<boolean> {
    if (!isTauriRuntime()) return false;
    return invoke<boolean>("open_media_app", { sourceId });
  },

  async toggleShuffle(): Promise<boolean> {
    if (!isTauriRuntime()) return false;
    return invoke<boolean>("toggle_shuffle");
  },

  async cycleRepeat(): Promise<boolean> {
    if (!isTauriRuntime()) return false;
    return invoke<boolean>("cycle_repeat");
  },

  async setVolume(volume: number): Promise<boolean> {
    if (!isTauriRuntime()) return false;
    return invoke<boolean>("set_volume", { volume });
  },

  async toggleMute(): Promise<boolean> {
    if (!isTauriRuntime()) return false;
    return invoke<boolean>("toggle_mute");
  },

  async openSettingsWindow(): Promise<void> {
    if (!isTauriRuntime()) return;
    await invoke("open_settings_window");
  },

  async emitSettingsChanged(settings: NowbarSettings): Promise<void> {
    if (!isTauriRuntime()) return;
    await invoke("emit_settings_changed", { settings });
  },

  async closeCurrentWindow(): Promise<void> {
    if (!isTauriRuntime()) return;
    await getCurrentWindow().close();
  },

  onSettingsChanged(
    handler: (settings: NowbarSettings) => void
  ): Promise<UnlistenFn | undefined> {
    if (!isTauriRuntime()) return Promise.resolve(undefined);
    return listen<NowbarSettings>("settings-changed", (event) => {
      handler(event.payload);
    });
  },

  onSourceModeChanged(
    handler: (mode: SourceMode) => void
  ): Promise<UnlistenFn | undefined> {
    if (!isTauriRuntime()) return Promise.resolve(undefined);
    return listen<SourceMode>("source-mode-changed", (event) => {
      handler(event.payload);
    });
  },

  onAlwaysOnTopChanged(
    handler: (pinned: boolean) => void
  ): Promise<UnlistenFn | undefined> {
    if (!isTauriRuntime()) return Promise.resolve(undefined);
    return listen<boolean>("always-on-top-changed", (event) => {
      handler(event.payload);
    });
  },

  onAudioBands(
    handler: (bands: AudioBands) => void
  ): Promise<UnlistenFn | undefined> {
    if (!isTauriRuntime()) return Promise.resolve(undefined);
    return listen<AudioBands>("audio-bands", (event) => {
      handler(event.payload);
    });
  },

  onNotchHover(
    handler: (inside: boolean) => void
  ): Promise<UnlistenFn | undefined> {
    if (!isTauriRuntime()) return Promise.resolve(undefined);
    return listen<boolean>("notch-hover", (event) => {
      handler(event.payload);
    });
  },
};
