interface AmbientGlowProps {
  isPlaying: boolean;
}

/**
 * Blurred radial CSS gradient halo behind the floating media card.
 * Driven by `--glow-primary` and `--glow-secondary` for easy dynamic theming.
 */
export function AmbientGlow({ isPlaying }: AmbientGlowProps) {
  return (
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
  );
}
