import { AlbumArtwork } from "./AlbumArtwork";
import { AmbientGlow } from "./AmbientGlow";
import { EqualizerBars } from "./EqualizerBars";
import { PlaybackControls } from "./PlaybackControls";
import { ProgressBar } from "./ProgressBar";
import { TrackInfoDisplay } from "./TrackInfoDisplay";
import type { TrackInfo } from "../types/media";
import { buildLiquidDrawerPaths } from "../utils/notchPath";

interface MediaCardProps {
  track: TrackInfo | null;
  positionMs: number;
  brandColor: string;
  glowColor: string;
  onTogglePlay: () => void;
  onNext: () => void;
  onPrev: () => void;
  onSeek: (positionMs: number) => void;
  onScrubChange?: (scrubbing: boolean) => void;
}

const DRAWER_INNER_WIDTH = 342;
const DRAWER_HEIGHT = 96;
const DRAWER_FLARE = 28;
const DRAWER_PATHS = buildLiquidDrawerPaths(
  DRAWER_INNER_WIDTH,
  DRAWER_HEIGHT,
  DRAWER_FLARE,
  26,
  22,
  1.75
);

/**
 * Flush top-edge expandable drawer sculpted with matching liquid top ears,
 * rounded bottom corners, frosted blur fill, and a subtle brand-colored outline.
 */
export function MediaCard({
  track,
  positionMs,
  brandColor,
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
      className="relative flex items-start justify-center group"
      style={
        {
          width: `${DRAWER_PATHS.width}px`,
          height: `${DRAWER_PATHS.height}px`,
          "--glow-primary": glowColor,
        } as React.CSSProperties
      }
    >
      <div className="absolute inset-x-7 inset-y-0 pointer-events-none">
        <AmbientGlow isPlaying={isPlaying} />
      </div>

      {/* Clipped frosted-glass drawer body matching the sculpted ear silhouette */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-zinc-950/90 backdrop-blur-2xl"
        style={{ clipPath: `path('${DRAWER_PATHS.fill}')` }}
      />

      {/* Subtle continuous brand-colored ribbon outline */}
      <svg
        aria-hidden="true"
        width={DRAWER_PATHS.width}
        height={DRAWER_PATHS.height}
        viewBox={`0 0 ${DRAWER_PATHS.width} ${DRAWER_PATHS.height}`}
        className="pointer-events-none absolute top-0 left-0 overflow-visible"
        style={{
          filter: isPlaying
            ? `drop-shadow(0 2px 10px ${glowColor})`
            : "drop-shadow(0 8px 24px rgba(0, 0, 0, 0.5))",
          transition: "filter 300ms ease",
        }}
      >
        <path
          d={DRAWER_PATHS.stroke}
          fill="none"
          stroke={isPlaying ? brandColor : "rgba(255, 255, 255, 0.22)"}
          strokeOpacity={isPlaying ? 0.58 : 1}
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          style={{ transition: "stroke 300ms ease, stroke-opacity 300ms ease" }}
        />
      </svg>

      {/* Drawer inner content */}
      <div
        className="relative z-10 h-full flex flex-col justify-between px-4 pt-2.5 pb-3"
        style={{ width: `${DRAWER_INNER_WIDTH}px` }}
      >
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
