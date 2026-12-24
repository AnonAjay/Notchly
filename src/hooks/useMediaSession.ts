import { useCallback, useEffect, useRef, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import type { SessionInfo, SourceMode, TrackInfo } from "../types/media";

const POLL_INTERVAL_MS = 1000;
const INTERPOLATION_INTERVAL_MS = 200;

function isTauriRuntime(): boolean {
  return (
    typeof window !== "undefined" &&
    ("__TAURI_INTERNALS__" in window || "__TAURI__" in window)
  );
}

interface MediaSessionState {
  track: TrackInfo | null;
  positionMs: number;
  sessions: SessionInfo[];
  sourceMode: SourceMode;
  error: string | null;
  togglePlay: () => Promise<void>;
  nextTrack: () => Promise<void>;
  prevTrack: () => Promise<void>;
  seekTo: (positionMs: number) => Promise<void>;
  setSourceMode: (mode: SourceMode) => Promise<void>;
}

export function useMediaSession(): MediaSessionState {
  const [track, setTrack] = useState<TrackInfo | null>(null);
  const [positionMs, setPositionMs] = useState<number>(0);
  const [sessions, setSessions] = useState<SessionInfo[]>([]);
  const [sourceMode, setSourceModeState] = useState<SourceMode>({ mode: "auto" });
  const [error, setError] = useState<string | null>(null);

  // Anchor timestamp for smooth drift-free local progress interpolation.
  const anchorRef = useRef<{
    basePosMs: number;
    fetchedAt: number;
    durationMs: number;
    isPlaying: boolean;
    trackKey: string;
  }>({
    basePosMs: 0,
    fetchedAt: performance.now(),
    durationMs: 0,
    isPlaying: false,
    trackKey: "",
  });

  // Ignore stale polls briefly after an optimistic seek so the bar doesn't snap back.
  const seekLockUntilRef = useRef<number>(0);

  const poll = useCallback(async () => {
    if (!isTauriRuntime()) return;

    try {
      const next = await invoke<TrackInfo | null>("get_track");
      const now = performance.now();

      setError(null);
      setTrack(next);

      if (!next) {
        anchorRef.current = {
          basePosMs: 0,
          fetchedAt: now,
          durationMs: 0,
          isPlaying: false,
          trackKey: "",
        };
        setPositionMs(0);
        return;
      }

      const trackKey = `${next.source_id}::${next.title}::${next.artist}`;
      const sameTrack = trackKey === anchorRef.current.trackKey;

      if (sameTrack && now < seekLockUntilRef.current) {
        anchorRef.current.durationMs = next.duration_ms;
        anchorRef.current.isPlaying = next.is_playing;
        return;
      }

      const clampedPos =
        next.duration_ms > 0
          ? Math.min(Math.max(next.position_ms, 0), next.duration_ms)
          : Math.max(next.position_ms, 0);

      anchorRef.current = {
        basePosMs: clampedPos,
        fetchedAt: now,
        durationMs: next.duration_ms,
        isPlaying: next.is_playing,
        trackKey,
      };
      setPositionMs(clampedPos);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  }, []);

  const refreshSessions = useCallback(async () => {
    if (!isTauriRuntime()) return;
    try {
      const list = await invoke<SessionInfo[]>("get_sessions");
      setSessions(list);
    } catch {
      // Non-fatal; track polling surfaces primary errors.
    }
  }, []);

  // Poll OS media session every 1000ms.
  useEffect(() => {
    void poll();
    void refreshSessions();

    const pollTimer = window.setInterval(() => {
      void poll();
    }, POLL_INTERVAL_MS);

    return () => {
      window.clearInterval(pollTimer);
    };
  }, [poll, refreshSessions]);

  // Smoothly interpolate playback position every 200ms while playing.
  useEffect(() => {
    const tickTimer = window.setInterval(() => {
      const anchor = anchorRef.current;
      if (!anchor.isPlaying) return;

      const elapsed = performance.now() - anchor.fetchedAt;
      let interpolated = anchor.basePosMs + elapsed;
      if (anchor.durationMs > 0) {
        interpolated = Math.min(interpolated, anchor.durationMs);
      }
      setPositionMs(Math.max(0, Math.round(interpolated)));
    }, INTERPOLATION_INTERVAL_MS);

    return () => {
      window.clearInterval(tickTimer);
    };
  }, []);

  // Stay in sync when the user changes Source Mode from the system tray menu.
  useEffect(() => {
    if (!isTauriRuntime()) return;

    let unlisten: (() => void) | undefined;
    void listen<SourceMode>("source-mode-changed", (event) => {
      setSourceModeState(event.payload);
      void poll();
    }).then((fn) => {
      unlisten = fn;
    });

    return () => {
      if (unlisten) unlisten();
    };
  }, [poll]);

  const togglePlay = useCallback(async () => {
    if (!isTauriRuntime()) return;
    const now = performance.now();

    // Optimistic state flip for instant visual feedback.
    setTrack((prev) => {
      if (!prev) return prev;
      const nextPlaying = !prev.is_playing;
      const currentPos = anchorRef.current.isPlaying
        ? anchorRef.current.basePosMs + (now - anchorRef.current.fetchedAt)
        : anchorRef.current.basePosMs;
      anchorRef.current = {
        ...anchorRef.current,
        basePosMs:
          prev.duration_ms > 0
            ? Math.min(Math.max(currentPos, 0), prev.duration_ms)
            : Math.max(currentPos, 0),
        fetchedAt: now,
        isPlaying: nextPlaying,
      };
      return { ...prev, is_playing: nextPlaying };
    });

    try {
      await invoke<boolean>("toggle_play");
      window.setTimeout(() => void poll(), 180);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      void poll();
    }
  }, [poll]);

  const nextTrack = useCallback(async () => {
    if (!isTauriRuntime()) return;
    try {
      await invoke<boolean>("next_track");
      window.setTimeout(() => void poll(), 240);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  }, [poll]);

  const prevTrack = useCallback(async () => {
    if (!isTauriRuntime()) return;
    try {
      await invoke<boolean>("prev_track");
      window.setTimeout(() => void poll(), 240);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  }, [poll]);

  const seekTo = useCallback(
    async (targetMs: number) => {
      if (!isTauriRuntime()) return;
      const clamped = Math.max(
        0,
        anchorRef.current.durationMs > 0
          ? Math.min(Math.round(targetMs), anchorRef.current.durationMs)
          : Math.round(targetMs)
      );

      // Lock out stale polls briefly so the scrubber feels crisp.
      const now = performance.now();
      seekLockUntilRef.current = now + 1200;
      anchorRef.current = {
        ...anchorRef.current,
        basePosMs: clamped,
        fetchedAt: now,
      };
      setPositionMs(clamped);

      try {
        await invoke<boolean>("seek_to", { positionMs: clamped });
      } catch (err) {
        setError(err instanceof Error ? err.message : String(err));
        seekLockUntilRef.current = 0;
        void poll();
      }
    },
    [poll]
  );

  const setSourceMode = useCallback(
    async (mode: SourceMode) => {
      if (!isTauriRuntime()) return;
      try {
        await invoke("set_source_mode", { mode });
        setSourceModeState(mode);
        await poll();
      } catch (err) {
        setError(err instanceof Error ? err.message : String(err));
      }
    },
    [poll]
  );

  return {
    track,
    positionMs,
    sessions,
    sourceMode,
    error,
    togglePlay,
    nextTrack,
    prevTrack,
    seekTo,
    setSourceMode,
  };
}
