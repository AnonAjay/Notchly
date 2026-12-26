import { AudioWaveform, RotateCcw } from "lucide-react";

interface AboutTabProps {
  onReset: () => void;
}

export function AboutTab({ onReset }: AboutTabProps) {
  return (
    <div className="flex flex-col h-full">
      <div className="mb-4">
        <h2 className="text-[14px] font-semibold text-white tracking-[-0.01em]">
          About
        </h2>
        <p className="text-[11.5px] text-white/45 mt-0.5">
          Native OS media overlay powered by Tauri v2.
        </p>
      </div>

      <div className="border border-white/[0.08] rounded-xl bg-white/[0.025] p-4 flex items-center gap-3.5">
        <div className="w-11 h-11 rounded-xl bg-white/[0.08] border border-white/12 flex items-center justify-center shrink-0">
          <AudioWaveform className="w-5 h-5 text-white/90" strokeWidth={2} />
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-[14px] font-semibold text-white">nowbar</span>
            <span className="px-1.5 py-0.5 rounded-full text-[9.5px] font-medium bg-white/10 text-white/70 tabular-nums">
              v0.1.0
            </span>
          </div>
          <p className="text-[11.5px] text-white/50 mt-0.5 leading-relaxed">
            Zero-API, zero-OAuth desktop media control using Windows SMTC + WASAPI
            and macOS AppleScript.
          </p>
        </div>
      </div>

      <div className="mt-3 border border-white/[0.08] rounded-xl bg-white/[0.025] divide-y divide-white/[0.07] px-3.5 text-[11.5px]">
        <div className="flex items-center justify-between py-2.5">
          <span className="text-white/50">Storage</span>
          <span className="text-white/80 font-medium">Local only</span>
        </div>
        <div className="flex items-center justify-between py-2.5">
          <span className="text-white/50">Audio reactivity</span>
          <span className="text-white/80 font-medium">RMS + Peak AGC</span>
        </div>
      </div>

      <div className="mt-auto pt-3 flex justify-end">
        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-medium text-white/45 hover:text-white/90 hover:bg-white/[0.07] transition cursor-pointer"
        >
          <RotateCcw className="w-3 h-3" strokeWidth={2} />
          <span>Reset all settings</span>
        </button>
      </div>
    </div>
  );
}
