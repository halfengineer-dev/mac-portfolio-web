import { FolderGit2, HelpCircle, Search, Settings, Terminal as TermIcon, Trash2 } from "lucide-react";

export default function TerminalToolbar({
  activeTab,
  isLightTheme,
  showSettings,
  onToggleSettings,
  onToggleSearch,
  onClear,
  onQuickCommand,
}) {
  const shortPath = activeTab?.cwd?.startsWith("/Users/sourav")
    ? "~" + activeTab.cwd.slice("/Users/sourav".length)
    : activeTab?.cwd || "~";

  return (
    <div
      className={`h-9 px-3 border-b flex items-center justify-between gap-2 shrink-0 select-none ${
        isLightTheme
          ? "border-black/10 bg-black/[0.02] text-[#1f2937]"
          : "border-white/10 bg-white/[0.025] text-[#e6eaf0]"
      }`}
    >
      {/* Left: Terminal App Identity & Current Path */}
      <div className="flex items-center gap-2 min-w-0">
        <div className="w-5 h-5 rounded-[5px] bg-[#1c212b] border border-white/15 flex items-center justify-center shrink-0">
          <TermIcon className="w-3 h-3 text-[#4ade80]" />
        </div>
        <span className="text-[11.5px] font-mono truncate opacity-80">{shortPath}</span>
        {activeTab?.gitBranch && (
          <span className="hidden sm:inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-sky-500/15 text-sky-400 text-[10.5px] font-mono shrink-0">
            <FolderGit2 className="w-3 h-3" />
            <span>{activeTab.gitBranch}</span>
          </span>
        )}
      </div>

      {/* Right: Quick Discovery & Controls */}
      <div className="flex items-center gap-1 shrink-0">
        <button
          type="button"
          onClick={() => onQuickCommand("help")}
          title="Run help"
          className="hidden sm:inline-flex items-center gap-1 px-2 py-1 rounded-[6px] text-[11px] opacity-75 hover:opacity-100 hover:bg-white/10"
        >
          <HelpCircle className="w-3.5 h-3.5" />
          <span>help</span>
        </button>

        <button
          type="button"
          onClick={() => onQuickCommand("projects")}
          title="Explore portfolio projects"
          className="hidden md:inline-flex items-center gap-1 px-2 py-1 rounded-[6px] text-[11px] opacity-75 hover:opacity-100 hover:bg-white/10"
        >
          <span>projects</span>
        </button>

        <button
          type="button"
          onClick={onToggleSearch}
          title="Search command history (Ctrl+R)"
          aria-label="Search command history"
          className="w-7 h-7 rounded-[6px] flex items-center justify-center opacity-75 hover:opacity-100 hover:bg-white/10"
        >
          <Search className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          onClick={onClear}
          title="Clear terminal (Ctrl+L / Cmd+K)"
          aria-label="Clear terminal"
          className="w-7 h-7 rounded-[6px] flex items-center justify-center opacity-75 hover:opacity-100 hover:bg-white/10"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          onClick={onToggleSettings}
          title="Terminal Settings"
          aria-label="Terminal Settings"
          aria-expanded={showSettings}
          className={`w-7 h-7 rounded-[6px] flex items-center justify-center transition-colors ${
            showSettings
              ? "bg-[#007aff] text-white"
              : "opacity-75 hover:opacity-100 hover:bg-white/10"
          }`}
        >
          <Settings className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
