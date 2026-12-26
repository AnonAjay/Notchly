export type ThemeMode = "dark" | "light";
export type ColorMode = "album" | "brand" | "custom";
export type ExpandTrigger = "hover" | "click";
export type LineThickness = 1 | 1.5 | 2 | 2.5;
export type WingReach = 50 | 75 | 100;

export interface NowbarSettings {
  theme: ThemeMode;
  reactiveLines: boolean;
  colorMode: ColorMode;
  customColor: string;
  lineThickness: LineThickness;
  wingReach: WingReach;
  expandTrigger: ExpandTrigger;
  hideWhenIdle: boolean;
}

export const DEFAULT_SETTINGS: NowbarSettings = {
  theme: "dark",
  reactiveLines: true,
  colorMode: "album",
  customColor: "#38BDF8",
  lineThickness: 1.5,
  wingReach: 100,
  expandTrigger: "hover",
  hideWhenIdle: false,
};

export const CUSTOM_COLOR_SWATCHES = [
  "#38BDF8", // Sky
  "#1DB954", // Spotify Green
  "#FA2D48", // Apple Rose
  "#A855F7", // Violet
  "#FF8800", // Amber
  "#F8FAFC", // Pure White
] as const;

export const THICKNESS_OPTIONS: LineThickness[] = [1, 1.5, 2, 2.5];
export const REACH_OPTIONS: WingReach[] = [50, 75, 100];

export function hexToGlow(hex: string, alpha = 0.52): string {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return `rgba(255, 255, 255, ${alpha})`;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  if ([r, g, b].some(Number.isNaN)) return `rgba(255, 255, 255, ${alpha})`;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function parseRgb(input: string): [number, number, number] | null {
  const hexMatch = input.trim().match(/^#([0-9a-f]{6})$/i);
  if (hexMatch) {
    const h = hexMatch[1];
    return [
      parseInt(h.slice(0, 2), 16),
      parseInt(h.slice(2, 4), 16),
      parseInt(h.slice(4, 6), 16),
    ];
  }
  const rgbMatch = input.match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
  if (rgbMatch) {
    return [
      Number(rgbMatch[1]),
      Number(rgbMatch[2]),
      Number(rgbMatch[3]),
    ];
  }
  return null;
}

/**
 * Computes a high-contrast contrary/inverted accent color for Light theme so
 * reactive lines and borders stay crisp against pale frosted surfaces.
 */
export function invertAccentForLight(
  color: string,
  fallbackGlow: string
): { color: string; glow: string } {
  const rgb = parseRgb(color);
  if (!rgb) {
    return { color: "#18181b", glow: fallbackGlow };
  }

  let ir = 255 - rgb[0];
  let ig = 255 - rgb[1];
  let ib = 255 - rgb[2];

  // Keep luminance comfortably dark enough to stand out clearly on `#f5f5f7`.
  const lum = (0.299 * ir + 0.587 * ig + 0.114 * ib) / 255;
  if (lum > 0.65) {
    const scale = 0.58 / lum;
    ir = Math.round(ir * scale);
    ig = Math.round(ig * scale);
    ib = Math.round(ib * scale);
  }

  return {
    color: `rgb(${ir}, ${ig}, ${ib})`,
    glow: `rgba(${ir}, ${ig}, ${ib}, 0.42)`,
  };
}
