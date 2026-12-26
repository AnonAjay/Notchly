import { ToggleSwitch } from "./ToggleSwitch";
import type { ExpandTrigger, NowbarSettings } from "../../types/settings";

interface BehaviorTabProps {
  settings: NowbarSettings;
  alwaysOnTop: boolean;
  onUpdate: <K extends keyof NowbarSettings>(
    key: K,
    value: NowbarSettings[K]
  ) => void;
  onTogglePin: () => void;
}

const EXPAND_OPTIONS: { id: ExpandTrigger; label: string }[] = [
  { id: "hover", label: "Hover" },
  { id: "click", label: "Click" },
];

export function BehaviorTab({
  settings,
  alwaysOnTop,
  onUpdate,
  onTogglePin,
}: BehaviorTabProps) {
  return (
    <div className="flex flex-col">
      <div className="mb-4">
        <h2 className="text-[14px] font-semibold text-white tracking-[-0.01em]">
          Behavior
        </h2>
        <p className="text-[11.5px] text-white/45 mt-0.5">
          Control how the overlay expands, hides, and stays layered.
        </p>
      </div>

      <div className="flex flex-col divide-y divide-white/[0.07] border border-white/[0.08] rounded-xl bg-white/[0.025] px-3.5">
        {/* Expand trigger */}
        <div className="flex items-center justify-between gap-4 py-3.5">
          <div>
            <div className="text-[12.5px] font-medium text-white/90">
              Expand mainbar on
            </div>
            <div className="text-[11px] text-white/40">
              Choose whether hovering or clicking the notch opens controls
            </div>
          </div>

          <div className="flex items-center gap-0.5 bg-white/[0.06] rounded-lg p-[3px] shrink-0">
            {EXPAND_OPTIONS.map((opt) => {
              const active = settings.expandTrigger === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onUpdate("expandTrigger", opt.id)}
                  className={`px-3 py-1 rounded-[6px] text-[11px] font-medium transition cursor-pointer ${
                    active
                      ? "bg-white text-zinc-950"
                      : "text-white/55 hover:text-white/90"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Hide when idle */}
        <div className="flex items-center justify-between gap-4 py-3.5">
          <div>
            <div className="text-[12.5px] font-medium text-white/90">
              Hide when idle
            </div>
            <div className="text-[11px] text-white/40">
              Completely hide the top sliver when no media app is open
            </div>
          </div>
          <ToggleSwitch
            ariaLabel="Hide when idle"
            checked={settings.hideWhenIdle}
            onChange={() => onUpdate("hideWhenIdle", !settings.hideWhenIdle)}
          />
        </div>

        {/* Pin on top */}
        <div className="flex items-center justify-between gap-4 py-3.5">
          <div>
            <div className="text-[12.5px] font-medium text-white/90">
              Always on top
            </div>
            <div className="text-[11px] text-white/40">
              Keep nowbar floating above other open windows
            </div>
          </div>
          <ToggleSwitch
            ariaLabel="Always on top"
            checked={alwaysOnTop}
            onChange={onTogglePin}
          />
        </div>
      </div>
    </div>
  );
}
