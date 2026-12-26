import { useEffect, useRef, useState } from "react";
import { mediaApi } from "../services/mediaApi";
import type { AudioBands } from "../types/media";

const FALLBACK_DELAY_MS = 1200;
const FALLBACK_TICK_MS = 60;

const SILENT_BANDS: AudioBands = { bass: 0, mid: 0, high: 0, level: 0 };

function clamp01(v: number): number {
  return Math.min(Math.max(v, 0), 1);
}

/**
 * Provides real-time normalized FFT frequency bands (`bass`, `mid`, `high`, `level`).
 * Once a real backend `audio-bands` event is observed (Windows WASAPI loopback),
 * the macOS/browser rhythmic fallback is permanently disabled so silence never
 * causes phantom wing movement.
 */
export function useAudioLevel(isPlaying: boolean): AudioBands {
  const [bands, setBands] = useState<AudioBands>(SILENT_BANDS);
  const hasRealBackendRef = useRef<boolean>(false);
  const mountedAtRef = useRef<number>(performance.now());

  useEffect(() => {
    let unlisten: (() => void) | undefined;
    void mediaApi
      .onAudioBands((raw) => {
        hasRealBackendRef.current = true;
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
      setBands(SILENT_BANDS);
      return;
    }

    // Fallback rhythmic pulse only for environments without a real loopback emitter (macOS / browser).
    let phase = 0;
    const timer = window.setInterval(() => {
      if (
        hasRealBackendRef.current ||
        performance.now() - mountedAtRef.current < FALLBACK_DELAY_MS
      ) {
        return;
      }
      phase += 0.22;
      const kick = Math.pow(Math.abs(Math.sin(phase)), 2.4);
      const vocal = 0.5 + 0.5 * Math.sin(phase * 0.47 + 0.8);
      const air = 0.5 + 0.5 * Math.sin(phase * 1.9 + 2.1);

      const bass = clamp01(0.14 + kick * 0.55);
      const mid = clamp01(0.22 + vocal * 0.48);
      const high = clamp01(0.12 + air * 0.36);
      const level = clamp01(mid * 0.5 + bass * 0.34 + high * 0.16);
      setBands({ bass, mid, high, level });
    }, FALLBACK_TICK_MS);

    return () => window.clearInterval(timer);
  }, [isPlaying]);

  return isPlaying ? bands : SILENT_BANDS;
}
