import { useEffect, useState } from "react";
import { ChevronDown } from "lucide-react";
import { AlbumDeck } from "./AlbumDeck";
import { BottomControlStrip } from "./BottomControlStrip";
import { LiveAppsView } from "./LiveAppsView";
import { PlaybackControls } from "./PlaybackControls";
import { ProgressBar } from "./ProgressBar";
import { SkeletonTrack } from "./SkeletonTrack";
import { TrackInfoDisplay } from "./TrackInfoDisplay";
import type { AudioBands, SessionInfo, TrackInfo } from "../types/media";

type MainbarView = "player" | "apps";

interface MediaCardProps {
  track: TrackInfo | null;
  positionMs: number;
  sessions: SessionInfo[];
  lockedSourceId: string | null;
  alwaysOnTop: boolean;
  isExpanded: boolean;
  isLoading: boolean;
  isLight: boolean;
  borderColor: string;
  audioBands: AudioBands;
  onSelectSource: (sourceId: string) => void;
  onOpenApp: (sourceId: string) => void;
  onOpenSettings: () => void;
  onTogglePin: () => void;
  onCollapse: () => void;
  onTogglePlay: () => void;
  onNext: () => void;
  onPrev: () => void;
  onSeek: (positionMs: number) => void;
  onToggleShuffle: () => void;
  onCycleRepeat: () => void;
  onChangeVolume: (volume: number) => void;
  onToggleMute: () => void;
  onScrubChange?: (scrubbing: boolean) => void;
}

/**
 * Slim flush top-edge mainbar (`396px` wide) that morphs smoothly from the
 * collapsed liquid notch using the matching line/border accent color and
 * opens the standalone Settings window from its gear button.
 */
export function MediaCard({
  track,
  positionMs,
  sessions,
  lockedSourceId,
  alwaysOnTop,
  isExpanded,
  isLoading,
  isLight,
  borderColor,
  audioBands,
  onSelectSource,
  onOpenApp,
  onOpenSettings,
  onTogglePin,
  onCollapse,
  onTogglePlay,
  onNext,
  onPrev,
  onSeek,
  onToggleShuffle,
  onCycleRepeat,
  onChangeVolume,
  onToggleMute,
  onScrubChange,
}: MediaCardProps) {
  const [view, setView] = useState<MainbarView>("player");
  const [controlsOpen, setControlsOpen] = useState(false);
  const isPlaying = track?.is_playing ?? false;
  const showSkeleton = isLoading || (!track && sessions.length > 0);

  // Return cleanly to the compact player view whenever the overlay collapses.
  useEffect(() => {
    if (!isExpanded && (view !== "player" || controlsOpen)) {
      const t = window.setTimeout(() => {
        setView("player");
        setControlsOpen(false);
      }, 220);
      return () => window.clearTimeout(t);
    }
  }, [isExpanded, view, controlsOpen]);

  const drawerArrow = (
    <button
      type="button"
      aria-label={controlsOpen ? "Hide controls" : "More controls"}
      title={controlsOpen ? "Hide controls" : "More controls"}
      onMouseDown={(e) => e.stopPropagation()}
      onClick={() => setControlsOpen((prev) => !prev)}
      className={`w-5 h-5 rounded-full flex items-center justify-center transition cursor-pointer shrink-0 ml-0.5 ${
        isLight
          ? "text-zinc-500 hover:text-zinc-950 hover:bg-black/[0.08]"
          : "text-white/45 hover:text-white hover:bg-white/12"
      }`}
    >
      <ChevronDown
        className={`w-3.5 h-3.5 transition-transform duration-240 ease-[cubic-bezier(0.16,1,0.3,1)] ${
          controlsOpen
            ? isLight
              ? "rotate-180 text-zinc-900"
              : "rotate-180 text-white/85"
            : ""
        }`}
        strokeWidth={2.2}
      />
    </button>
  );

  return (
    <div
      className={`relative w-[396px] rounded-t-none backdrop-blur-2xl border-x border-b px-3.5 pt-2.5 pb-2 flex flex-col gap-1.5 overflow-hidden ${
        isLight ? "bg-[#f5f5f7]/94" : "bg-zinc-950/90"
      }`}
      style={{
        borderColor,
        borderBottomLeftRadius: isExpanded ? "16px" : "28px",
        borderBottomRightRadius: isExpanded ? "16px" : "28px",
        transition:
          "background-color 250ms ease, border-color 280ms ease, border-radius 280ms cubic-bezier(0.16, 1, 0.3, 1)",
      }}
    >
      {view === "player" &&
        (showSkeleton ? (
          <div className={`drawer-stage ${isExpanded ? "is-open" : ""}`}>
            <SkeletonTrack isLight={isLight} />
          </div>
        ) : (
          <>
            {/* Main row: interactive AlbumDeck + Title/Artist + vertically centered controls */}
            <div
              className={`drawer-stage flex items-center gap-3 min-w-0 h-[48px] ${isExpanded ? "is-open" : ""}`}
              style={{ transitionDelay: "65ms" }}
            >
              <div className="pl-2.5">
                <AlbumDeck
                  track={track}
                  sessions={sessions}
                  isPlaying={isPlaying}
                  bassLevel={audioBands.bass}
                  onOpenApps={() => setView("apps")}
                />
              </div>

              <TrackInfoDisplay track={track} isLight={isLight} />

              {track && (
                <PlaybackControls
                  isPlaying={isPlaying}
                  isLight={isLight}
                  onTogglePlay={onTogglePlay}
                  onNext={onNext}
                  onPrev={onPrev}
                />
              )}
            </div>

            {/* Seek bar with drawer toggle arrow at extreme right */}
            <div
              className={`drawer-stage ${isExpanded ? "is-open" : ""}`}
              style={{ transitionDelay: "105ms" }}
            >
              <ProgressBar
                positionMs={positionMs}
                durationMs={track?.duration_ms ?? 0}
                enabled={Boolean(track)}
                isLight={isLight}
                trailing={drawerArrow}
                onSeek={onSeek}
                onScrubChange={onScrubChange}
              />
            </div>

            {/* Collapsible bottom control drawer */}
            <div
              className={`overflow-hidden transition-all duration-240 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                controlsOpen
                  ? "max-h-[42px] opacity-100 mt-0.5"
                  : "max-h-0 opacity-0 mt-0 pointer-events-none"
              }`}
            >
              <BottomControlStrip
                shuffleActive={track?.shuffle_active ?? null}
                repeatMode={track?.repeat_mode ?? "off"}
                canShuffle={track?.can_shuffle ?? false}
                canRepeat={track?.can_repeat ?? false}
                volume={track?.volume ?? null}
                isMuted={track?.is_muted ?? null}
                alwaysOnTop={alwaysOnTop}
                isLight={isLight}
                onToggleShuffle={onToggleShuffle}
                onCycleRepeat={onCycleRepeat}
                onChangeVolume={onChangeVolume}
                onToggleMute={onToggleMute}
                onTogglePin={onTogglePin}
                onOpenSettings={onOpenSettings}
                onScrubChange={onScrubChange}
              />
            </div>
          </>
        ))}

      {view === "apps" && (
        <div className="h-[72px]">
          <LiveAppsView
            sessions={sessions}
            activeTrack={track}
            lockedSourceId={lockedSourceId}
            alwaysOnTop={alwaysOnTop}
            isLight={isLight}
            onBack={() => setView("player")}
            onToggleLock={onSelectSource}
            onOpenApp={onOpenApp}
            onTogglePin={onTogglePin}
            onOpenSettings={onOpenSettings}
            onCollapse={onCollapse}
          />
        </div>
      )}
    </div>
  );
}
