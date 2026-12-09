import { ChevronLeft, ChevronRight, X } from "lucide-react";

export default function SettingsHeader({
  title,
  canGoBack,
  canGoForward,
  onGoBack,
  onGoForward,
  onHeaderPointerDown,
  onToggleMaximize,
  isMobile = false,
  mobileShowList = false,
  onMobileBack,
  onMobileClose,
}) {
  if (isMobile) {
    return (
      <header className="h-[48px] px-3 border-b border-[var(--os-separator)] flex items-center justify-between gap-2 shrink-0 bg-black/[0.02] dark:bg-white/[0.03]">
        <div className="flex items-center gap-1 min-w-0">
          {!mobileShowList && (
            <button
              type="button"
              onClick={onMobileBack}
              aria-label="Back to settings categories"
              className="flex items-center gap-0.5 px-2 py-1.5 rounded-[8px] text-[13px] font-medium text-[var(--accent-primary)] hover:bg-black/[0.05] dark:hover:bg-white/[0.08]"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Settings</span>
            </button>
          )}
          {mobileShowList && (
            <span className="text-[15px] font-bold px-1.5">System Settings</span>
          )}
        </div>

        {!mobileShowList && (
          <h1 className="text-[14px] font-semibold truncate">{title}</h1>
        )}

        <button
          type="button"
          onClick={onMobileClose}
          aria-label="Close System Settings"
          className="w-8 h-8 rounded-full flex items-center justify-center bg-black/[0.06] dark:bg-white/[0.1] hover:bg-black/[0.12]"
        >
          <X className="w-4 h-4" />
        </button>
      </header>
    );
  }

  return (
    <header
      onPointerDown={onHeaderPointerDown}
      onDoubleClick={onToggleMaximize}
      className="h-[46px] px-5 flex items-center justify-between gap-3 shrink-0 select-none cursor-default"
    >
      <div className="flex items-center gap-3 min-w-0">
        {/* macOS Tahoe Pill Back/Forward Segmented Navigation */}
        <div className="inline-flex items-center rounded-full border border-[var(--os-separator)] bg-black/[0.04] dark:bg-white/[0.07] p-0.5 shadow-xs">
          <button
            type="button"
            onClick={onGoBack}
            disabled={!canGoBack}
            aria-label="Go back"
            title="Back"
            className="w-7 h-6 rounded-l-full flex items-center justify-center hover:bg-black/[0.06] dark:hover:bg-white/[0.1] disabled:opacity-30 disabled:pointer-events-none transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span aria-hidden="true" className="w-[1px] h-3.5 bg-[var(--os-separator)]" />
          <button
            type="button"
            onClick={onGoForward}
            disabled={!canGoForward}
            aria-label="Go forward"
            title="Forward"
            className="w-7 h-6 rounded-r-full flex items-center justify-center hover:bg-black/[0.06] dark:hover:bg-white/[0.1] disabled:opacity-30 disabled:pointer-events-none transition-colors"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <h1 className="text-[13.5px] font-semibold tracking-[-0.01em] truncate opacity-85">
          {title}
        </h1>
      </div>

      <div className="text-[11px] font-medium text-[var(--text-tertiary)] hidden sm:block">
        macOS Tahoe Portfolio
      </div>
    </header>
  );
}
