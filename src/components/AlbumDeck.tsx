import { useState } from "react";
import { Disc3, Music2 } from "lucide-react";
import { AppBrandIcon } from "./AppBrandIcon";
import type { SessionInfo, TrackInfo } from "../types/media";
import { resolveAppBrand } from "../utils/appBrands";

interface AlbumDeckProps {
  track: TrackInfo | null;
  sessions: SessionInfo[];
  isPlaying: boolean;
  bassLevel: number;
  onOpenApps: () => void;
}

/**
 * Interactive album-art card stack:
 * - Resting: crisp 44×44 artwork thumbnail (subtle bass scale while playing).
 * - Hover (single app): dark frosted veil revealing the active app's logo filling the card.
 * - Hover (2+ apps): tight, unclipped playing-card fan colored with each app's brand color.
 * - Click: opens the Live Apps view inside the mainbar.
 */
export function AlbumDeck({
  track,
  sessions,
  isPlaying,
  bassLevel,
  onOpenApps,
}: AlbumDeckProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const [lastSrc, setLastSrc] = useState<string | null>(null);

  const src = track?.artwork_url_or_base64 ?? null;
  if (src !== lastSrc) {
    setLastSrc(src);
    setImgFailed(false);
  }

  const activeBrand = track
    ? resolveAppBrand(track.source_id, track.source_app, track)
    : resolveAppBrand("", "", null);

  // Pick up to 2 background sessions for the fanned playing-card stack.
  const backgroundSessions = sessions
    .filter((s) => s.id !== track?.source_id)
    .slice(0, 2);
  const showBackCard1 = backgroundSessions.length >= 1;
  const showBackCard2 = backgroundSessions.length >= 2;

  const backBrand1 = showBackCard1
    ? resolveAppBrand(backgroundSessions[0].id, backgroundSessions[0].name, null)
    : null;
  const backBrand2 = showBackCard2
    ? resolveAppBrand(backgroundSessions[1].id, backgroundSessions[1].name, null)
    : null;

  const artScale = isPlaying ? 1 + bassLevel * 0.035 : 1;
  const showImage = Boolean(src) && !imgFailed;

  return (
    <button
      type="button"
      onClick={onOpenApps}
      aria-label={
        sessions.length > 1
          ? `View ${sessions.length} live apps`
          : "View live apps"
      }
      className="relative w-[44px] h-[44px] shrink-0 group/deck cursor-pointer focus:outline-none"
    >
      {/* Back card 2 (deepest card — brand color fill, gentle angle, stays inside bar bounds) */}
      {showBackCard2 && backBrand2 && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[10px] border border-white/25 shadow-[0_2px_8px_rgba(0,0,0,0.4)] origin-bottom transition-all duration-260 ease-[cubic-bezier(0.16,1,0.3,1)] -rotate-[4deg] -translate-x-1 opacity-80 group-hover/deck:-rotate-[10deg] group-hover/deck:-translate-x-2.5 group-hover/deck:opacity-100"
          style={{ backgroundColor: backBrand2.color }}
        />
      )}

      {/* Back card 1 (middle card — brand color fill, gentle angle, stays inside bar bounds) */}
      {showBackCard1 && backBrand1 && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[10px] border border-white/25 shadow-[0_2px_8px_rgba(0,0,0,0.4)] origin-bottom transition-all duration-240 ease-[cubic-bezier(0.16,1,0.3,1)] -rotate-[2deg] -translate-x-0.5 opacity-90 group-hover/deck:-rotate-[5deg] group-hover/deck:-translate-x-1.5 group-hover/deck:opacity-100"
          style={{ backgroundColor: backBrand1.color }}
        />
      )}

      {/* Front album card */}
      <span
        className="relative z-10 flex w-full h-full items-center justify-center rounded-[10px] overflow-hidden bg-white/[0.06] border border-white/14 shadow-[0_4px_14px_rgba(0,0,0,0.48)] transition-transform duration-150 ease-out"
        style={{ transform: `scale(${artScale.toFixed(3)})` }}
      >
        {showImage ? (
          <img
            src={src!}
            alt={track?.album || track?.title || "Album art"}
            draggable={false}
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover transition-all duration-220 group-hover/deck:scale-105 group-hover/deck:opacity-20"
          />
        ) : track ? (
          <Disc3
            className={`w-5 h-5 text-white/45 transition-opacity duration-200 group-hover/deck:opacity-15 ${
              isPlaying ? "animate-[spin_6s_linear_infinite]" : ""
            }`}
            strokeWidth={1.6}
          />
        ) : (
          <Music2
            className="w-5 h-5 text-white/30 transition-opacity duration-200 group-hover/deck:opacity-15"
            strokeWidth={1.6}
          />
        )}

        {/* Hover reveal: solid brand-colored card with crisp centered app logo */}
        <span
          aria-hidden="true"
          className="absolute inset-0 flex items-center justify-center opacity-0 scale-90 group-hover/deck:opacity-100 group-hover/deck:scale-100 transition-all duration-200"
          style={{ backgroundColor: activeBrand.color }}
        >
          <AppBrandIcon
            kind={activeBrand.kind}
            color="#0a0a0c"
            active
            className="w-6 h-6"
          />
        </span>
      </span>
    </button>
  );
}
