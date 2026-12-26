import { Pause, Play, SkipBack, SkipForward } from "lucide-react";

interface PlaybackControlsProps {
  isPlaying: boolean;
  onTogglePlay: () => void;
  onNext: () => void;
  onPrev: () => void;
}

/**
 * Compact, tactile transport controls sized to sit neatly inside the slim mainbar.
 */
export function PlaybackControls({
  isPlaying,
  onTogglePlay,
  onNext,
  onPrev,
}: PlaybackControlsProps) {
  return (
    <div
      onMouseDown={(e) => e.stopPropagation()}
      className="flex items-center gap-0.5 shrink-0"
    >
      <button
        type="button"
        aria-label="Previous track"
        onClick={onPrev}
        className="w-6.5 h-6.5 rounded-full flex items-center justify-center text-white/70 hover:text-white hover:bg-white/12 active:scale-90 transition cursor-pointer"
      >
        <SkipBack className="w-3 h-3 fill-current" />
      </button>

      <button
        type="button"
        aria-label={isPlaying ? "Pause" : "Play"}
        onClick={onTogglePlay}
        className="w-7.5 h-7.5 rounded-full flex items-center justify-center bg-white/95 text-zinc-950 hover:bg-white hover:scale-105 active:scale-92 shadow-[0_2px_10px_rgba(255,255,255,0.22)] transition cursor-pointer"
      >
        {isPlaying ? (
          <Pause className="w-3.5 h-3.5 fill-current" />
        ) : (
          <Play className="w-3.5 h-3.5 fill-current translate-x-[0.5px]" />
        )}
      </button>

      <button
        type="button"
        aria-label="Next track"
        onClick={onNext}
        className="w-6.5 h-6.5 rounded-full flex items-center justify-center text-white/70 hover:text-white hover:bg-white/12 active:scale-90 transition cursor-pointer"
      >
        <SkipForward className="w-3 h-3 fill-current" />
      </button>
    </div>
  );
}
