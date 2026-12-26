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
  { id: "album", label: "Album Art" },
  { id: "brand", label: "App Brand" },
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
        <p className="text-[11.5px] text-white/45 mt-0.5">
          Customize how the top bar and reactive lines look. Changes apply live.
        </p>
      </div>

      <div className="flex flex-col divide-y divide-white/[0.07] border border-white/[0.08] rounded-xl bg-white/[0.025] px-3.5">
        {/* Reactive lines */}
        <div className="flex items-center justify-between gap-4 py-3">
          <div>
            <div className="text-[12.5px] font-medium text-white/90">
              Reactive lines
            </div>
            <div className="text-[11px] text-white/40">
              Show audio-reactive lines on both sides of the notch
            </div>
          </div>
          <ToggleSwitch
            ariaLabel="Reactive lines"
            checked={settings.reactiveLines}
            onChange={() => onUpdate("reactiveLines", !settings.reactiveLines)}
          />
        </div>

        {/* Color mode */}
        <div className="flex flex-col gap-2.5 py-3">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="text-[12.5px] font-medium text-white/90">
                Color mode
              </div>
              <div className="text-[11px] text-white/40">
                Choose the accent color for the lines and border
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
                    className={`px-2 py-1 rounded-[6px] text-[11px] font-medium transition cursor-pointer ${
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

        {/* Line thickness */}
        <div className="flex items-center justify-between gap-4 py-3">
          <div>
            <div className="text-[12.5px] font-medium text-white/90">
              Line thickness
            </div>
            <div className="text-[11px] text-white/40">
              Stroke width in pixels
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

        {/* Max wing reach */}
        <div className="flex items-center justify-between gap-4 py-3">
          <div>
            <div className="text-[12.5px] font-medium text-white/90">
              Max wing reach
            </div>
            <div className="text-[11px] text-white/40">
              Maximum horizontal travel across the top edge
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
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-medium text-white/45 hover:text-white/90 hover:bg-white/[0.07] transition cursor-pointer"
        >
          <RotateCcw className="w-3 h-3" strokeWidth={2} />
          <span>Reset defaults</span>
        </button>
      </div>
    </div>
  );
}
