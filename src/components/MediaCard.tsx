import { AlbumArtwork } from "./AlbumArtwork";
import { DrawerHeader } from "./DrawerHeader";
import { PlaybackControls } from "./PlaybackControls";
import { ProgressBar } from "./ProgressBar";
import { TrackInfoDisplay } from "./TrackInfoDisplay";
import type { AudioBands, SessionInfo, TrackInfo } from "../types/media";
import { buildLiquidDrawerPaths } from "../utils/notchPath";

interface MediaCardProps {
  track: TrackInfo | null;
  positionMs: number;
  sessions: SessionInfo[];
  lockedSourceId: string | null;
  alwaysOnTop: boolean;
  isExpanded: boolean;
  accentColor: string;
  accentGlow: string;
  accentSoft: string;
  audioBands: AudioBands;
  onSelectSource: (sourceId: string) => void;
  onTogglePin: () => void;
  onCollapse: () => void;
  onTogglePlay: () => void;
  onNext: () => void;
  onPrev: () => void;
  onSeek: (positionMs: number) => void;
  onScrubChange?: (scrubbing: boolean) => void;
}

const DRAWER_INNER_WIDTH = 392;
const DRAWER_HEIGHT = 122;
const DRAWER_FLARE = 30;
const DRAWER_PATHS = buildLiquidDrawerPaths(
  DRAWER_INNER_WIDTH,
  DRAWER_HEIGHT,
  DRAWER_FLARE,
  28,
  24,
  1.75
);

/**
 * PlayStation-grade sculpted liquid control drawer with album-art dynamic glow,
 * source switcher header, always-ready tactile transport controls, and staggered reveal.
 */
export function MediaCard({
  track,
  positionMs,
  sessions,
  lockedSourceId,
  alwaysOnTop,
  isExpanded,
  accentColor,
  accentGlow,
  accentSoft,
  audioBands,
  onSelectSource,
  onTogglePin,
  onCollapse,
  onTogglePlay,
  onNext,
  onPrev,
  onSeek,
  onScrubChange,
}: MediaCardProps) {
  const isPlaying = track?.is_playing ?? false;
  const artScale = isPlaying ? 1 + audioBands.bass * 0.045 : 1;
  const glowStrength = isPlaying ? 0.45 + audioBands.mid * 0.45 : 0.16;
  const borderGlowBlur = Math.round(8 + audioBands.mid * 10);

  return (
    <div
      className="relative flex items-start justify-center group"
      style={{
        width: `${DRAWER_PATHS.width}px`,
        height: `${DRAWER_PATHS.height}px`,
      }}
    >
      {/* Clipped frosted-glass drawer body + live album-art ambient tint */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden bg-zinc-950/88 backdrop-blur-2xl"
        style={{ clipPath: `path('${DRAWER_PATHS.fill}')` }}
      >
        <div
          className="absolute inset-0 transition-opacity duration-500"
          style={{
            opacity: glowStrength,
            background: `radial-gradient(58% 120% at 18% 58%, ${accentGlow}, transparent 70%), radial-gradient(48% 95% at 88% 35%, ${accentSoft}, transparent 72%)`,
          }}
        />
        {/* Subtle bottom glass specular line */}
        <div
          className="absolute inset-x-10 bottom-0 h-[1px]"
          style={{
            background: `linear-gradient(90deg, transparent, ${accentColor}, transparent)`,
            opacity: isPlaying ? 0.45 + audioBands.bass * 0.35 : 0.12,
          }}
        />
      </div>

      {/* Continuous sculpted liquid SVG ribbon outline */}
      <svg
        aria-hidden="true"
        width={DRAWER_PATHS.width}
        height={DRAWER_PATHS.height}
        viewBox={`0 0 ${DRAWER_PATHS.width} ${DRAWER_PATHS.height}`}
        className="pointer-events-none absolute top-0 left-0 overflow-visible"
        style={{
          filter: isPlaying
            ? `drop-shadow(0 4px ${borderGlowBlur}px ${accentGlow})`
            : "drop-shadow(0 10px 26px rgba(0, 0, 0, 0.52))",
          transition: "filter 160ms ease-out",
        }}
      >
        <path
          d={DRAWER_PATHS.stroke}
          fill="none"
          stroke={isPlaying ? accentColor : "rgba(255, 255, 255, 0.2)"}
          strokeOpacity={isPlaying ? 0.62 : 1}
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          style={{ transition: "stroke 320ms ease, stroke-opacity 280ms ease" }}
        />
      </svg>

      {/* Drawer inner content with subtle staggered PS5-style reveal */}
      <div
        className="relative z-10 h-full flex flex-col justify-between px-4.5 pt-2 pb-3 gap-1.5"
        style={{ width: `${DRAWER_INNER_WIDTH}px` }}
      >
        <div className={`drawer-stage ${isExpanded ? "is-open" : ""}`} style={{ transitionDelay: "35ms" }}>
          <DrawerHeader
            sessions={sessions}
            activeTrack={track}
            lockedSourceId={lockedSourceId}
            alwaysOnTop={alwaysOnTop}
            onSelectSource={onSelectSource}
            onTogglePin={onTogglePin}
            onCollapse={onCollapse}
          />
        </div>

        <div
          className={`drawer-stage flex items-center gap-3 min-w-0 flex-1 ${isExpanded ? "is-open" : ""}`}
          style={{ transitionDelay: "70ms" }}
        >
          <div
            className="shrink-0 transition-transform duration-100 ease-out"
            style={{ transform: `scale(${artScale.toFixed(3)})` }}
          >
            <AlbumArtwork
              src={track?.artwork_url_or_base64 ?? null}
              alt={track?.album || track?.title || "Album art"}
              hasTrack={Boolean(track)}
              isPlaying={isPlaying}
            />
          </div>

          <TrackInfoDisplay track={track} />

          {track && (
            <PlaybackControls
              isPlaying={isPlaying}
              accentGlow={accentGlow}
              onTogglePlay={onTogglePlay}
              onNext={onNext}
              onPrev={onPrev}
            />
          )}
        </div>

        <div className={`drawer-stage ${isExpanded ? "is-open" : ""}`} style={{ transitionDelay: "110ms" }}>
          <ProgressBar
            positionMs={positionMs}
            durationMs={track?.duration_ms ?? 0}
            enabled={Boolean(track)}
            accentColor={accentColor}
            accentGlow={accentGlow}
            onSeek={onSeek}
            onScrubChange={onScrubChange}
          />
        </div>
      </div>
    </div>
  );
}
