import { useLayoutEffect, useRef, useState } from "react";
import { SourceIcons } from "./SourceIcons";
import type { SessionInfo, TrackInfo } from "../types/media";
import { buildLiquidDipPaths } from "../utils/notchPath";

interface CollapsedNotchProps {
  hasMedia: boolean;
  showOutline: boolean;
  outlineColor: string;
  outlineGlow: string;
  glowIntensity: number;
  thickness: number;
  isLight?: boolean;
  sessions: SessionInfo[];
  activeTrack: TrackInfo | null;
  lockedSourceId: string | null;
  onSelectSource: (sourceId: string) => void;
}

const NOTCH_HEIGHT = 28;
const NOTCH_FLARE = 28;
const PAUSED_STROKE_DARK = "rgba(9, 9, 11, 0.9)";
const PAUSED_STROKE_LIGHT = "rgba(245, 245, 247, 0.94)";

/**
 * Flush top-edge collapsed liquid-dip notch.
 * - Idle: minimal flat sliver pill so users know `nowbar` is running.
 * - Active: sweeping cubic Bézier droplet filled with frosted glass,
 *   stroked in brand color + glow while playing or subtle white/20 while paused.
 */
export function CollapsedNotch({
  hasMedia,
  showOutline,
  outlineColor,
  outlineGlow,
  glowIntensity,
  thickness,
  isLight = false,
  sessions,
  activeTrack,
  lockedSourceId,
  onSelectSource,
}: CollapsedNotchProps) {
  const contentRef = useRef<HTMLDivElement>(null);
  const [innerWidth, setInnerWidth] = useState(22);

  useLayoutEffect(() => {
    const el = contentRef.current;
    if (!el) return;
    const measure = () => setInnerWidth(Math.max(20, Math.ceil(el.offsetWidth)));
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [hasMedia, sessions.length, activeTrack?.source_id]);

  if (!hasMedia) {
    return (
      <div
        aria-label="Notchly idle"
        className={`h-[6px] w-[62px] rounded-b-full border-x border-b backdrop-blur-xl transition-all duration-200 hover:h-[10px] ${
          isLight
            ? "bg-[#f5f5f7]/85 border-black/15 hover:bg-[#f5f5f7]/95"
            : "bg-zinc-900/78 border-white/20 hover:bg-zinc-900/92"
        }`}
      />
    );
  }

  const glowBlur = Math.round(4 + Math.min(Math.max(glowIntensity, 0), 1) * 10);
  const paths = buildLiquidDipPaths(innerWidth, NOTCH_HEIGHT, NOTCH_FLARE, thickness);
  const strokeColor = showOutline
    ? outlineColor
    : isLight
      ? PAUSED_STROKE_LIGHT
      : PAUSED_STROKE_DARK;

  return (
    <div
      className="relative flex items-start justify-center"
      style={{ width: `${paths.width}px`, height: `${paths.height}px` }}
    >
      {/* Clipped frosted-glass fill matching the exact organic liquid curve */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 backdrop-blur-2xl transition-colors duration-250 ${
          isLight ? "bg-[#f5f5f7]/94" : "bg-zinc-950/90"
        }`}
        style={{ clipPath: `path('${paths.fill}')` }}
      />

      {/* Continuous SVG stroke seamlessly linking left wing, liquid dip, and right wing */}
      <svg
        aria-hidden="true"
        width={paths.width}
        height={paths.height}
        viewBox={`0 0 ${paths.width} ${paths.height}`}
        className="pointer-events-none absolute top-0 left-0 overflow-visible"
        style={{
          filter: showOutline
            ? `drop-shadow(0 1px ${glowBlur}px ${outlineGlow})`
            : "none",
          transition: "filter 90ms ease-out",
        }}
      >
        <path
          d={paths.stroke}
          fill="none"
          stroke={strokeColor}
          strokeWidth={thickness}
          strokeLinecap="round"
          strokeLinejoin="round"
          style={{ transition: "stroke 220ms ease" }}
        />
      </svg>

      {/* Active app icons centered cleanly inside the U-belly */}
      <div
        ref={contentRef}
        className="relative z-10 h-[24px] px-0.5 flex items-center justify-center"
      >
        <SourceIcons
          sessions={sessions}
          activeTrack={activeTrack}
          lockedSourceId={lockedSourceId}
          isLight={isLight}
          onSelectSource={onSelectSource}
        />
      </div>
    </div>
  );
}
