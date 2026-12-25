import { useLayoutEffect, useRef, useState } from "react";
import { SourceIcons } from "./SourceIcons";
import type { SessionInfo, TrackInfo } from "../types/media";

interface CollapsedNotchProps {
  hasMedia: boolean;
  showOutline: boolean;
  outlineColor: string;
  outlineGlow: string;
  sessions: SessionInfo[];
  activeTrack: TrackInfo | null;
  lockedSourceId: string | null;
  onSelectSource: (sourceId: string) => void;
}

const NOTCH_HEIGHT = 26;
const EAR = 10;
const HALF_STROKE = 1.25;
const CORNER_R = 10;

/**
 * Builds one continuous SVG ribbon path:
 * left wing ear → down left side → rounded bottom → up right side → right wing ear.
 */
function buildContinuousPath(boxWidth: number): string {
  const xL = EAR;
  const xR = EAR + boxWidth;
  const yTop = HALF_STROKE;
  const yBot = NOTCH_HEIGHT - HALF_STROKE;
  const yEarEnd = yTop + EAR;
  const yWallEnd = yBot - CORNER_R;

  return [
    `M 0 ${yTop}`,
    `Q ${xL} ${yTop} ${xL} ${yEarEnd}`,
    `L ${xL} ${yWallEnd}`,
    `Q ${xL} ${yBot} ${xL + CORNER_R} ${yBot}`,
    `L ${xR - CORNER_R} ${yBot}`,
    `Q ${xR} ${yBot} ${xR} ${yWallEnd}`,
    `L ${xR} ${yEarEnd}`,
    `Q ${xR} ${yTop} ${xR + EAR} ${yTop}`,
  ].join(" ");
}

/**
 * Flush top-edge collapsed notch.
 * - Idle: minimal flat sliver pill so users know `nowbar` is running.
 * - Active: dark frosted notch housing up to 3 app icons (+ overflow count),
 *   wrapped by a continuous colored ribbon while playing.
 */
export function CollapsedNotch({
  hasMedia,
  showOutline,
  outlineColor,
  outlineGlow,
  sessions,
  activeTrack,
  lockedSourceId,
  onSelectSource,
}: CollapsedNotchProps) {
  const boxRef = useRef<HTMLDivElement>(null);
  const [boxWidth, setBoxWidth] = useState(56);

  useLayoutEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const measure = () => setBoxWidth(Math.max(40, el.offsetWidth));
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [hasMedia, sessions.length]);

  if (!hasMedia) {
    return (
      <div
        aria-label="nowbar idle"
        className="h-[6px] w-[60px] rounded-b-full bg-zinc-900/75 border-x border-b border-white/20 shadow-[0_2px_10px_rgba(0,0,0,0.45)] backdrop-blur-xl transition-all duration-200 hover:h-[10px] hover:bg-zinc-900/90"
      />
    );
  }

  const svgWidth = boxWidth + EAR * 2;
  const pathD = buildContinuousPath(boxWidth);

  return (
    <div
      className="relative flex items-start justify-center"
      style={{ paddingLeft: `${EAR}px`, paddingRight: `${EAR}px` }}
    >
      {/* Frosted notch box */}
      <div
        ref={boxRef}
        className={`h-[26px] px-3 flex items-center justify-center rounded-b-[11px] rounded-t-none bg-zinc-950/90 backdrop-blur-2xl shadow-[0_6px_18px_rgba(0,0,0,0.5)] transition-colors duration-220 ${
          showOutline ? "border-x border-b border-transparent" : "border-x border-b border-white/14"
        }`}
      >
        <SourceIcons
          sessions={sessions}
          activeTrack={activeTrack}
          lockedSourceId={lockedSourceId}
          onSelectSource={onSelectSource}
        />
      </div>

      {/* Continuous colored ribbon linking left wing, notch outline, and right wing */}
      <svg
        aria-hidden="true"
        width={svgWidth}
        height={NOTCH_HEIGHT}
        viewBox={`0 0 ${svgWidth} ${NOTCH_HEIGHT}`}
        className={`pointer-events-none absolute top-0 left-0 overflow-visible transition-opacity duration-220 ${
          showOutline ? "opacity-100" : "opacity-0"
        }`}
        style={{ filter: `drop-shadow(0 1px 6px ${outlineGlow})` }}
      >
        <path
          d={pathD}
          fill="none"
          stroke={outlineColor}
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}
