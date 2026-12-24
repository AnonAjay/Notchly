interface EqualizerBarsProps {
  isPlaying: boolean;
}

const BAR_DELAYS_MS = [0, 180, 360];
const BAR_OPACITY_CLASSES = ["bg-white/70", "bg-white/85", "bg-white/60"];

/**
 * Minimal resting indicator that fades out on hover to reveal playback controls.
 */
export function EqualizerBars({ isPlaying }: EqualizerBarsProps) {
  return (
    <div
      data-tauri-drag-region
      className="absolute inset-0 flex items-center justify-end gap-2 pr-1 opacity-100 group-hover:opacity-0 group-focus-within:opacity-0 transition-opacity duration-200 pointer-events-none"
    >
      {isPlaying ? (
        <div className="flex items-end gap-[2.5px] h-3.5">
          {BAR_DELAYS_MS.map((delay, i) => (
            <span
              key={delay}
              className={`eq-bar w-[2px] h-full rounded-full ${BAR_OPACITY_CLASSES[i]}`}
              style={{ animationDelay: `${delay}ms` }}
            />
          ))}
        </div>
      ) : (
        <span className="text-[10px] tabular-nums text-white/38 font-medium">
          Paused
        </span>
      )}
    </div>
  );
}
