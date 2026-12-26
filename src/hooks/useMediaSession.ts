import { useCallback, useEffect, useRef, useState } from "react";
import { mediaApi } from "../services/mediaApi";
import type { RepeatMode, SessionInfo, SourceMode, TrackInfo } from "../types/media";
import { isTauriRuntime } from "../utils/isTauri";
import { usePlaybackProgress } from "./usePlaybackProgress";

const POLL_INTERVAL_MS = 1000;

interface MediaSessionState {
  track: TrackInfo | null;
  positionMs: number;
  sessions: SessionInfo[];
  sourceMode: SourceMode;
  isLoading: boolean;
  error: string | null;
  togglePlay: () => Promise<void>;
  nextTrack: () => Promise<void>;
  prevTrack: () => Promise<void>;
  seekTo: (positionMs: number) => Promise<void>;
  toggleShuffle: () => Promise<void>;
  cycleRepeat: () => Promise<void>;
  setVolume: (volume: number) => Promise<void>;
  toggleMute: () => Promise<void>;
  setSourceMode: (mode: SourceMode) => Promise<void>;
}

/**
 * Coordinates OS media polling, smooth progress interpolation, tray sync,
 * and optimistic transport controls.
 */
export function useMediaSession(): MediaSessionState {
  const [track, setTrack] = useState<TrackInfo | null>(null);
  const [sessions, setSessions] = useState<SessionInfo[]>([]);
  const [sourceMode, setSourceModeState] = useState<SourceMode>({ mode: "auto" });
  const [isLoading, setIsLoading] = useState<boolean>(isTauriRuntime());
  const [error, setError] = useState<string | null>(null);
  const volumeLockUntilRef = useRef<number>(0);

  const {
    positionMs,
    syncFromTrack,
    setPlayingOptimistic,
    lockSeek,
    clearSeekLock,
  } = usePlaybackProgress();

  const poll = useCallback(async () => {
    if (!isTauriRuntime()) return;
    try {
      const [next, sessionList] = await Promise.all([
        mediaApi.getTrack(),
        mediaApi.getSessions().catch(() => null),
      ]);
      setError(null);
      setTrack((prev) => {
        if (next && prev && performance.now() < volumeLockUntilRef.current) {
          return {
            ...next,
            volume: prev.volume,
            is_muted: prev.is_muted,
          };
        }
        return next;
      });
      if (sessionList) setSessions(sessionList);
      syncFromTrack(next);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setIsLoading(false);
    }
  }, [syncFromTrack]);

  const refreshSessions = useCallback(async () => {
    if (!isTauriRuntime()) return;
    try {
      setSessions(await mediaApi.getSessions());
    } catch {
      // Non-fatal; track polling surfaces primary errors.
    }
  }, []);

  useEffect(() => {
    void poll();
    void refreshSessions();
    const timer = window.setInterval(() => void poll(), POLL_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [poll, refreshSessions]);

  useEffect(() => {
    let unlisten: (() => void) | undefined;
    void mediaApi
      .onSourceModeChanged((mode) => {
        setSourceModeState(mode);
        void poll();
      })
      .then((fn) => {
        unlisten = fn;
      });

    return () => {
      if (unlisten) unlisten();
    };
  }, [poll]);

  const togglePlay = useCallback(async () => {
    if (!isTauriRuntime()) return;

    setTrack((prev) => {
      if (!prev) return prev;
      const nextPlaying = !prev.is_playing;
      setPlayingOptimistic(nextPlaying, prev.duration_ms);
      return { ...prev, is_playing: nextPlaying };
    });

    try {
      await mediaApi.togglePlay();
      window.setTimeout(() => void poll(), 180);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      void poll();
    }
  }, [poll, setPlayingOptimistic]);

  const nextTrack = useCallback(async () => {
    if (!isTauriRuntime()) return;
    try {
      await mediaApi.nextTrack();
      window.setTimeout(() => void poll(), 240);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  }, [poll]);

  const prevTrack = useCallback(async () => {
    if (!isTauriRuntime()) return;
    try {
      await mediaApi.prevTrack();
      window.setTimeout(() => void poll(), 240);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  }, [poll]);

  const seekTo = useCallback(
    async (targetMs: number) => {
      if (!isTauriRuntime()) return;
      const clamped = lockSeek(targetMs);
      try {
        await mediaApi.seekTo(clamped);
      } catch (err) {
        setError(err instanceof Error ? err.message : String(err));
        clearSeekLock();
        void poll();
      }
    },
    [clearSeekLock, lockSeek, poll]
  );

  const toggleShuffle = useCallback(async () => {
    if (!isTauriRuntime()) return;
    setTrack((prev) =>
      prev
        ? { ...prev, shuffle_active: !(prev.shuffle_active ?? false) }
        : prev
    );
    try {
      await mediaApi.toggleShuffle();
      window.setTimeout(() => void poll(), 200);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      void poll();
    }
  }, [poll]);

  const cycleRepeat = useCallback(async () => {
    if (!isTauriRuntime()) return;
    setTrack((prev) => {
      if (!prev) return prev;
      const nextMode: RepeatMode =
        prev.repeat_mode === "off"
          ? "all"
          : prev.repeat_mode === "all"
            ? "one"
            : "off";
      return { ...prev, repeat_mode: nextMode };
    });
    try {
      await mediaApi.cycleRepeat();
      window.setTimeout(() => void poll(), 200);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      void poll();
    }
  }, [poll]);

  const setVolume = useCallback(async (volume: number) => {
    if (!isTauriRuntime()) return;
    const clamped = Math.min(Math.max(volume, 0), 1);
    volumeLockUntilRef.current = performance.now() + 900;
    setTrack((prev) =>
      prev
        ? { ...prev, volume: clamped, is_muted: clamped <= 0.001 ? true : false }
        : prev
    );
    try {
      await mediaApi.setVolume(clamped);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  }, []);

  const toggleMute = useCallback(async () => {
    if (!isTauriRuntime()) return;
    volumeLockUntilRef.current = performance.now() + 900;
    setTrack((prev) =>
      prev ? { ...prev, is_muted: !(prev.is_muted ?? false) } : prev
    );
    try {
      await mediaApi.toggleMute();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      void poll();
    }
  }, [poll]);

  const setSourceMode = useCallback(
    async (mode: SourceMode) => {
      if (!isTauriRuntime()) return;
      try {
        await mediaApi.setSourceMode(mode);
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
    isLoading,
    error,
    togglePlay,
    nextTrack,
    prevTrack,
    seekTo,
    toggleShuffle,
    cycleRepeat,
    setVolume,
    toggleMute,
    setSourceMode,
  };
}
