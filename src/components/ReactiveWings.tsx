interface ReactiveWingBarProps {
  /** Whether wings should be visible and reacting (playing && collapsed). */
  active: boolean;
  /** Normalized bass/amplitude energy in `0.0..=1.0`. */
  level: number;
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
 * Sleek straight horizontal line flush at `y = 0` that expands/contracts
 * symmetrically from bass amplitude and joins seamlessly into the notch's
 * continuous curved outline.
 */
export function ReactiveWingBar({
  active,
  level,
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

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none flex items-start h-3 transition-opacity duration-220 ${
        side === "left" ? "justify-end -mr-[1px]" : "justify-start -ml-[1px]"
      } ${active ? "opacity-100" : "opacity-0"}`}
    >
      <div
        className={`h-[2.5px] transition-[width] duration-75 ease-out ${
          side === "left" ? "rounded-l-full" : "rounded-r-full"
        }`}
        style={{
          width: `${wingLength}px`,
          backgroundColor: color,
          boxShadow: `0 1px 10px ${glow}`,
        }}
      />
    </div>
  );
}
