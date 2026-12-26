import { RotateCcw } from "lucide-react";
import { ToggleSwitch } from "./ToggleSwitch";
import {
  CUSTOM_COLOR_SWATCHES,
  REACH_OPTIONS,
  THICKNESS_OPTIONS,
  type ColorMode,
  type NowbarSettings,
} from "../../types/settings";

interface AppearanceTabProps {
  settings: NowbarSettings;
  onUpdate: <K extends keyof NowbarSettings>(
    key: K,
    value: NowbarSettings[K]
  ) => void;
  onReset: () => void;
}

const COLOR_MODES: { id: ColorMode; label: string }[] = [
  { id: "album", label: "Album" },
  { id: "brand", label: "App" },
  { id: "custom", label: "Custom" },
];

export function AppearanceTab({
  settings,
  onUpdate,
  onReset,
}: AppearanceTabProps) {
  return (
    <div className="flex flex-col h-full">
      <div className="mb-4">
        <h2 className="text-[14px] font-semibold text-white tracking-[-0.01em]">
          Appearance
        </h2>
        <p className="text-[11px] text-white/30 mt-0.5">
          Changes apply live.
        </p>
      </div>

      <div className="flex flex-col divide-y divide-white/[0.07] border border-white/[0.08] rounded-xl bg-white/[0.025] px-3.5">
        {/* Audio visualizer */}
        <div className="flex items-center justify-between gap-4 py-3">
          <div>
            <div className="text-[12.5px] font-medium text-white/90">
              Audio visualizer
            </div>
            <div className="text-[10.5px] text-white/30">
              Pulse with playing audio
            </div>
          </div>
          <ToggleSwitch
            ariaLabel="Audio visualizer"
            checked={settings.reactiveLines}
            onChange={() => onUpdate("reactiveLines", !settings.reactiveLines)}
          />
        </div>

        {/* Accent color */}
        <div className="flex flex-col gap-2.5 py-3">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="text-[12.5px] font-medium text-white/90">
                Accent color
              </div>
              <div className="text-[10.5px] text-white/30">
                Match art, app, or custom
              </div>
            </div>

            <div className="flex items-center gap-0.5 bg-white/[0.06] rounded-lg p-[3px] shrink-0">
              {COLOR_MODES.map((mode) => {
                const active = settings.colorMode === mode.id;
                return (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => onUpdate("colorMode", mode.id)}
                    className={`px-2.5 py-1 rounded-[6px] text-[11px] font-medium transition cursor-pointer ${
                      active
                        ? "bg-white text-zinc-950"
                        : "text-white/55 hover:text-white/90"
                    }`}
                  >
                    {mode.label}
                  </button>
                );
              })}
            </div>
          </div>

          {settings.colorMode === "custom" && (
            <div className="flex items-center justify-end gap-2 pt-0.5">
              {CUSTOM_COLOR_SWATCHES.map((hex) => {
                const selected =
                  settings.customColor.toLowerCase() === hex.toLowerCase();
                return (
                  <button
                    key={hex}
                    type="button"
                    aria-label={`Select ${hex}`}
                    onClick={() => onUpdate("customColor", hex)}
                    className={`w-5 h-5 rounded-full transition cursor-pointer ${
                      selected
                        ? "ring-2 ring-white ring-offset-2 ring-offset-zinc-950 scale-105"
                        : "opacity-75 hover:opacity-100"
                    }`}
                    style={{ backgroundColor: hex }}
                  />
                );
              })}
            </div>
          )}
        </div>

        {/* Thickness */}
        <div className="flex items-center justify-between gap-4 py-3">
          <div>
            <div className="text-[12.5px] font-medium text-white/90">
              Thickness
            </div>
            <div className="text-[10.5px] text-white/30">
              Stroke size
            </div>
          </div>

          <div className="flex items-center gap-0.5 bg-white/[0.06] rounded-lg p-[3px] shrink-0">
            {THICKNESS_OPTIONS.map((w) => {
              const active = settings.lineThickness === w;
              return (
                <button
                  key={w}
                  type="button"
                  onClick={() => onUpdate("lineThickness", w)}
                  className={`px-2.5 py-1 rounded-[6px] text-[11px] tabular-nums font-medium transition cursor-pointer ${
                    active
                      ? "bg-white text-zinc-950"
                      : "text-white/55 hover:text-white/90"
                  }`}
                >
                  {w}px
                </button>
              );
            })}
          </div>
        </div>

        {/* Span */}
        <div className="flex items-center justify-between gap-4 py-3">
          <div>
            <div className="text-[12.5px] font-medium text-white/90">
              Span
            </div>
            <div className="text-[10.5px] text-white/30">
              Max screen width
            </div>
          </div>

          <div className="flex items-center gap-0.5 bg-white/[0.06] rounded-lg p-[3px] shrink-0">
            {REACH_OPTIONS.map((r) => {
              const active = settings.wingReach === r;
              return (
                <button
                  key={r}
                  type="button"
                  onClick={() => onUpdate("wingReach", r)}
                  className={`px-2.5 py-1 rounded-[6px] text-[11px] tabular-nums font-medium transition cursor-pointer ${
                    active
                      ? "bg-white text-zinc-950"
                      : "text-white/55 hover:text-white/90"
                  }`}
                >
                  {r}%
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="mt-auto pt-3 flex justify-end">
        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-medium text-white/40 hover:text-white/90 hover:bg-white/[0.07] transition cursor-pointer"
        >
          <RotateCcw className="w-3 h-3" strokeWidth={2} />
          <span>Reset</span>
        </button>
      </div>
    </div>
  );
}
