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
  glowColor: string;
  onTogglePlay: () => void;
  onNext: () => void;
  onPrev: () => void;
  onSeek: (positionMs: number) => void;
  onScrubChange?: (scrubbing: boolean) => void;
}

/**
 * Flush top-edge expandable drawer (`rounded-t-none rounded-b-2xl`) housing
 * artwork, track metadata, hover-reveal controls, and interactive seek bar.
 */
export function MediaCard({
  track,
  positionMs,
  glowColor,
  onTogglePlay,
  onNext,
  onPrev,
  onSeek,
  onScrubChange,
}: MediaCardProps) {
  const isPlaying = track?.is_playing ?? false;

  return (
    <div
      className="relative w-[340px] h-[94px] flex items-start justify-center group"
      style={
        {
          "--glow-primary": glowColor,
        } as React.CSSProperties
      }
    >
      <AmbientGlow isPlaying={isPlaying} />

      <div className="relative z-10 w-full h-full flex flex-col justify-between rounded-t-none rounded-b-2xl bg-zinc-950/88 backdrop-blur-2xl border-x border-b border-white/14 px-3 py-2 shadow-[0_12px_32px_rgba(0,0,0,0.55),inset_0_-1px_0_rgba(255,255,255,0.1)] transition-colors duration-300 group-hover:bg-zinc-950/92 group-hover:border-white/20">
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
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
          onScrubChange={onScrubChange}
        />
      </div>
    </div>
  );
}
