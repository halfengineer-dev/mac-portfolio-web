import { useEffect, useRef, useState } from "react";
import { Info, Power, RefreshCw, RotateCcw, Smartphone } from "lucide-react";
import DevicePlatformToggle from "./DevicePlatformToggle";

/**
 * Floating vertical Android Studio Emulator side toolbar matching the native
 * macOS Android Emulator palette (×/- window header + 11 tool icons + ••• menu).
 */
export default function AndroidEmulatorToolbar({
  appName = "Android",
  canGoBack = false,
  zoomed = false,
  debugPanelOpen = false,
  onDragPointerDown,
  onClose,
  onMinimize,
  onPower,
  onVolumeUp,
  onVolumeDown,
  onScreenshot,
  onToggleZoom,
  onRotateLeft,
  onRotateRight,
  onBack,
  onHome,
  onOverview,
  onToggleDeviceProfile,
  onReload,
  onRestart,
  onResetDemo,
  onToggleDebug,
}) {
  const [moreOpen, setMoreOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!moreOpen) return undefined;
    const onPointerDown = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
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

  const handleHeaderPointerDown = (e) => {
    if (e.target.closest("button")) return;
    onDragPointerDown?.(e);
  };

  return (
    <div
      ref={menuRef}
      className="relative shrink-0 select-none flex flex-col items-center"
    >
      <aside
        aria-label={`${appName} Android Emulator Toolbar`}
        onPointerDown={handleHeaderPointerDown}
        className="w-[42px] bg-[#f7f8fa] border border-[#9aa0ab]/65 rounded-[3px] shadow-[0_8px_24px_rgba(0,0,0,0.22),0_1px_4px_rgba(0,0,0,0.12)] flex flex-col items-center py-1 text-[#5f6368] cursor-grab active:cursor-grabbing"
      >
        {/* Top Window Controls: Close (×) & Minimize (−) */}
        <div className="w-full h-[20px] px-1.5 flex items-center justify-center gap-2 border-b border-black/[0.06] mb-0.5">
          <button
            type="button"
            onClick={onClose}
            aria-label={`Close ${appName}`}
            title="Close Emulator"
            className="w-3.5 h-3.5 rounded-[2px] flex items-center justify-center text-[#6b7280] hover:bg-black/[0.08] hover:text-slate-900 transition-colors"
          >
            <svg viewBox="0 0 10 10" className="w-2.5 h-2.5" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round">
              <path d="M2 2L8 8M8 2L2 8" />
            </svg>
          </button>
          <button
            type="button"
            onClick={onMinimize}
            aria-label={`Minimize ${appName}`}
            title="Minimize Emulator"
            className="w-3.5 h-3.5 rounded-[2px] flex items-center justify-center text-[#6b7280] hover:bg-black/[0.08] hover:text-slate-900 transition-colors"
          >
            <svg viewBox="0 0 10 10" className="w-2.5 h-2.5" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round">
              <path d="M2 5.5H8" />
            </svg>
          </button>
        </div>

        {/* Platform Switcher: iOS ↔ Android */}
        <DevicePlatformToggle
          deviceProfile="android"
          onSelectProfile={() => onToggleDeviceProfile?.()}
          variant="android-rail"
        />

        {/* 1. Power */}
        <ToolButton label="Power" onClick={onPower}>
          <svg viewBox="0 0 24 24" className="w-[18px] h-[18px]" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round">
            <path d="M12 3v7.5" />
            <path d="M7.05 5.95a7.5 7.5 0 1 0 9.9 0" />
          </svg>
        </ToolButton>

        {/* 2. Volume Up */}
        <ToolButton label="Volume Up" onClick={onVolumeUp}>
          <svg viewBox="0 0 24 24" className="w-[18px] h-[18px]" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
            <path d="M4.5 9.5H8l4.5-4v13l-4.5-4H4.5z" />
            <path d="M15.8 9.2a4.2 4.2 0 0 1 0 5.6" />
            <path d="M18.3 6.8a7.4 7.4 0 0 1 0 10.4" />
          </svg>
        </ToolButton>

        {/* 3. Volume Down */}
        <ToolButton label="Volume Down" onClick={onVolumeDown}>
          <svg viewBox="0 0 24 24" className="w-[18px] h-[18px]" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
            <path d="M5.5 9.5H9l4.5-4v13L9 14.5H5.5z" />
            <path d="M16.5 9.3a4.2 4.2 0 0 1 0 5.4" />
          </svg>
        </ToolButton>

        {/* 4. Take Screenshot */}
        <ToolButton label="Take Screenshot" onClick={onScreenshot}>
          <svg viewBox="0 0 24 24" className="w-[18px] h-[18px]" fill="none" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round">
            <path d="M4.5 7.5h3l1.4-2h6.2l1.4 2h3a1.5 1.5 0 0 1 1.5 1.5v9a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 18V9a1.5 1.5 0 0 1 1.5-1.5z" />
            <circle cx="12" cy="13.2" r="3.1" />
          </svg>
        </ToolButton>

        {/* 5. Zoom */}
        <ToolButton label={zoomed ? "Reset Zoom" : "Zoom In"} active={zoomed} onClick={onToggleZoom}>
          <svg viewBox="0 0 24 24" className="w-[18px] h-[18px]" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="10.5" cy="10.5" r="5.8" />
            <path d="M15 15l4.8 4.8" />
            <path d="M10.5 8v5M8 10.5h5" />
          </svg>
        </ToolButton>

        {/* 6. Rotate Left */}
        <ToolButton label="Rotate Left" onClick={onRotateLeft}>
          <svg viewBox="0 0 24 24" className="w-[18px] h-[18px]" fill="none" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round">
            <rect x="6.5" y="4.5" width="9" height="14.5" rx="1.6" />
            <path d="M9.5 16.5h3" />
            <path d="M18 14.5a5.8 5.8 0 0 0 .2-7.4L16 5.4" />
            <path d="M16 8.3V5.2h3.1" />
          </svg>
        </ToolButton>

        {/* 7. Rotate Right */}
        <ToolButton label="Rotate Right" onClick={onRotateRight}>
          <svg viewBox="0 0 24 24" className="w-[18px] h-[18px]" fill="none" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round">
            <rect x="8.5" y="4.5" width="9" height="14.5" rx="1.6" />
            <path d="M11.5 16.5h3" />
            <path d="M6 14.5a5.8 5.8 0 0 1-.2-7.4L8 5.4" />
            <path d="M8 8.3V5.2H4.9" />
          </svg>
        </ToolButton>

        {/* 8. Back (Android Triangle) */}
        <ToolButton label="Back" muted={!canGoBack} onClick={onBack}>
          <svg viewBox="0 0 24 24" className="w-[17px] h-[17px]" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round">
            <path d="M15.8 5.8L6.8 12l9 6.2z" />
          </svg>
        </ToolButton>

        {/* 9. Home (Android Circle) */}
        <ToolButton label="Home" onClick={onHome}>
          <svg viewBox="0 0 24 24" className="w-[16px] h-[16px]" fill="none" stroke="currentColor" strokeWidth="1.7">
            <circle cx="12" cy="12" r="5.6" />
          </svg>
        </ToolButton>

        {/* 10. Overview / Recents (Android Square) */}
        <ToolButton label="Overview" onClick={onOverview}>
          <svg viewBox="0 0 24 24" className="w-[16px] h-[16px]" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round">
            <rect x="6.6" y="6.6" width="10.8" height="10.8" rx="1.4" />
          </svg>
        </ToolButton>

        {/* 11. More (•••) */}
        <ToolButton
          label="Extended Controls"
          active={moreOpen}
          onClick={() => setMoreOpen((v) => !v)}
        >
          <svg viewBox="0 0 24 24" className="w-[18px] h-[18px]" fill="currentColor">
            <circle cx="6.2" cy="12" r="1.5" />
            <circle cx="12" cy="12" r="1.5" />
            <circle cx="17.8" cy="12" r="1.5" />
          </svg>
        </ToolButton>
      </aside>

      {/* Extended Controls Popover Menu */}
      {moreOpen && (
        <div
          role="menu"
          aria-label="Extended Emulator Controls"
          className="absolute bottom-0 left-[48px] z-50 w-[208px] rounded-[10px] border border-black/15 dark:border-white/15 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl shadow-[0_14px_34px_rgba(0,0,0,0.28)] p-1.5 text-[12px] text-slate-800 dark:text-slate-100"
        >
          <div className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            Extended Controls
          </div>
          <MenuItem
            icon={Smartphone}
            label="Switch to iPhone Frame"
            onClick={() => {
              setMoreOpen(false);
              onToggleDeviceProfile?.();
            }}
          />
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
          <div className="my-1 h-px bg-black/10 dark:bg-white/10" />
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

function ToolButton({ label, onClick, active = false, muted = false, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className={`w-[34px] h-[30px] rounded-[4px] flex items-center justify-center transition-colors ${
        active
          ? "bg-[#1a73e8]/15 text-[#1a73e8]"
          : muted
            ? "text-[#9aa0a6] hover:bg-black/[0.06] hover:text-[#5f6368]"
            : "text-[#5f6368] hover:bg-black/[0.07] hover:text-[#202124] active:bg-black/[0.12]"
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
      className={`w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-[7px] text-left font-medium transition-colors ${
        active
          ? "bg-[#007aff]/15 text-[#007aff]"
          : "hover:bg-black/[0.06] dark:hover:bg-white/[0.1]"
      }`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0 opacity-80" />
      <span className="truncate">{label}</span>
    </button>
  );
}
