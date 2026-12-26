import { useRef, useState } from "react";
import { formatTime } from "../utils/formatTime";

interface ProgressBarProps {
  positionMs: number;
  durationMs: number;
  enabled: boolean;
  isLight?: boolean;
  accentColor?: string;
  accentGlow?: string;
  trailing?: React.ReactNode;
  onSeek: (positionMs: number) => void;
  onScrubChange?: (scrubbing: boolean) => void;
}

/**
 * Interactive seek bar with elapsed / total tabular timestamps and dynamic accent fill.
 */
export function ProgressBar({
  positionMs,
  durationMs,
  enabled,
  isLight = false,
  accentColor,
  accentGlow = "rgba(255, 255, 255, 0.55)",
  trailing,
  onSeek,
  onScrubChange,
}: ProgressBarProps) {
  const [scrubRatio, setScrubRatio] = useState<number | null>(null);
  const trackRef = useRef<HTMLDivElement>(null);

  const canSeek = enabled && durationMs > 0;
  const liveRatio =
    durationMs > 0 ? Math.min(Math.max(positionMs / durationMs, 0), 1) : 0;
  const displayRatio = scrubRatio ?? liveRatio;
  const displayPosMs =
    scrubRatio !== null ? Math.round(scrubRatio * durationMs) : positionMs;

  const getRatio = (clientX: number): number => {
    const bar = trackRef.current;
    if (!bar) return 0;
    const rect = bar.getBoundingClientRect();
    if (rect.width <= 0) return 0;
    return Math.min(Math.max((clientX - rect.left) / rect.width, 0), 1);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!canSeek) return;
    e.stopPropagation();
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    setScrubRatio(getRatio(e.clientX));
    onScrubChange?.(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (scrubRatio === null) return;
    e.stopPropagation();
    setScrubRatio(getRatio(e.clientX));
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (scrubRatio === null) return;
    e.stopPropagation();
    const finalRatio = getRatio(e.clientX);
    setScrubRatio(null);
    onScrubChange?.(false);
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    onSeek(finalRatio * durationMs);
  };

  const resolvedAccent = accentColor ?? (isLight ? "#18181b" : "rgb(224, 231, 255)");
  const timeCls = isLight ? "text-zinc-500" : "text-white/45";
  const trackBgCls = isLight ? "bg-black/[0.12]" : "bg-white/14";
  const fillBg = isLight
    ? resolvedAccent
    : `linear-gradient(90deg, ${resolvedAccent}, #ffffff)`;

  return (
    <div className="flex items-center gap-2">
      <span className={`text-[9.5px] leading-none tabular-nums w-7 text-left shrink-0 ${timeCls}`}>
        {canSeek ? formatTime(displayPosMs) : "0:00"}
      </span>

      <div
        ref={trackRef}
        role="slider"
        aria-label="Playback progress"
        aria-valuemin={0}
        aria-valuemax={durationMs}
        aria-valuenow={displayPosMs}
        onMouseDown={(e) => e.stopPropagation()}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={() => {
          setScrubRatio(null);
          onScrubChange?.(false);
        }}
        className={`relative flex-1 h-3 flex items-center ${
          canSeek ? "cursor-pointer group/bar" : "pointer-events-none opacity-35"
        }`}
      >
        <div
          className={`w-full h-[3px] group-hover/bar:h-[5px] rounded-full overflow-hidden transition-[height] duration-150 ${trackBgCls}`}
        >
          <div
            className="h-full rounded-full transition-[width] duration-150 ease-linear"
            style={{
              width: `${(displayRatio * 100).toFixed(2)}%`,
              background: fillBg,
            }}
          />
        </div>

        {canSeek && (
          <span
            className={`pointer-events-none absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-2.5 h-2.5 rounded-full opacity-0 scale-75 group-hover/bar:opacity-100 group-hover/bar:scale-100 transition-all duration-150 ${
              isLight ? "bg-zinc-900" : "bg-white"
            }`}
            style={{
              left: `${(displayRatio * 100).toFixed(2)}%`,
              boxShadow: isLight
                ? "0 0 6px rgba(0, 0, 0, 0.28)"
                : `0 0 10px ${accentGlow}, 0 0 4px rgba(255,255,255,0.9)`,
            }}
          />
        )}
      </div>

      <span className={`text-[9.5px] leading-none tabular-nums w-7 text-right shrink-0 ${timeCls}`}>
        {canSeek ? formatTime(durationMs) : "0:00"}
      </span>

      {trailing}
    </div>
  );
}
