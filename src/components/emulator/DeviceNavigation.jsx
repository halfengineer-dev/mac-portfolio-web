import { ChevronLeft, Circle, Square } from "lucide-react";

export default function DeviceNavigation({
  deviceProfile = "iphone",
  theme = "dark", // 'dark' bar on light bg | 'light' bar on dark bg
  canGoBack = false,
  onBack,
  onHome,
  overlay = false,
}) {
  const isLightInk = theme === "light";

  if (deviceProfile === "android") {
    return (
      <div
        className={`${
          overlay
            ? "absolute bottom-0 inset-x-0 h-[28px] bg-gradient-to-t from-black/55 to-transparent text-white/80"
            : `relative shrink-0 h-[34px] border-t ${
                isLightInk
                  ? "bg-slate-950/95 border-white/10 text-white/80"
                  : "bg-white/95 border-slate-200/80 text-slate-700"
              }`
        } z-30 px-8 flex items-center justify-between select-none`}
      >
        <button
          type="button"
          onClick={onBack}
          disabled={!canGoBack}
          aria-label="Android Back"
          className="p-1.5 rounded-full hover:bg-black/5 dark:hover:bg-white/10 disabled:opacity-30 transition-opacity"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={onHome}
          aria-label="Android Home"
          className="p-1.5 rounded-full hover:bg-black/5 dark:hover:bg-white/10 transition-opacity"
        >
          <Circle className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={onHome}
          aria-label="Android Overview"
          className="p-1.5 rounded-full hover:bg-black/5 dark:hover:bg-white/10 transition-opacity"
        >
          <Square className="w-3.5 h-3.5" />
        </button>
      </div>
    );
  }

  // iPhone Home Indicator
  return (
    <div
      className={`${
        overlay ? "absolute bottom-0 inset-x-0" : "relative shrink-0"
      } z-30 h-[20px] flex items-center justify-center bg-transparent pointer-events-none`}
    >
      <button
        type="button"
        onClick={onHome}
        aria-label="iPhone Home Indicator"
        className="pointer-events-auto py-1 px-4 group"
      >
        <span
          className={`block w-[112px] h-[4.5px] rounded-full transition-transform group-active:scale-95 ${
            isLightInk ? "bg-white/80" : "bg-slate-900/75"
          }`}
        />
      </button>
    </div>
  );
}
