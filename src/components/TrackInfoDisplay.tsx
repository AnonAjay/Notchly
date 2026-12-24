import { MarqueeText } from "./MarqueeText";
import type { TrackInfo } from "../types/media";

interface TrackInfoDisplayProps {
  track: TrackInfo | null;
}

/**
 * Center text slot displaying scrolling title and artist, or a minimal idle prompt.
 */
export function TrackInfoDisplay({ track }: TrackInfoDisplayProps) {
  return (
    <div
      data-tauri-drag-region
      className="relative flex-1 min-w-0 flex flex-col justify-center gap-0.5 pr-1"
    >
      {track ? (
        <>
          <MarqueeText
            text={track.title || "Untitled"}
            className="text-[13.5px] leading-[1.3] font-semibold text-white/95 tracking-[-0.01em]"
          />
          <MarqueeText
            text={track.artist || track.album || track.source_app}
            className="text-[11.5px] leading-[1.25] text-white/55 font-normal"
          />
        </>
      ) : (
        <>
          <div
            data-tauri-drag-region
            className="text-[13px] font-medium text-white/65 leading-tight"
          >
            Nothing playing
          </div>
          <div
            data-tauri-drag-region
            className="text-[11px] text-white/32 leading-tight"
          >
            Start Spotify, Music, or a browser tab
          </div>
        </>
      )}
    </div>
  );
}
