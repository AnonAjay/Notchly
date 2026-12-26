import { ToggleSwitch } from "./ToggleSwitch";
import type { ExpandTrigger, NowbarSettings } from "../../types/settings";

interface BehaviorTabProps {
  settings: NowbarSettings;
  isLight: boolean;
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
  isLight,
  alwaysOnTop,
  onUpdate,
  onTogglePin,
}: BehaviorTabProps) {
  const titleCls = isLight ? "text-zinc-950" : "text-white";
  const labelCls = isLight ? "text-zinc-900" : "text-white/90";
  const subCls = isLight ? "text-zinc-500/75" : "text-white/30";
  const cardCls = isLight
    ? "divide-black/[0.07] border-black/[0.08] bg-white/60"
    : "divide-white/[0.07] border-white/[0.08] bg-white/[0.025]";
  const segWrapCls = isLight ? "bg-black/[0.06]" : "bg-white/[0.06]";
  const segActive = isLight
    ? "bg-zinc-900 text-white"
    : "bg-white text-zinc-950";
  const segIdle = isLight
    ? "text-zinc-600 hover:text-zinc-950"
    : "text-white/55 hover:text-white/90";

  return (
    <div className="flex flex-col">
      <div className="mb-3.5">
        <h2 className={`text-[14px] font-semibold tracking-[-0.01em] ${titleCls}`}>
          Behavior
        </h2>
        <p className={`text-[11px] mt-0.5 ${subCls}`}>
          Control how Notchly responds.
        </p>
      </div>

      <div className={`flex flex-col divide-y border rounded-xl px-3.5 ${cardCls}`}>
        {/* Open on */}
        <div className="flex items-center justify-between gap-4 py-3.5">
          <div>
            <div className={`text-[12.5px] font-medium ${labelCls}`}>
              Open on
            </div>
            <div className={`text-[10.5px] ${subCls}`}>Expand trigger</div>
          </div>

          <div className={`flex items-center gap-0.5 rounded-lg p-[3px] shrink-0 ${segWrapCls}`}>
            {EXPAND_OPTIONS.map((opt) => {
              const active = settings.expandTrigger === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onUpdate("expandTrigger", opt.id)}
                  className={`px-3 py-1 rounded-[6px] text-[11px] font-medium transition cursor-pointer ${
                    active ? segActive : segIdle
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Auto-hide */}
        <div className="flex items-center justify-between gap-4 py-3.5">
          <div>
            <div className={`text-[12.5px] font-medium ${labelCls}`}>
              Auto-hide
            </div>
            <div className={`text-[10.5px] ${subCls}`}>
              Hide when nothing plays
            </div>
          </div>
          <ToggleSwitch
            ariaLabel="Auto-hide"
            checked={settings.hideWhenIdle}
            isLight={isLight}
            onChange={() => onUpdate("hideWhenIdle", !settings.hideWhenIdle)}
          />
        </div>

        {/* Always on top */}
        <div className="flex items-center justify-between gap-4 py-3.5">
          <div>
            <div className={`text-[12.5px] font-medium ${labelCls}`}>
              Always on top
            </div>
            <div className={`text-[10.5px] ${subCls}`}>
              Float over other windows
            </div>
          </div>
          <ToggleSwitch
            ariaLabel="Always on top"
            checked={alwaysOnTop}
            isLight={isLight}
            onChange={onTogglePin}
          />
        </div>
      </div>
    </div>
  );
}
