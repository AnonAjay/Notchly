import { useCallback, useEffect, useState } from "react";
import { mediaApi } from "../services/mediaApi";
import type { SessionInfo, SourceMode, TrackInfo } from "../types/media";
import { isTauriRuntime } from "../utils/isTauri";
import { usePlaybackProgress } from "./usePlaybackProgress";

const POLL_INTERVAL_MS = 1000;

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

/**
 * Coordinates OS media polling, smooth progress interpolation, tray sync,
 * and optimistic transport controls.
 */
export function useMediaSession(): MediaSessionState {
  const [track, setTrack] = useState<TrackInfo | null>(null);
  const [sessions, setSessions] = useState<SessionInfo[]>([]);
  const [sourceMode, setSourceModeState] = useState<SourceMode>({ mode: "auto" });
  const [error, setError] = useState<string | null>(null);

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
      setTrack(next);
      if (sessionList) setSessions(sessionList);
      syncFromTrack(next);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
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
    error,
    togglePlay,
    nextTrack,
    prevTrack,
    seekTo,
    setSourceMode,
  };
}
