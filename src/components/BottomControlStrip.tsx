import { useRef, useState } from "react";
import {
  Pin,
  PinOff,
  Repeat,
  Repeat1,
  Settings,
  Shuffle,
  Volume1,
  Volume2,
  VolumeX,
} from "lucide-react";
import type { RepeatMode } from "../types/media";

interface BottomControlStripProps {
  shuffleActive: boolean | null;
  repeatMode: RepeatMode;
  canShuffle: boolean;
  canRepeat: boolean;
  volume: number | null;
  isMuted: boolean | null;
  alwaysOnTop: boolean;
  settingsActive?: boolean;
  isLight?: boolean;
  onToggleShuffle: () => void;
  onCycleRepeat: () => void;
  onChangeVolume: (volume: number) => void;
  onToggleMute: () => void;
  onTogglePin: () => void;
  onOpenSettings: () => void;
  onScrubChange?: (scrubbing: boolean) => void;
}

/**
 * Collapsible sub-drawer at the bottom of the mainbar:
 * - Extreme left (app-specific): Shuffle & Repeat
 * - Center: Mute toggle & per-app Volume slider (scroll-wheel + drag % readout)
 * - Extreme right (global): Pin on Top & Settings
 */
export function BottomControlStrip({
  shuffleActive,
  repeatMode,
  canShuffle,
  canRepeat,
  volume,
  isMuted,
  alwaysOnTop,
  settingsActive = false,
  isLight = false,
  onToggleShuffle,
  onCycleRepeat,
  onChangeVolume,
  onToggleMute,
  onTogglePin,
  onOpenSettings,
  onScrubChange,
}: BottomControlStripProps) {
  const sliderRef = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState(false);
  const lastEmitRef = useRef<number>(0);

  const effectiveVol = volume ?? 1;
  const muted = isMuted ?? effectiveVol <= 0.001;
  const displayVol = muted ? 0 : effectiveVol;
  const volPct = Math.round(displayVol * 100);

  const ratioFromX = (clientX: number): number => {
    const el = sliderRef.current;
    if (!el) return 0;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return 0;
    return Math.min(Math.max((clientX - rect.left) / rect.width, 0), 1);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    onScrubChange?.(true);
    lastEmitRef.current = performance.now();
    onChangeVolume(ratioFromX(e.clientX));
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging) return;
    e.stopPropagation();
    const now = performance.now();
    if (now - lastEmitRef.current < 35) return;
    lastEmitRef.current = now;
    onChangeVolume(ratioFromX(e.clientX));
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging) return;
    e.stopPropagation();
    setDragging(false);
    onScrubChange?.(false);
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    onChangeVolume(ratioFromX(e.clientX));
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    e.stopPropagation();
    const step = e.deltaY < 0 ? 0.05 : -0.05;
    onChangeVolume(Math.min(Math.max(displayVol + step, 0), 1));
  };

  const isShuffleOn = Boolean(shuffleActive);
  const isRepeatOn = repeatMode !== "off";

  const dividerCls = isLight ? "border-black/[0.08]" : "border-white/8";
  const disabledCls = isLight
    ? "text-zinc-400/55 cursor-not-allowed"
    : "text-white/20 cursor-not-allowed";
  const activeBtnCls = isLight
    ? "text-zinc-950 bg-black/[0.10] cursor-pointer"
    : "text-white bg-white/12 cursor-pointer";
  const idleBtnCls = isLight
    ? "text-zinc-600 hover:text-zinc-950 hover:bg-black/[0.08] cursor-pointer"
    : "text-white/55 hover:text-white hover:bg-white/10 cursor-pointer";
  const dotCls = isLight ? "bg-zinc-950" : "bg-white";

  return (
    <div
      onMouseDown={(e) => e.stopPropagation()}
      className={`flex items-center justify-between gap-2 pt-1.5 border-t ${dividerCls}`}
    >
      {/* Extreme left: per-app playback modes (Shuffle & Repeat) */}
      <div className="flex items-center gap-0.5 shrink-0">
        <button
          type="button"
          disabled={!canShuffle}
          aria-label="Toggle shuffle"
          title={canShuffle ? "Shuffle" : "Shuffle unavailable for this app"}
          onClick={onToggleShuffle}
          className={`relative w-6 h-6 rounded-full flex items-center justify-center transition ${
            !canShuffle ? disabledCls : isShuffleOn ? activeBtnCls : idleBtnCls
          }`}
        >
          <Shuffle className="w-3 h-3" strokeWidth={2.1} />
          {canShuffle && isShuffleOn && (
            <span className={`absolute bottom-0.5 w-1 h-1 rounded-full ${dotCls}`} />
          )}
        </button>

        <button
          type="button"
          disabled={!canRepeat}
          aria-label="Cycle repeat mode"
          title={
            !canRepeat
              ? "Repeat unavailable for this app"
              : `Repeat: ${repeatMode}`
          }
          onClick={onCycleRepeat}
          className={`relative w-6 h-6 rounded-full flex items-center justify-center transition ${
            !canRepeat ? disabledCls : isRepeatOn ? activeBtnCls : idleBtnCls
          }`}
        >
          {repeatMode === "one" ? (
            <Repeat1 className="w-3 h-3" strokeWidth={2.1} />
          ) : (
            <Repeat className="w-3 h-3" strokeWidth={2.1} />
          )}
          {canRepeat && isRepeatOn && (
            <span className={`absolute bottom-0.5 w-1 h-1 rounded-full ${dotCls}`} />
          )}
        </button>
      </div>

      {/* Center: Mute + Per-app Volume slider (hover/drag % + scroll wheel) */}
      <div onWheel={handleWheel} className="flex items-center gap-1.5 group/vol">
        <button
          type="button"
          aria-label={muted ? "Unmute app" : "Mute app"}
          onClick={onToggleMute}
          className={`w-5.5 h-5.5 rounded-full flex items-center justify-center transition cursor-pointer shrink-0 ${idleBtnCls}`}
        >
          {muted ? (
            <VolumeX
              className={`w-3.5 h-3.5 ${isLight ? "text-zinc-400" : "text-white/45"}`}
              strokeWidth={2.1}
            />
          ) : displayVol < 0.5 ? (
            <Volume1 className="w-3.5 h-3.5" strokeWidth={2.1} />
          ) : (
            <Volume2 className="w-3.5 h-3.5" strokeWidth={2.1} />
          )}
        </button>

        <div
          ref={sliderRef}
          role="slider"
          aria-label="App volume"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={volPct}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={() => {
            setDragging(false);
            onScrubChange?.(false);
          }}
          className="relative w-[92px] h-3.5 flex items-center cursor-pointer group/vbar"
        >
          <div
            className={`w-full h-[2.5px] group-hover/vbar:h-[4px] rounded-full overflow-hidden transition-[height] duration-150 ${
              isLight ? "bg-black/[0.12]" : "bg-white/14"
            }`}
          >
            <div
              className={`h-full rounded-full ${isLight ? "bg-zinc-900" : "bg-white/85"}`}
              style={{ width: `${volPct}%` }}
            />
          </div>
          <span
            className={`pointer-events-none absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-2.5 h-2.5 rounded-full transition-opacity duration-150 ${
              isLight
                ? "bg-zinc-900 shadow-[0_0_6px_rgba(0,0,0,0.3)]"
                : "bg-white shadow-[0_0_8px_rgba(255,255,255,0.75)]"
            } ${dragging ? "opacity-100" : "opacity-0 group-hover/vbar:opacity-100"}`}
            style={{ left: `${volPct}%` }}
          />
        </div>

        <span
          className={`w-6 text-[9.5px] tabular-nums text-right leading-none transition-opacity duration-150 ${
            isLight ? "text-zinc-500" : "text-white/45"
          } ${dragging ? "opacity-100" : "opacity-0 group-hover/vol:opacity-100"}`}
        >
          {volPct}%
        </span>
      </div>

      {/* Extreme right: global utilities (Pin & Settings) */}
      <div className="flex items-center gap-0.5 shrink-0">
        <button
          type="button"
          aria-label={alwaysOnTop ? "Unpin from top" : "Pin on top"}
          title={alwaysOnTop ? "Pinned on top" : "Pin on top"}
          onClick={onTogglePin}
          className={`w-6 h-6 rounded-full flex items-center justify-center transition ${
            alwaysOnTop ? activeBtnCls : idleBtnCls
          }`}
        >
          {alwaysOnTop ? (
            <Pin className="w-3 h-3" strokeWidth={2.2} />
          ) : (
            <PinOff className="w-3 h-3" strokeWidth={2.2} />
          )}
        </button>

        <button
          type="button"
          aria-label="Settings"
          title="Settings"
          onClick={onOpenSettings}
          className={`w-6 h-6 rounded-full flex items-center justify-center transition ${
            settingsActive ? activeBtnCls : idleBtnCls
          }`}
        >
          <Settings className="w-3 h-3" strokeWidth={2.1} />
        </button>
      </div>
    </div>
  );
}
