export interface ExtractedColor {
  color: string;
  glow: string;
  soft: string;
}

const colorCache = new Map<string, ExtractedColor>();

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  return [h / 6, s, l];
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  if (s === 0) {
    const v = Math.round(l * 255);
    return [v, v, v];
  }
  const hue2rgb = (p: number, q: number, t: number) => {
    if (t < 0) t += 1;
    if (t > 1) t -= 1;
    if (t < 1 / 6) return p + (q - p) * 6 * t;
    if (t < 1 / 2) return q;
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
    return p;
  };
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  return [
    Math.round(hue2rgb(p, q, h + 1 / 3) * 255),
    Math.round(hue2rgb(p, q, h) * 255),
    Math.round(hue2rgb(p, q, h - 1 / 3) * 255),
  ];
}

/**
 * Extracts a vivid, balanced dominant accent color from album art using a tiny
 * offscreen canvas. Returns `null` if the image fails or is blocked by CORS.
 */
export async function extractArtColor(src: string): Promise<ExtractedColor | null> {
  const cached = colorCache.get(src);
  if (cached) return cached;

  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.decoding = "async";

    img.onload = () => {
      try {
        const size = 16;
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        if (!ctx) return resolve(null);

        ctx.drawImage(img, 0, 0, size, size);
        const { data } = ctx.getImageData(0, 0, size, size);

        let rSum = 0;
        let gSum = 0;
        let bSum = 0;
        let weightSum = 0;

        for (let i = 0; i < data.length; i += 4) {
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          const a = data[i + 3];
          if (a < 180) continue;

          const [, s, l] = rgbToHsl(r, g, b);
          // Favor vibrant mid-tone pixels over near-black or pure-white background pixels.
          if (l < 0.08 || l > 0.92) continue;
          const weight = 0.25 + s * 2.2 * (1 - Math.abs(l - 0.52) * 1.4);
          if (weight <= 0) continue;

          rSum += r * weight;
          gSum += g * weight;
          bSum += b * weight;
          weightSum += weight;
        }

        if (weightSum <= 0) return resolve(null);

        const [h, s, l] = rgbToHsl(
          rSum / weightSum,
          gSum / weightSum,
          bSum / weightSum
        );

        // Lift saturation and lightness gently so accents glow cleanly on dark glass.
        const [r, g, b] = hslToRgb(
          h,
          Math.min(0.88, Math.max(0.42, s * 1.15)),
          Math.min(0.66, Math.max(0.50, l))
        );

        const result: ExtractedColor = {
          color: `rgb(${r}, ${g}, ${b})`,
          glow: `rgba(${r}, ${g}, ${b}, 0.52)`,
          soft: `rgba(${r}, ${g}, ${b}, 0.16)`,
        };
        colorCache.set(src, result);
        if (colorCache.size > 40) {
          const first = colorCache.keys().next().value;
          if (first) colorCache.delete(first);
        }
        resolve(result);
      } catch {
        resolve(null);
      }
    };

    img.onerror = () => resolve(null);
    img.src = src;
  });
}
