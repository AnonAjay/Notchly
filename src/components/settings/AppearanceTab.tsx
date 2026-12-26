import { Moon, RotateCcw, Sun } from "lucide-react";
import { ToggleSwitch } from "./ToggleSwitch";
import {
  CUSTOM_COLOR_SWATCHES,
  REACH_OPTIONS,
  THICKNESS_OPTIONS,
  type ColorMode,
  type NowbarSettings,
  type ThemeMode,
} from "../../types/settings";

interface AppearanceTabProps {
  settings: NowbarSettings;
  isLight: boolean;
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

const THEME_MODES: { id: ThemeMode; label: string; Icon: typeof Sun }[] = [
  { id: "dark", label: "Dark", Icon: Moon },
  { id: "light", label: "Light", Icon: Sun },
];

export function AppearanceTab({
  settings,
  isLight,
  onUpdate,
  onReset,
}: AppearanceTabProps) {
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
    <div className="flex flex-col h-full">
      <div className="mb-3.5 flex items-start justify-between gap-3">
        <div>
          <h2 className={`text-[14px] font-semibold tracking-[-0.01em] ${titleCls}`}>
            Appearance
          </h2>
          <p className={`text-[11px] mt-0.5 ${subCls}`}>Changes apply live.</p>
        </div>

        <button
          type="button"
          onClick={onReset}
          className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[10.5px] font-medium transition cursor-pointer shrink-0 ${
            isLight
              ? "text-zinc-500 hover:text-zinc-950 hover:bg-black/[0.06]"
              : "text-white/40 hover:text-white/90 hover:bg-white/[0.07]"
          }`}
        >
          <RotateCcw className="w-3 h-3" strokeWidth={2} />
          <span>Reset</span>
        </button>
      </div>

      <div className={`flex flex-col divide-y border rounded-xl px-3.5 ${cardCls}`}>
        {/* Theme */}
        <div className="flex items-center justify-between gap-4 py-2.5">
          <div>
            <div className={`text-[12.5px] font-medium ${labelCls}`}>Theme</div>
            <div className={`text-[10.5px] ${subCls}`}>Dark or light UI</div>
          </div>

          <div className={`flex items-center gap-0.5 rounded-lg p-[3px] shrink-0 ${segWrapCls}`}>
            {THEME_MODES.map(({ id, label, Icon }) => {
              const active = settings.theme === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onUpdate("theme", id)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-[6px] text-[11px] font-medium transition cursor-pointer ${
                    active ? segActive : segIdle
                  }`}
                >
                  <Icon className="w-3 h-3" strokeWidth={2.1} />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Audio visualizer */}
        <div className="flex items-center justify-between gap-4 py-2.5">
          <div>
            <div className={`text-[12.5px] font-medium ${labelCls}`}>
              Audio visualizer
            </div>
            <div className={`text-[10.5px] ${subCls}`}>
              Pulse with playing audio
            </div>
          </div>
          <ToggleSwitch
            ariaLabel="Audio visualizer"
            checked={settings.reactiveLines}
            isLight={isLight}
            onChange={() => onUpdate("reactiveLines", !settings.reactiveLines)}
          />
        </div>

        {/* Accent color */}
        <div className="flex flex-col gap-2 py-2.5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className={`text-[12.5px] font-medium ${labelCls}`}>
                Accent color
              </div>
              <div className={`text-[10.5px] ${subCls}`}>
                Match art, app, or custom
              </div>
            </div>

            <div className={`flex items-center gap-0.5 rounded-lg p-[3px] shrink-0 ${segWrapCls}`}>
              {COLOR_MODES.map((mode) => {
                const active = settings.colorMode === mode.id;
                return (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => onUpdate("colorMode", mode.id)}
                    className={`px-2.5 py-1 rounded-[6px] text-[11px] font-medium transition cursor-pointer ${
                      active ? segActive : segIdle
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
                    className={`w-4.5 h-4.5 rounded-full transition cursor-pointer ${
                      selected
                        ? isLight
                          ? "ring-2 ring-zinc-900 ring-offset-2 ring-offset-[#f5f5f7] scale-105"
                          : "ring-2 ring-white ring-offset-2 ring-offset-[#0b0b0e] scale-105"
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
        <div className="flex items-center justify-between gap-4 py-2.5">
          <div>
            <div className={`text-[12.5px] font-medium ${labelCls}`}>
              Thickness
            </div>
            <div className={`text-[10.5px] ${subCls}`}>Stroke size</div>
          </div>

          <div className={`flex items-center gap-0.5 rounded-lg p-[3px] shrink-0 ${segWrapCls}`}>
            {THICKNESS_OPTIONS.map((w) => {
              const active = settings.lineThickness === w;
              return (
                <button
                  key={w}
                  type="button"
                  onClick={() => onUpdate("lineThickness", w)}
                  className={`px-2.5 py-1 rounded-[6px] text-[11px] tabular-nums font-medium transition cursor-pointer ${
                    active ? segActive : segIdle
                  }`}
                >
                  {w}px
                </button>
              );
            })}
          </div>
        </div>

        {/* Span */}
        <div className="flex items-center justify-between gap-4 py-2.5">
          <div>
            <div className={`text-[12.5px] font-medium ${labelCls}`}>Span</div>
            <div className={`text-[10.5px] ${subCls}`}>Max screen width</div>
          </div>

          <div className={`flex items-center gap-0.5 rounded-lg p-[3px] shrink-0 ${segWrapCls}`}>
            {REACH_OPTIONS.map((r) => {
              const active = settings.wingReach === r;
              return (
                <button
                  key={r}
                  type="button"
                  onClick={() => onUpdate("wingReach", r)}
                  className={`px-2.5 py-1 rounded-[6px] text-[11px] tabular-nums font-medium transition cursor-pointer ${
                    active ? segActive : segIdle
                  }`}
                >
                  {r}%
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
