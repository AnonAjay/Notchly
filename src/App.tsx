import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { CollapsedNotch } from "./components/CollapsedNotch";
import { MediaCard } from "./components/MediaCard";
import { ReactiveWingBar } from "./components/ReactiveWings";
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
  const { isExpanded, setHovered, setIsScrubbing } = useNotchHover(hasMedia);

  const lockedSourceId = sourceMode.mode === "locked" ? sourceMode.value : null;
  const activeBrand = track
    ? resolveAppBrand(track.source_id, track.source_app, track)
    : resolveAppBrand("", "", null);

  const activeHitRef = useRef<HTMLDivElement>(null);
  const [windowWidth, setWindowWidth] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth : 800
  );
  const [notchWidth, setNotchWidth] = useState(DEFAULT_NOTCH_WIDTH_PX);

  // Track overlay window width so wings mathematically fill available space inside the 80% cap.
  useEffect(() => {
    const updateWidth = () => setWindowWidth(window.innerWidth);
    updateWidth();
    window.addEventListener("resize", updateWidth);
    return () => window.removeEventListener("resize", updateWidth);
  }, []);

  // Measure the active interactive element (collapsed notch or expanded drawer) and
  // report its exact logical hitbox to Rust so everything else stays click-through.
  const syncHitbox = useCallback(() => {
    const el = activeHitRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (!isExpanded && hasMedia) {
      setNotchWidth(Math.max(48, Math.round(rect.width)));
    }
    const padX = isExpanded ? -16 : -6;
    const padBottom = isExpanded ? 6 : 6;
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

  // Re-sync hitbox after the expand/collapse CSS transition settles.
  useEffect(() => {
    const t = window.setTimeout(syncHitbox, 260);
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

  const showWings = hasMedia && isPlaying && !isExpanded;
  const maxWingPx = Math.max(40, (windowWidth - notchWidth) / 2);

  return (
    <main className="w-screen h-screen bg-transparent overflow-hidden flex items-start justify-center">
      {/* Collapsed state: sleek left/right straight reactive wings + center notch */}
      <div
        className={`relative flex items-start justify-center transition-all duration-220 ease-out ${
          isExpanded
            ? "opacity-0 scale-95 -translate-y-1 pointer-events-none absolute top-0"
            : "opacity-100 scale-100 translate-y-0"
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

      {/* Expanded state: flush top-edge control drawer */}
      <div
        ref={isExpanded ? activeHitRef : undefined}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        className={`origin-top transition-all duration-260 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          isExpanded
            ? "opacity-100 scale-y-100 scale-x-100 translate-y-0 pointer-events-auto"
            : "opacity-0 scale-y-50 scale-x-75 -translate-y-2 pointer-events-none absolute top-0"
        }`}
      >
        <MediaCard
          track={track}
          positionMs={positionMs}
          brandColor={activeBrand.color}
          glowColor={activeBrand.glow}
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
