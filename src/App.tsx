import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { CollapsedNotch } from "./components/CollapsedNotch";
import { MediaCard } from "./components/MediaCard";
import { ReactiveWingBar } from "./components/ReactiveWings";
import { useArtworkColor } from "./hooks/useArtworkColor";
import { useAudioLevel } from "./hooks/useAudioLevel";
import { useMediaSession } from "./hooks/useMediaSession";
import { useNotchHover } from "./hooks/useNotchHover";
import { useSettings } from "./hooks/useSettings";
import { mediaApi } from "./services/mediaApi";
import { hexToGlow, invertAccentForLight } from "./types/settings";
import { resolveAppBrand } from "./utils/appBrands";

const DEFAULT_NOTCH_WIDTH_PX = 96;

export function App() {
  const {
    track,
    positionMs,
    sessions,
    sourceMode,
    isLoading,
    togglePlay,
    nextTrack,
    prevTrack,
    seekTo,
    toggleShuffle,
    cycleRepeat,
    setVolume,
    toggleMute,
    setSourceMode,
  } = useMediaSession();

  const { settings } = useSettings();
  const hasMedia = Boolean(track) || sessions.length > 0;
  const isPlaying = track?.is_playing ?? false;
  const audioBands = useAudioLevel(isPlaying && settings.reactiveLines);
  const wingLengthDrive = audioBands.level;
  const glowIntensity = audioBands.level;
  const { isExpanded, setHovered, setIsScrubbing, openNow, collapseNow } =
    useNotchHover(hasMedia, settings.expandTrigger);

  const [alwaysOnTop, setAlwaysOnTop] = useState(true);

  const lockedSourceId = sourceMode.mode === "locked" ? sourceMode.value : null;
  const activeBrand = track
    ? resolveAppBrand(track.source_id, track.source_app, track)
    : resolveAppBrand("", "", null);

  // Extract album-art dominant color for the collapsed minibar outline and reactive lines,
  // falling back cleanly to the app brand color.
  const artAccent = useArtworkColor(
    track?.artwork_url_or_base64 ?? null,
    activeBrand.color,
    activeBrand.glow
  );

  const activeHitRef = useRef<HTMLDivElement>(null);
  const [windowWidth, setWindowWidth] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth : 800
  );
  const [notchWidth, setNotchWidth] = useState(DEFAULT_NOTCH_WIDTH_PX);

  // Keep Pin-on-Top state synced with the system tray menu.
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

  // Track overlay window width so wings mathematically fill available space inside the 80% cap.
  useEffect(() => {
    const updateWidth = () => setWindowWidth(window.innerWidth);
    updateWidth();
    window.addEventListener("resize", updateWidth);
    return () => window.removeEventListener("resize", updateWidth);
  }, []);

  // Report the active element's unscaled logical hitbox centered in the overlay window
  // so click-through stays exact even mid-transition.
  const syncHitbox = useCallback(() => {
    const el = activeHitRef.current;
    if (!el) return;
    const rawW = el.offsetWidth;
    const rawH = el.offsetHeight;
    if (rawW <= 0 || rawH <= 0) return;

    if (!isExpanded && hasMedia) {
      setNotchWidth(Math.max(48, Math.round(rawW)));
    }
    const padX = isExpanded ? 4 : -6;
    const padBottom = isExpanded ? 8 : 6;
    const left = (windowWidth - rawW) / 2;
    const nextWidth = Math.max(48, rawW + padX * 2);
    void mediaApi.setHitbox({
      x: Math.max(0, left - padX),
      y: 0,
      width: nextWidth,
      height: rawH + padBottom,
    });
  }, [hasMedia, isExpanded, windowWidth]);

  useLayoutEffect(() => {
    syncHitbox();
    const el = activeHitRef.current;
    if (!el) return;
    const observer = new ResizeObserver(() => syncHitbox());
    observer.observe(el);
    return () => observer.disconnect();
  }, [syncHitbox, sessions.length, track?.source_id]);

  // Re-sync hitbox after the expand/collapse liquid transition settles.
  useEffect(() => {
    const t = window.setTimeout(syncHitbox, 360);
    return () => window.clearTimeout(t);
  }, [isExpanded, syncHitbox]);

  const handleSelectSource = useCallback(
    (sourceId: string) => {
      if (lockedSourceId === sourceId) {
        void setSourceMode({ mode: "auto" });
      } else {
        void setSourceMode({ mode: "locked", value: sourceId });
      }
    },
    [lockedSourceId, setSourceMode]
  );

  const handleTogglePin = useCallback(() => {
    void mediaApi.toggleAlwaysOnTop().then(setAlwaysOnTop).catch(() => {});
  }, []);

  const handleOpenApp = useCallback((sourceId: string) => {
    void mediaApi.openMediaApp(sourceId).catch(() => {});
  }, []);

  const handleOpenSettings = useCallback(() => {
    void mediaApi.openSettingsWindow().catch(() => {});
  }, []);

  // Resolve active accent color from user preference, inverting for crisp contrast in Light theme.
  const baseAccent =
    settings.colorMode === "brand"
      ? { color: activeBrand.color, glow: activeBrand.glow }
      : settings.colorMode === "custom"
        ? { color: settings.customColor, glow: hexToGlow(settings.customColor) }
        : { color: artAccent.color, glow: artAccent.glow };

  const isLight = settings.theme === "light";
  const activeAccent = isLight
    ? invertAccentForLight(baseAccent.color, baseAccent.glow)
    : baseAccent;

  const showWings = hasMedia && isPlaying && settings.reactiveLines && !isExpanded;
  const shouldHideIdle = !hasMedia && settings.hideWhenIdle;
  const fullWingBudget = Math.max(40, (windowWidth - notchWidth) / 2);
  const maxWingPx = Math.max(40, fullWingBudget * (settings.wingReach / 100));
  // Match exact minibar border/line accent while playing so the shape shift reads as one surface.
  const mainbarBorderColor =
    isPlaying && settings.reactiveLines
      ? activeAccent.color
      : isLight
        ? "rgba(0, 0, 0, 0.12)"
        : "rgba(255, 255, 255, 0.14)";
  const collapsedScaleX = Math.max(0.18, Math.min(0.42, notchWidth / 396));

  return (
    <main className="relative w-screen h-screen bg-transparent overflow-hidden">
      {/* Collapsed minibar: wings smoothly retract to 0px into the notch before the mainbar unfolds */}
      <div
        className={`pointer-events-none absolute inset-x-0 top-0 flex justify-center transition-opacity duration-200 ${
          shouldHideIdle ? "opacity-0" : "opacity-100"
        }`}
      >
        <div
          className={`relative flex items-start justify-center origin-top transition-all ${
            isExpanded
              ? "duration-220 ease-[cubic-bezier(0.4,0,0.2,1)] opacity-0 scale-95 pointer-events-none"
              : "duration-280 ease-[cubic-bezier(0.16,1,0.3,1)] opacity-100 scale-100"
          }`}
          style={{ transitionDelay: isExpanded ? "0ms" : "80ms" }}
        >
          <ReactiveWingBar
            side="left"
            active={showWings}
            level={wingLengthDrive}
            glowIntensity={glowIntensity}
            color={activeAccent.color}
            glow={activeAccent.glow}
            maxWingPx={maxWingPx}
            thickness={settings.lineThickness}
          />

          <div
            ref={!isExpanded ? activeHitRef : undefined}
            onMouseEnter={() => setHovered(true)}
            onMouseLeave={() => setHovered(false)}
            onClick={() => {
              if (settings.expandTrigger === "click" && hasMedia) {
                openNow();
              }
            }}
            className={`shrink-0 flex items-start justify-center ${
              isExpanded || shouldHideIdle
                ? "pointer-events-none"
                : "pointer-events-auto"
            } ${settings.expandTrigger === "click" && hasMedia ? "cursor-pointer" : ""}`}
          >
            <CollapsedNotch
              hasMedia={hasMedia}
              showOutline={showWings}
              outlineColor={activeAccent.color}
              outlineGlow={activeAccent.glow}
              glowIntensity={glowIntensity}
              thickness={settings.lineThickness}
              isLight={isLight}
              sessions={sessions}
              activeTrack={track}
              lockedSourceId={lockedSourceId}
              onSelectSource={handleSelectSource}
            />
          </div>

          <ReactiveWingBar
            side="right"
            active={showWings}
            level={wingLengthDrive}
            glowIntensity={glowIntensity}
            color={activeAccent.color}
            glow={activeAccent.glow}
            maxWingPx={maxWingPx}
            thickness={settings.lineThickness}
          />
        </div>
      </div>

      {/* Expanded mainbar: morphs smoothly out of the exact notch size & border color */}
      <div className="pointer-events-none absolute inset-x-0 top-0 flex justify-center">
        <div
          ref={isExpanded ? activeHitRef : undefined}
          onMouseEnter={() => setHovered(true)}
          onMouseLeave={() => setHovered(false)}
          className={`origin-top ${isExpanded ? "pointer-events-auto" : "pointer-events-none"}`}
          style={{
            opacity: isExpanded ? 1 : 0,
            transform: isExpanded
              ? "scaleX(1) scaleY(1) translateY(0)"
              : `scaleX(${collapsedScaleX.toFixed(3)}) scaleY(0.32) translateY(-2px)`,
            transition: isExpanded
              ? "transform 340ms cubic-bezier(0.16, 1, 0.3, 1) 70ms, opacity 180ms ease 60ms"
              : "transform 240ms cubic-bezier(0.4, 0, 0.2, 1), opacity 190ms ease 60ms",
          }}
        >
          <MediaCard
            track={track}
            positionMs={positionMs}
            sessions={sessions}
            lockedSourceId={lockedSourceId}
            alwaysOnTop={alwaysOnTop}
            isExpanded={isExpanded}
            isLoading={isLoading}
            isLight={isLight}
            borderColor={mainbarBorderColor}
            audioBands={audioBands}
            onSelectSource={handleSelectSource}
            onOpenApp={handleOpenApp}
            onOpenSettings={handleOpenSettings}
            onTogglePin={handleTogglePin}
            onCollapse={collapseNow}
            onTogglePlay={() => void togglePlay()}
            onNext={() => void nextTrack()}
            onPrev={() => void prevTrack()}
            onSeek={(ms) => void seekTo(ms)}
            onToggleShuffle={() => void toggleShuffle()}
            onCycleRepeat={() => void cycleRepeat()}
            onChangeVolume={(vol) => void setVolume(vol)}
            onToggleMute={() => void toggleMute()}
            onScrubChange={setIsScrubbing}
          />
        </div>
      </div>
    </main>
  );
}

export default App;
