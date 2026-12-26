import { ChevronUp, Pin, PinOff, Settings } from "lucide-react";

interface UtilityButtonsProps {
  alwaysOnTop: boolean;
  settingsActive?: boolean;
  onTogglePin: () => void;
  onOpenSettings: () => void;
  onCollapse: () => void;
}

/**
 * Compact 3-button utility cluster used consistently across mainbar views:
 * Pin on Top, Settings (placeholder until settings page lands), and Collapse arrow.
 */
export function UtilityButtons({
  alwaysOnTop,
  settingsActive = false,
  onTogglePin,
  onOpenSettings,
  onCollapse,
}: UtilityButtonsProps) {
  return (
    <div
      onMouseDown={(e) => e.stopPropagation()}
      className="flex items-center gap-0.5 shrink-0"
    >
      <button
        type="button"
        aria-label={alwaysOnTop ? "Unpin from top" : "Pin on top"}
        title={alwaysOnTop ? "Pinned on top" : "Pin on top"}
        onClick={onTogglePin}
        className={`w-5 h-5 rounded-full flex items-center justify-center transition cursor-pointer ${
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
        aria-label="Settings"
        title="Settings (coming soon)"
        onClick={onOpenSettings}
        className={`w-5 h-5 rounded-full flex items-center justify-center transition cursor-pointer ${
          settingsActive
            ? "text-white bg-white/16"
            : "text-white/40 hover:text-white/85 hover:bg-white/10"
        }`}
      >
        <Settings className="w-2.5 h-2.5" strokeWidth={2.1} />
      </button>

      <button
        type="button"
        aria-label="Collapse bar"
        title="Collapse"
        onClick={onCollapse}
        className="w-5 h-5 rounded-full flex items-center justify-center text-white/40 hover:text-white/90 hover:bg-white/12 transition cursor-pointer"
      >
        <ChevronUp className="w-3 h-3" strokeWidth={2.2} />
      </button>
    </div>
  );
}
