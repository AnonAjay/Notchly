import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { AboutTab } from "./settings/AboutTab";
import { AppearanceTab } from "./settings/AppearanceTab";
import { BehaviorTab } from "./settings/BehaviorTab";
import { SettingsSidebar, type SettingsTab } from "./settings/SettingsSidebar";
import { useSettings } from "../hooks/useSettings";
import { mediaApi } from "../services/mediaApi";

/**
 * Standalone frameless dark obsidian Settings window (`580 × 430`).
 * Changes sync live to the top-center minibar with zero interruption.
 */
export function SettingsWindow() {
  const { settings, updateSetting, resetSettings } = useSettings();
  const [tab, setTab] = useState<SettingsTab>("appearance");
  const [alwaysOnTop, setAlwaysOnTop] = useState(true);

  useEffect(() => {
    void mediaApi.getAlwaysOnTop().then(setAlwaysOnTop).catch(() => {});
    let unlisten: (() => void) | undefined;
    void mediaApi
      .onAlwaysOnTopChanged((pinned) => setAlwaysOnTop(pinned))
      .then((fn) => {
        unlisten = fn;
      });
    return () => {
      if (unlisten) unlisten();
    };
  }, []);

  const handleTogglePin = () => {
    void mediaApi.toggleAlwaysOnTop().then(setAlwaysOnTop).catch(() => {});
  };

  return (
    <div className="w-screen h-screen bg-transparent overflow-hidden">
      <div className="w-full h-full flex flex-col rounded-2xl overflow-hidden bg-zinc-950/94 backdrop-blur-2xl border border-white/14 text-white">
        {/* Draggable custom titlebar */}
        <header
          data-tauri-drag-region
          className="h-[42px] shrink-0 px-4 flex items-center justify-between border-b border-white/[0.08] select-none"
        >
          <div
            data-tauri-drag-region
            className="flex items-center gap-2 text-[12px] font-medium text-white/75"
          >
            <span data-tauri-drag-region className="font-semibold text-white">
              nowbar
            </span>
            <span data-tauri-drag-region className="text-white/25">
              /
            </span>
            <span data-tauri-drag-region>Settings</span>
          </div>

          <button
            type="button"
            aria-label="Close settings"
            onClick={() => void mediaApi.closeCurrentWindow()}
            className="w-6 h-6 rounded-full flex items-center justify-center text-white/45 hover:text-white hover:bg-white/12 transition cursor-pointer"
          >
            <X className="w-3.5 h-3.5" strokeWidth={2.2} />
          </button>
        </header>

        {/* Apple / Wispr Flow two-pane body */}
        <div className="flex flex-1 min-h-0">
          <SettingsSidebar active={tab} onSelect={setTab} />

          <section className="flex-1 min-w-0 p-5 overflow-y-auto flex flex-col">
            {tab === "appearance" && (
              <AppearanceTab
                settings={settings}
                onUpdate={updateSetting}
                onReset={resetSettings}
              />
            )}
            {tab === "behavior" && (
              <BehaviorTab
                settings={settings}
                alwaysOnTop={alwaysOnTop}
                onUpdate={updateSetting}
                onTogglePin={handleTogglePin}
              />
            )}
            {tab === "about" && <AboutTab onReset={resetSettings} />}
          </section>
        </div>
      </div>
    </div>
  );
}
