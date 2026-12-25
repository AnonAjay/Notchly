interface ReactiveWingBarProps {
  /** Whether wings should be visible and reacting (playing && collapsed). */
  active: boolean;
  /** Length drive (`0.0..=1.0`, weighted bass + vocal presence). */
  level: number;
  /** Vocal/air glow intensity (`0.0..=1.0`). */
  glowIntensity: number;
  /** Bass thickness bloom (`0.0..=1.0`). */
  bassPunch: number;
  /** App brand hex color for the sleek straight wing line. */
  color: string;
  /** Matching soft glow rgba string. */
  glow: string;
  /** Available pixel width per side inside the capped 80% window. */
  maxWingPx: number;
  /** Which side of the center notch this straight wing attaches to. */
  side: "left" | "right";
}

const MIN_WING_PX = 40;

/**
 * Sleek straight horizontal line flush at `y = 0` driven by real FFT bands:
 * - length tracks bass + kick energy (with vocal floor so intros stay alive)
 * - glow radius/intensity breathes with vocals/mids + highs
 * - subtle thickness bloom responds to kick hits
 */
export function ReactiveWingBar({
  active,
  level,
  glowIntensity,
  bassPunch,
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

  const thickness = active ? 2.5 + Math.min(Math.max(bassPunch, 0), 1) * 0.75 : 2.5;
  const glowBlur = Math.round(6 + Math.min(Math.max(glowIntensity, 0), 1) * 14);

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none flex items-start h-3 transition-opacity duration-220 ${
        side === "left" ? "justify-end -mr-[1px]" : "justify-start -ml-[1px]"
      } ${active ? "opacity-100" : "opacity-0"}`}
    >
      <div
        className={`transition-[width,height] duration-75 ease-out ${
          side === "left" ? "rounded-l-full" : "rounded-r-full"
        }`}
        style={{
          width: `${wingLength}px`,
          height: `${thickness.toFixed(2)}px`,
          backgroundColor: color,
          boxShadow: `0 1px ${glowBlur}px ${glow}`,
        }}
      />
    </div>
  );
}
