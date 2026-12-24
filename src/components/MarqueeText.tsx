import { useEffect, useRef, useState } from "react";

interface MarqueeTextProps {
  text: string;
  className?: string;
}

/**
 * Displays text cleanly truncated, and smoothly scrolls horizontally only when
 * the content overflows its container width.
 */
export function MarqueeText({ text, className = "" }: MarqueeTextProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLSpanElement>(null);
  const [overflowPx, setOverflowPx] = useState(0);

  useEffect(() => {
    const container = containerRef.current;
    const span = textRef.current;
    if (!container || !span) return;

    const measure = () => {
      const diff = span.scrollWidth - container.clientWidth;
      setOverflowPx(diff > 4 ? Math.ceil(diff + 12) : 0);
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(container);
    return () => observer.disconnect();
  }, [text]);

  const isOverflowing = overflowPx > 0;
  const durationSec = Math.max(6, Math.min(18, 4 + overflowPx / 18));

  return (
    <div
      ref={containerRef}
      data-tauri-drag-region
      className={`overflow-hidden w-full ${isOverflowing ? "marquee-mask" : ""} ${className}`}
    >
      <span
        ref={textRef}
        data-tauri-drag-region
        className={`marquee-track ${isOverflowing ? "is-overflowing" : "truncate block"}`}
        style={
          isOverflowing
            ? ({
                "--marquee-distance": `-${overflowPx}px`,
                "--marquee-duration": `${durationSec.toFixed(1)}s`,
              } as React.CSSProperties)
            : undefined
        }
      >
        {text}
      </span>
    </div>
  );
}
