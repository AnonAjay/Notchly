import { Disc3, Globe, Music2, PlaySquare } from "lucide-react";
import type { BrandKind } from "../utils/appBrands";

interface AppBrandIconProps {
  kind: BrandKind;
  color: string;
  active: boolean;
}

/**
 * Compact curated vector icon representing an active media application.
 */
export function AppBrandIcon({ kind, color, active }: AppBrandIconProps) {
  const style = active ? { color } : undefined;
  const cls = "w-3 h-3 shrink-0 transition-colors duration-200";

  if (kind === "spotify") {
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" className={cls} style={style}>
        <path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm4.58 14.42a.75.75 0 0 1-1.03.25c-2.82-1.72-6.37-2.11-10.55-1.16a.75.75 0 1 1-.33-1.46c4.57-1.05 8.49-.6 11.66 1.34a.75.75 0 0 1 .25 1.03Zm1.47-3.27a.94.94 0 0 1-1.29.31c-3.23-1.99-8.16-2.56-11.98-1.4a.94.94 0 0 1-.55-1.8c4.37-1.33 9.8-.68 13.51 1.6a.94.94 0 0 1 .31 1.29Zm.13-3.41c-3.88-2.3-10.28-2.52-13.98-1.39a1.12 1.12 0 1 1-.65-2.15c4.25-1.29 11.31-1.04 15.77 1.61a1.12 1.12 0 1 1-1.14 1.93Z" />
      </svg>
    );
  }

  if (kind === "youtube") {
    return <PlaySquare className={cls} style={style} strokeWidth={2.2} />;
  }

  if (kind === "apple-music" || kind === "soundcloud" || kind === "deezer") {
    return <Music2 className={cls} style={style} strokeWidth={2.2} />;
  }

  if (kind === "vlc" || kind === "tidal") {
    return <Disc3 className={cls} style={style} strokeWidth={2.2} />;
  }

  if (
    kind === "chrome" ||
    kind === "edge" ||
    kind === "firefox" ||
    kind === "brave" ||
    kind === "safari"
  ) {
    return <Globe className={cls} style={style} strokeWidth={2.1} />;
  }

  return <Music2 className={cls} style={style} strokeWidth={2.1} />;
}
