import { useEffect, useState } from "react";
import { ChevronLeft } from "lucide-react";
import { AlbumDeck } from "./AlbumDeck";
import { LiveAppsView } from "./LiveAppsView";
import { PlaybackControls } from "./PlaybackControls";
import { ProgressBar } from "./ProgressBar";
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
  audioBands: AudioBands;
  onSelectSource: (sourceId: string) => void;
  onOpenApp: (sourceId: string) => void;
  onTogglePin: () => void;
  onCollapse: () => void;
  onTogglePlay: () => void;
  onNext: () => void;
  onPrev: () => void;
  onSeek: (positionMs: number) => void;
  onScrubChange?: (scrubbing: boolean) => void;
}

/**
 * Slim flush top-edge mainbar (`396 × 88`) with straight top/side walls,
 * neutral dark frosted glass, interactive AlbumDeck card-fan, Live Apps view,
 * and consistent 3-button utility controls (Pin, Settings, Collapse arrow).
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
  onOpenApp,
  onTogglePin,
  onCollapse,
  onTogglePlay,
  onNext,
  onPrev,
  onSeek,
  onScrubChange,
}: MediaCardProps) {
  const [view, setView] = useState<MainbarView>("player");
  const isPlaying = track?.is_playing ?? false;

  // Return cleanly to the player view whenever the drawer collapses.
  useEffect(() => {
    if (!isExpanded && view !== "player") {
      const t = window.setTimeout(() => setView("player"), 220);
      return () => window.clearTimeout(t);
    }
  }, [isExpanded, view]);

  const handleToggleSettings = () => {
    setView((prev) => (prev === "settings" ? "player" : "settings"));
  };

  return (
    <div className="relative w-[396px] h-[88px] rounded-t-none rounded-b-2xl bg-zinc-950/90 backdrop-blur-2xl border-x border-b border-white/14 shadow-[0_12px_32px_rgba(0,0,0,0.55)] px-3.5 pt-2 pb-2 flex flex-col justify-between gap-1 overflow-hidden">
      {view === "player" && (
        <>
          {/* Main row: interactive AlbumDeck + metadata + utility/transport stack */}
          <div
            className={`drawer-stage flex items-center gap-3 min-w-0 flex-1 ${isExpanded ? "is-open" : ""}`}
            style={{ transitionDelay: "35ms" }}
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

            <div className="flex flex-col items-end justify-between h-[46px] shrink-0">
              <UtilityButtons
                alwaysOnTop={alwaysOnTop}
                onTogglePin={onTogglePin}
                onOpenSettings={handleToggleSettings}
                onCollapse={onCollapse}
              />

              {track && (
                <PlaybackControls
                  isPlaying={isPlaying}
                  onTogglePlay={onTogglePlay}
                  onNext={onNext}
                  onPrev={onPrev}
                />
              )}
            </div>
          </div>

          {/* Slim bottom progress bar */}
          <div
            className={`drawer-stage ${isExpanded ? "is-open" : ""}`}
            style={{ transitionDelay: "75ms" }}
          >
            <ProgressBar
              positionMs={positionMs}
              durationMs={track?.duration_ms ?? 0}
              enabled={Boolean(track)}
              onSeek={onSeek}
              onScrubChange={onScrubChange}
            />
          </div>
        </>
      )}

      {view === "apps" && (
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
      )}

      {view === "settings" && (
        <div className="w-full h-full flex flex-col justify-between gap-1.5">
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
