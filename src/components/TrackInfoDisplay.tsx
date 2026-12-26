import { MarqueeText } from "./MarqueeText";
import type { TrackInfo } from "../types/media";

interface TrackInfoDisplayProps {
  track: TrackInfo | null;
  isLight?: boolean;
}

/**
 * Center text slot displaying scrolling title and artist, or a minimal idle prompt.
 */
export function TrackInfoDisplay({ track, isLight = false }: TrackInfoDisplayProps) {
  return (
    <div className="relative flex-1 min-w-0 flex flex-col justify-center gap-0.5 pr-1">
      {track ? (
        <>
          <MarqueeText
            text={track.title || "Untitled"}
            className={`text-[13.5px] leading-[1.3] font-semibold tracking-[-0.01em] ${
              isLight ? "text-zinc-950" : "text-white/95"
            }`}
          />
          <MarqueeText
            text={track.artist || track.album || track.source_app}
            className={`text-[11.5px] leading-[1.25] font-normal ${
              isLight ? "text-zinc-600" : "text-white/55"
            }`}
          />
        </>
      ) : (
        <>
          <div
            className={`text-[13px] font-medium leading-tight ${
              isLight ? "text-zinc-800" : "text-white/65"
            }`}
          >
            Nothing playing
          </div>
          <div
            className={`text-[11px] leading-tight ${
              isLight ? "text-zinc-500/75" : "text-white/32"
            }`}
          >
            Start Spotify, Music, or a browser tab
          </div>
        </>
      )}
    </div>
  );
}
