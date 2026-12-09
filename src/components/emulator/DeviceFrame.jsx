import DeviceStatusBar from "./DeviceStatusBar";
import DeviceNavigation from "./DeviceNavigation";

/**
 * Realistic smartphone hardware frame (iPhone 16 Pro & Pixel 9 Pro profiles)
 * with titanium/aluminum bezels, Dynamic Island or punch-hole camera,
 * physical side buttons, screen clipping, and full-viewport mobile fallback.
 */
export default function DeviceFrame({
  deviceProfile = "iphone",
  statusBarTheme = "dark",
  navTheme = "dark",
  screenBgClass = "bg-white",
  appOwnsStatusBar = false,
  fullBleedSystemBars = false,
  overlayStatusBar,
  canGoBack = false,
  onBack,
  onHome,
  scale = 1,
  isMobileViewport = false,
  children,
}) {
  const shouldOverlayStatusBar = overlayStatusBar ?? fullBleedSystemBars;
  // On mobile viewports, render edge-to-edge without a "phone inside a phone" bezel
  if (isMobileViewport) {
    return (
      <div className={`w-full h-full flex flex-col overflow-hidden ${screenBgClass}`}>
        <div className="flex-1 min-h-0 flex flex-col overflow-hidden relative">
          {children}
        </div>
      </div>
    );
  }

  const isIphone = deviceProfile === "iphone";

  return (
    <div
      style={{
        transform: scale !== 1 ? `scale(${scale})` : undefined,
        transformOrigin: "center center",
      }}
      className="relative flex items-center justify-center select-none shrink-0"
    >
      {/* Left Hardware Buttons (Silent/Action + Volume Up/Down) */}
      {isIphone ? (
        <>
          <span
            aria-hidden="true"
            className="absolute -left-[3px] top-[104px] w-[3px] h-[22px] rounded-l-sm bg-gradient-to-b from-zinc-400 via-zinc-600 to-zinc-700 shadow-sm"
          />
          <span
            aria-hidden="true"
            className="absolute -left-[3px] top-[144px] w-[3px] h-[44px] rounded-l-sm bg-gradient-to-b from-zinc-400 via-zinc-600 to-zinc-700 shadow-sm"
          />
          <span
            aria-hidden="true"
            className="absolute -left-[3px] top-[198px] w-[3px] h-[44px] rounded-l-sm bg-gradient-to-b from-zinc-400 via-zinc-600 to-zinc-700 shadow-sm"
          />
          {/* Right Power Button */}
          <span
            aria-hidden="true"
            className="absolute -right-[3px] top-[168px] w-[3px] h-[64px] rounded-r-sm bg-gradient-to-b from-zinc-400 via-zinc-600 to-zinc-700 shadow-sm"
          />
        </>
      ) : (
        <>
          {/* Android Right Power + Volume Rocker */}
          <span
            aria-hidden="true"
            className="absolute -right-[3px] top-[132px] w-[3px] h-[38px] rounded-r-sm bg-gradient-to-b from-slate-500 via-slate-600 to-slate-800 shadow-sm"
          />
          <span
            aria-hidden="true"
            className="absolute -right-[3px] top-[186px] w-[3px] h-[66px] rounded-r-sm bg-gradient-to-b from-slate-500 via-slate-600 to-slate-800 shadow-sm"
          />
        </>
      )}

      {/* Metallic Outer Chassis */}
      <div
        className={`relative p-[10px] transition-all duration-300 ${
          isIphone
            ? "rounded-[48px] bg-gradient-to-b from-[#3b3c40] via-[#1f2024] to-[#2c2d31] ring-1 ring-white/25 shadow-[0_28px_70px_rgba(0,0,0,0.48),0_6px_18px_rgba(0,0,0,0.28),inset_0_1px_1px_rgba(255,255,255,0.28)]"
            : "rounded-[36px] bg-gradient-to-b from-[#2f333a] via-[#181a1f] to-[#25282e] ring-1 ring-white/20 shadow-[0_28px_70px_rgba(0,0,0,0.48),0_6px_18px_rgba(0,0,0,0.28),inset_0_1px_1px_rgba(255,255,255,0.22)]"
        }`}
      >
        {/* Inner Black Glass Bezel */}
        <div
          className={`relative overflow-hidden bg-black p-[2px] ${
            isIphone ? "rounded-[39px]" : "rounded-[28px]"
          }`}
        >
          {/* Clipped Device Screen (360 x 740 logical viewport) */}
          <div
            className={`relative w-[360px] h-[740px] flex flex-col overflow-hidden ${screenBgClass} ${
              isIphone ? "rounded-[37px]" : "rounded-[26px]"
            }`}
          >
            {/* Dynamic Island or Punch-Hole Camera Cutout */}
            {isIphone ? (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-[10px] left-1/2 -translate-x-1/2 z-40 w-[104px] h-[27px] rounded-full bg-black shadow-[0_1px_4px_rgba(0,0,0,0.45)] flex items-center justify-end pr-2.5"
              >
                <span className="w-2.5 h-2.5 rounded-full bg-[#0d1424] ring-1 ring-white/10 flex items-center justify-center">
                  <span className="w-1 h-1 rounded-full bg-indigo-400/50" />
                </span>
              </div>
            ) : (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-[9px] left-1/2 -translate-x-1/2 z-40 w-[16px] h-[16px] rounded-full bg-black ring-1 ring-white/10 flex items-center justify-center"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-sky-400/40" />
              </div>
            )}

            {/* Status Bar */}
            <DeviceStatusBar
              deviceProfile={deviceProfile}
              theme={statusBarTheme}
              appOwnsStatusBar={appOwnsStatusBar}
              overlay={shouldOverlayStatusBar}
            />

            {/* App Viewport */}
            <div className="flex-1 min-h-0 flex flex-col overflow-hidden relative">
              {children}
            </div>

            {/* Bottom Navigation Bar / Home Indicator */}
            <DeviceNavigation
              deviceProfile={deviceProfile}
              theme={navTheme}
              canGoBack={canGoBack}
              onBack={onBack}
              onHome={onHome}
              overlay={fullBleedSystemBars}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
