import { Music2 } from "lucide-react";
import amazonMusicLogo from "../assets/logos/amazon-music.svg";
import appleMusicLogo from "../assets/logos/apple-music.svg";
import arcLogo from "../assets/logos/arc.svg";
import braveLogo from "../assets/logos/brave.svg";
import chromeLogo from "../assets/logos/chrome.svg";
import deezerLogo from "../assets/logos/deezer.svg";
import edgeLogo from "../assets/logos/edge.svg";
import firefoxLogo from "../assets/logos/firefox.svg";
import gaanaLogo from "../assets/logos/gaana.svg";
import jiosaavnLogo from "../assets/logos/jiosaavn.svg";
import operaLogo from "../assets/logos/opera.svg";
import safariLogo from "../assets/logos/safari.svg";
import soundcloudLogo from "../assets/logos/soundcloud.svg";
import spotifyLogo from "../assets/logos/spotify.svg";
import tidalLogo from "../assets/logos/tidal.svg";
import vivaldiLogo from "../assets/logos/vivaldi.svg";
import vlcLogo from "../assets/logos/vlc.svg";
import youtubeLogo from "../assets/logos/youtube.svg";
import youtubeMusicLogo from "../assets/logos/youtube-music.svg";
import type { BrandKind } from "../utils/appBrands";

const LOGO_URLS: Partial<Record<BrandKind, string>> = {
  spotify: spotifyLogo,
  youtube: youtubeLogo,
  "youtube-music": youtubeMusicLogo,
  "apple-music": appleMusicLogo,
  jiosaavn: jiosaavnLogo,
  gaana: gaanaLogo,
  "amazon-music": amazonMusicLogo,
  vlc: vlcLogo,
  tidal: tidalLogo,
  deezer: deezerLogo,
  soundcloud: soundcloudLogo,
  chrome: chromeLogo,
  edge: edgeLogo,
  firefox: firefoxLogo,
  brave: braveLogo,
  opera: operaLogo,
  safari: safariLogo,
  vivaldi: vivaldiLogo,
  arc: arcLogo,
};

interface AppBrandIconProps {
  kind: BrandKind;
  color: string;
  active: boolean;
  className?: string;
}

/**
 * Renders the local vector logo from `src/assets/logos/` via CSS mask so every
 * icon tints cleanly in brand color when active and neutral muted when inactive.
 */
export function AppBrandIcon({
  kind,
  color,
  active,
  className = "w-3 h-3",
}: AppBrandIconProps) {
  const url = LOGO_URLS[kind];

  if (!url) {
    return (
      <Music2
        className={`${className} shrink-0 transition-colors duration-200`}
        style={active ? { color } : undefined}
        strokeWidth={2.1}
      />
    );
  }

  return (
    <span
      role="img"
      aria-label={kind}
      className={`block ${className} shrink-0 transition-colors duration-200`}
      style={{
        backgroundColor: active ? color : "currentColor",
        WebkitMaskImage: `url("${url}")`,
        WebkitMaskSize: "contain",
        WebkitMaskRepeat: "no-repeat",
        WebkitMaskPosition: "center",
        maskImage: `url("${url}")`,
        maskSize: "contain",
        maskRepeat: "no-repeat",
        maskPosition: "center",
      }}
    />
  );
}
