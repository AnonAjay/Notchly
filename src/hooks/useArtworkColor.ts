import { useEffect, useState } from "react";
import { extractArtColor, type ExtractedColor } from "../utils/extractArtColor";

/**
 * Returns the dominant vivid color extracted from the active track's album art,
 * gracefully falling back to the app brand color while loading or when unavailable.
 */
export function useArtworkColor(
  artworkSrc: string | null,
  fallbackColor: string,
  fallbackGlow: string
): ExtractedColor {
  const [extracted, setExtracted] = useState<{
    src: string;
    value: ExtractedColor;
  } | null>(null);

  useEffect(() => {
    if (!artworkSrc) return;
    let cancelled = false;

    void extractArtColor(artworkSrc).then((result) => {
      if (!cancelled && result) {
        setExtracted({ src: artworkSrc, value: result });
      }
    });

    return () => {
      cancelled = true;
    };
  }, [artworkSrc]);

  if (artworkSrc && extracted?.src === artworkSrc) {
    return extracted.value;
  }

  return {
    color: fallbackColor,
    glow: fallbackGlow,
    soft: "rgba(255, 255, 255, 0.10)",
  };
}
