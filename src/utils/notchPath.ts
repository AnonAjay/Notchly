export interface NotchPaths {
  /** Open SVG stroke path running from left wing tip around the shape to right wing tip. */
  stroke: string;
  /** Closed SVG path flush at `y = 0` for `clip-path` frosted-glass fills. */
  fill: string;
  /** Total SVG width including left and right sweeping flares. */
  width: number;
  /** Total SVG height. */
  height: number;
}

/**
 * Generates a pure continuous liquid-dip S-curve (no straight vertical walls)
 * for the collapsed notch, flowing smoothly into the straight `y = 0` wings.
 */
export function buildLiquidDipPaths(
  innerWidth: number,
  height = 28,
  flare = 28,
  strokeWidth = 1.5
): NotchPaths {
  const half = strokeWidth / 2;
  const width = innerWidth + flare * 2;
  const yTop = half;
  const yBot = height - half;
  // Pull the curve inward to meet at the center (`0px` flat bottom) for a single icon,
  // and hug tightly with a minimal flat span for 2–3 icons.
  const bellyInset = Math.min(innerWidth / 2, 11);
  const xL = flare + bellyInset;
  const xR = width - flare - bellyInset;

  const stroke = [
    `M 0 ${yTop}`,
    `C ${flare * 0.56} ${yTop}, ${flare * 0.72} ${yBot}, ${xL} ${yBot}`,
    `L ${xR} ${yBot}`,
    `C ${width - flare * 0.72} ${yBot}, ${width - flare * 0.56} ${yTop}, ${width} ${yTop}`,
  ].join(" ");

  // Close the fill tightly along the top edge (`y = 0`) so backdrop blur matches the silhouette.
  const fill = `${stroke} L ${width} 0 L 0 0 Z`;

  return { stroke, fill, width, height };
}

/**
 * Generates a sculpted drawer silhouette with smooth tangent-continuous top ears
 * and generous rounded bottom corners matching the collapsed liquid dip.
 */
export function buildLiquidDrawerPaths(
  innerWidth: number,
  height = 96,
  flare = 28,
  earDrop = 26,
  bottomRadius = 22,
  strokeWidth = 1.75
): NotchPaths {
  const half = strokeWidth / 2;
  const width = innerWidth + flare * 2;
  const yTop = half;
  const yBot = height - half;
  const xL = flare;
  const xR = width - flare;
  const yEarEnd = yTop + earDrop;
  const yWallEnd = yBot - bottomRadius;

  const stroke = [
    `M 0 ${yTop}`,
    `C ${flare * 0.58} ${yTop}, ${xL} ${yTop + earDrop * 0.16}, ${xL} ${yEarEnd}`,
    `L ${xL} ${yWallEnd}`,
    `Q ${xL} ${yBot}, ${xL + bottomRadius} ${yBot}`,
    `L ${xR - bottomRadius} ${yBot}`,
    `Q ${xR} ${yBot}, ${xR} ${yWallEnd}`,
    `L ${xR} ${yEarEnd}`,
    `C ${xR} ${yTop + earDrop * 0.16}, ${width - flare * 0.58} ${yTop}, ${width} ${yTop}`,
  ].join(" ");

  const fill = `${stroke} L ${width} 0 L 0 0 Z`;

  return { stroke, fill, width, height };
}
