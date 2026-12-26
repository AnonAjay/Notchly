import { useEffect, useState } from "react";

interface ReactiveWingBarProps {
  /** Whether wings should be expanded and reacting (playing && collapsed). */
  active: boolean;
  /** Length drive (`0.0..=1.0`, vocal-led blend of mid + bass + high). */
  level: number;
  /** Vocal/air glow intensity (`0.0..=1.0`). */
  glowIntensity: number;
  /** App brand / album-art hex color for the sleek straight wing line. */
  color: string;
  /** Matching soft glow rgba string. */
  glow: string;
  /** Available pixel width per side inside the capped 80% window. */
  maxWingPx: number;
  /** User-configured line thickness in px (1, 1.5, 2, or 2.5). */
  thickness: number;
  /** Which side of the center notch this straight wing attaches to. */
  side: "left" | "right";
}

const MIN_AUDIBLE_PX = 24;
const SILENT_THRESHOLD = 0.025;

/**
 * Sleek straight horizontal line flush at `y = 0` driven by real FFT bands:
 * - Expands proportionally with vocal, melodic, bass, and high frequencies
 * - Smoothly contracts to `0px` when silent or when the mainplayer is open
 * - Smoothly unfurls from `0px` when returning to the collapsed notch
 */
export function ReactiveWingBar({
  active,
  level,
  glowIntensity,
  color,
  glow,
  maxWingPx,
  thickness,
  side,
}: ReactiveWingBarProps) {
  const [unfolding, setUnfolding] = useState(false);

  // Give re-appearing wings a silky ease-out glide from 0px before switching to live tracking.
  useEffect(() => {
    if (active) {
      setUnfolding(true);
      const t = window.setTimeout(() => setUnfolding(false), 300);
      return () => window.clearTimeout(t);
    }
    setUnfolding(false);
  }, [active]);

  const usableMax = Math.max(MIN_AUDIBLE_PX, maxWingPx);
  const clampedLevel = Math.min(Math.max(level, 0), 1);
  const hasSound = active && clampedLevel > SILENT_THRESHOLD;

  const wingLength = hasSound
    ? Math.round(MIN_AUDIBLE_PX + clampedLevel * (usableMax - MIN_AUDIBLE_PX))
    : 0;

  const glowBlur = Math.round(6 + Math.min(Math.max(glowIntensity, 0), 1) * 14);

  const widthTransition = !active
    ? "width 220ms cubic-bezier(0.4, 0, 0.2, 1)"
    : unfolding
      ? "width 280ms cubic-bezier(0.16, 1, 0.3, 1)"
      : "width 85ms ease-out";

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none flex items-start h-3 ${
        side === "left" ? "justify-end -mr-[1px]" : "justify-start -ml-[1px]"
      } ${
        active
          ? "opacity-100 transition-opacity duration-220 delay-75"
          : "opacity-0 transition-opacity duration-160"
      }`}
    >
      <div
        className={side === "left" ? "rounded-l-full" : "rounded-r-full"}
        style={{
          width: `${wingLength}px`,
          height: `${thickness}px`,
          backgroundColor: color,
          boxShadow: hasSound ? `0 1px ${glowBlur}px ${glow}` : "none",
          transition: `${widthTransition}, box-shadow 140ms ease-out, background-color 280ms ease`,
        }}
      />
    </div>
  );
}
