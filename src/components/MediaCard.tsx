import { useEffect, useState } from "react";
import { ChevronDown, ChevronLeft } from "lucide-react";
import { AlbumDeck } from "./AlbumDeck";
import { BottomControlStrip } from "./BottomControlStrip";
import { LiveAppsView } from "./LiveAppsView";
import { PlaybackControls } from "./PlaybackControls";
import { ProgressBar } from "./ProgressBar";
import { SkeletonTrack } from "./SkeletonTrack";
import { TrackInfoDisplay } from "./TrackInfoDisplay";
import { UtilityButtons } from "./UtilityButtons";
import type { AudioBands, SessionInfo, TrackInfo } from "../types/media";

type MainbarView = "player" | "apps" | "settings";

interface MediaCardProps {
  track: TrackInfo | null;
  positionMs: number;
  sessions: SessionInfo[];
  lockedSourceId: string | null;
  alwaysOnTop: boolean;
  isExpanded: boolean;
  isLoading: boolean;
  borderColor: string;
  audioBands: AudioBands;
  onSelectSource: (sourceId: string) => void;
  onOpenApp: (sourceId: string) => void;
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
 * includes a shimmering skeleton loader while metadata initializes.
 */
export function MediaCard({
  track,
  positionMs,
  sessions,
  lockedSourceId,
  alwaysOnTop,
  isExpanded,
  isLoading,
  borderColor,
  audioBands,
  onSelectSource,
  onOpenApp,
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

  const handleToggleSettings = () => {
    setView((prev) => (prev === "settings" ? "player" : "settings"));
  };

  const drawerArrow = (
    <button
      type="button"
      aria-label={controlsOpen ? "Hide controls" : "More controls"}
      title={controlsOpen ? "Hide controls" : "More controls"}
      onMouseDown={(e) => e.stopPropagation()}
      onClick={() => setControlsOpen((prev) => !prev)}
      className="w-5 h-5 rounded-full flex items-center justify-center text-white/45 hover:text-white hover:bg-white/12 transition cursor-pointer shrink-0 ml-0.5"
    >
      <ChevronDown
        className={`w-3.5 h-3.5 transition-transform duration-240 ease-[cubic-bezier(0.16,1,0.3,1)] ${
          controlsOpen ? "rotate-180 text-white/85" : ""
        }`}
        strokeWidth={2.2}
      />
    </button>
  );

  return (
    <div
      className="relative w-[396px] rounded-t-none bg-zinc-950/90 backdrop-blur-2xl border-x border-b px-3.5 pt-2.5 pb-2 flex flex-col gap-1.5 overflow-hidden"
      style={{
        borderColor,
        borderBottomLeftRadius: isExpanded ? "16px" : "28px",
        borderBottomRightRadius: isExpanded ? "16px" : "28px",
        transition:
          "border-color 280ms ease, border-radius 280ms cubic-bezier(0.16, 1, 0.3, 1)",
      }}
    >
      {view === "player" && (
        showSkeleton ? (
          <div className={`drawer-stage ${isExpanded ? "is-open" : ""}`}>
            <SkeletonTrack />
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

            {/* Seek bar with drawer toggle arrow at extreme right */}
            <div
              className={`drawer-stage ${isExpanded ? "is-open" : ""}`}
              style={{ transitionDelay: "105ms" }}
            >
              <ProgressBar
                positionMs={positionMs}
                durationMs={track?.duration_ms ?? 0}
                enabled={Boolean(track)}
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
                onToggleShuffle={onToggleShuffle}
                onCycleRepeat={onCycleRepeat}
                onChangeVolume={onChangeVolume}
                onToggleMute={onToggleMute}
                onTogglePin={onTogglePin}
                onOpenSettings={handleToggleSettings}
                onScrubChange={onScrubChange}
              />
            </div>
          </>
        )
      )}

      {view === "apps" && (
        <div className="h-[72px]">
          <LiveAppsView
            sessions={sessions}
            activeTrack={track}
            lockedSourceId={lockedSourceId}
            alwaysOnTop={alwaysOnTop}
            onBack={() => setView("player")}
            onToggleLock={onSelectSource}
            onOpenApp={onOpenApp}
            onTogglePin={onTogglePin}
            onOpenSettings={handleToggleSettings}
            onCollapse={onCollapse}
          />
        </div>
      )}

      {view === "settings" && (
        <div className="h-[72px] w-full flex flex-col justify-between gap-1.5">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setView("player")}
              className="inline-flex items-center gap-1 text-[10.5px] font-medium text-white/60 hover:text-white transition cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" strokeWidth={2.2} />
              <span>Settings</span>
            </button>

            <UtilityButtons
              alwaysOnTop={alwaysOnTop}
              settingsActive
              onTogglePin={onTogglePin}
              onOpenSettings={handleToggleSettings}
              onCollapse={onCollapse}
            />
          </div>

          <div className="flex-1 flex items-center justify-center">
            <span className="text-[11px] text-white/40">
              Settings panel coming soon
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
