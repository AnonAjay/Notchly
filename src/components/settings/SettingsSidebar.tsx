import { Info, SlidersHorizontal, Sparkles } from "lucide-react";

export type SettingsTab = "appearance" | "behavior" | "about";

interface SettingsSidebarProps {
  active: SettingsTab;
  isLight: boolean;
  onSelect: (tab: SettingsTab) => void;
}

const ITEMS: { id: SettingsTab; label: string; Icon: typeof Sparkles }[] = [
  { id: "appearance", label: "Appearance", Icon: Sparkles },
  { id: "behavior", label: "Behavior", Icon: SlidersHorizontal },
  { id: "about", label: "About", Icon: Info },
];

/**
 * Narrow left navigation rail modeled after Apple System Settings & Wispr Flow.
 */
export function SettingsSidebar({
  active,
  isLight,
  onSelect,
}: SettingsSidebarProps) {
  return (
    <nav
      className={`w-[152px] shrink-0 border-r p-2.5 flex flex-col gap-0.5 ${
        isLight
          ? "border-black/[0.08] bg-black/[0.02]"
          : "border-white/[0.08] bg-white/[0.015]"
      }`}
    >
      {ITEMS.map(({ id, label, Icon }) => {
        const selected = active === id;
        const itemClass = selected
          ? isLight
            ? "bg-black/[0.09] text-zinc-950"
            : "bg-white/12 text-white"
          : isLight
            ? "text-zinc-600 hover:text-zinc-950 hover:bg-black/[0.05]"
            : "text-white/50 hover:text-white/85 hover:bg-white/[0.05]";

        return (
          <button
            key={id}
            type="button"
            onClick={() => onSelect(id)}
            className={`flex items-center gap-2 px-2.5 py-2 rounded-lg text-[12.5px] font-medium transition cursor-pointer text-left ${itemClass}`}
          >
            <Icon className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
            <span>{label}</span>
          </button>
        );
      })}
    </nav>
  );
}
