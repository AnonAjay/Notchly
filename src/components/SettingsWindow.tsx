import { useEffect, useState } from "react";
import { X } from "lucide-react";
import bgLogoDark from "../assets/app_logo/Background_Logo.jpg";
import bgLogoLight from "../assets/app_logo/Background_Logo-light.png";
import { AboutTab } from "./settings/AboutTab";
import { AppearanceTab } from "./settings/AppearanceTab";
import { BehaviorTab } from "./settings/BehaviorTab";
import { SettingsSidebar, type SettingsTab } from "./settings/SettingsSidebar";
import { useSettings } from "../hooks/useSettings";
import { mediaApi } from "../services/mediaApi";

/**
 * Standalone frameless Settings window (`580 × 430`, 95% opaque) with live
 * Dark / Light theme switching and Notchly's custom small & full logo artwork.
 */
export function SettingsWindow() {
  const { settings, updateSetting, resetSettings } = useSettings();
  const [tab, setTab] = useState<SettingsTab>("appearance");
  const [alwaysOnTop, setAlwaysOnTop] = useState(true);
  const isLight = settings.theme === "light";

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

  const smallLogo = isLight ? bgLogoLight : bgLogoDark;

  return (
    <div className="w-screen h-screen bg-transparent overflow-hidden">
      <div
        className={`relative w-full h-full flex flex-col rounded-2xl overflow-hidden backdrop-blur-2xl border transition-colors duration-250 ${
          isLight
            ? "bg-[#f5f5f7]/95 border-black/12 text-zinc-950"
            : "bg-[#0b0b0e]/95 border-white/14 text-white"
        }`}
      >
        {/* Subtle decorative background logo watermark */}
        <img
          src={smallLogo}
          alt=""
          aria-hidden="true"
          draggable={false}
          className={`pointer-events-none select-none absolute -right-10 -bottom-10 w-[230px] h-[230px] object-contain ${
            isLight ? "opacity-[0.045]" : "opacity-[0.04]"
          }`}
        />

        {/* Draggable custom titlebar */}
        <header
          data-tauri-drag-region
          className={`relative z-10 h-[42px] shrink-0 px-4 flex items-center justify-between border-b select-none ${
            isLight ? "border-black/[0.08]" : "border-white/[0.08]"
          }`}
        >
          <div
            data-tauri-drag-region
            className="flex items-center gap-2"
          >
            <img
              src={smallLogo}
              alt=""
              aria-hidden="true"
              draggable={false}
              data-tauri-drag-region
              className="w-4 h-4 object-contain"
            />
            <span
              data-tauri-drag-region
              className={`text-[12.5px] font-semibold ${
                isLight ? "text-zinc-900" : "text-white/90"
              }`}
            >
              Settings
            </span>
          </div>

          <button
            type="button"
            aria-label="Close settings"
            onClick={() => void mediaApi.closeCurrentWindow()}
            className={`w-6 h-6 rounded-full flex items-center justify-center transition cursor-pointer ${
              isLight
                ? "text-zinc-500 hover:text-zinc-950 hover:bg-black/[0.08]"
                : "text-white/45 hover:text-white hover:bg-white/12"
            }`}
          >
            <X className="w-3.5 h-3.5" strokeWidth={2.2} />
          </button>
        </header>

        {/* Two-pane body */}
        <div className="relative z-10 flex flex-1 min-h-0">
          <SettingsSidebar active={tab} isLight={isLight} onSelect={setTab} />

          <section className="flex-1 min-w-0 p-5 overflow-y-auto flex flex-col">
            {tab === "appearance" && (
              <AppearanceTab
                settings={settings}
                isLight={isLight}
                onUpdate={updateSetting}
                onReset={resetSettings}
              />
            )}
            {tab === "behavior" && (
              <BehaviorTab
                settings={settings}
                isLight={isLight}
                alwaysOnTop={alwaysOnTop}
                onUpdate={updateSetting}
                onTogglePin={handleTogglePin}
              />
            )}
            {tab === "about" && (
              <AboutTab isLight={isLight} onReset={resetSettings} />
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
