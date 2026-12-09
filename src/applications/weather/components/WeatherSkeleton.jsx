import { AlertCircle, RefreshCw, WifiOff } from "lucide-react";

export function WeatherDashboardSkeleton() {
  return (
    <div className="space-y-4 animate-pulse px-4 sm:px-6 pb-8">
      {/* Hero Skeleton */}
      <div className="flex flex-col items-center pt-4 pb-2 space-y-2.5">
        <div className="h-3 w-20 rounded-full bg-white/15" />
        <div className="h-7 w-40 rounded-full bg-white/20" />
        <div className="h-16 w-28 rounded-2xl bg-white/20" />
        <div className="h-4 w-24 rounded-full bg-white/15" />
        <div className="h-3.5 w-28 rounded-full bg-white/12" />
      </div>

      {/* Hourly Skeleton */}
      <div className="rounded-[18px] bg-white/[0.08] border border-white/15 p-4 space-y-3">
        <div className="h-3 w-64 rounded-full bg-white/15" />
        <div className="h-[1px] bg-white/10" />
        <div className="flex gap-4 overflow-hidden">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="flex flex-col items-center gap-2 shrink-0 w-10">
              <div className="h-3 w-7 rounded bg-white/15" />
              <div className="h-6 w-6 rounded-full bg-white/15" />
              <div className="h-3.5 w-6 rounded bg-white/15" />
            </div>
          ))}
        </div>
      </div>

      {/* Bento Skeleton */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5">
        <div className="lg:col-span-5 h-80 rounded-[18px] bg-white/[0.08] border border-white/15" />
        <div className="lg:col-span-7 grid grid-cols-2 gap-3.5">
          <div className="h-36 rounded-[18px] bg-white/[0.08] border border-white/15" />
          <div className="h-36 rounded-[18px] bg-white/[0.08] border border-white/15" />
          <div className="h-36 rounded-[18px] bg-white/[0.08] border border-white/15" />
          <div className="h-36 rounded-[18px] bg-white/[0.08] border border-white/15" />
        </div>
      </div>
    </div>
  );
}

export function WeatherStatusBanner({ isOnline, error, isStale, onRetry }) {
  if (!error && isOnline && !isStale) return null;

  return (
    <div className="mx-4 sm:mx-6 mb-3 rounded-[14px] px-3.5 py-2.5 bg-amber-500/18 border border-amber-300/30 text-white flex items-center justify-between gap-3 text-[12px] backdrop-blur-md">
      <div className="flex items-center gap-2 min-w-0">
        {!isOnline ? (
          <WifiOff className="w-4 h-4 text-amber-300 shrink-0" />
        ) : (
          <AlertCircle className="w-4 h-4 text-amber-300 shrink-0" />
        )}
        <span className="truncate">
          {error ||
            (!isOnline
              ? "Offline — displaying previously cached weather data. Values may be outdated."
              : "Cached weather data may be outdated.")}
        </span>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="px-2.5 py-1 rounded-full bg-white/18 hover:bg-white/28 text-[11px] font-semibold flex items-center gap-1 shrink-0 transition-colors"
        >
          <RefreshCw className="w-3 h-3" />
          <span>Retry</span>
        </button>
      )}
    </div>
  );
}
