import { AppBrandIcon } from "./AppBrandIcon";
import type { SessionInfo, TrackInfo } from "../types/media";
import { capSessions, resolveAppBrand } from "../utils/appBrands";

interface SourceIconsProps {
  sessions: SessionInfo[];
  activeTrack: TrackInfo | null;
  lockedSourceId: string | null;
  isLight?: boolean;
  onSelectSource: (sourceId: string) => void;
}

const MAX_VISIBLE_ICONS = 3;

/**
 * Renders up to 3 active media app icons inside the collapsed notch, plus a
 * compact `+N` overflow indicator when more than 3 sessions are active.
 */
export function SourceIcons({
  sessions,
  activeTrack,
  lockedSourceId,
  isLight = false,
  onSelectSource,
}: SourceIconsProps) {
  const activeId = lockedSourceId ?? activeTrack?.source_id ?? null;
  const { visible, overflowCount } = capSessions(
    sessions,
    activeId,
    MAX_VISIBLE_ICONS
  );

  // Fallback when a track is reported before the session list refreshes.
  if (visible.length === 0 && activeTrack) {
    const brand = resolveAppBrand(
      activeTrack.source_id,
      activeTrack.source_app,
      activeTrack
    );
    return (
      <div className="flex items-center gap-1.5">
        <span
          className={`flex items-center justify-center w-4 h-4 rounded-full ${
            isLight ? "bg-black/[0.08]" : "bg-white/[0.08]"
          }`}
        >
          <AppBrandIcon kind={brand.kind} color={brand.color} active />
        </span>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-1">
      {visible.map((session) => {
        const brand = resolveAppBrand(session.id, session.name, activeTrack);
        const isActive = session.id === activeId;
        const isLocked = session.id === lockedSourceId;

        return (
          <button
            key={session.id}
            type="button"
            title={
              isLocked
                ? `${session.name} (Locked — click for Auto)`
                : `Switch to ${session.name}`
            }
            onClick={(e) => {
              e.stopPropagation();
              onSelectSource(session.id);
            }}
            className={`relative flex items-center justify-center w-4.5 h-4.5 rounded-full transition cursor-pointer ${
              isActive
                ? isLight
                  ? "bg-black/[0.10] ring-1 ring-black/15"
                  : "bg-white/14 ring-1 ring-white/25"
                : isLight
                  ? "text-zinc-500 hover:text-zinc-900 hover:bg-black/[0.08]"
                  : "text-white/40 hover:text-white/80 hover:bg-white/10"
            }`}
            style={
              isActive
                ? { boxShadow: `0 0 8px ${brand.glow}` }
                : undefined
            }
          >
            <AppBrandIcon
              kind={brand.kind}
              color={brand.color}
              active={isActive}
            />
          </button>
        );
      })}

      {overflowCount > 0 && (
        <span
          className={`text-[9.5px] font-semibold leading-none pl-0.5 tabular-nums ${
            isLight ? "text-zinc-600" : "text-white/60"
          }`}
        >
          +{overflowCount}
        </span>
      )}
    </div>
  );
}
