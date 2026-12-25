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

  // Extract album-art dominant color for the expanded drawer, keeping brand color on the minibar.
  const drawerAccent = useArtworkColor(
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

  // Report the active element's logical hitbox to Rust so everything else stays click-through.
  const syncHitbox = useCallback(() => {
    const el = activeHitRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (!isExpanded && hasMedia) {
      setNotchWidth(Math.max(48, Math.round(rect.width)));
    }
    const padX = isExpanded ? -16 : -6;
    const padBottom = isExpanded ? 8 : 6;
    const nextWidth = Math.max(48, rect.width + padX * 2);
    void mediaApi.setHitbox({
      x: Math.max(0, rect.left - padX),
      y: 0,
      width: nextWidth,
      height: rect.height + padBottom,
    });
  }, [hasMedia, isExpanded]);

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

  const showWings = hasMedia && isPlaying && !isExpanded;
  const maxWingPx = Math.max(40, (windowWidth - notchWidth) / 2);

  return (
    <main className="w-screen h-screen bg-transparent overflow-hidden flex items-start justify-center">
      {/* Collapsed minibar (locked in): sleek straight FFT wings + liquid-dip notch */}
      <div
        className={`relative flex items-start justify-center origin-top transition-all ${
          isExpanded
            ? "duration-180 ease-in opacity-0 scale-90 -translate-y-2 pointer-events-none absolute top-0"
            : "duration-280 ease-[cubic-bezier(0.16,1,0.3,1)] opacity-100 scale-100 translate-y-0"
        }`}
      >
        <ReactiveWingBar
          side="left"
          active={showWings}
          level={wingLengthDrive}
          glowIntensity={glowIntensity}
          bassPunch={audioBands.bass}
          color={activeBrand.color}
          glow={activeBrand.glow}
          maxWingPx={maxWingPx}
        />

        <div
          ref={!isExpanded ? activeHitRef : undefined}
          onMouseEnter={() => setHovered(true)}
          onMouseLeave={() => setHovered(false)}
          className="shrink-0 flex items-start justify-center"
        >
          <CollapsedNotch
            hasMedia={hasMedia}
            showOutline={showWings}
            outlineColor={activeBrand.color}
            outlineGlow={activeBrand.glow}
            glowIntensity={glowIntensity}
            bassPunch={audioBands.bass}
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
          bassPunch={audioBands.bass}
          color={activeBrand.color}
          glow={activeBrand.glow}
          maxWingPx={maxWingPx}
        />
      </div>

      {/* Expanded drawer: PlayStation-grade liquid unfold + staggered reveal */}
      <div
        ref={isExpanded ? activeHitRef : undefined}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        className={`origin-top transition-all ${
          isExpanded
            ? "duration-340 ease-[cubic-bezier(0.16,1,0.3,1)] opacity-100 scale-y-100 scale-x-100 translate-y-0 pointer-events-auto"
            : "duration-210 ease-[cubic-bezier(0.4,0,1,1)] opacity-0 scale-y-35 scale-x-55 -translate-y-3 pointer-events-none absolute top-0"
        }`}
      >
        <MediaCard
          track={track}
          positionMs={positionMs}
          sessions={sessions}
          lockedSourceId={lockedSourceId}
          alwaysOnTop={alwaysOnTop}
          isExpanded={isExpanded}
          accentColor={drawerAccent.color}
          accentGlow={drawerAccent.glow}
          accentSoft={drawerAccent.soft}
          audioBands={audioBands}
          onSelectSource={handleSelectSource}
          onTogglePin={handleTogglePin}
          onCollapse={collapseNow}
          onTogglePlay={() => void togglePlay()}
          onNext={() => void nextTrack()}
          onPrev={() => void prevTrack()}
          onSeek={(ms) => void seekTo(ms)}
          onScrubChange={setIsScrubbing}
        />
      </div>
    </main>
  );
}

export default App;
