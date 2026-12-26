interface ToggleSwitchProps {
  checked: boolean;
  onChange: () => void;
  ariaLabel: string;
  isLight?: boolean;
}

/**
 * Clean Apple-style pill toggle with exact `left-[2px]` knob anchoring.
 */
export function ToggleSwitch({
  checked,
  onChange,
  ariaLabel,
  isLight = false,
}: ToggleSwitchProps) {
  const trackClass = checked
    ? isLight
      ? "bg-zinc-900"
      : "bg-white"
    : isLight
      ? "bg-black/14 hover:bg-black/20"
      : "bg-white/14 hover:bg-white/20";

  const knobClass = checked
    ? isLight
      ? "translate-x-[16px] bg-white"
      : "translate-x-[16px] bg-zinc-950"
    : isLight
      ? "translate-x-0 bg-white"
      : "translate-x-0 bg-white/85";

  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      onClick={onChange}
      className={`relative w-9 h-5 rounded-full shrink-0 transition-colors duration-200 cursor-pointer focus:outline-none ${trackClass}`}
    >
      <span
        className={`absolute left-[2px] top-[2px] w-4 h-4 rounded-full transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] shadow-[0_1px_4px_rgba(0,0,0,0.28)] ${knobClass}`}
      />
    </button>
  );
}
