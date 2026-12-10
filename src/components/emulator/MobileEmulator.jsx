import React, {
  Suspense,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import gsap from "gsap";
import {
  ArrowLeft,
  Camera,
  Moon,
  Power,
  RefreshCw,
  RotateCcw,
  Volume2,
  X,
} from "lucide-react";
import DeviceFrame from "./DeviceFrame";
import IosSimulatorToolbar from "./IosSimulatorToolbar";
import AndroidEmulatorToolbar from "./AndroidEmulatorToolbar";
import DevicePlatformToggle from "./DevicePlatformToggle";
import EmulatorLoading from "./EmulatorLoading";
import EmulatorError from "./EmulatorError";
import EmulatorDebugPanel from "./EmulatorDebugPanel";
import { getPreviewConfig } from "../../services/emulator/previewConfig";
import {
  disposePreviewRuntime,
  getPreviewControls,
  initializePreviewRuntime,
  registerPreviewControls,
} from "../../services/emulator/previewRuntime";
import { useEmulatorStore } from "../../stores/emulatorStore";
import { useDesktopStore } from "../../store/desktopStore";
import { prefersReducedMotion } from "../../animations/motionPrefs";

class PreviewErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidUpdate(prevProps) {
    if (prevProps.resetKey !== this.props.resetKey && this.state.hasError) {
      this.setState({ hasError: false, error: null });
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <EmulatorError
          appName={this.props.appName}
          error={this.state.error}
          onRetry={() => {
            this.setState({ hasError: false, error: null });
            this.props.onRetry?.();
          }}
          onResetSession={() => {
            this.setState({ hasError: false, error: null });
            this.props.onResetSession?.();
          }}
        />
      );
    }
    return this.props.children;
  }
}

const IPHONE_PORTRAIT_W = 376;
const IPHONE_PORTRAIT_H = 776;
const IPHONE_LANDSCAPE_W = 776;
const IPHONE_LANDSCAPE_H = 376;
const IOS_CHROME_H = 54; // 46px floating pill bar + 8px gap

const ANDROID_PORTRAIT_W = 377;
const ANDROID_PORTRAIT_H = 777;
const ANDROID_LANDSCAPE_W = 737;
const ANDROID_LANDSCAPE_H = 377;
const ANDROID_TOOLBAR_W = 48; // 42px bar + 6px gap

export default function MobileEmulator({
  appId,
  initialPosition = { top: 44, left: 160 },
  statusBarTheme = "dark",
  navTheme = "dark",
  screenBgClass = "bg-white",
  fullBleedSystemBars = false,
  overlayStatusBar = false,
  preloadApp,
  renderApp,
}) {
  const config = getPreviewConfig(appId);
  const appState = useEmulatorStore((s) => s.apps[appId]);
  const setBootPhase = useEmulatorStore((s) => s.setBootPhase);
  const setDeviceProfile = useEmulatorStore((s) => s.setDeviceProfile);
  const toggleDeviceProfile = useEmulatorStore((s) => s.toggleDeviceProfile);
  const toggleDebugPanel = useEmulatorStore((s) => s.toggleDebugPanel);
  const setDebugPanelOpen = useEmulatorStore((s) => s.setDebugPanelOpen);
  const restartApp = useEmulatorStore((s) => s.restartApp);
  const resetDemoSession = useEmulatorStore((s) => s.resetDemoSession);

  const winState = useDesktopStore((s) => s.windows[appId]);
  const focusedWindowId = useDesktopStore((s) => s.focusedWindowId);
  const dockMinimizeEffect = useDesktopStore((s) => s.dockMinimizeEffect);
  const focusWindow = useDesktopStore((s) => s.focusWindow);
  const closeWindow = useDesktopStore((s) => s.closeWindow);
  const minimizeWindow = useDesktopStore((s) => s.minimizeWindow);

  const floatingShellRef = useRef(null);
  const dragRef = useRef({ dragging: false, startX: 0, startY: 0, origX: 0, origY: 0 });
  const volumeTimerRef = useRef(null);
  const flashTimerRef = useRef(null);
  const chipTimerRef = useRef(null);

  const [deviceScale, setDeviceScale] = useState(0.82);
  const [zoomed, setZoomed] = useState(false);
  const [orientation, setOrientation] = useState("portrait");
  const [volumeLevel, setVolumeLevel] = useState(70);
  const [volumeHudVisible, setVolumeHudVisible] = useState(false);
  const [screenshotFlash, setScreenshotFlash] = useState(false);
  const [screenshotChipVisible, setScreenshotChipVisible] = useState(false);
  const [powerMenuOpen, setPowerMenuOpen] = useState(false);
  const [screenSleeping, setScreenSleeping] = useState(false);
  const [recentsOpen, setRecentsOpen] = useState(false);

  const [isMobileViewport, setIsMobileViewport] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth < 640 : false
  );

  const [floatingPos, setFloatingPos] = useState(() => {
    if (typeof window === "undefined") return initialPosition;
    const estH = Math.min(777, window.innerHeight - 130);
    const estW = 420;
    const centeredLeft = Math.round((window.innerWidth - estW) / 2);
    const safeLeft = Math.max(16, Math.min(centeredLeft, window.innerWidth - 360));
    const safeTop = Math.max(38, Math.min(44, window.innerHeight - estH - 80));
    return { top: safeTop, left: safeLeft };
  });

  // Initialize & dispose isolated preview runtime on mount/unmount
  useEffect(() => {
    try {
      initializePreviewRuntime(appId);
    } catch (err) {
      setBootPhase(appId, "error", { error: err });
    }
    return () => {
      disposePreviewRuntime(appId);
      clearTimeout(volumeTimerRef.current);
      clearTimeout(flashTimerRef.current);
      clearTimeout(chipTimerRef.current);
    };
  }, [appId, setBootPhase]);

  // Responsive viewport detection (full-screen mobile vs desktop/tablet phone frame)
  useEffect(() => {
    const onResize = () => setIsMobileViewport(window.innerWidth < 640);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  const isAndroid = appState?.deviceProfile === "android";

  // Dynamically scale floating iOS Simulator & Android Studio Emulator inside desktop workspace
  useEffect(() => {
    if (isMobileViewport) return undefined;
    const updateScale = () => {
      const isLandscape = orientation !== "portrait";
      const phoneW = isAndroid
        ? isLandscape
          ? ANDROID_LANDSCAPE_W
          : ANDROID_PORTRAIT_W
        : isLandscape
          ? IPHONE_LANDSCAPE_W
          : IPHONE_PORTRAIT_W;
      const phoneH = isAndroid
        ? isLandscape
          ? ANDROID_LANDSCAPE_H
          : ANDROID_PORTRAIT_H
        : isLandscape
          ? IPHONE_LANDSCAPE_H
          : IPHONE_PORTRAIT_H;

      const debugExtraW = appState?.debugPanelOpen ? 266 : 0;
      const toolbarExtraW = isAndroid ? ANDROID_TOOLBAR_W : 0;
      const chromeExtraH = isAndroid ? 0 : IOS_CHROME_H;

      const availW = Math.max(280, window.innerWidth - toolbarExtraW - debugExtraW - 36);
      const availH = Math.max(320, window.innerHeight - chromeExtraH - 132);
      const fitScale = Math.min(1, availW / phoneW, availH / phoneH);
      const targetScale = zoomed ? Math.min(1.08, fitScale * 1.14) : fitScale;
      setDeviceScale(Math.max(0.42, Number(targetScale.toFixed(3))));
    };

    updateScale();
    window.addEventListener("resize", updateScale);
    return () => window.removeEventListener("resize", updateScale);
  }, [
    isMobileViewport,
    isAndroid,
    appState?.debugPanelOpen,
    orientation,
    zoomed,
  ]);

  // Entrance animation when floating simulator becomes visible
  const isFloatingVisible =
    !isMobileViewport && Boolean(winState?.isOpen && !winState?.isMinimized);

  useLayoutEffect(() => {
    if (!isFloatingVisible || !floatingShellRef.current || prefersReducedMotion()) {
      return undefined;
    }
    const ctx = gsap.context(() => {
      gsap.fromTo(
        floatingShellRef.current,
        { opacity: 0, scale: 0.94, y: 14 },
        {
          opacity: 1,
          scale: 1,
          y: 0,
          duration: 0.24,
          ease: "power3.out",
          clearProps: "transform",
        }
      );
    });
    return () => ctx.revert();
  }, [isFloatingVisible]);

  // Progressive loading transition when "Launch" or "Restart" is triggered:
  // awaits the lazy preview module so we transition smoothly once ready without hanging.
  useEffect(() => {
    if (appState?.bootPhase !== "loading") return undefined;
    let cancelled = false;
    const minDelay = new Promise((resolve) => setTimeout(resolve, 140));
    const preloadPromise =
      typeof preloadApp === "function"
        ? preloadApp().catch((err) => {
            if (!cancelled) setBootPhase(appId, "error", { error: err });
            throw err;
          })
        : Promise.resolve();

    Promise.all([minDelay, preloadPromise])
      .then(() => {
        if (!cancelled) {
          setBootPhase(appId, "ready", { error: null });
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [appId, appState?.bootPhase, preloadApp, setBootPhase]);

  const handleLaunch = useCallback(() => {
    setScreenSleeping(false);
    setPowerMenuOpen(false);
    setRecentsOpen(false);
    setBootPhase(appId, "loading", { error: null });
  }, [appId, setBootPhase]);

  const handleBack = useCallback(() => {
    if (powerMenuOpen) {
      setPowerMenuOpen(false);
      return;
    }
    if (recentsOpen) {
      setRecentsOpen(false);
      return;
    }
    if (screenSleeping) {
      setScreenSleeping(false);
      return;
    }
    getPreviewControls(appId)?.goBack?.();
  }, [appId, powerMenuOpen, recentsOpen, screenSleeping]);

  const handleHome = useCallback(() => {
    setPowerMenuOpen(false);
    setRecentsOpen(false);
    setScreenSleeping(false);
    if (appState?.bootPhase !== "ready") {
      setBootPhase(appId, "ready");
      return;
    }
    getPreviewControls(appId)?.goHome?.();
  }, [appId, appState?.bootPhase, setBootPhase]);

  const handleReload = useCallback(() => {
    setPowerMenuOpen(false);
    setRecentsOpen(false);
    setScreenSleeping(false);
    if (appState?.bootPhase === "preview") {
      setBootPhase(appId, "loading");
      return;
    }
    getPreviewControls(appId)?.reload?.();
    setBootPhase(appId, "loading");
  }, [appId, appState?.bootPhase, setBootPhase]);

  const handleRestart = useCallback(() => {
    setPowerMenuOpen(false);
    setRecentsOpen(false);
    setScreenSleeping(false);
    restartApp(appId);
  }, [appId, restartApp]);

  const handleResetDemo = useCallback(() => {
    setPowerMenuOpen(false);
    setRecentsOpen(false);
    setScreenSleeping(false);
    resetDemoSession(appId);
  }, [appId, resetDemoSession]);

  const handleVolume = useCallback((delta) => {
    setScreenSleeping(false);
    setVolumeLevel((prev) => Math.max(0, Math.min(100, prev + delta)));
    setVolumeHudVisible(true);
    clearTimeout(volumeTimerRef.current);
    volumeTimerRef.current = setTimeout(() => {
      setVolumeHudVisible(false);
    }, 1600);
  }, []);

  const handleScreenshot = useCallback(() => {
    setScreenSleeping(false);
    setScreenshotFlash(true);
    setScreenshotChipVisible(true);
    clearTimeout(flashTimerRef.current);
    clearTimeout(chipTimerRef.current);
    flashTimerRef.current = setTimeout(() => setScreenshotFlash(false), 180);
    chipTimerRef.current = setTimeout(() => setScreenshotChipVisible(false), 2100);
  }, []);

  const handlePower = useCallback(() => {
    if (screenSleeping) {
      setScreenSleeping(false);
      return;
    }
    setRecentsOpen(false);
    setPowerMenuOpen((v) => !v);
  }, [screenSleeping]);

  const handleOverview = useCallback(() => {
    setPowerMenuOpen(false);
    setScreenSleeping(false);
    setRecentsOpen((v) => !v);
  }, []);

  const handleRotateLeft = useCallback(() => {
    setOrientation((prev) =>
      prev === "portrait" ? "landscape-left" : "portrait"
    );
  }, []);

  const handleRotateRight = useCallback(() => {
    setOrientation((prev) =>
      prev === "portrait" ? "landscape-right" : "portrait"
    );
  }, []);

  const handleClose = useCallback(() => {
    if (!floatingShellRef.current || prefersReducedMotion()) {
      closeWindow(appId);
      return;
    }
    gsap.to(floatingShellRef.current, {
      opacity: 0,
      scale: 0.94,
      duration: 0.16,
      ease: "power2.in",
      onComplete: () => closeWindow(appId),
    });
  }, [appId, closeWindow]);

  const handleMinimize = useCallback(() => {
    if (!floatingShellRef.current || prefersReducedMotion()) {
      minimizeWindow(appId);
      return;
    }
    const isScale = dockMinimizeEffect === "scale";
    gsap.to(floatingShellRef.current, {
      opacity: 0,
      scale: isScale ? 0.82 : 0.65,
      scaleX: isScale ? 0.82 : 0.45,
      y: isScale ? 32 : 90,
      duration: 0.2,
      ease: "power2.in",
      onComplete: () => minimizeWindow(appId),
    });
  }, [appId, dockMinimizeEffect, minimizeWindow]);

  const handleDragStart = useCallback(
    (e) => {
      if (e.button !== 0) return;
      focusWindow(appId);
      dragRef.current = {
        dragging: true,
        startX: e.clientX,
        startY: e.clientY,
        origX: floatingPos.left,
        origY: floatingPos.top,
      };

      const onMove = (moveEvent) => {
        if (!dragRef.current.dragging) return;
        const dx = moveEvent.clientX - dragRef.current.startX;
        const dy = moveEvent.clientY - dragRef.current.startY;
        const maxX = Math.max(20, window.innerWidth - 160);
        const maxY = Math.max(36, window.innerHeight - 100);
        setFloatingPos({
          left: Math.max(-120, Math.min(maxX, dragRef.current.origX + dx)),
          top: Math.max(32, Math.min(maxY, dragRef.current.origY + dy)),
        });
      };

      const onUp = () => {
        dragRef.current.dragging = false;
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onUp);
      };

      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onUp);
    },
    [floatingPos.left, floatingPos.top, appId, focusWindow]
  );

  const registerControls = useCallback(
    (controls) => {
      registerPreviewControls(appId, controls);
    },
    [appId]
  );

  if (!config || !appState) return null;

  const renderDeviceContent = () => {
    if (appState.bootPhase === "error") {
      return (
        <EmulatorError
          appName={config.displayName}
          error={appState.error}
          onRetry={handleLaunch}
          onResetSession={handleResetDemo}
        />
      );
    }

    if (appState.bootPhase === "preview" || appState.bootPhase === "loading") {
      return (
        <EmulatorLoading
          config={config}
          mode={appState.bootPhase}
          onLaunch={handleLaunch}
        />
      );
    }

    return (
      <PreviewErrorBoundary
        appName={config.displayName}
        resetKey={appState.resetNonce}
        onRetry={handleReload}
        onResetSession={handleResetDemo}
      >
        <Suspense
          fallback={<EmulatorLoading config={config} mode="loading" onLaunch={handleLaunch} />}
        >
          {renderApp({
            deviceProfile: appState.deviceProfile,
            resetNonce: appState.resetNonce,
            registerControls,
          })}
        </Suspense>
      </PreviewErrorBoundary>
    );
  };

  // Mobile browser experience: full-screen native-feeling app viewport (no tiny phone inside a phone)
  if (isMobileViewport) {
    return (
      <div
        role="dialog"
        aria-label={`${config.displayName} Mobile Preview`}
        className="fixed inset-0 z-[9400] bg-slate-950 flex flex-col overflow-hidden"
      >
        <div className="h-11 px-3 bg-slate-900/95 border-b border-white/10 text-white flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            {appState.canGoBack && (
              <button
                type="button"
                onClick={handleBack}
                aria-label="Back"
                className="p-1.5 rounded-lg bg-white/10"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            <img src={config.iconPath} alt="" className="w-5 h-5 rounded-md shrink-0" />
            <span className="text-[13px] font-semibold truncate">{config.displayName}</span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <DevicePlatformToggle
              deviceProfile={appState.deviceProfile}
              onSelectProfile={(profile) => setDeviceProfile(appId, profile)}
            />
            <button
              type="button"
              onClick={handleResetDemo}
              aria-label="Reset Demo"
              className="p-1.5 rounded-lg bg-white/10 text-white/80"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => closeWindow(appId)}
              aria-label={`Close ${config.displayName}`}
              className="p-1.5 rounded-lg bg-white/10 text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
          <DeviceFrame
            deviceProfile={appState.deviceProfile}
            isMobileViewport
            screenBgClass={screenBgClass}
          >
            {renderDeviceContent()}
          </DeviceFrame>
        </div>
      </div>
    );
  }

  if (!winState?.isOpen || winState?.isMinimized) return null;

  const isFocused = focusedWindowId === appId;
  const isLandscape = orientation !== "portrait";
  const phoneOuterW = isAndroid
    ? isLandscape
      ? ANDROID_LANDSCAPE_W
      : ANDROID_PORTRAIT_W
    : isLandscape
      ? IPHONE_LANDSCAPE_W
      : IPHONE_PORTRAIT_W;
  const phoneOuterH = isAndroid
    ? isLandscape
      ? ANDROID_LANDSCAPE_H
      : ANDROID_PORTRAIT_H
    : isLandscape
      ? IPHONE_LANDSCAPE_H
      : IPHONE_PORTRAIT_H;

  const sharedScreenOverlay = (
    <>
      {/* Volume Slider HUD (Left edge for iOS, Right edge for Android) */}
      {volumeHudVisible && (
        <div
          className={`pointer-events-none absolute ${
            isAndroid ? "right-2.5 top-20" : "left-2.5 top-36"
          } z-50 w-9 rounded-full bg-slate-900/90 border border-white/15 py-2.5 px-1.5 flex flex-col items-center gap-2 shadow-xl backdrop-blur-md`}
        >
          <Volume2 className="w-3.5 h-3.5 text-sky-300" />
          <div className="w-1.5 h-20 rounded-full bg-white/20 overflow-hidden flex flex-col justify-end">
            <div
              style={{ height: `${volumeLevel}%` }}
              className="w-full rounded-full bg-sky-400 transition-all duration-150"
            />
          </div>
          <span className="text-[9px] font-semibold text-white/80 tabular-nums">
            {volumeLevel}
          </span>
        </div>
      )}

      {/* Screenshot Shutter Flash */}
      {screenshotFlash && (
        <div className="pointer-events-none absolute inset-0 z-50 bg-white/85" />
      )}

      {/* Screenshot Captured Chip */}
      {screenshotChipVisible && (
        <div className="pointer-events-none absolute left-3 bottom-7 z-50 flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-slate-900/92 text-white text-[11px] font-medium border border-white/15 shadow-lg backdrop-blur-md">
          <Camera className="w-3.5 h-3.5 text-emerald-400" />
          <span>Screenshot saved</span>
        </div>
      )}

      {/* App Recents / Overview Switcher */}
      {recentsOpen && (
        <div
          onClick={() => setRecentsOpen(false)}
          className="absolute inset-0 z-40 bg-slate-950/78 backdrop-blur-md flex flex-col items-center justify-center p-5 gap-4"
        >
          <div
            onClick={(e) => {
              e.stopPropagation();
              setRecentsOpen(false);
            }}
            className="w-[230px] rounded-2xl bg-slate-900 border border-white/15 shadow-2xl overflow-hidden cursor-pointer hover:scale-[1.02] transition-transform"
          >
            <div className="px-3 py-2 flex items-center justify-between border-b border-white/10">
              <div className="flex items-center gap-2 min-w-0">
                <img src={config.iconPath} alt="" className="w-4 h-4 rounded" />
                <span className="text-[11.5px] font-semibold text-white truncate">
                  {config.displayName}
                </span>
              </div>
              <span className="text-[9.5px] text-white/50">Active</span>
            </div>
            <div className="p-4 text-center space-y-1.5">
              <div className="text-[11px] text-white/65">
                Route: {appState.currentRouteLabel}
              </div>
              <div className="text-[10.5px] text-sky-400 font-medium">
                Tap card to resume
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleRestart();
            }}
            className="px-4 py-1.5 rounded-full bg-white/15 hover:bg-white/25 text-white text-[11px] font-semibold transition-colors"
          >
            Clear & Restart
          </button>
        </div>
      )}

      {/* Device Power Menu Overlay */}
      {powerMenuOpen && (
        <div
          onClick={() => setPowerMenuOpen(false)}
          className="absolute inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-6"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[230px] rounded-2xl bg-slate-900/95 border border-white/15 p-3 shadow-2xl space-y-1.5 text-white"
          >
            <div className="px-2 py-1 text-[11px] font-semibold text-white/55 uppercase tracking-wider">
              Device Power
            </div>
            <PowerOption icon={Power} label="Restart App" onClick={handleRestart} />
            <PowerOption icon={RefreshCw} label="Reload Preview" onClick={handleReload} />
            <PowerOption icon={RotateCcw} label="Reset Demo Session" onClick={handleResetDemo} />
            <PowerOption
              icon={Moon}
              label="Sleep Screen"
              onClick={() => {
                setPowerMenuOpen(false);
                setScreenSleeping(true);
              }}
            />
          </div>
        </div>
      )}

      {/* Screen Sleep / Tap-to-Wake Overlay */}
      {screenSleeping && (
        <button
          type="button"
          onClick={() => setScreenSleeping(false)}
          aria-label={`Wake ${isAndroid ? "Android" : "iPhone"} Screen`}
          className="absolute inset-0 z-50 bg-black flex flex-col items-center justify-center gap-2 text-white/55 cursor-pointer"
        >
          <Power className="w-5 h-5 opacity-70" />
          <span className="text-[11px] font-medium">Tap screen or press Power to wake</span>
        </button>
      )}
    </>
  );

  const deviceFrameEl = (
    <div
      style={{
        width: phoneOuterW * deviceScale,
        height: phoneOuterH * deviceScale,
      }}
      className="flex items-center justify-center shrink-0"
    >
      <DeviceFrame
        deviceProfile={appState.deviceProfile}
        orientation={orientation}
        statusBarTheme={appState.bootPhase === "ready" ? statusBarTheme : "light"}
        navTheme={appState.bootPhase === "ready" ? navTheme : "light"}
        screenBgClass={appState.bootPhase === "ready" ? screenBgClass : "bg-slate-950"}
        fullBleedSystemBars={appState.bootPhase === "ready" && fullBleedSystemBars}
        overlayStatusBar={
          appState.bootPhase === "ready" && (overlayStatusBar || fullBleedSystemBars)
        }
        canGoBack={appState.canGoBack}
        onBack={handleBack}
        onHome={handleHome}
        scale={deviceScale}
        onBezelPointerDown={handleDragStart}
        onHardwarePower={handlePower}
        onHardwareVolumeUp={() => handleVolume(10)}
        onHardwareVolumeDown={() => handleVolume(-10)}
        onHardwareAction={handleScreenshot}
        screenOverlay={sharedScreenOverlay}
      >
        {renderDeviceContent()}
      </DeviceFrame>
    </div>
  );

  // Frameless Floating Android Studio Emulator
  if (isAndroid) {
    return (
      <section
        ref={floatingShellRef}
        role="dialog"
        aria-label={`${config.displayName} Android Emulator`}
        onPointerDown={() => {
          if (!isFocused) focusWindow(appId);
        }}
        style={{
          top: floatingPos.top,
          left: floatingPos.left,
          zIndex: winState.zIndex,
        }}
        className={`fixed flex items-start gap-[6px] select-none ${
          isFocused ? "opacity-100" : "opacity-95"
        }`}
      >
        {deviceFrameEl}

        <div className="mt-[6px] flex items-start gap-2">
          <AndroidEmulatorToolbar
            appName={config.displayName}
            canGoBack={appState.canGoBack}
            zoomed={zoomed}
            debugPanelOpen={appState.debugPanelOpen}
            onDragPointerDown={handleDragStart}
            onClose={handleClose}
            onMinimize={handleMinimize}
            onPower={handlePower}
            onVolumeUp={() => handleVolume(10)}
            onVolumeDown={() => handleVolume(-10)}
            onScreenshot={handleScreenshot}
            onToggleZoom={() => setZoomed((z) => !z)}
            onRotateLeft={handleRotateLeft}
            onRotateRight={handleRotateRight}
            onBack={handleBack}
            onHome={handleHome}
            onOverview={handleOverview}
            onToggleDeviceProfile={() => toggleDeviceProfile(appId)}
            onReload={handleReload}
            onRestart={handleRestart}
            onResetDemo={handleResetDemo}
            onToggleDebug={() => toggleDebugPanel(appId)}
          />

          {appState.debugPanelOpen && (
            <div className="os-surface tahoe-window-shell rounded-[14px] overflow-hidden shadow-2xl border border-white/25 max-h-[540px] flex">
              <EmulatorDebugPanel
                config={config}
                appState={appState}
                onClose={() => setDebugPanelOpen(appId, false)}
              />
            </div>
          )}
        </div>
      </section>
    );
  }

  // Frameless Floating Xcode iOS Simulator (macOS Tahoe liquid-glass pill bar + iPhone 17 Pro)
  return (
    <section
      ref={floatingShellRef}
      role="dialog"
      aria-label={`${config.displayName} iOS Simulator`}
      onPointerDown={() => {
        if (!isFocused) focusWindow(appId);
      }}
      style={{
        top: floatingPos.top,
        left: floatingPos.left,
        zIndex: winState.zIndex,
      }}
      className={`fixed flex items-start gap-2.5 select-none ${
        isFocused ? "opacity-100" : "opacity-95"
      }`}
    >
      <div className="flex flex-col items-center gap-[8px]">
        <IosSimulatorToolbar
          appName={config.displayName}
          canGoBack={appState.canGoBack}
          zoomed={zoomed}
          debugPanelOpen={appState.debugPanelOpen}
          onDragPointerDown={handleDragStart}
          onClose={handleClose}
          onMinimize={handleMinimize}
          onToggleZoom={() => setZoomed((z) => !z)}
          onSelectProfile={(profile) => setDeviceProfile(appId, profile)}
          onBack={handleBack}
          onHome={handleHome}
          onScreenshot={handleScreenshot}
          onRotate={handleRotateRight}
          onReload={handleReload}
          onRestart={handleRestart}
          onResetDemo={handleResetDemo}
          onSleep={() => setScreenSleeping(true)}
          onToggleDebug={() => toggleDebugPanel(appId)}
        />

        {deviceFrameEl}
      </div>

      {appState.debugPanelOpen && (
        <div className="mt-[54px] os-surface tahoe-window-shell rounded-[14px] overflow-hidden shadow-2xl border border-white/25 max-h-[540px] flex">
          <EmulatorDebugPanel
            config={config}
            appState={appState}
            onClose={() => setDebugPanelOpen(appId, false)}
          />
        </div>
      )}
    </section>
  );
}

function PowerOption({ icon: Icon, label, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.13] text-[12px] font-medium transition-colors text-left"
    >
      <Icon className="w-3.5 h-3.5 text-sky-300 shrink-0" />
      <span>{label}</span>
    </button>
  );
}
