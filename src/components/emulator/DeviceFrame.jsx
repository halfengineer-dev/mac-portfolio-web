import DeviceStatusBar from "./DeviceStatusBar";
import DeviceNavigation from "./DeviceNavigation";

/**
 * Realistic smartphone hardware frame (iPhone 17 Pro & Android Studio Flagship profiles)
 * with titanium/silver bezels, Dynamic Island or punch-hole camera,
 * interactive physical side buttons, portrait/landscape orientation, and screen clipping.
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
  orientation = "portrait",
  onBezelPointerDown,
  onHardwarePower,
  onHardwareVolumeUp,
  onHardwareVolumeDown,
  onHardwareAction,
  screenOverlay = null,
  children,
}) {
  const shouldOverlayStatusBar = overlayStatusBar ?? fullBleedSystemBars;
  // On mobile viewports, render edge-to-edge without a "phone inside a phone" bezel
  if (isMobileViewport) {
    return (
      <div className={`w-full h-full flex flex-col overflow-hidden ${screenBgClass}`}>
        <div className="flex-1 min-h-0 flex flex-col overflow-hidden relative">
          {children}
          {screenOverlay}
        </div>
      </div>
    );
  }

  const isIphone = deviceProfile === "iphone";
  const isLandscape = orientation !== "portrait";

  const handleChassisPointerDown = (e) => {
    if (!onBezelPointerDown) return;
    if (e.target.closest("[data-device-screen]") || e.target.closest("button")) return;
    onBezelPointerDown(e);
  };

  if (!isIphone) {
    // Redesigned Android Studio Emulator hardware frame:
    // Slim brushed-silver metallic rim, tight black glass bezel, prominent top-center
    // punch-hole camera, right-side silver volume rocker & power key, edge-to-edge screen.
    const screenSizeClass = isLandscape ? "w-[720px] h-[360px]" : "w-[360px] h-[760px]";

    const cameraPositionClass =
      orientation === "landscape-left"
        ? "left-[9px] top-1/2 -translate-y-1/2"
        : orientation === "landscape-right"
          ? "right-[9px] top-1/2 -translate-y-1/2"
          : "top-[9px] left-1/2 -translate-x-1/2";

    return (
      <div
        onPointerDown={handleChassisPointerDown}
        style={{
          transform: scale !== 1 ? `scale(${scale})` : undefined,
          transformOrigin: "center center",
        }}
        className="relative flex items-center justify-center select-none shrink-0"
      >
        {/* Right-Side Physical Hardware Buttons (Portrait) / Top-or-Bottom Edge (Landscape) */}
        {!isLandscape ? (
          <>
            {/* Upper Longer Volume Rocker */}
            <div
              aria-label="Hardware Volume Rocker"
              className="absolute -right-[3.5px] top-[218px] w-[3.5px] h-[78px] rounded-r-[2px] border-y border-r border-black/40 bg-gradient-to-b from-[#edf0f5] via-[#b4bac4] to-[#878d98] shadow-[1px_1px_2px_rgba(0,0,0,0.28)] flex flex-col overflow-hidden z-10"
            >
              <button
                type="button"
                aria-label="Hardware Volume Up"
                onClick={onHardwareVolumeUp}
                className="flex-1 w-full hover:bg-white/30 active:bg-black/15 transition-colors"
              />
              <button
                type="button"
                aria-label="Hardware Volume Down"
                onClick={onHardwareVolumeDown}
                className="flex-1 w-full border-t border-black/15 hover:bg-white/30 active:bg-black/15 transition-colors"
              />
            </div>

            {/* Lower Shorter Power Button */}
            <button
              type="button"
              aria-label="Hardware Power Button"
              onClick={onHardwarePower}
              className="absolute -right-[3.5px] top-[312px] w-[3.5px] h-[42px] rounded-r-[2px] border-y border-r border-black/40 bg-gradient-to-b from-[#edf0f5] via-[#b4bac4] to-[#878d98] shadow-[1px_1px_2px_rgba(0,0,0,0.28)] hover:brightness-110 active:brightness-90 transition-all z-10"
            />
          </>
        ) : (
          <>
            <div
              aria-label="Hardware Volume Rocker"
              className={`absolute ${
                orientation === "landscape-left"
                  ? "-top-[3.5px] left-[218px] border-x border-t rounded-t-[2px]"
                  : "-bottom-[3.5px] right-[218px] border-x border-b rounded-b-[2px]"
              } h-[3.5px] w-[78px] border-black/40 bg-gradient-to-r from-[#edf0f5] via-[#b4bac4] to-[#878d98] shadow-sm flex overflow-hidden z-10`}
            >
              <button
                type="button"
                aria-label="Hardware Volume Up"
                onClick={onHardwareVolumeUp}
                className="flex-1 h-full hover:bg-white/30"
              />
              <button
                type="button"
                aria-label="Hardware Volume Down"
                onClick={onHardwareVolumeDown}
                className="flex-1 h-full border-l border-black/15 hover:bg-white/30"
              />
            </div>
            <button
              type="button"
              aria-label="Hardware Power Button"
              onClick={onHardwarePower}
              className={`absolute ${
                orientation === "landscape-left"
                  ? "-top-[3.5px] left-[312px] border-x border-t rounded-t-[2px]"
                  : "-bottom-[3.5px] right-[312px] border-x border-b rounded-b-[2px]"
              } h-[3.5px] w-[42px] border-black/40 bg-gradient-to-r from-[#edf0f5] via-[#b4bac4] to-[#878d98] shadow-sm z-10`}
            />
          </>
        )}

        {/* Brushed Silver / Titanium Outer Metallic Rim */}
        <div
          style={{
            background:
              "linear-gradient(138deg, #f3f5f8 0%, #c6cbd4 14%, #8d939f 34%, #e4e7ed 53%, #9298a4 74%, #eef1f5 90%, #b4bac4 100%)",
          }}
          className="relative p-[3px] rounded-[40px] border border-[#1d2027]/75 shadow-[0_26px_68px_rgba(0,0,0,0.46),0_8px_20px_rgba(0,0,0,0.28),inset_0_1px_0.5px_rgba(255,255,255,0.75)] cursor-grab active:cursor-grabbing"
        >
          {/* Slim Uniform Black Glass Bezel */}
          <div className="relative overflow-hidden bg-[#050608] p-[5.5px] rounded-[37px] ring-1 ring-black/80">
            {/* Edge-to-Edge Clipped Screen */}
            <div
              data-device-screen="true"
              className={`relative ${screenSizeClass} flex flex-col overflow-hidden rounded-[31.5px] cursor-auto ${screenBgClass}`}
            >
              {/* Punch-Hole Front Camera */}
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute ${cameraPositionClass} z-40 w-[20px] h-[20px] rounded-full bg-[#050608] ring-1 ring-black/60 shadow-[0_1px_3px_rgba(0,0,0,0.42)] flex items-center justify-center`}
              >
                <span className="w-[9px] h-[9px] rounded-full bg-[radial-gradient(circle_at_35%_35%,#334155_0%,#0f172a_60%,#020617_100%)] ring-1 ring-white/10 flex items-start justify-start p-[1.5px]">
                  <span className="w-[2px] h-[2px] rounded-full bg-sky-200/75" />
                </span>
              </div>

              {/* Status Bar */}
              <DeviceStatusBar
                deviceProfile="android"
                theme={statusBarTheme}
                appOwnsStatusBar={appOwnsStatusBar}
                overlay={shouldOverlayStatusBar}
              />

              {/* App Viewport (Edge-to-Edge at Bottom — Back/Home/Recents live on Side Toolbar) */}
              <div className="flex-1 min-h-0 flex flex-col overflow-hidden relative">
                {children}
              </div>

              {/* Emulator HUD / Power / Recents / Screenshot Overlays */}
              {screenOverlay}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Redesigned iPhone 17 Pro hardware frame matching macOS Tahoe Xcode Simulator:
  // Slim brushed dark-titanium metallic rim, ultra-thin black glass bezel,
  // Dynamic Island, interactive Action/Volume/Power hardware buttons, portrait & landscape.
  const iphoneScreenSizeClass = isLandscape ? "w-[760px] h-[360px]" : "w-[360px] h-[760px]";
  const dynamicIslandClass =
    orientation === "landscape-left"
      ? "left-[10px] top-1/2 -translate-y-1/2 w-[26px] h-[94px] flex-col justify-end pb-2.5"
      : orientation === "landscape-right"
        ? "right-[10px] top-1/2 -translate-y-1/2 w-[26px] h-[94px] flex-col justify-start pt-2.5"
        : "top-[10px] left-1/2 -translate-x-1/2 w-[96px] h-[26px] justify-end pr-2.5";

  return (
    <div
      onPointerDown={handleChassisPointerDown}
      style={{
        transform: scale !== 1 ? `scale(${scale})` : undefined,
        transformOrigin: "center center",
      }}
      className="relative flex items-center justify-center select-none shrink-0"
    >
      {/* Physical Hardware Side Buttons */}
      {!isLandscape ? (
        <>
          {/* Left Action Button */}
          <button
            type="button"
            aria-label="iPhone Action Button"
            title="Action Button (Screenshot)"
            onClick={onHardwareAction}
            className="absolute -left-[3px] top-[128px] w-[3px] h-[22px] rounded-l-[2px] border-y border-l border-black/50 bg-gradient-to-b from-[#6b6f78] via-[#2c2e33] to-[#4a4d54] shadow-sm hover:brightness-125 active:brightness-90 transition-all z-10"
          />
          {/* Left Volume Up */}
          <button
            type="button"
            aria-label="iPhone Volume Up"
            title="Volume Up"
            onClick={onHardwareVolumeUp}
            className="absolute -left-[3px] top-[174px] w-[3px] h-[44px] rounded-l-[2px] border-y border-l border-black/50 bg-gradient-to-b from-[#6b6f78] via-[#2c2e33] to-[#4a4d54] shadow-sm hover:brightness-125 active:brightness-90 transition-all z-10"
          />
          {/* Left Volume Down */}
          <button
            type="button"
            aria-label="iPhone Volume Down"
            title="Volume Down"
            onClick={onHardwareVolumeDown}
            className="absolute -left-[3px] top-[228px] w-[3px] h-[44px] rounded-l-[2px] border-y border-l border-black/50 bg-gradient-to-b from-[#6b6f78] via-[#2c2e33] to-[#4a4d54] shadow-sm hover:brightness-125 active:brightness-90 transition-all z-10"
          />
          {/* Right Side / Power Button */}
          <button
            type="button"
            aria-label="iPhone Side Button"
            title="Side / Power Button"
            onClick={onHardwarePower}
            className="absolute -right-[3px] top-[194px] w-[3px] h-[64px] rounded-r-[2px] border-y border-r border-black/50 bg-gradient-to-b from-[#6b6f78] via-[#2c2e33] to-[#4a4d54] shadow-sm hover:brightness-125 active:brightness-90 transition-all z-10"
          />
        </>
      ) : (
        <>
          {/* Landscape Volume & Action on Top/Bottom Edge */}
          <button
            type="button"
            aria-label="iPhone Volume Up"
            onClick={onHardwareVolumeUp}
            className={`absolute ${
              orientation === "landscape-left"
                ? "-bottom-[3px] left-[174px] border-x border-b rounded-b-[2px]"
                : "-top-[3px] right-[174px] border-x border-t rounded-t-[2px]"
            } h-[3px] w-[44px] border-black/50 bg-gradient-to-r from-[#6b6f78] via-[#2c2e33] to-[#4a4d54] shadow-sm z-10`}
          />
          <button
            type="button"
            aria-label="iPhone Volume Down"
            onClick={onHardwareVolumeDown}
            className={`absolute ${
              orientation === "landscape-left"
                ? "-bottom-[3px] left-[228px] border-x border-b rounded-b-[2px]"
                : "-top-[3px] right-[228px] border-x border-t rounded-t-[2px]"
            } h-[3px] w-[44px] border-black/50 bg-gradient-to-r from-[#6b6f78] via-[#2c2e33] to-[#4a4d54] shadow-sm z-10`}
          />
          <button
            type="button"
            aria-label="iPhone Side Button"
            onClick={onHardwarePower}
            className={`absolute ${
              orientation === "landscape-left"
                ? "-top-[3px] left-[194px] border-x border-t rounded-t-[2px]"
                : "-bottom-[3px] right-[194px] border-x border-b rounded-b-[2px]"
            } h-[3px] w-[64px] border-black/50 bg-gradient-to-r from-[#6b6f78] via-[#2c2e33] to-[#4a4d54] shadow-sm z-10`}
          />
        </>
      )}

      {/* Slim Brushed Dark Titanium Outer Frame */}
      <div
        style={{
          background:
            "linear-gradient(142deg, #62666f 0%, #24262b 16%, #141518 38%, #52565f 56%, #1a1c20 78%, #4b4f57 92%, #23252a 100%)",
        }}
        className="relative p-[2.5px] rounded-[50px] border border-black/80 ring-1 ring-white/20 shadow-[0_28px_72px_rgba(0,0,0,0.52),0_8px_22px_rgba(0,0,0,0.32),inset_0_1px_0.5px_rgba(255,255,255,0.32)] cursor-grab active:cursor-grabbing"
      >
        {/* Ultra-Slim Uniform Black Glass Bezel */}
        <div className="relative overflow-hidden bg-[#040507] p-[5.5px] rounded-[47.5px] ring-1 ring-black/85">
          {/* Edge-to-Edge Clipped Screen */}
          <div
            data-device-screen="true"
            className={`relative ${iphoneScreenSizeClass} flex flex-col overflow-hidden ${screenBgClass} rounded-[42px] cursor-auto`}
          >
            {/* Dynamic Island */}
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute ${dynamicIslandClass} z-40 rounded-full bg-black shadow-[0_1px_4px_rgba(0,0,0,0.5)] flex items-center`}
            >
              <span className="w-2.5 h-2.5 rounded-full bg-[#0c1322] ring-1 ring-white/10 flex items-center justify-center">
                <span className="w-1 h-1 rounded-full bg-sky-400/55" />
              </span>
            </div>

            {/* Status Bar */}
            <DeviceStatusBar
              deviceProfile="iphone"
              theme={statusBarTheme}
              appOwnsStatusBar={appOwnsStatusBar}
              overlay={shouldOverlayStatusBar}
            />

            {/* App Viewport */}
            <div className="flex-1 min-h-0 flex flex-col overflow-hidden relative">
              {children}
            </div>

            {/* Bottom Home Indicator */}
            <DeviceNavigation
              deviceProfile="iphone"
              theme={navTheme}
              canGoBack={canGoBack}
              onBack={onBack}
              onHome={onHome}
              overlay={fullBleedSystemBars}
            />

            {screenOverlay}
          </div>
        </div>
      </div>
    </div>
  );
}
