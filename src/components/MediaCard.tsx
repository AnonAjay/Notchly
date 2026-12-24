import { useRef, useState } from "react";
import { Disc3, Music2, Pause, SkipBack, SkipForward, Play } from "lucide-react";
import { MarqueeText } from "./MarqueeText";
import type { TrackInfo } from "../types/media";

interface MediaCardProps {
  track: TrackInfo | null;
  positionMs: number;
  isLocked: boolean;
  onTogglePlay: () => void;
  onNext: () => void;
  onPrev: () => void;
  onSeek: (positionMs: number) => void;
}

function formatTime(ms: number): string {
  if (!Number.isFinite(ms) || ms < 0) return "0:00";
  const totalSeconds = Math.floor(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
}

export function MediaCard({
  track,
  positionMs,
  isLocked,
  onTogglePlay,
  onNext,
  onPrev,
  onSeek,
}: MediaCardProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const [lastArtSrc, setLastArtSrc] = useState<string | null>(null);
  const [scrubRatio, setScrubRatio] = useState<number | null>(null);
  const progressRef = useRef<HTMLDivElement>(null);

  const artworkSrc = track?.artwork_url_or_base64 ?? null;
  if (artworkSrc !== lastArtSrc) {
    setLastArtSrc(artworkSrc);
    setImgFailed(false);
  }

  const durationMs = track?.duration_ms ?? 0;
  const liveRatio =
    durationMs > 0 ? Math.min(Math.max(positionMs / durationMs, 0), 1) : 0;
  const displayRatio = scrubRatio ?? liveRatio;
  const displayPosMs =
    scrubRatio !== null ? Math.round(scrubRatio * durationMs) : positionMs;

  const computeRatioFromClientX = (clientX: number): number => {
    const bar = progressRef.current;
    if (!bar) return 0;
    const rect = bar.getBoundingClientRect();
    if (rect.width <= 0) return 0;
    return Math.min(Math.max((clientX - rect.left) / rect.width, 0), 1);
  };

  const handleSeekPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!track || durationMs <= 0) return;
    e.stopPropagation();
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    setScrubRatio(computeRatioFromClientX(e.clientX));
  };

  const handleSeekPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (scrubRatio === null) return;
    e.stopPropagation();
    setScrubRatio(computeRatioFromClientX(e.clientX));
  };

  const handleSeekPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (scrubRatio === null) return;
    e.stopPropagation();
    const finalRatio = computeRatioFromClientX(e.clientX);
    setScrubRatio(null);
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    onSeek(finalRatio * durationMs);
  };

  const isPlaying = track?.is_playing ?? false;
  const showArtwork = Boolean(artworkSrc) && !imgFailed;

  return (
    <div className="relative w-full h-full flex items-center justify-center p-2.5 group">
      {/* Ambient glow layer behind the card (ready for dynamic album-art color extraction) */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-3 rounded-3xl blur-xl transition-opacity duration-700 ${
          isPlaying ? "ambient-glow-playing" : "opacity-25"
        }`}
        style={{
          background:
            "radial-gradient(65% 110% at 22% 35%, var(--glow-primary), transparent 72%), radial-gradient(60% 100% at 84% 70%, var(--glow-secondary), transparent 74%)",
        }}
      />

      {/* Main frosted-glass floating bar */}
      <div
        data-tauri-drag-region
        className="relative z-10 w-full h-full flex flex-col justify-between rounded-2xl bg-zinc-950/68 backdrop-blur-2xl border border-white/12 px-2.5 py-2 shadow-[0_10px_30px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.14)] transition-colors duration-300 group-hover:bg-zinc-950/76 group-hover:border-white/18"
      >
        {/* Top row: Artwork + Metadata + Hover-reveal controls */}
        <div
          data-tauri-drag-region
          className="flex items-center gap-2.5 min-w-0 flex-1"
        >
          {/* Album art thumbnail */}
          <div
            data-tauri-drag-region
            className="relative w-[54px] h-[54px] shrink-0 rounded-xl overflow-hidden bg-white/[0.06] border border-white/10 shadow-[0_4px_14px_rgba(0,0,0,0.4)] flex items-center justify-center"
          >
            {showArtwork ? (
              <img
                src={artworkSrc!}
                alt={track?.album || track?.title || "Album art"}
                draggable={false}
                data-tauri-drag-region
                onError={() => setImgFailed(true)}
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
              />
            ) : track ? (
              <Disc3
                data-tauri-drag-region
                className={`w-6 h-6 text-white/45 ${isPlaying ? "animate-[spin_6s_linear_infinite]" : ""}`}
                strokeWidth={1.6}
              />
            ) : (
              <Music2
                data-tauri-drag-region
                className="w-5 h-5 text-white/30"
                strokeWidth={1.6}
              />
            )}
          </div>

          {/* Center track info & source badge */}
          <div
            data-tauri-drag-region
            className="relative flex-1 min-w-0 flex flex-col justify-center gap-0.5 pr-1"
          >
            <div
              data-tauri-drag-region
              className="flex items-center gap-1.5 min-w-0"
            >
              {track ? (
                <>
                  <span
                    data-tauri-drag-region
                    className={`inline-flex items-center gap-1 px-1.5 py-[1px] rounded-full text-[9px] font-medium tracking-wide uppercase border shrink-0 ${
                      isPlaying
                        ? "bg-white/10 border-white/15 text-white/80"
                        : "bg-white/[0.05] border-white/8 text-white/45"
                    }`}
                  >
                    <span
                      data-tauri-drag-region
                      className={`w-1.5 h-1.5 rounded-full ${
                        isPlaying
                          ? "bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.8)]"
                          : "bg-white/30"
                      }`}
                    />
                    {track.source_app}
                    {isLocked ? " · Lock" : ""}
                  </span>
                  <span
                    data-tauri-drag-region
                    className="text-[9.5px] tabular-nums text-white/38 opacity-0 group-hover:opacity-100 transition-opacity duration-200 ml-auto shrink-0"
                  >
                    {durationMs > 0
                      ? `${formatTime(displayPosMs)} / ${formatTime(durationMs)}`
                      : ""}
                  </span>
                </>
              ) : (
                <span
                  data-tauri-drag-region
                  className="text-[9.5px] uppercase tracking-[0.14em] text-white/35 font-medium"
                >
                  nowbar
                </span>
              )}
            </div>

            {track ? (
              <>
                <MarqueeText
                  text={track.title || "Untitled"}
                  className="text-[13px] leading-[1.25] font-semibold text-white/95 tracking-[-0.01em]"
                />
                <MarqueeText
                  text={track.artist || track.album || track.source_app}
                  className="text-[11px] leading-[1.2] text-white/55 font-normal"
                />
              </>
            ) : (
              <>
                <div
                  data-tauri-drag-region
                  className="text-[12.5px] font-medium text-white/65 leading-tight"
                >
                  Nothing playing
                </div>
                <div
                  data-tauri-drag-region
                  className="text-[10.5px] text-white/32 leading-tight"
                >
                  Start Spotify, Music, or a browser tab
                </div>
              </>
            )}
          </div>

          {/* Right slot: subtle equalizer indicator fading into hover-reveal controls */}
          {track && (
            <div className="relative shrink-0 w-[86px] h-8 flex items-center justify-end">
              {/* Resting minimalist live waveform / timestamp */}
              <div
                data-tauri-drag-region
                className="absolute inset-0 flex items-center justify-end gap-2 pr-1 opacity-100 group-hover:opacity-0 group-focus-within:opacity-0 transition-opacity duration-200 pointer-events-none"
              >
                {isPlaying ? (
                  <div className="flex items-end gap-[2.5px] h-3.5">
                    <span
                      className="eq-bar w-[2px] h-full rounded-full bg-white/70"
                      style={{ animationDelay: "0ms" }}
                    />
                    <span
                      className="eq-bar w-[2px] h-full rounded-full bg-white/85"
                      style={{ animationDelay: "180ms" }}
                    />
                    <span
                      className="eq-bar w-[2px] h-full rounded-full bg-white/60"
                      style={{ animationDelay: "360ms" }}
                    />
                  </div>
                ) : (
                  <span className="text-[10px] tabular-nums text-white/38 font-medium">
                    Paused
                  </span>
                )}
              </div>

              {/* Hover-reveal transport controls */}
              <div
                onMouseDown={(e) => e.stopPropagation()}
                className="flex items-center gap-0.5 opacity-0 translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 group-focus-within:opacity-100 group-focus-within:translate-x-0 transition-all duration-200"
              >
                <button
                  type="button"
                  aria-label="Previous track"
                  onClick={onPrev}
                  className="w-6.5 h-6.5 rounded-full flex items-center justify-center text-white/70 hover:text-white hover:bg-white/12 active:scale-92 transition cursor-pointer"
                >
                  <SkipBack className="w-3.5 h-3.5 fill-current" />
                </button>
                <button
                  type="button"
                  aria-label={isPlaying ? "Pause" : "Play"}
                  onClick={onTogglePlay}
                  className="w-7.5 h-7.5 rounded-full flex items-center justify-center bg-white/92 text-zinc-950 hover:bg-white active:scale-92 shadow-[0_2px_10px_rgba(255,255,255,0.22)] transition cursor-pointer"
                >
                  {isPlaying ? (
                    <Pause className="w-3.5 h-3.5 fill-current" />
                  ) : (
                    <Play className="w-3.5 h-3.5 fill-current translate-x-[0.5px]" />
                  )}
                </button>
                <button
                  type="button"
                  aria-label="Next track"
                  onClick={onNext}
                  className="w-6.5 h-6.5 rounded-full flex items-center justify-center text-white/70 hover:text-white hover:bg-white/12 active:scale-92 transition cursor-pointer"
                >
                  <SkipForward className="w-3.5 h-3.5 fill-current" />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Interactive thin seek / progress bar */}
        <div
          ref={progressRef}
          role="slider"
          aria-label="Playback progress"
          aria-valuemin={0}
          aria-valuemax={durationMs}
          aria-valuenow={displayPosMs}
          onMouseDown={(e) => e.stopPropagation()}
          onPointerDown={handleSeekPointerDown}
          onPointerMove={handleSeekPointerMove}
          onPointerUp={handleSeekPointerUp}
          onPointerCancel={() => setScrubRatio(null)}
          className={`relative h-2.5 flex items-center mt-1 ${
            track && durationMs > 0 ? "cursor-pointer group/bar" : "pointer-events-none opacity-35"
          }`}
        >
          <div className="w-full h-[2.5px] group-hover/bar:h-[4.5px] rounded-full bg-white/14 overflow-hidden transition-[height] duration-150">
            <div
              className="h-full rounded-full transition-[width] duration-150 ease-linear"
              style={{
                width: `${(displayRatio * 100).toFixed(2)}%`,
                background:
                  "linear-gradient(90deg, rgba(255,255,255,0.72), var(--accent-color))",
              }}
            />
          </div>
          {track && durationMs > 0 && (
            <span
              className="pointer-events-none absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-2.5 h-2.5 rounded-full bg-white shadow-[0_0_8px_rgba(255,255,255,0.85)] opacity-0 group-hover/bar:opacity-100 transition-opacity duration-150"
              style={{ left: `${(displayRatio * 100).toFixed(2)}%` }}
            />
          )}
        </div>
      </div>
    </div>
  );
}
