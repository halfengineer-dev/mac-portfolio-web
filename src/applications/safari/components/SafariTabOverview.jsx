import { Globe, Layers, Plus, Shield, X } from "lucide-react";
import { useSafariStore } from "../store/safariStore.js";

export default function SafariTabOverview() {
  const tabOverviewOpen = useSafariStore((s) => s.tabOverviewOpen);
  const setTabOverviewOpen = useSafariStore((s) => s.setTabOverviewOpen);
  const tabs = useSafariStore((s) => s.tabs);
  const activeTabId = useSafariStore((s) => s.activeTabId);
  const activeGroupId = useSafariStore((s) => s.activeGroupId);
  const tabGroups = useSafariStore((s) => s.tabGroups);

  const switchTab = useSafariStore((s) => s.switchTab);
  const closeTab = useSafariStore((s) => s.closeTab);
  const newTab = useSafariStore((s) => s.newTab);
  const switchTabGroup = useSafariStore((s) => s.switchTabGroup);

  if (!tabOverviewOpen) return null;

  const groupTabs = tabs.filter((t) => t.groupId === activeGroupId);
  const currentGroup = tabGroups.find((g) => g.id === activeGroupId);

  return (
    <div
      role="dialog"
      aria-label="Safari Tab Overview"
      className="absolute inset-0 z-40 bg-[var(--surface-primary)]/95 backdrop-blur-2xl flex flex-col overflow-hidden"
    >
      {/* Top Bar */}
      <div className="px-4 py-3 border-b border-[var(--os-separator)] flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 overflow-x-auto os-scroll">
          {tabGroups.map((grp) => {
            const active = grp.id === activeGroupId;
            return (
              <button
                key={grp.id}
                type="button"
                onClick={() => switchTabGroup(grp.id)}
                className={`px-3 py-1 rounded-full text-[11.5px] font-medium flex items-center gap-1.5 shrink-0 transition-colors ${
                  active
                    ? grp.isPrivate
                      ? "bg-purple-600 text-white"
                      : "bg-[#0a84ff] text-white"
                    : "bg-black/6 dark:bg-white/10 hover:bg-black/12"
                }`}
              >
                {grp.isPrivate ? (
                  <Shield className="w-3 h-3" />
                ) : (
                  <Layers className="w-3 h-3" />
                )}
                <span>{grp.name}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => newTab()}
            className="px-3 py-1.5 rounded-[9px] bg-[#0a84ff] text-white text-[12px] font-medium flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" /> New Tab
          </button>
          <button
            type="button"
            onClick={() => setTabOverviewOpen(false)}
            className="px-3 py-1.5 rounded-[9px] bg-black/8 dark:bg-white/12 text-[12px] font-medium"
          >
            Done
          </button>
        </div>
      </div>

      {/* Tab Grid */}
      <div className="flex-1 overflow-y-auto os-scroll p-4 sm:p-6">
        <div className="text-[12px] opacity-60 mb-3">
          {currentGroup?.name || "Tabs"} · {groupTabs.length}{" "}
          {groupTabs.length === 1 ? "tab" : "tabs"}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
          {groupTabs.map((tab) => {
            const isActive = tab.id === activeTabId;
            const label = tab.customTitle || tab.title || "New Tab";
            return (
              <div
                key={tab.id}
                onClick={() => switchTab(tab.id)}
                className={`group relative rounded-[16px] border p-3.5 cursor-pointer transition-all flex flex-col justify-between h-36 ${
                  isActive
                    ? "border-[#0a84ff] ring-2 ring-[#0a84ff]/35 bg-[#0a84ff]/6"
                    : "border-[var(--os-separator)] bg-black/[0.02] dark:bg-white/[0.04] hover:border-[#0a84ff]/50"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    {tab.favicon ? (
                      <img
                        src={tab.favicon}
                        alt=""
                        onError={(e) => {
                          e.currentTarget.style.display = "none";
                        }}
                        className="w-4 h-4 rounded shrink-0"
                      />
                    ) : (
                      <Globe className="w-4 h-4 opacity-60 shrink-0" />
                    )}
                    <span className="text-[13px] font-semibold truncate">{label}</span>
                  </div>

                  <button
                    type="button"
                    aria-label={`Close ${label}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      closeTab(tab.id);
                    }}
                    className="w-6 h-6 rounded-full bg-black/8 dark:bg-white/12 hover:bg-[#ff3b30] hover:text-white flex items-center justify-center shrink-0"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="space-y-1">
                  <div className="text-[11px] opacity-60 truncate font-mono">
                    {tab.url}
                  </div>
                  <div className="text-[10.5px] uppercase tracking-wider opacity-45">
                    {tab.isPrivate ? "Private · " : ""}
                    {tab.pageType}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
