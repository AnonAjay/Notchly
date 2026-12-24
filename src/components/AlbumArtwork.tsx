import { useState } from "react";
import { Disc3, Music2 } from "lucide-react";

interface AlbumArtworkProps {
  src: string | null;
  alt: string;
  hasTrack: boolean;
  isPlaying: boolean;
}

/**
 * Displays album art with graceful disc/note fallbacks and automatic reset
 * when the artwork URL changes.
 */
export function AlbumArtwork({ src, alt, hasTrack, isPlaying }: AlbumArtworkProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const [lastSrc, setLastSrc] = useState<string | null>(src);

  if (src !== lastSrc) {
    setLastSrc(src);
    setImgFailed(false);
  }

  const showImage = Boolean(src) && !imgFailed;

  return (
    <div
      data-tauri-drag-region
      className="relative w-[54px] h-[54px] shrink-0 rounded-xl overflow-hidden bg-white/[0.06] border border-white/10 shadow-[0_4px_14px_rgba(0,0,0,0.4)] flex items-center justify-center"
    >
      {showImage ? (
        <img
          src={src!}
          alt={alt}
          draggable={false}
          data-tauri-drag-region
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
        />
      ) : hasTrack ? (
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
  );
}
