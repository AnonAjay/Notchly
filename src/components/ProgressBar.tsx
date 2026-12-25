import { useRef, useState } from "react";
import { formatTime } from "../utils/formatTime";

interface ProgressBarProps {
  positionMs: number;
  durationMs: number;
  enabled: boolean;
  onSeek: (positionMs: number) => void;
  onScrubChange?: (scrubbing: boolean) => void;
}

/**
 * Interactive thin seek bar with click/drag scrubbing and a hover-reveal timestamp.
 */
export function ProgressBar({
  positionMs,
  durationMs,
  enabled,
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

  return (
    <div className="flex items-center gap-2 mt-1">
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
        className={`relative flex-1 h-2.5 flex items-center ${
          canSeek ? "cursor-pointer group/bar" : "pointer-events-none opacity-35"
        }`}
      >
        <div className="w-full h-[2.5px] group-hover/bar:h-[4.5px] rounded-full bg-white/14 overflow-hidden transition-[height] duration-150">
          <div
            className="h-full rounded-full transition-[width] duration-150 ease-linear"
            style={{
              width: `${(displayRatio * 100).toFixed(2)}%`,
              background:
                "linear-gradient(90deg, rgba(255,255,255,0.72), var(--accent-color))",
            }}
          />
        </div>

        {canSeek && (
          <span
            className="pointer-events-none absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-2.5 h-2.5 rounded-full bg-white shadow-[0_0_8px_rgba(255,255,255,0.85)] opacity-0 group-hover/bar:opacity-100 transition-opacity duration-150"
            style={{ left: `${(displayRatio * 100).toFixed(2)}%` }}
          />
        )}
      </div>

      {canSeek && (
        <span className="hidden group-hover:inline text-[9.5px] leading-none tabular-nums text-white/42 shrink-0">
          {formatTime(displayPosMs)} / {formatTime(durationMs)}
        </span>
      )}
    </div>
  );
}
