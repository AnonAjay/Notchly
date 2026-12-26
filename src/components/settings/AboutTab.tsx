import { ShieldCheck } from "lucide-react";
import logoDark from "../../assets/app_logo/Logo.png";
import logoLight from "../../assets/app_logo/Logo-light.png";

interface AboutTabProps {
  isLight: boolean;
}

const TRUST_ITEMS = [
  "No accounts or OAuth",
  "No API keys required",
  "No telemetry or tracking",
  "Runs 100% offline locally",
];

export function AboutTab({ isLight }: AboutTabProps) {
  const titleCls = isLight ? "text-zinc-950" : "text-white";
  const subCls = isLight ? "text-zinc-500/80" : "text-white/35";
  const bodyCls = isLight ? "text-zinc-600" : "text-white/55";
  const cardCls = isLight
    ? "border-black/[0.08] bg-white/60"
    : "border-white/[0.08] bg-white/[0.025]";
  const badgeCls = isLight
    ? "bg-black/[0.07] text-zinc-700"
    : "bg-white/10 text-white/70";
  const footerDividerCls = isLight ? "border-black/[0.07]" : "border-white/[0.07]";

  return (
    <div className="flex flex-col h-full">
      {/* Big logo hero + concise description */}
      <div className="flex flex-col items-center text-center pt-1 pb-3">
        <img
          src={isLight ? logoLight : logoDark}
          alt="Notchly"
          draggable={false}
          className="h-[84px] w-auto object-contain select-none"
        />

        <div className="flex items-center gap-2 mt-1">
          <span className={`text-[13px] font-semibold ${titleCls}`}>
            Notchly
          </span>
          <span className={`px-1.5 py-[1px] rounded-full text-[9.5px] font-medium tabular-nums ${badgeCls}`}>
            v0.1.0
          </span>
        </div>

        <p className={`text-[11px] mt-1.5 max-w-[320px] leading-relaxed ${bodyCls}`}>
          A minimal desktop media overlay built with Tauri v2. Controls any active
          player through native OS APIs (Windows SMTC / WASAPI and macOS AppleScript).
        </p>
      </div>

      {/* Privacy & transparency card ("what it doesn't do") */}
      <div className={`border rounded-xl p-3 ${cardCls}`}>
        <div className="flex items-center gap-1.5 mb-2">
          <ShieldCheck
            className={`w-3.5 h-3.5 ${isLight ? "text-emerald-600" : "text-emerald-400"}`}
            strokeWidth={2.2}
          />
          <span className={`text-[11px] font-semibold ${titleCls}`}>
            Privacy & what it doesn&apos;t do
          </span>
        </div>

        <div className="grid grid-cols-2 gap-x-3 gap-y-1.5">
          {TRUST_ITEMS.map((item) => (
            <div key={item} className="flex items-center gap-1.5">
              <span
                className={`w-1 h-1 rounded-full shrink-0 ${
                  isLight ? "bg-zinc-400" : "bg-white/30"
                }`}
              />
              <span className={`text-[10.5px] ${subCls}`}>{item}</span>
            </div>
          ))}
        </div>
      </div>

      {/* License & legitimacy footer */}
      <div
        className={`mt-auto pt-2.5 border-t flex items-center justify-between text-[10px] ${footerDividerCls} ${subCls}`}
      >
        <span>Open Source · MIT License</span>
        <span>Built with Tauri · React · Rust</span>
      </div>
    </div>
  );
}
