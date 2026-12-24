import { AlbumArtwork } from "./AlbumArtwork";
import { AmbientGlow } from "./AmbientGlow";
import { EqualizerBars } from "./EqualizerBars";
import { PlaybackControls } from "./PlaybackControls";
import { ProgressBar } from "./ProgressBar";
import { TrackInfoDisplay } from "./TrackInfoDisplay";
import type { TrackInfo } from "../types/media";

interface MediaCardProps {
  track: TrackInfo | null;
  positionMs: number;
  onTogglePlay: () => void;
  onNext: () => void;
  onPrev: () => void;
  onSeek: (positionMs: number) => void;
}

/**
 * Floating frosted-glass media bar composing artwork, metadata, controls, and seek bar.
 */
export function MediaCard({
  track,
  positionMs,
  onTogglePlay,
  onNext,
  onPrev,
  onSeek,
}: MediaCardProps) {
  const isPlaying = track?.is_playing ?? false;

  return (
    <div className="relative w-full h-full flex items-center justify-center p-2.5 group">
      <AmbientGlow isPlaying={isPlaying} />

      <div
        data-tauri-drag-region
        className="relative z-10 w-full h-full flex flex-col justify-between rounded-2xl bg-zinc-950/68 backdrop-blur-2xl border border-white/12 px-2.5 py-2 shadow-[0_10px_30px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.14)] transition-colors duration-300 group-hover:bg-zinc-950/76 group-hover:border-white/18"
      >
        <div
          data-tauri-drag-region
          className="flex items-center gap-2.5 min-w-0 flex-1"
        >
          <AlbumArtwork
            src={track?.artwork_url_or_base64 ?? null}
            alt={track?.album || track?.title || "Album art"}
            hasTrack={Boolean(track)}
            isPlaying={isPlaying}
          />

          <TrackInfoDisplay track={track} />

          {track && (
            <div className="relative shrink-0 w-[86px] h-8 flex items-center justify-end">
              <EqualizerBars isPlaying={isPlaying} />
              <PlaybackControls
                isPlaying={isPlaying}
                onTogglePlay={onTogglePlay}
                onNext={onNext}
                onPrev={onPrev}
              />
            </div>
          )}
        </div>

        <ProgressBar
          positionMs={positionMs}
          durationMs={track?.duration_ms ?? 0}
          enabled={Boolean(track)}
          onSeek={onSeek}
        />
      </div>
    </div>
  );
}
