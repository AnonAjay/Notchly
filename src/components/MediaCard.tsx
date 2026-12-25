import { AlbumArtwork } from "./AlbumArtwork";
import { DrawerHeader } from "./DrawerHeader";
import { PlaybackControls } from "./PlaybackControls";
import { ProgressBar } from "./ProgressBar";
import { TrackInfoDisplay } from "./TrackInfoDisplay";
import type { AudioBands, SessionInfo, TrackInfo } from "../types/media";

interface MediaCardProps {
  track: TrackInfo | null;
  positionMs: number;
  sessions: SessionInfo[];
  lockedSourceId: string | null;
  alwaysOnTop: boolean;
  isExpanded: boolean;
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

/**
 * Flush top-edge expandable drawer with straight top/side edges, neutral dark
 * frosted glass, and rounded bottom corners.
 */
export function MediaCard({
  track,
  positionMs,
  sessions,
  lockedSourceId,
  alwaysOnTop,
  isExpanded,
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

  return (
    <div className="relative w-[392px] h-[122px] rounded-t-none rounded-b-2xl bg-zinc-950/90 backdrop-blur-2xl border-x border-b border-white/14 shadow-[0_12px_32px_rgba(0,0,0,0.55)] flex flex-col justify-between px-4.5 pt-2 pb-3 gap-1.5 group">
      <div
        className={`drawer-stage ${isExpanded ? "is-open" : ""}`}
        style={{ transitionDelay: "35ms" }}
      >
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
            onTogglePlay={onTogglePlay}
            onNext={onNext}
            onPrev={onPrev}
          />
        )}
      </div>

      <div
        className={`drawer-stage ${isExpanded ? "is-open" : ""}`}
        style={{ transitionDelay: "110ms" }}
      >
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
