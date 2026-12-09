export default function TerminalStatusBar({ activeTab, isLightTheme }) {
  const shortPath = activeTab?.cwd?.startsWith("/Users/sourav")
    ? "~" + activeTab.cwd.slice("/Users/sourav".length)
    : activeTab?.cwd || "~";

  return (
    <div
      className={`h-6 px-3 border-t flex items-center justify-between gap-2 text-[10.5px] font-mono shrink-0 select-none ${
        isLightTheme
          ? "border-black/10 bg-black/[0.03] text-black/60"
          : "border-white/10 bg-white/[0.025] text-white/50"
      }`}
    >
      <div className="flex items-center gap-2.5 min-w-0">
        <span className="truncate">{shortPath}</span>
        {activeTab?.gitBranch && (
          <span className="text-sky-400/90 shrink-0">git:{activeTab.gitBranch}</span>
        )}
      </div>

      <div className="flex items-center gap-3 shrink-0">
        {activeTab?.isRunning ? (
          <span className="text-amber-400">running · Ctrl+C to cancel</span>
        ) : (
          <span className="hidden sm:inline">Tab autocomplete · Ctrl+R history · zsh</span>
        )}
        <span className="opacity-75">UTF-8</span>
      </div>
    </div>
  );
}
