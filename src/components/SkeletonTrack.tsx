/**
 * Shimmering skeleton placeholder shown while initial OS media metadata loads
 * or when an active session hasn't reported track info yet.
 */
export function SkeletonTrack() {
  return (
    <div
      aria-label="Loading track"
      className="flex flex-col gap-2 w-full"
    >
      <div className="flex items-center gap-3 min-w-0 h-[48px]">
        <div className="pl-2.5 shrink-0">
          <div className="w-[44px] h-[44px] rounded-[10px] skeleton-shimmer border border-white/8" />
        </div>

        <div className="flex-1 min-w-0 flex flex-col gap-2 pr-2">
          <div className="h-[11px] w-[72%] rounded-full skeleton-shimmer" />
          <div className="h-[9px] w-[46%] rounded-full skeleton-shimmer" />
        </div>

        <div className="flex items-center gap-1.5 shrink-0 pr-0.5">
          <div className="w-5.5 h-5.5 rounded-full skeleton-shimmer" />
          <div className="w-7.5 h-7.5 rounded-full skeleton-shimmer" />
          <div className="w-5.5 h-5.5 rounded-full skeleton-shimmer" />
        </div>
      </div>

      <div className="flex items-center gap-2">
        <div className="w-7 h-[8px] rounded-full skeleton-shimmer shrink-0" />
        <div className="flex-1 h-[3px] rounded-full skeleton-shimmer" />
        <div className="w-7 h-[8px] rounded-full skeleton-shimmer shrink-0" />
      </div>
    </div>
  );
}
