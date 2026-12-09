import { useState } from "react";
import { Copy, Plus, RotateCcw, X } from "lucide-react";

export default function TerminalTabBar({
  tabs,
  activeTabId,
  canReopenTab,
  onSelectTab,
  onAddTab,
  onCloseTab,
  onDuplicateTab,
  onReopenTab,
  onRenameTab,
  isLightTheme,
}) {
  const [editingId, setEditingId] = useState(null);
  const [draftTitle, setDraftTitle] = useState("");

  const startRename = (tab) => {
    setEditingId(tab.id);
    setDraftTitle(tab.title);
  };

  const commitRename = (tabId) => {
    onRenameTab(tabId, draftTitle);
    setEditingId(null);
  };

  return (
    <div
      className={`h-8 px-2 flex items-center gap-1 border-b shrink-0 overflow-x-auto os-scroll select-none ${
        isLightTheme
          ? "border-black/10 bg-black/[0.04] text-[#1f2937]"
          : "border-white/10 bg-white/[0.03] text-[#e6eaf0]"
      }`}
    >
      <div className="flex items-center gap-1 flex-1 min-w-0">
        {tabs.map((tab) => {
          const active = tab.id === activeTabId;
          return (
            <div
              key={tab.id}
              onClick={() => onSelectTab(tab.id)}
              onDoubleClick={() => startRename(tab)}
              role="tab"
              aria-selected={active}
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") onSelectTab(tab.id);
              }}
              title="Double-click to rename tab"
              className={`group relative flex items-center gap-1.5 px-2.5 h-6 rounded-[7px] text-[11.5px] font-medium max-w-[175px] min-w-[84px] cursor-pointer transition-colors shrink-0 ${
                active
                  ? isLightTheme
                    ? "bg-white text-black shadow-xs border border-black/10"
                    : "bg-white/14 text-white border border-white/15"
                  : isLightTheme
                  ? "opacity-70 hover:bg-black/6 hover:opacity-100"
                  : "opacity-65 hover:bg-white/8 hover:opacity-100"
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                  tab.isRunning ? "bg-amber-400 animate-pulse" : active ? "bg-emerald-400" : "bg-current opacity-30"
                }`}
              />

              {editingId === tab.id ? (
                <input
                  type="text"
                  value={draftTitle}
                  onChange={(e) => setDraftTitle(e.target.value)}
                  onBlur={() => commitRename(tab.id)}
                  onKeyDown={(e) => {
                    e.stopPropagation();
                    if (e.key === "Enter") commitRename(tab.id);
                    if (e.key === "Escape") setEditingId(null);
                  }}
                  autoFocus
                  className="w-24 bg-transparent outline-none border-b border-[#007aff] text-[11.5px]"
                />
              ) : (
                <span className="truncate flex-1">{tab.title}</span>
              )}

              {tab.gitBranch && editingId !== tab.id && (
                <span className="hidden sm:inline text-[10px] opacity-60 truncate max-w-[52px]">
                  ({tab.gitBranch})
                </span>
              )}

              <button
                type="button"
                aria-label={`Close tab ${tab.title}`}
                onClick={(e) => {
                  e.stopPropagation();
                  onCloseTab(tab.id);
                }}
                className="opacity-60 sm:opacity-0 sm:group-hover:opacity-100 hover:bg-white/15 rounded p-0.5 transition-opacity shrink-0"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          );
        })}
      </div>

      <div className="flex items-center gap-0.5 shrink-0 pl-1">
        {canReopenTab && (
          <button
            type="button"
            onClick={onReopenTab}
            title="Reopen closed tab (⌘⇧T)"
            aria-label="Reopen closed tab"
            className="w-6 h-6 rounded-[6px] flex items-center justify-center opacity-70 hover:opacity-100 hover:bg-white/10"
          >
            <RotateCcw className="w-3 h-3" />
          </button>
        )}
        <button
          type="button"
          onClick={() => onDuplicateTab(activeTabId)}
          title="Duplicate active tab"
          aria-label="Duplicate active tab"
          className="hidden sm:flex w-6 h-6 rounded-[6px] items-center justify-center opacity-70 hover:opacity-100 hover:bg-white/10"
        >
          <Copy className="w-3 h-3" />
        </button>
        <button
          type="button"
          onClick={() => onAddTab()}
          title="New tab (⌘T)"
          aria-label="New terminal tab"
          className="w-6 h-6 rounded-[6px] flex items-center justify-center opacity-80 hover:opacity-100 hover:bg-white/10"
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
