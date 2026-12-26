import { Info, SlidersHorizontal, Sparkles } from "lucide-react";

export type SettingsTab = "appearance" | "behavior" | "about";

interface SettingsSidebarProps {
  active: SettingsTab;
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
export function SettingsSidebar({ active, onSelect }: SettingsSidebarProps) {
  return (
    <nav className="w-[152px] shrink-0 border-r border-white/[0.08] p-2.5 flex flex-col gap-0.5 bg-white/[0.015]">
      {ITEMS.map(({ id, label, Icon }) => {
        const selected = active === id;
        return (
          <button
            key={id}
            type="button"
            onClick={() => onSelect(id)}
            className={`flex items-center gap-2 px-2.5 py-2 rounded-lg text-[12.5px] font-medium transition cursor-pointer text-left ${
              selected
                ? "bg-white/12 text-white"
                : "text-white/50 hover:text-white/85 hover:bg-white/[0.05]"
            }`}
          >
            <Icon className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
            <span>{label}</span>
          </button>
        );
      })}
    </nav>
  );
}
