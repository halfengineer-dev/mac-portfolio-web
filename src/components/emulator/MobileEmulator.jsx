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
  Smartphone,
  Volume2,
  X,
} from "lucide-react";
import WindowFrame from "../windows/WindowFrame";
import DeviceFrame from "./DeviceFrame";
import EmulatorToolbar from "./EmulatorToolbar";
import AndroidEmulatorToolbar from "./AndroidEmulatorToolbar";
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

const IPHONE_OUTER_W = 384;
const IPHONE_OUTER_H = 764;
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
  renderApp,
}) {
  const config = getPreviewConfig(appId);
  const appState = useEmulatorStore((s) => s.apps[appId]);
  const setBootPhase = useEmulatorStore((s) => s.setBootPhase);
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

  const stageRef = useRef(null);
  const androidShellRef = useRef(null);
  const dragRef = useRef({ dragging: false, startX: 0, startY: 0, origX: 0, origY: 0 });
  const volumeTimerRef = useRef(null);
  const flashTimerRef = useRef(null);
  const chipTimerRef = useRef(null);

  const [deviceScale, setDeviceScale] = useState(0.84);
  const [androidScale, setAndroidScale] = useState(0.82);
  const [androidZoomed, setAndroidZoomed] = useState(false);
  const [androidOrientation, setAndroidOrientation] = useState("portrait");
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

  const [androidPos, setAndroidPos] = useState(() => {
    if (typeof window === "undefined") return initialPosition;
    const estH = Math.min(777, window.innerHeight - 130);
    const estW = 425;
    const centeredLeft = Math.round((window.innerWidth - estW) / 2);
    const safeLeft = Math.max(16, Math.min(centeredLeft, window.innerWidth - 360));
    const safeTop = Math.max(38, Math.min(48, window.innerHeight - estH - 80));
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

  // Dynamically scale iPhone DeviceFrame inside WindowFrame
  useEffect(() => {
    if (
      isMobileViewport ||
      appState?.deviceProfile === "android" ||
      !stageRef.current ||
      typeof ResizeObserver === "undefined"
    ) {
      return undefined;
    }
    const updateScale = () => {
      if (!stageRef.current) return;
      const rect = stageRef.current.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const availW = Math.max(220, rect.width - 28);
      const availH = Math.max(360, rect.height - 20);
      const nextScale = Math.min(1, availW / IPHONE_OUTER_W, availH / IPHONE_OUTER_H);
      setDeviceScale(Math.max(0.45, Number(nextScale.toFixed(3))));
    };
    updateScale();
    const ro = new ResizeObserver(updateScale);
    ro.observe(stageRef.current);
    return () => ro.disconnect();
  }, [isMobileViewport, appState?.deviceProfile, appState?.debugPanelOpen]);

  // Dynamically scale floating Android Studio Emulator cleanly inside desktop workspace
  useEffect(() => {
    if (isMobileViewport || appState?.deviceProfile !== "android") return undefined;
    const updateAndroidScale = () => {
      const isLandscape = androidOrientation !== "portrait";
      const phoneW = isLandscape ? ANDROID_LANDSCAPE_W : ANDROID_PORTRAIT_W;
      const phoneH = isLandscape ? ANDROID_LANDSCAPE_H : ANDROID_PORTRAIT_H;
      const debugExtraW = appState?.debugPanelOpen ? 266 : 0;
      const availW = Math.max(280, window.innerWidth - ANDROID_TOOLBAR_W - debugExtraW - 36);
      const availH = Math.max(320, window.innerHeight - 134);
      const fitScale = Math.min(1, availW / phoneW, availH / phoneH);
      const targetScale = androidZoomed ? Math.min(1.08, fitScale * 1.14) : fitScale;
      setAndroidScale(Math.max(0.42, Number(targetScale.toFixed(3))));
    };
    updateAndroidScale();
    window.addEventListener("resize", updateAndroidScale);
    return () => window.removeEventListener("resize", updateAndroidScale);
  }, [
    isMobileViewport,
    appState?.deviceProfile,
    appState?.debugPanelOpen,
    androidOrientation,
    androidZoomed,
  ]);

  // Entrance animation when Android floating emulator becomes visible
  const isAndroidVisible =
    !isMobileViewport &&
    appState?.deviceProfile === "android" &&
    Boolean(winState?.isOpen && !winState?.isMinimized);

  useLayoutEffect(() => {
    if (!isAndroidVisible || !androidShellRef.current || prefersReducedMotion()) return undefined;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        androidShellRef.current,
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
  }, [isAndroidVisible]);

  // Brief progressive loading transition when "Launch" or "Restart" is triggered
  useEffect(() => {
    if (appState?.bootPhase !== "loading") return undefined;
    const t = setTimeout(() => {
      setBootPhase(appId, "ready", { error: null });
    }, 360);
    return () => clearTimeout(t);
  }, [appId, appState?.bootPhase, setBootPhase]);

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

  const handleAndroidVolume = useCallback((delta) => {
    setScreenSleeping(false);
    setVolumeLevel((prev) => Math.max(0, Math.min(100, prev + delta)));
    setVolumeHudVisible(true);
    clearTimeout(volumeTimerRef.current);
    volumeTimerRef.current = setTimeout(() => {
      setVolumeHudVisible(false);
    }, 1600);
  }, []);

  const handleAndroidScreenshot = useCallback(() => {
    setScreenSleeping(false);
    setScreenshotFlash(true);
    setScreenshotChipVisible(true);
    clearTimeout(flashTimerRef.current);
    clearTimeout(chipTimerRef.current);
    flashTimerRef.current = setTimeout(() => setScreenshotFlash(false), 180);
    chipTimerRef.current = setTimeout(() => setScreenshotChipVisible(false), 2100);
  }, []);

  const handleAndroidPower = useCallback(() => {
    if (screenSleeping) {
      setScreenSleeping(false);
      return;
    }
    setRecentsOpen(false);
    setPowerMenuOpen((v) => !v);
  }, [screenSleeping]);

  const handleAndroidOverview = useCallback(() => {
    setPowerMenuOpen(false);
    setScreenSleeping(false);
    setRecentsOpen((v) => !v);
  }, []);

  const handleRotateLeft = useCallback(() => {
    setAndroidOrientation((prev) =>
      prev === "portrait" ? "landscape-left" : "portrait"
    );
  }, []);

  const handleRotateRight = useCallback(() => {
    setAndroidOrientation((prev) =>
      prev === "portrait" ? "landscape-right" : "portrait"
    );
  }, []);

  const handleAndroidClose = useCallback(() => {
    if (!androidShellRef.current || prefersReducedMotion()) {
      closeWindow(appId);
      return;
    }
    gsap.to(androidShellRef.current, {
      opacity: 0,
      scale: 0.94,
      duration: 0.16,
      ease: "power2.in",
      onComplete: () => closeWindow(appId),
    });
  }, [appId, closeWindow]);

  const handleAndroidMinimize = useCallback(() => {
    if (!androidShellRef.current || prefersReducedMotion()) {
      minimizeWindow(appId);
      return;
    }
    const isScale = dockMinimizeEffect === "scale";
    gsap.to(androidShellRef.current, {
      opacity: 0,
      scale: isScale ? 0.82 : 0.65,
      scaleX: isScale ? 0.82 : 0.45,
      y: isScale ? 32 : 90,
      duration: 0.2,
      ease: "power2.in",
      onComplete: () => minimizeWindow(appId),
    });
  }, [appId, dockMinimizeEffect, minimizeWindow]);

  const handleAndroidDragStart = useCallback(
    (e) => {
      if (e.button !== 0) return;
      focusWindow(appId);
      dragRef.current = {
        dragging: true,
        startX: e.clientX,
        startY: e.clientY,
        origX: androidPos.left,
        origY: androidPos.top,
      };

      const onMove = (moveEvent) => {
        if (!dragRef.current.dragging) return;
        const dx = moveEvent.clientX - dragRef.current.startX;
        const dy = moveEvent.clientY - dragRef.current.startY;
        const maxX = Math.max(20, window.innerWidth - 160);
        const maxY = Math.max(36, window.innerHeight - 100);
        setAndroidPos({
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
    [androidPos.left, androidPos.top, appId, focusWindow]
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
        <div className="h-11 px-3 bg-slate-900/95 border-b border-white/10 text-white flex items-center justify-between shrink-0">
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
            <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 shrink-0">
              Demo
            </span>
          </div>
          <div className="flex items-center gap-1.5">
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

  // Frameless Floating Android Studio Emulator (matches native macOS Android Emulator)
  if (appState.deviceProfile === "android") {
    if (!winState?.isOpen || winState?.isMinimized) return null;

    const isFocused = focusedWindowId === appId;
    const isLandscape = androidOrientation !== "portrait";
    const phoneOuterW = isLandscape ? ANDROID_LANDSCAPE_W : ANDROID_PORTRAIT_W;
    const phoneOuterH = isLandscape ? ANDROID_LANDSCAPE_H : ANDROID_PORTRAIT_H;

    const androidScreenOverlay = (
      <>
        {/* Android Volume Slider HUD */}
        {volumeHudVisible && (
          <div className="pointer-events-none absolute right-2.5 top-20 z-50 w-9 rounded-full bg-slate-900/90 border border-white/15 py-2.5 px-1.5 flex flex-col items-center gap-2 shadow-xl backdrop-blur-md">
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
          <div className="pointer-events-none absolute left-3 bottom-3 z-50 flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-slate-900/92 text-white text-[11px] font-medium border border-white/15 shadow-lg backdrop-blur-md">
            <Camera className="w-3.5 h-3.5 text-emerald-400" />
            <span>Screenshot saved</span>
          </div>
        )}

        {/* Android Recents / Overview Switcher */}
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

        {/* Android Power Menu Overlay */}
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
              <PowerOption
                icon={Power}
                label="Restart App"
                onClick={handleRestart}
              />
              <PowerOption
                icon={RefreshCw}
                label="Reload Preview"
                onClick={handleReload}
              />
              <PowerOption
                icon={RotateCcw}
                label="Reset Demo Session"
                onClick={handleResetDemo}
              />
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
            aria-label="Wake Android Screen"
            className="absolute inset-0 z-50 bg-black flex flex-col items-center justify-center gap-2 text-white/55 cursor-pointer"
          >
            <Power className="w-5 h-5 opacity-70" />
            <span className="text-[11px] font-medium">Tap screen or press Power to wake</span>
          </button>
        )}
      </>
    );

    return (
      <section
        ref={androidShellRef}
        role="dialog"
        aria-label={`${config.displayName} Android Emulator`}
        onPointerDown={() => {
          if (!isFocused) focusWindow(appId);
        }}
        style={{
          top: androidPos.top,
          left: androidPos.left,
          zIndex: winState.zIndex,
        }}
        className={`fixed flex items-start gap-[6px] select-none ${
          isFocused ? "opacity-100" : "opacity-95"
        }`}
      >
        {/* Scaled Android Hardware Frame */}
        <div
          style={{
            width: phoneOuterW * androidScale,
            height: phoneOuterH * androidScale,
          }}
          className="flex items-center justify-center shrink-0"
        >
          <DeviceFrame
            deviceProfile="android"
            orientation={androidOrientation}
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
            scale={androidScale}
            onBezelPointerDown={handleAndroidDragStart}
            onHardwarePower={handleAndroidPower}
            onHardwareVolumeUp={() => handleAndroidVolume(10)}
            onHardwareVolumeDown={() => handleAndroidVolume(-10)}
            screenOverlay={androidScreenOverlay}
          >
            {renderDeviceContent()}
          </DeviceFrame>
        </div>

        {/* Floating Android Studio Vertical Side Toolbar */}
        <div className="mt-[6px] flex items-start gap-2">
          <AndroidEmulatorToolbar
            appName={config.displayName}
            canGoBack={appState.canGoBack}
            zoomed={androidZoomed}
            debugPanelOpen={appState.debugPanelOpen}
            onDragPointerDown={handleAndroidDragStart}
            onClose={handleAndroidClose}
            onMinimize={handleAndroidMinimize}
            onPower={handleAndroidPower}
            onVolumeUp={() => handleAndroidVolume(10)}
            onVolumeDown={() => handleAndroidVolume(-10)}
            onScreenshot={handleAndroidScreenshot}
            onToggleZoom={() => setAndroidZoomed((z) => !z)}
            onRotateLeft={handleRotateLeft}
            onRotateRight={handleRotateRight}
            onBack={handleBack}
            onHome={handleHome}
            onOverview={handleAndroidOverview}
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

  return (
    <WindowFrame
      windowId={appId}
      title={`${config.displayName} Preview`}
      hideTitleBar
      initialPosition={initialPosition}
      widthClass={
        appState.debugPanelOpen
          ? "w-[min(94vw,760px)] h-[min(88dvh,790px)]"
          : "w-[min(92vw,520px)] h-[min(88dvh,790px)]"
      }
      heightClass="max-h-[calc(100dvh-76px)]"
    >
      <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
        <EmulatorToolbar
          config={config}
          deviceProfile={appState.deviceProfile}
          canGoBack={appState.canGoBack}
          debugPanelOpen={appState.debugPanelOpen}
          onToggleDeviceProfile={() => toggleDeviceProfile(appId)}
          onBack={handleBack}
          onHome={handleHome}
          onRestart={handleRestart}
          onReload={handleReload}
          onResetDemo={handleResetDemo}
          onToggleDebug={() => toggleDebugPanel(appId)}
        />

        <div className="flex-1 min-h-0 flex flex-col sm:flex-row overflow-hidden">
          {/* Center Stage with subtle studio backdrop */}
          <div
            ref={stageRef}
            className="flex-1 min-w-0 min-h-0 flex items-center justify-center overflow-hidden relative bg-[radial-gradient(circle_at_top,rgba(0,122,255,0.08),transparent_58%)] dark:bg-[radial-gradient(circle_at_top,rgba(56,189,248,0.1),transparent_58%)]"
          >
            <div
              style={{
                width: IPHONE_OUTER_W * deviceScale,
                height: IPHONE_OUTER_H * deviceScale,
              }}
              className="flex items-center justify-center shrink-0"
            >
              <DeviceFrame
                deviceProfile={appState.deviceProfile}
                statusBarTheme={
                  appState.bootPhase === "ready" ? statusBarTheme : "light"
                }
                navTheme={appState.bootPhase === "ready" ? navTheme : "light"}
                screenBgClass={
                  appState.bootPhase === "ready" ? screenBgClass : "bg-slate-950"
                }
                fullBleedSystemBars={
                  appState.bootPhase === "ready" && fullBleedSystemBars
                }
                overlayStatusBar={
                  appState.bootPhase === "ready" &&
                  (overlayStatusBar || fullBleedSystemBars)
                }
                canGoBack={appState.canGoBack}
                onBack={handleBack}
                onHome={handleHome}
                scale={deviceScale}
              >
                {renderDeviceContent()}
              </DeviceFrame>
            </div>

            {/* Subtle device info pill in bottom corner */}
            <div className="pointer-events-none hidden md:flex items-center gap-1.5 absolute bottom-2.5 left-3 px-2 py-0.5 rounded-full text-[10px] opacity-55 bg-black/5 dark:bg-white/5">
              <Smartphone className="w-3 h-3" />
              <span>
                iPhone 16 Pro · {appState.currentRouteLabel}
              </span>
            </div>
          </div>

          <EmulatorDebugPanel
            config={config}
            appState={appState}
            onClose={() => setDebugPanelOpen(appId, false)}
          />
        </div>
      </div>
    </WindowFrame>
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
