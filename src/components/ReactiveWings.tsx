interface ReactiveWingBarProps {
  /** Whether wings should be expanded and reacting (playing && collapsed). */
  active: boolean;
  /** Length drive (`0.0..=1.0`, weighted bass + vocal presence). */
  level: number;
  /** Vocal/air glow intensity (`0.0..=1.0`). */
  glowIntensity: number;
  /** App brand / album-art hex color for the sleek straight wing line. */
  color: string;
  /** Matching soft glow rgba string. */
  glow: string;
  /** Available pixel width per side inside the capped 80% window. */
  maxWingPx: number;
  /** Which side of the center notch this straight wing attaches to. */
  side: "left" | "right";
}

const MIN_WING_PX = 40;
const LINE_THICKNESS_PX = 1.5;

/**
 * Sleek straight horizontal line flush at `y = 0` driven by real FFT bands:
 * - Retracts smoothly right to `0px` on expand (into the center notch)
 * - Unfurls smoothly back outward on collapse
 * - Constant 1.5px thickness with vocal/air glow modulation
 */
export function ReactiveWingBar({
  active,
  level,
  glowIntensity,
  color,
  glow,
  maxWingPx,
  side,
}: ReactiveWingBarProps) {
  const usableMax = Math.max(MIN_WING_PX, maxWingPx);
  const clampedLevel = Math.min(Math.max(level, 0), 1);
  const wingLength = active
    ? Math.round(MIN_WING_PX + clampedLevel * (usableMax - MIN_WING_PX))
    : 0;

  const glowBlur = Math.round(6 + Math.min(Math.max(glowIntensity, 0), 1) * 14);

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none flex items-start h-3 ${
        side === "left" ? "justify-end -mr-[1px]" : "justify-start -ml-[1px]"
      } ${
        active
          ? "opacity-100 transition-opacity duration-220 delay-100"
          : "opacity-0 transition-opacity duration-160 delay-140"
      }`}
    >
      <div
        className={
          side === "left" ? "rounded-l-full" : "rounded-r-full"
        }
        style={{
          width: `${wingLength}px`,
          height: `${LINE_THICKNESS_PX}px`,
          backgroundColor: color,
          boxShadow: active ? `0 1px ${glowBlur}px ${glow}` : "none",
          transition: active
            ? "width 90ms ease-out, box-shadow 120ms ease-out, background-color 280ms ease"
            : "width 220ms cubic-bezier(0.4, 0, 0.2, 1), box-shadow 180ms ease, background-color 280ms ease",
        }}
      />
    </div>
  );
}
