import { RotateCcw } from "lucide-react";
import logoDark from "../../assets/app_logo/Logo.png";
import logoLight from "../../assets/app_logo/Logo-light.png";

interface AboutTabProps {
  isLight: boolean;
  onReset: () => void;
}

export function AboutTab({ isLight, onReset }: AboutTabProps) {
  const titleCls = isLight ? "text-zinc-950" : "text-white";
  const subCls = isLight ? "text-zinc-500/75" : "text-white/30";
  const cardCls = isLight
    ? "border-black/[0.08] bg-white/60"
    : "border-white/[0.08] bg-white/[0.025]";
  const divCls = isLight ? "divide-black/[0.07]" : "divide-white/[0.07]";
  const rowKeyCls = isLight ? "text-zinc-500" : "text-white/40";
  const rowValCls = isLight ? "text-zinc-900" : "text-white/80";

  return (
    <div className="flex flex-col h-full">
      <div className="mb-3.5">
        <h2 className={`text-[14px] font-semibold tracking-[-0.01em] ${titleCls}`}>
          About
        </h2>
        <p className={`text-[11px] mt-0.5 ${subCls}`}>
          Native desktop media bar.
        </p>
      </div>

      {/* Hero logo showcase using the full Notchly artwork */}
      <div className={`border rounded-xl px-4 py-5 flex flex-col items-center justify-center gap-2 ${cardCls}`}>
        <img
          src={isLight ? logoLight : logoDark}
          alt="Notchly"
          draggable={false}
          className="h-[74px] w-auto object-contain select-none"
        />
        <div className="flex items-center gap-2">
          <span
            className={`px-2 py-0.5 rounded-full text-[9.5px] font-medium tabular-nums ${
              isLight ? "bg-black/[0.07] text-zinc-700" : "bg-white/10 text-white/65"
            }`}
          >
            v0.1.0
          </span>
        </div>
        <p className={`text-[11px] text-center max-w-[260px] ${subCls}`}>
          Built-in OS media controls—no logins or API keys.
        </p>
      </div>

      <div className={`mt-3 border rounded-xl divide-y px-3.5 text-[11.5px] ${cardCls} ${divCls}`}>
        <div className="flex items-center justify-between py-2.5">
          <span className={rowKeyCls}>Storage</span>
          <span className={`font-medium ${rowValCls}`}>Local only</span>
        </div>
        <div className="flex items-center justify-between py-2.5">
          <span className={rowKeyCls}>Visualizer</span>
          <span className={`font-medium ${rowValCls}`}>Audio reactive</span>
        </div>
      </div>

      <div className="mt-auto pt-2.5 flex justify-end">
        <button
          type="button"
          onClick={onReset}
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-medium transition cursor-pointer ${
            isLight
              ? "text-zinc-500 hover:text-zinc-950 hover:bg-black/[0.06]"
              : "text-white/40 hover:text-white/90 hover:bg-white/[0.07]"
          }`}
        >
          <RotateCcw className="w-3 h-3" strokeWidth={2} />
          <span>Reset all</span>
        </button>
      </div>
    </div>
  );
}
