export type ColorMode = "album" | "brand" | "custom";
export type ExpandTrigger = "hover" | "click";
export type LineThickness = 1 | 1.5 | 2 | 2.5;
export type WingReach = 50 | 75 | 100;

export interface NowbarSettings {
  reactiveLines: boolean;
  colorMode: ColorMode;
  customColor: string;
  lineThickness: LineThickness;
  wingReach: WingReach;
  expandTrigger: ExpandTrigger;
  hideWhenIdle: boolean;
}

export const DEFAULT_SETTINGS: NowbarSettings = {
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
