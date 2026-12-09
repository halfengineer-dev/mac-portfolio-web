import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Info, Moon, Power, RefreshCw, RotateCcw } from "lucide-react";
import DevicePlatformToggle from "./DevicePlatformToggle";

/**
 * Floating macOS Tahoe Xcode iOS Simulator chrome pill bar.
 * Sits directly above the frameless floating iPhone 17 Pro chassis with:
 * - macOS traffic lights (Close / Minimize / Zoom)
 * - Device title & OS version ("iPhone 17 Pro" / "iOS 26.3")
 * - Segmented iOS / Android platform toggle
 * - Liquid-glass action capsule (Home, Screenshot, Rotate, Extended Menu)
 */
export default function IosSimulatorToolbar({
  appName = "iOS Simulator",
  canGoBack = false,
  zoomed = false,
  debugPanelOpen = false,
  onDragPointerDown,
  onClose,
  onMinimize,
  onToggleZoom,
  onSelectProfile,
  onBack,
  onHome,
  onScreenshot,
  onRotate,
  onReload,
  onRestart,
  onResetDemo,
  onSleep,
  onToggleDebug,
}) {
  const [moreOpen, setMoreOpen] = useState(false);
  const rootRef = useRef(null);

  useEffect(() => {
    if (!moreOpen) return undefined;
    const onPointerDown = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target)) {
        setMoreOpen(false);
      }
    };
    const onKeyDown = (e) => {
      if (e.key === "Escape") setMoreOpen(false);
    };
    window.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [moreOpen]);

  const handleBarPointerDown = (e) => {
    if (e.target.closest("button") || e.target.closest("[role='menu']")) return;
    onDragPointerDown?.(e);
  };

  return (
    <div ref={rootRef} className="relative z-20 flex justify-center select-none">
      <header
        aria-label={`${appName} iOS Simulator Chrome`}
        onPointerDown={handleBarPointerDown}
        className="h-[46px] min-w-[408px] max-w-full px-3.5 rounded-full bg-[rgba(26,28,34,0.78)] backdrop-blur-2xl saturate-150 border border-white/18 shadow-[0_14px_34px_rgba(0,0,0,0.44),inset_0_1px_0.5px_rgba(255,255,255,0.16)] flex items-center justify-between gap-2.5 cursor-grab active:cursor-grabbing text-white"
      >
        {/* Left: macOS Traffic Lights + Device Model & OS Stack */}
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex items-center gap-[7px] shrink-0">
            <button
              type="button"
              onClick={onClose}
              aria-label={`Close ${appName}`}
              title="Close Simulator"
              className="w-3 h-3 rounded-full bg-[#ff5f57] hover:brightness-90 border border-black/15 shadow-inner flex items-center justify-center group"
            >
              <span className="text-[9px] font-bold text-black/65 opacity-0 group-hover:opacity-100 leading-none">
                ×
              </span>
            </button>
            <button
              type="button"
              onClick={onMinimize}
              aria-label={`Minimize ${appName}`}
              title="Minimize Simulator"
              className="w-3 h-3 rounded-full bg-[#febc2e] hover:brightness-90 border border-black/15 shadow-inner flex items-center justify-center group"
            >
              <span className="text-[9px] font-bold text-black/65 opacity-0 group-hover:opacity-100 leading-none">
                −
              </span>
            </button>
            <button
              type="button"
              onClick={onToggleZoom}
              aria-label={zoomed ? "Reset Simulator Scale" : "Zoom Simulator"}
              title={zoomed ? "Fit to Screen" : "Zoom In"}
              className="w-3 h-3 rounded-full bg-[#28c840] hover:brightness-90 border border-black/15 shadow-inner flex items-center justify-center group"
            >
              <span className="text-[8px] font-bold text-black/65 opacity-0 group-hover:opacity-100 leading-none">
                +
              </span>
            </button>
          </div>

          <div className="min-w-0 flex flex-col justify-center">
            <span className="text-[11.5px] font-semibold tracking-[-0.01em] text-white leading-[1.15] truncate">
              iPhone 17 Pro
            </span>
            <span className="text-[10px] text-white/65 leading-[1.15] truncate">
              iOS 26.3 · {appName}
            </span>
          </div>
        </div>

        {/* Right: Platform Toggle + Xcode Simulator Action Capsule */}
        <div className="flex items-center gap-1.5 shrink-0">
          <DevicePlatformToggle
            deviceProfile="iphone"
            onSelectProfile={onSelectProfile}
            variant="ios-glass"
          />

          <div className="inline-flex items-center gap-0.5 px-1 py-[3px] rounded-full bg-white/[0.07] border border-white/15 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]">
            {/* Home */}
            <SimIconBtn label="Home" onClick={onHome}>
              <svg
                viewBox="0 0 24 24"
                className="w-[15px] h-[15px]"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M3.5 10.5L12 3.8l8.5 6.7" />
                <path d="M5.5 9.2v10a1.3 1.3 0 0 0 1.3 1.3h10.4a1.3 1.3 0 0 0 1.3-1.3v-10" />
              </svg>
            </SimIconBtn>

            {/* Save Screen / Screenshot */}
            <SimIconBtn label="Save Screenshot" onClick={onScreenshot}>
              <svg
                viewBox="0 0 24 24"
                className="w-[15px] h-[15px]"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <rect x="3.5" y="5.5" width="17" height="13" rx="2.5" />
                <circle cx="12" cy="12" r="2.8" />
                <circle cx="17.2" cy="8.7" r="0.6" fill="currentColor" stroke="none" />
              </svg>
            </SimIconBtn>

            {/* Rotate Device */}
            <SimIconBtn label="Rotate Device" onClick={onRotate}>
              <svg
                viewBox="0 0 24 24"
                className="w-[15px] h-[15px]"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <rect x="6.5" y="6.5" width="11" height="13" rx="2" />
                <path d="M16.5 4.2A6.5 6.5 0 0 0 6.2 5.4" />
                <path d="M5.6 2.8v2.9h2.9" />
              </svg>
            </SimIconBtn>

            {/* More Actions (•••) */}
            <SimIconBtn
              label="Simulator Actions"
              active={moreOpen}
              onClick={() => setMoreOpen((v) => !v)}
            >
              <svg viewBox="0 0 24 24" className="w-[15px] h-[15px]" fill="currentColor">
                <circle cx="6.2" cy="12" r="1.4" />
                <circle cx="12" cy="12" r="1.4" />
                <circle cx="17.8" cy="12" r="1.4" />
              </svg>
            </SimIconBtn>
          </div>
        </div>
      </header>

      {/* Popover Actions Menu */}
      {moreOpen && (
        <div
          role="menu"
          aria-label="iOS Simulator Actions"
          className="absolute right-0 top-[52px] z-50 w-[210px] rounded-[14px] bg-[rgba(28,30,36,0.92)] backdrop-blur-2xl border border-white/18 shadow-[0_18px_40px_rgba(0,0,0,0.48)] p-1.5 text-[12px] text-white"
        >
          <div className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-white/45">
            Simulator Controls
          </div>
          {canGoBack && (
            <MenuItem
              icon={ArrowLeft}
              label="Go Back"
              onClick={() => {
                setMoreOpen(false);
                onBack?.();
              }}
            />
          )}
          <MenuItem
            icon={RefreshCw}
            label="Reload Preview"
            onClick={() => {
              setMoreOpen(false);
              onReload?.();
            }}
          />
          <MenuItem
            icon={Power}
            label="Restart App"
            onClick={() => {
              setMoreOpen(false);
              onRestart?.();
            }}
          />
          <MenuItem
            icon={RotateCcw}
            label="Reset Demo Session"
            onClick={() => {
              setMoreOpen(false);
              onResetDemo?.();
            }}
          />
          <MenuItem
            icon={Moon}
            label="Lock / Sleep Screen"
            onClick={() => {
              setMoreOpen(false);
              onSleep?.();
            }}
          />
          <div className="my-1 h-px bg-white/10" />
          <MenuItem
            icon={Info}
            label={debugPanelOpen ? "Hide Inspector" : "Preview Inspector"}
            active={debugPanelOpen}
            onClick={() => {
              setMoreOpen(false);
              onToggleDebug?.();
            }}
          />
        </div>
      )}
    </div>
  );
}

function SimIconBtn({ label, onClick, active = false, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className={`w-[26px] h-[26px] rounded-full flex items-center justify-center transition-colors ${
        active
          ? "bg-white/22 text-white"
          : "text-white/85 hover:bg-white/15 hover:text-white active:bg-white/25"
      }`}
    >
      {children}
    </button>
  );
}

function MenuItem({ icon: Icon, label, onClick, active = false }) {
  return (
    <button
      type="button"
      role="menuitem"
      onClick={onClick}
      className={`w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-[8px] text-left font-medium transition-colors ${
        active
          ? "bg-[#0a84ff]/25 text-[#60a5fa]"
          : "text-white/90 hover:bg-white/12"
      }`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0 opacity-85" />
      <span className="truncate">{label}</span>
    </button>
  );
}
