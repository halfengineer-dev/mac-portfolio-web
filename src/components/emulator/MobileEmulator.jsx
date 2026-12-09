import React, { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, RotateCcw, Smartphone, X } from "lucide-react";
import WindowFrame from "../windows/WindowFrame";
import DeviceFrame from "./DeviceFrame";
import EmulatorToolbar from "./EmulatorToolbar";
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

const DEVICE_OUTER_W = 384;
const DEVICE_OUTER_H = 764;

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
  const closeWindow = useDesktopStore((s) => s.closeWindow);

  const stageRef = useRef(null);
  const [deviceScale, setDeviceScale] = useState(0.84);
  const [isMobileViewport, setIsMobileViewport] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth < 640 : false
  );

  // Initialize & dispose isolated preview runtime on mount/unmount
  useEffect(() => {
    try {
      initializePreviewRuntime(appId);
    } catch (err) {
      setBootPhase(appId, "error", { error: err });
    }
    return () => {
      disposePreviewRuntime(appId);
    };
  }, [appId, setBootPhase]);

  // Responsive viewport detection (full-screen mobile vs desktop/tablet phone frame)
  useEffect(() => {
    const onResize = () => setIsMobileViewport(window.innerWidth < 640);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  // Dynamically scale DeviceFrame to fit available WindowFrame space cleanly
  useEffect(() => {
    if (isMobileViewport || !stageRef.current || typeof ResizeObserver === "undefined") {
      return undefined;
    }
    const updateScale = () => {
      if (!stageRef.current) return;
      const rect = stageRef.current.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const availW = Math.max(220, rect.width - 28);
      const availH = Math.max(360, rect.height - 20);
      const nextScale = Math.min(1, availW / DEVICE_OUTER_W, availH / DEVICE_OUTER_H);
      setDeviceScale(Math.max(0.45, Number(nextScale.toFixed(3))));
    };
    updateScale();
    const ro = new ResizeObserver(updateScale);
    ro.observe(stageRef.current);
    return () => ro.disconnect();
  }, [isMobileViewport, appState?.debugPanelOpen]);

  // Brief progressive loading transition when "Launch" or "Restart" is triggered
  useEffect(() => {
    if (appState?.bootPhase !== "loading") return undefined;
    const t = setTimeout(() => {
      setBootPhase(appId, "ready", { error: null });
    }, 360);
    return () => clearTimeout(t);
  }, [appId, appState?.bootPhase, setBootPhase]);

  const handleLaunch = useCallback(() => {
    setBootPhase(appId, "loading", { error: null });
  }, [appId, setBootPhase]);

  const handleBack = useCallback(() => {
    getPreviewControls(appId)?.goBack?.();
  }, [appId]);

  const handleHome = useCallback(() => {
    if (appState?.bootPhase !== "ready") {
      setBootPhase(appId, "ready");
      return;
    }
    getPreviewControls(appId)?.goHome?.();
  }, [appId, appState?.bootPhase, setBootPhase]);

  const handleReload = useCallback(() => {
    if (appState?.bootPhase === "preview") {
      setBootPhase(appId, "loading");
      return;
    }
    getPreviewControls(appId)?.reload?.();
    setBootPhase(appId, "loading");
  }, [appId, appState?.bootPhase, setBootPhase]);

  const handleRestart = useCallback(() => {
    restartApp(appId);
  }, [appId, restartApp]);

  const handleResetDemo = useCallback(() => {
    resetDemoSession(appId);
  }, [appId, resetDemoSession]);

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
                width: DEVICE_OUTER_W * deviceScale,
                height: DEVICE_OUTER_H * deviceScale,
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
                {appState.deviceProfile === "iphone" ? "iPhone 16 Pro" : "Pixel 9 Pro"} ·{" "}
                {appState.currentRouteLabel}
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
