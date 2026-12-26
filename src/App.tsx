import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { CollapsedNotch } from "./components/CollapsedNotch";
import { MediaCard } from "./components/MediaCard";
import { ReactiveWingBar } from "./components/ReactiveWings";
import { useArtworkColor } from "./hooks/useArtworkColor";
import { useAudioLevel } from "./hooks/useAudioLevel";
import { useMediaSession } from "./hooks/useMediaSession";
import { useNotchHover } from "./hooks/useNotchHover";
import { mediaApi } from "./services/mediaApi";
import { resolveAppBrand } from "./utils/appBrands";

const DEFAULT_NOTCH_WIDTH_PX = 96;

export function App() {
  const {
    track,
    positionMs,
    sessions,
    sourceMode,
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

  const hasMedia = Boolean(track) || sessions.length > 0;
  const isPlaying = track?.is_playing ?? false;
  const audioBands = useAudioLevel(isPlaying);
  const wingLengthDrive = Math.min(1, audioBands.bass * 0.68 + audioBands.mid * 0.32);
  const glowIntensity = Math.min(1, audioBands.mid * 0.72 + audioBands.high * 0.28);
  const { isExpanded, setHovered, setIsScrubbing, collapseNow } = useNotchHover(hasMedia);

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

  const showWings = hasMedia && isPlaying && !isExpanded;
  const maxWingPx = Math.max(40, (windowWidth - notchWidth) / 2);

  return (
    <main className="relative w-screen h-screen bg-transparent overflow-hidden">
      {/* Collapsed minibar (locked in): permanently anchored top-center */}
      <div className="pointer-events-none absolute inset-x-0 top-0 flex justify-center">
        <div
          className={`relative flex items-start justify-center origin-top transition-all ${
            isExpanded
              ? "duration-180 ease-in opacity-0 scale-90 -translate-y-2 pointer-events-none"
              : "duration-280 ease-[cubic-bezier(0.16,1,0.3,1)] opacity-100 scale-100 translate-y-0"
          }`}
        >
          <ReactiveWingBar
            side="left"
            active={showWings}
            level={wingLengthDrive}
            glowIntensity={glowIntensity}
            color={artAccent.color}
            glow={artAccent.glow}
            maxWingPx={maxWingPx}
          />

          <div
            ref={!isExpanded ? activeHitRef : undefined}
            onMouseEnter={() => setHovered(true)}
            onMouseLeave={() => setHovered(false)}
            className={`shrink-0 flex items-start justify-center ${
              isExpanded ? "pointer-events-none" : "pointer-events-auto"
            }`}
          >
            <CollapsedNotch
              hasMedia={hasMedia}
              showOutline={showWings}
              outlineColor={artAccent.color}
              outlineGlow={artAccent.glow}
              glowIntensity={glowIntensity}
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
            color={artAccent.color}
            glow={artAccent.glow}
            maxWingPx={maxWingPx}
          />
        </div>
      </div>

      {/* Expanded drawer: permanently anchored top-center with liquid unfold */}
      <div className="pointer-events-none absolute inset-x-0 top-0 flex justify-center">
        <div
          ref={isExpanded ? activeHitRef : undefined}
          onMouseEnter={() => setHovered(true)}
          onMouseLeave={() => setHovered(false)}
          className={`origin-top transition-all ${
            isExpanded
              ? "duration-340 ease-[cubic-bezier(0.16,1,0.3,1)] opacity-100 scale-y-100 scale-x-100 translate-y-0 pointer-events-auto"
              : "duration-210 ease-[cubic-bezier(0.4,0,1,1)] opacity-0 scale-y-35 scale-x-55 -translate-y-3 pointer-events-none"
          }`}
        >
          <MediaCard
            track={track}
            positionMs={positionMs}
            sessions={sessions}
            lockedSourceId={lockedSourceId}
            alwaysOnTop={alwaysOnTop}
            isExpanded={isExpanded}
            audioBands={audioBands}
            onSelectSource={handleSelectSource}
            onOpenApp={handleOpenApp}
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
