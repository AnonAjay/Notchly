import { useCallback, useEffect, useRef, useState } from "react";
import type { TrackInfo } from "../types/media";

const INTERPOLATION_INTERVAL_MS = 200;
const SEEK_LOCK_DURATION_MS = 1200;

interface ProgressAnchor {
  basePosMs: number;
  fetchedAt: number;
  durationMs: number;
  isPlaying: boolean;
  trackKey: string;
}

function clampPosition(ms: number, durationMs: number): number {
  const nonNegative = Math.max(ms, 0);
  return durationMs > 0 ? Math.min(nonNegative, durationMs) : nonNegative;
}

function makeTrackKey(track: TrackInfo): string {
  return `${track.source_id}::${track.title}::${track.artist}`;
}

/**
 * Tracks playback position with drift-free local interpolation between OS polls.
 */
export function usePlaybackProgress() {
  const [positionMs, setPositionMs] = useState<number>(0);

  const anchorRef = useRef<ProgressAnchor>({
    basePosMs: 0,
    fetchedAt: performance.now(),
    durationMs: 0,
    isPlaying: false,
    trackKey: "",
  });

  // Ignore stale polls briefly after an optimistic seek so the bar doesn't snap back.
  const seekLockUntilRef = useRef<number>(0);

  useEffect(() => {
    const timer = window.setInterval(() => {
      const anchor = anchorRef.current;
      if (!anchor.isPlaying) return;

      const elapsed = performance.now() - anchor.fetchedAt;
      const interpolated = clampPosition(anchor.basePosMs + elapsed, anchor.durationMs);
      setPositionMs(Math.round(interpolated));
    }, INTERPOLATION_INTERVAL_MS);

    return () => window.clearInterval(timer);
  }, []);

  const syncFromTrack = useCallback((track: TrackInfo | null) => {
    const now = performance.now();

    if (!track) {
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

    const trackKey = makeTrackKey(track);
    const sameTrack = trackKey === anchorRef.current.trackKey;

    if (sameTrack && now < seekLockUntilRef.current) {
      anchorRef.current.durationMs = track.duration_ms;
      anchorRef.current.isPlaying = track.is_playing;
      return;
    }

    const clamped = clampPosition(track.position_ms, track.duration_ms);
    anchorRef.current = {
      basePosMs: clamped,
      fetchedAt: now,
      durationMs: track.duration_ms,
      isPlaying: track.is_playing,
      trackKey,
    };
    setPositionMs(clamped);
  }, []);

  const setPlayingOptimistic = useCallback((isPlaying: boolean, durationMs: number) => {
    const now = performance.now();
    const anchor = anchorRef.current;
    const currentPos = anchor.isPlaying
      ? anchor.basePosMs + (now - anchor.fetchedAt)
      : anchor.basePosMs;

    anchorRef.current = {
      ...anchor,
      basePosMs: clampPosition(currentPos, durationMs),
      fetchedAt: now,
      isPlaying,
    };
  }, []);

  const lockSeek = useCallback((targetMs: number): number => {
    const clamped = Math.round(clampPosition(targetMs, anchorRef.current.durationMs));
    seekLockUntilRef.current = performance.now() + SEEK_LOCK_DURATION_MS;
    anchorRef.current = {
      ...anchorRef.current,
      basePosMs: clamped,
      fetchedAt: performance.now(),
    };
    setPositionMs(clamped);
    return clamped;
  }, []);

  const clearSeekLock = useCallback(() => {
    seekLockUntilRef.current = 0;
  }, []);

  return {
    positionMs,
    syncFromTrack,
    setPlayingOptimistic,
    lockSeek,
    clearSeekLock,
  };
}
