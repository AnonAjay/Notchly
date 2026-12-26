import { ChevronLeft, ExternalLink, Lock, LockOpen } from "lucide-react";
import { AppBrandIcon } from "./AppBrandIcon";
import { UtilityButtons } from "./UtilityButtons";
import type { SessionInfo, TrackInfo } from "../types/media";
import { resolveAppBrand } from "../utils/appBrands";

interface LiveAppsViewProps {
  sessions: SessionInfo[];
  activeTrack: TrackInfo | null;
  lockedSourceId: string | null;
  alwaysOnTop: boolean;
  onBack: () => void;
  onToggleLock: (sourceId: string) => void;
  onOpenApp: (sourceId: string) => void;
  onTogglePin: () => void;
  onOpenSettings: () => void;
  onCollapse: () => void;
}

/**
 * Displays live media sessions as clean Android-style squircle icons spaced
 * evenly across the bar (`justify-evenly` guarantees equal outer & inner gaps).
 * Hovering any icon extends a continuing inline drawer to its right with Lock & Open.
 */
export function LiveAppsView({
  sessions,
  activeTrack,
  lockedSourceId,
  alwaysOnTop,
  onBack,
  onToggleLock,
  onOpenApp,
  onTogglePin,
  onOpenSettings,
  onCollapse,
}: LiveAppsViewProps) {
  const displaySessions: SessionInfo[] =
    sessions.length > 0
      ? sessions
      : activeTrack
        ? [
            {
              id: activeTrack.source_id,
              name: activeTrack.source_app,
              is_playing: activeTrack.is_playing,
            },
          ]
        : [];

  return (
    <div className="w-full h-full flex flex-col justify-between gap-1">
      {/* Slim header */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1 text-[10.5px] font-medium text-white/60 hover:text-white transition cursor-pointer"
        >
          <ChevronLeft className="w-3.5 h-3.5" strokeWidth={2.2} />
          <span>Live Apps</span>
          <span className="text-white/35 tabular-nums">({displaySessions.length})</span>
        </button>

        <UtilityButtons
          alwaysOnTop={alwaysOnTop}
          onTogglePin={onTogglePin}
          onOpenSettings={onOpenSettings}
          onCollapse={onCollapse}
        />
      </div>

      {/* Equal-spaced Android-style app icon row */}
      <div
        className={`flex items-center flex-1 min-h-0 ${
          displaySessions.length <= 5
            ? "justify-evenly"
            : "justify-start gap-3 overflow-x-auto px-2"
        }`}
      >
        {displaySessions.length === 0 ? (
          <span className="text-[11px] text-white/38">
            No active media apps detected
          </span>
        ) : (
          displaySessions.map((session) => {
            const brand = resolveAppBrand(session.id, session.name, activeTrack);
            const isLocked = lockedSourceId === session.id;
            const isActive =
              isLocked ||
              (lockedSourceId === null && activeTrack?.source_id === session.id);

            return (
              <div
                key={session.id}
                className="group/tile flex items-center h-[42px] shrink-0 rounded-[12px] transition-all duration-200 overflow-hidden border border-white/12 hover:border-white/22 bg-white/[0.06]"
                style={
                  isActive
                    ? {
                        boxShadow: `0 0 14px ${brand.glow.replace(/[\d.]+\)$/, "0.32)")}`,
                      }
                    : undefined
                }
              >
                {/* Android-style squircle app icon filled flush with zero corner gaps */}
                <button
                  type="button"
                  aria-label={brand.kind !== "generic" ? brand.label : session.name}
                  onClick={() => onToggleLock(session.id)}
                  className="relative w-[42px] h-full shrink-0 flex items-center justify-center cursor-pointer transition-transform duration-150 active:scale-95"
                  style={{
                    backgroundColor:
                      isActive || session.is_playing
                        ? brand.color
                        : "rgba(255, 255, 255, 0.10)",
                  }}
                >
                  <AppBrandIcon
                    kind={brand.kind}
                    color={isActive || session.is_playing ? "#0a0a0c" : "#ffffff"}
                    active
                    className="w-5.5 h-5.5"
                  />
                  {isLocked && (
                    <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-white shadow-[0_0_4px_rgba(0,0,0,0.6)]" />
                  )}
                </button>

                {/* Inline continuing drawer to the right: Lock + Open */}
                <div className="flex items-center h-full max-w-0 opacity-0 group-hover/tile:max-w-[60px] group-hover/tile:opacity-100 transition-all duration-220 ease-[cubic-bezier(0.16,1,0.3,1)] overflow-hidden border-l border-transparent group-hover/tile:border-white/12">
                  <button
                    type="button"
                    aria-label={isLocked ? "Unlock source" : "Lock source"}
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleLock(session.id);
                    }}
                    className={`w-[30px] h-full flex items-center justify-center transition cursor-pointer shrink-0 ${
                      isLocked
                        ? "text-white bg-white/16"
                        : "text-white/60 hover:text-white hover:bg-white/10"
                    }`}
                  >
                    {isLocked ? (
                      <Lock className="w-3.5 h-3.5" strokeWidth={2.2} />
                    ) : (
                      <LockOpen className="w-3.5 h-3.5" strokeWidth={2.1} />
                    )}
                  </button>

                  <button
                    type="button"
                    aria-label={`Open ${session.name}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpenApp(session.id);
                    }}
                    className="w-[30px] h-full flex items-center justify-center text-white/60 hover:text-white hover:bg-white/10 transition cursor-pointer shrink-0"
                  >
                    <ExternalLink className="w-3.5 h-3.5" strokeWidth={2.1} />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
