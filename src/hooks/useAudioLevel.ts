import { useEffect, useRef, useState } from "react";
import { mediaApi } from "../services/mediaApi";

const REAL_SIGNAL_TIMEOUT_MS = 900;
const FALLBACK_TICK_MS = 60;

/**
 * Provides a smoothed normalized bass/amplitude level (`0.0..=1.0`).
 * Uses real WASAPI loopback events on Windows, and gracefully falls back to a
 * subtle rhythmic envelope on macOS / non-loopback environments while playing.
 */
export function useAudioLevel(isPlaying: boolean): number {
  const [level, setLevel] = useState(0);
  const lastRealEventRef = useRef<number>(0);

  // Subscribe to real OS loopback events emitted by the Rust backend.
  useEffect(() => {
    let unlisten: (() => void) | undefined;
    void mediaApi
      .onAudioLevel((raw) => {
        lastRealEventRef.current = performance.now();
        setLevel(Math.min(Math.max(raw, 0), 1));
      })
      .then((fn) => {
        unlisten = fn;
      });

    return () => {
      if (unlisten) unlisten();
    };
  }, []);

  // Fallback rhythmic envelope when no real loopback stream is available (e.g. macOS).
  useEffect(() => {
    if (!isPlaying) {
      if (performance.now() - lastRealEventRef.current > REAL_SIGNAL_TIMEOUT_MS) {
        setLevel(0);
      }
      return;
    }

    let phase = 0;
    const timer = window.setInterval(() => {
      if (performance.now() - lastRealEventRef.current < REAL_SIGNAL_TIMEOUT_MS) {
        return;
      }
      phase += 0.22;
      const beat = Math.pow(Math.abs(Math.sin(phase)), 2.2);
      const secondary = 0.25 * Math.sin(phase * 0.43 + 1.1);
      setLevel(Math.min(Math.max(0.18 + beat * 0.56 + secondary * 0.16, 0), 0.92));
    }, FALLBACK_TICK_MS);

    return () => window.clearInterval(timer);
  }, [isPlaying]);

  return isPlaying ? level : 0;
}
