/**
 * Segmented platform toggle to switch between the Xcode iOS Simulator
 * and the Android Studio Emulator.
 */
export default function DevicePlatformToggle({
  deviceProfile = "iphone",
  onSelectProfile,
  variant = "ios-glass", // 'ios-glass' | 'android-rail' | 'mobile-bar'
}) {
  const isIos = deviceProfile === "iphone";

  if (variant === "android-rail") {
    return (
      <div
        role="group"
        aria-label="Simulator Platform Switcher"
        className="w-[34px] rounded-[6px] bg-black/[0.06] border border-black/[0.08] p-[2px] flex flex-col gap-[2px] my-0.5"
      >
        <button
          type="button"
          onClick={() => !isIos && onSelectProfile?.("iphone")}
          aria-pressed={isIos}
          title="Switch to iOS Simulator (iPhone 17 Pro)"
          className={`w-full py-[3px] rounded-[4px] flex flex-col items-center justify-center gap-[1px] transition-all ${
            isIos
              ? "bg-white text-[#1a73e8] shadow-[0_1px_2px_rgba(0,0,0,0.12)]"
              : "text-[#5f6368] hover:text-[#202124] hover:bg-white/60"
          }`}
        >
          <AppleGlyph className="w-[11px] h-[11px]" />
          <span className="text-[8px] font-semibold leading-none tracking-tight">iOS</span>
        </button>

        <button
          type="button"
          onClick={() => isIos && onSelectProfile?.("android")}
          aria-pressed={!isIos}
          title="Android Studio Emulator (Active)"
          className={`w-full py-[3px] rounded-[4px] flex flex-col items-center justify-center gap-[1px] transition-all ${
            !isIos
              ? "bg-white text-[#16a34a] shadow-[0_1px_2px_rgba(0,0,0,0.12)]"
              : "text-[#5f6368] hover:text-[#202124] hover:bg-white/60"
          }`}
        >
          <AndroidGlyph className="w-[11px] h-[11px]" />
          <span className="text-[7.5px] font-semibold leading-none tracking-tight">And</span>
        </button>
      </div>
    );
  }

  return (
    <div
      role="group"
      aria-label="Simulator Platform Switcher"
      className="inline-flex items-center p-[2.5px] rounded-full bg-white/[0.09] border border-white/14 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]"
    >
      <button
        type="button"
        onClick={() => !isIos && onSelectProfile?.("iphone")}
        aria-pressed={isIos}
        title="iOS Simulator (iPhone 17 Pro)"
        className={`inline-flex items-center gap-1 px-2 py-[3px] rounded-full text-[10.5px] font-medium transition-all ${
          isIos
            ? "bg-white/22 text-white shadow-[0_1px_3px_rgba(0,0,0,0.25),inset_0_1px_0_rgba(255,255,255,0.24)]"
            : "text-white/65 hover:text-white hover:bg-white/[0.07]"
        }`}
      >
        <AppleGlyph className="w-[11px] h-[11px] shrink-0" />
        <span>iOS</span>
      </button>

      <button
        type="button"
        onClick={() => isIos && onSelectProfile?.("android")}
        aria-pressed={!isIos}
        title="Switch to Android Studio Emulator"
        className={`inline-flex items-center gap-1 px-2 py-[3px] rounded-full text-[10.5px] font-medium transition-all ${
          !isIos
            ? "bg-white/22 text-white shadow-[0_1px_3px_rgba(0,0,0,0.25),inset_0_1px_0_rgba(255,255,255,0.24)]"
            : "text-white/65 hover:text-white hover:bg-white/[0.07]"
        }`}
      >
        <AndroidGlyph className="w-[11px] h-[11px] shrink-0" />
        <span>Android</span>
      </button>
    </div>
  );
}

export function AppleGlyph({ className = "w-3 h-3" }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
      <path d="M16.37 12.68c-.02-2.22 1.81-3.29 1.9-3.34-1.04-1.52-2.65-1.73-3.22-1.75-1.35-.14-2.66.81-3.35.81-.7 0-1.76-.8-2.9-.77-1.48.02-2.85.87-3.61 2.2-1.56 2.7-.4 6.69 1.1 8.88.74 1.07 1.62 2.27 2.77 2.22 1.12-.04 1.54-.72 2.9-.72 1.34 0 1.73.72 2.9.69 1.2-.02 1.95-1.08 2.68-2.16.86-1.24 1.2-2.46 1.22-2.52-.03-.01-2.37-.91-2.39-3.56zM14.17 6.13c.61-.75 1.03-1.78.91-2.82-.88.04-1.97.59-2.6 1.33-.56.65-1.06 1.71-.93 2.71.99.08 2-.5 2.62-1.22z" />
    </svg>
  );
}

export function AndroidGlyph({ className = "w-3 h-3" }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
      <path d="M16.6 7.5l1.36-2.36a.45.45 0 0 0-.78-.45L15.8 7.08A7.6 7.6 0 0 0 12 6.15c-1.38 0-2.67.33-3.8.93L6.82 4.69a.45.45 0 1 0-.78.45L7.4 7.5A6.96 6.96 0 0 0 4.5 13h15a6.96 6.96 0 0 0-2.9-5.5zM9.2 10.6a.75.75 0 1 1 0-1.5.75.75 0 0 1 0 1.5zm5.6 0a.75.75 0 1 1 0-1.5.75.75 0 0 1 0 1.5zM5 14.2v4.3A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5v-4.3H5z" />
    </svg>
  );
}
