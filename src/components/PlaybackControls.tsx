import { Pause, Play, SkipBack, SkipForward } from "lucide-react";

interface PlaybackControlsProps {
  isPlaying: boolean;
  accentGlow?: string;
  onTogglePlay: () => void;
  onNext: () => void;
  onPrev: () => void;
}

/**
 * Always-ready tactile transport controls inside the expanded drawer.
 */
export function PlaybackControls({
  isPlaying,
  accentGlow,
  onTogglePlay,
  onNext,
  onPrev,
}: PlaybackControlsProps) {
  return (
    <div
      onMouseDown={(e) => e.stopPropagation()}
      className="flex items-center gap-1 shrink-0"
    >
      <button
        type="button"
        aria-label="Previous track"
        onClick={onPrev}
        className="w-7.5 h-7.5 rounded-full flex items-center justify-center text-white/70 hover:text-white hover:bg-white/12 active:scale-90 transition cursor-pointer"
      >
        <SkipBack className="w-3.5 h-3.5 fill-current" />
      </button>

      <button
        type="button"
        aria-label={isPlaying ? "Pause" : "Play"}
        onClick={onTogglePlay}
        className="w-9 h-9 rounded-full flex items-center justify-center bg-white/95 text-zinc-950 hover:bg-white hover:scale-105 active:scale-92 transition cursor-pointer"
        style={{
          boxShadow: accentGlow
            ? `0 4px 16px ${accentGlow}, 0 2px 8px rgba(0, 0, 0, 0.35)`
            : "0 4px 14px rgba(255, 255, 255, 0.22)",
        }}
      >
        {isPlaying ? (
          <Pause className="w-4 h-4 fill-current" />
        ) : (
          <Play className="w-4 h-4 fill-current translate-x-[1px]" />
        )}
      </button>

      <button
        type="button"
        aria-label="Next track"
        onClick={onNext}
        className="w-7.5 h-7.5 rounded-full flex items-center justify-center text-white/70 hover:text-white hover:bg-white/12 active:scale-90 transition cursor-pointer"
      >
        <SkipForward className="w-3.5 h-3.5 fill-current" />
      </button>
    </div>
  );
}
