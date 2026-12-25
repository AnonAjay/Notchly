import { useEffect, useRef, useState } from "react";
import { mediaApi } from "../services/mediaApi";
import type { AudioBands } from "../types/media";

const REAL_SIGNAL_TIMEOUT_MS = 900;
const FALLBACK_TICK_MS = 60;

const SILENT_BANDS: AudioBands = { bass: 0, mid: 0, high: 0, level: 0 };

function clamp01(v: number): number {
  return Math.min(Math.max(v, 0), 1);
}

/**
 * Provides real-time normalized FFT frequency bands (`bass`, `mid`, `high`, `level`).
 * Uses Windows WASAPI loopback + Hann-window FFT when available, and gracefully falls
 * back to a smooth rhythmic envelope on macOS / browser preview while playing.
 */
export function useAudioLevel(isPlaying: boolean): AudioBands {
  const [bands, setBands] = useState<AudioBands>(SILENT_BANDS);
  const lastRealEventRef = useRef<number>(0);

  useEffect(() => {
    let unlisten: (() => void) | undefined;
    void mediaApi
      .onAudioBands((raw) => {
        lastRealEventRef.current = performance.now();
        setBands({
          bass: clamp01(raw.bass),
          mid: clamp01(raw.mid),
          high: clamp01(raw.high),
          level: clamp01(raw.level),
        });
      })
      .then((fn) => {
        unlisten = fn;
      });

    return () => {
      if (unlisten) unlisten();
    };
  }, []);

  useEffect(() => {
    if (!isPlaying) {
      if (performance.now() - lastRealEventRef.current > REAL_SIGNAL_TIMEOUT_MS) {
        setBands(SILENT_BANDS);
      }
      return;
    }

    let phase = 0;
    const timer = window.setInterval(() => {
      if (performance.now() - lastRealEventRef.current < REAL_SIGNAL_TIMEOUT_MS) {
        return;
      }
      phase += 0.22;
      const kick = Math.pow(Math.abs(Math.sin(phase)), 2.4);
      const vocal = 0.5 + 0.5 * Math.sin(phase * 0.47 + 0.8);
      const air = 0.5 + 0.5 * Math.sin(phase * 1.9 + 2.1);

      const bass = clamp01(0.16 + kick * 0.62);
      const mid = clamp01(0.18 + vocal * 0.46);
      const high = clamp01(0.12 + air * 0.38);
      const level = clamp01(bass * 0.62 + mid * 0.3 + high * 0.08);
      setBands({ bass, mid, high, level });
    }, FALLBACK_TICK_MS);

    return () => window.clearInterval(timer);
  }, [isPlaying]);

  return isPlaying ? bands : SILENT_BANDS;
}
