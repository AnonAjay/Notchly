import { ChevronUp, Pin, PinOff } from "lucide-react";
import { AppBrandIcon } from "./AppBrandIcon";
import type { SessionInfo, TrackInfo } from "../types/media";
import { capSessions, resolveAppBrand } from "../utils/appBrands";

interface DrawerHeaderProps {
  sessions: SessionInfo[];
  activeTrack: TrackInfo | null;
  lockedSourceId: string | null;
  alwaysOnTop: boolean;
  onSelectSource: (sourceId: string) => void;
  onTogglePin: () => void;
  onCollapse: () => void;
}

const MAX_HEADER_SOURCES = 3;

/**
 * Compact top control strip inside the expanded drawer:
 * source-switcher pills on the left, Pin-on-Top and Collapse actions on the right.
 */
export function DrawerHeader({
  sessions,
  activeTrack,
  lockedSourceId,
  alwaysOnTop,
  onSelectSource,
  onTogglePin,
  onCollapse,
}: DrawerHeaderProps) {
  const activeId = lockedSourceId ?? activeTrack?.source_id ?? null;
  const { visible, overflowCount } = capSessions(
    sessions,
    activeId,
    MAX_HEADER_SOURCES
  );

  return (
    <div className="flex items-center justify-between gap-2 min-w-0">
      {/* Left: compact source-app switcher pills */}
      <div className="flex items-center gap-1 min-w-0">
        {visible.map((session) => {
          const brand = resolveAppBrand(session.id, session.name, activeTrack);
          const isActive = session.id === activeId;
          const isLocked = session.id === lockedSourceId;

          return (
            <button
              key={session.id}
              type="button"
              onClick={() => onSelectSource(session.id)}
              title={
                isLocked
                  ? `${session.name} (Locked — click for Auto)`
                  : `Switch to ${session.name}`
              }
              className={`inline-flex items-center gap-1 px-1.5 py-[2px] rounded-full text-[9.5px] font-medium transition cursor-pointer shrink-0 border ${
                isActive
                  ? "bg-white/12 border-white/20 text-white/95"
                  : "bg-transparent border-white/8 text-white/45 hover:text-white/80 hover:bg-white/8"
              }`}
              style={
                isActive
                  ? { boxShadow: `0 0 10px ${brand.glow}` }
                  : undefined
              }
            >
              <AppBrandIcon
                kind={brand.kind}
                color={brand.color}
                active={isActive}
              />
              {isActive && (
                <span className="max-w-[78px] truncate leading-none">
                  {brand.label}
                  {isLocked ? " · Lock" : ""}
                </span>
              )}
            </button>
          );
        })}

        {visible.length === 0 && activeTrack && (() => {
          const brand = resolveAppBrand(
            activeTrack.source_id,
            activeTrack.source_app,
            activeTrack
          );
          return (
            <span className="inline-flex items-center gap-1 px-1.5 py-[2px] rounded-full text-[9.5px] font-medium bg-white/12 border border-white/20 text-white/90">
              <AppBrandIcon kind={brand.kind} color={brand.color} active />
              <span className="leading-none">{brand.label}</span>
            </span>
          );
        })()}

        {overflowCount > 0 && (
          <span className="text-[9.5px] font-semibold text-white/45 pl-0.5 tabular-nums">
            +{overflowCount}
          </span>
        )}
      </div>

      {/* Right: subtle pin toggle & collapse chevron */}
      <div className="flex items-center gap-0.5 shrink-0">
        <button
          type="button"
          aria-label={alwaysOnTop ? "Unpin from top" : "Pin on top"}
          title={alwaysOnTop ? "Pinned on top" : "Pin on top"}
          onClick={onTogglePin}
          className={`w-5.5 h-5.5 rounded-full flex items-center justify-center transition cursor-pointer ${
            alwaysOnTop
              ? "text-white/80 bg-white/10 hover:bg-white/18"
              : "text-white/35 hover:text-white/75 hover:bg-white/10"
          }`}
        >
          {alwaysOnTop ? (
            <Pin className="w-2.5 h-2.5" strokeWidth={2.2} />
          ) : (
            <PinOff className="w-2.5 h-2.5" strokeWidth={2.2} />
          )}
        </button>

        <button
          type="button"
          aria-label="Collapse bar"
          title="Collapse"
          onClick={onCollapse}
          className="w-5.5 h-5.5 rounded-full flex items-center justify-center text-white/45 hover:text-white/90 hover:bg-white/12 transition cursor-pointer"
        >
          <ChevronUp className="w-3.5 h-3.5" strokeWidth={2.2} />
        </button>
      </div>
    </div>
  );
}
