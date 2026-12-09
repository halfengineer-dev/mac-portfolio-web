import {
  ArrowLeft,
  Home,
  Info,
  Maximize2,
  Minimize2,
  Power,
  RefreshCw,
  RotateCcw,
  Smartphone,
} from "lucide-react";
import { useWindowFrameControls } from "../windows/windowControlsContext";

export default function EmulatorToolbar({
  config,
  deviceProfile,
  canGoBack = false,
  debugPanelOpen = false,
  onToggleDeviceProfile,
  onBack,
  onHome,
  onRestart,
  onReload,
  onResetDemo,
  onToggleDebug,
}) {
  const {
    onHeaderPointerDown,
    onClose,
    onMinimize,
    onToggleMaximize,
    isMaximized,
  } = useWindowFrameControls() || {};

  return (
    <header className="shrink-0 select-none border-b border-[var(--os-separator)]">
      {/* Row 1: macOS Tahoe Window Title Bar */}
      <div
        onPointerDown={onHeaderPointerDown}
        onDoubleClick={onToggleMaximize}
        className="tahoe-window-titlebar h-[42px] px-4 flex items-center justify-between cursor-default relative"
      >
        <div className="flex items-center gap-2 z-10">
          <button
            type="button"
            aria-label={`Close ${config.displayName}`}
            onClick={onClose}
            className="w-3 h-3 rounded-full bg-[#ff5f57] hover:brightness-90 border border-black/12 shadow-inner flex items-center justify-center group"
          >
            <span className="text-[9px] font-bold text-black/65 opacity-0 group-hover:opacity-100 leading-none">
              ×
            </span>
          </button>
          <button
            type="button"
            aria-label={`Minimize ${config.displayName}`}
            onClick={onMinimize}
            className="w-3 h-3 rounded-full bg-[#febc2e] hover:brightness-90 border border-black/12 shadow-inner flex items-center justify-center group"
          >
            <span className="text-[9px] font-bold text-black/65 opacity-0 group-hover:opacity-100 leading-none">
              −
            </span>
          </button>
          <button
            type="button"
            aria-label={isMaximized ? "Exit Full Screen" : "Enter Full Screen"}
            onClick={onToggleMaximize}
            className="w-3 h-3 rounded-full bg-[#28c840] hover:brightness-90 border border-black/12 shadow-inner flex items-center justify-center group"
          >
            <span className="text-[8px] font-bold text-black/65 opacity-0 group-hover:opacity-100 leading-none">
              +
            </span>
          </button>
        </div>

        <div className="absolute inset-x-0 flex items-center justify-center gap-2 pointer-events-none px-28">
          <img
            src={config.iconPath}
            alt=""
            className="w-4 h-4 rounded-[4px] object-cover shrink-0"
          />
          <h2 className="text-[13px] font-semibold tracking-[-0.01em] truncate">
            {config.displayName} Preview
          </h2>
          <span className="hidden sm:inline-flex px-1.5 py-0.5 rounded-full text-[9.5px] font-semibold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20">
            Demo Mode
          </span>
        </div>

        {/* Device Switcher Pill */}
        <div className="flex items-center gap-1 z-10">
          <div
            role="group"
            aria-label="Device Frame Switcher"
            className="inline-flex items-center p-0.5 rounded-full bg-black/[0.06] dark:bg-white/[0.09] border border-black/[0.05] dark:border-white/[0.08]"
          >
            <button
              type="button"
              onClick={() => deviceProfile !== "iphone" && onToggleDeviceProfile?.()}
              aria-pressed={deviceProfile === "iphone"}
              title="Preview in iPhone 16 Pro frame"
              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium transition-all ${
                deviceProfile === "iphone"
                  ? "bg-white dark:bg-white/20 text-slate-900 dark:text-white shadow-xs"
                  : "text-slate-600 dark:text-white/65 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              <Smartphone className="w-3 h-3" />
              <span>iPhone</span>
            </button>
            <button
              type="button"
              onClick={() => deviceProfile !== "android" && onToggleDeviceProfile?.()}
              aria-pressed={deviceProfile === "android"}
              title="Switch to Android Studio Emulator"
              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium transition-all ${
                deviceProfile === "android"
                  ? "bg-white dark:bg-white/20 text-slate-900 dark:text-white shadow-xs"
                  : "text-slate-600 dark:text-white/65 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              <span>Android</span>
            </button>
          </div>
        </div>
      </div>

      {/* Row 2: Compact Emulator Controls Bar */}
      <div className="h-[36px] px-3 bg-black/[0.025] dark:bg-white/[0.03] flex items-center justify-between gap-2 text-[11.5px]">
        <div className="flex items-center gap-1">
          <ToolbarBtn
            icon={ArrowLeft}
            label="Back"
            disabled={!canGoBack}
            onClick={onBack}
          />
          <ToolbarBtn icon={Home} label="Home" onClick={onHome} />
          <ToolbarBtn icon={RefreshCw} label="Reload" onClick={onReload} />
        </div>

        <div className="flex items-center gap-1">
          <ToolbarBtn icon={Power} label="Restart" onClick={onRestart} />
          <ToolbarBtn icon={RotateCcw} label="Reset Demo" onClick={onResetDemo} />
          <ToolbarBtn
            icon={Info}
            label="Inspector"
            active={debugPanelOpen}
            onClick={onToggleDebug}
          />
          <button
            type="button"
            onClick={onToggleMaximize}
            aria-label={isMaximized ? "Exit Fullscreen" : "Fullscreen"}
            title={isMaximized ? "Exit Fullscreen" : "Fullscreen"}
            className="p-1.5 rounded-lg hover:bg-black/[0.07] dark:hover:bg-white/[0.1] opacity-75 hover:opacity-100 transition-colors"
          >
            {isMaximized ? (
              <Minimize2 className="w-3.5 h-3.5" />
            ) : (
              <Maximize2 className="w-3.5 h-3.5" />
            )}
          </button>
        </div>
      </div>
    </header>
  );
}

function ToolbarBtn({ icon: Icon, label, onClick, disabled = false, active = false }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={label}
      className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg font-medium transition-colors disabled:opacity-35 ${
        active
          ? "bg-[#007aff]/15 text-[#007aff]"
          : "hover:bg-black/[0.07] dark:hover:bg-white/[0.1] opacity-80 hover:opacity-100"
      }`}
    >
      <Icon className="w-3.5 h-3.5" />
      <span className="hidden md:inline">{label}</span>
    </button>
  );
}
