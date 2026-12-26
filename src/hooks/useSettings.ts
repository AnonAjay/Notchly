import { useCallback, useEffect, useState } from "react";
import { mediaApi } from "../services/mediaApi";
import { DEFAULT_SETTINGS, type NowbarSettings } from "../types/settings";

const STORAGE_KEY = "notchly:settings:v1";

function loadSettings(): NowbarSettings {
  if (typeof window === "undefined") return DEFAULT_SETTINGS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<NowbarSettings>;
    return { ...DEFAULT_SETTINGS, ...parsed };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function saveSettings(next: NowbarSettings) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore quota or storage unavailability errors.
  }
}

/**
 * Persists user preferences in `localStorage` and broadcasts live updates
 * across both the floating overlay and the standalone Settings window.
 */
export function useSettings() {
  const [settings, setSettings] = useState<NowbarSettings>(loadSettings);

  // Sync changes coming from the other window via Tauri event or localStorage event.
  useEffect(() => {
    let unlisten: (() => void) | undefined;
    void mediaApi
      .onSettingsChanged((incoming) => {
        setSettings((prev) =>
          JSON.stringify(prev) === JSON.stringify(incoming)
            ? prev
            : { ...DEFAULT_SETTINGS, ...incoming }
        );
      })
      .then((fn) => {
        unlisten = fn;
      });

    const handleStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) {
        setSettings(loadSettings());
      }
    };
    window.addEventListener("storage", handleStorage);

    return () => {
      if (unlisten) unlisten();
      window.removeEventListener("storage", handleStorage);
    };
  }, []);

  const commit = useCallback((next: NowbarSettings) => {
    saveSettings(next);
    void mediaApi.emitSettingsChanged(next).catch(() => {});
  }, []);

  const updateSetting = useCallback(
    <K extends keyof NowbarSettings>(key: K, value: NowbarSettings[K]) => {
      setSettings((prev) => {
        const next = { ...prev, [key]: value };
        commit(next);
        return next;
      });
    },
    [commit]
  );

  const resetSettings = useCallback(() => {
    setSettings(DEFAULT_SETTINGS);
    commit(DEFAULT_SETTINGS);
  }, [commit]);

  return {
    settings,
    updateSetting,
    resetSettings,
  };
}
