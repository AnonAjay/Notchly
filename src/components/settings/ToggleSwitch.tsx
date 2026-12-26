interface ToggleSwitchProps {
  checked: boolean;
  onChange: () => void;
  ariaLabel: string;
}

/**
 * Clean Apple-style pill toggle with exact `left-0` knob anchoring.
 */
export function ToggleSwitch({ checked, onChange, ariaLabel }: ToggleSwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      onClick={onChange}
      className={`relative w-9 h-5 rounded-full shrink-0 transition-colors duration-200 cursor-pointer focus:outline-none ${
        checked ? "bg-white" : "bg-white/14 hover:bg-white/20"
      }`}
    >
      <span
        className={`absolute left-[2px] top-[2px] w-4 h-4 rounded-full transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] shadow-[0_1px_4px_rgba(0,0,0,0.35)] ${
          checked ? "translate-x-[16px] bg-zinc-950" : "translate-x-0 bg-white/85"
        }`}
      />
    </button>
  );
}
