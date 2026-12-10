import { Plus, X } from "lucide-react";
import { useFinderStore } from "../store/finderStore.js";
import { SYSTEM_IDS, VIRTUAL_LOCATIONS } from "../types/finderTypes.js";
import { SmallKindIcon } from "./FinderIcons.jsx";

function resolveTabTitle(nodes, locationId) {
  if (locationId === VIRTUAL_LOCATIONS.AIRDROP) return "AirDrop";
  if (locationId === VIRTUAL_LOCATIONS.RECENTS) return "Recents";
  if (locationId === VIRTUAL_LOCATIONS.NETWORK) return "Network";
  if (locationId === VIRTUAL_LOCATIONS.DEVICES) return "Devices";
  if (String(locationId || "").startsWith("tag:")) {
    return `Tag: ${String(locationId).slice(4)}`;
  }
  return nodes[locationId]?.name || "Finder";
}

export default function FinderTabBar({ windowId }) {
  const winSession = useFinderStore((s) => s.windowsById[windowId]);
  const nodes = useFinderStore((s) => s.nodes);
  const switchTab = useFinderStore((s) => s.switchTab);
  const closeTab = useFinderStore((s) => s.closeTab);
  const createTab = useFinderStore((s) => s.createTab);

  const tabs = winSession?.tabs || [];
  if (tabs.length <= 1) return null;

  return (
    <div
      role="tablist"
      aria-label="Finder tabs"
      className="h-8 px-2 border-b border-[var(--os-separator)] bg-black/[0.03] dark:bg-white/[0.03] flex items-center gap-1 overflow-x-auto os-scroll shrink-0"
    >
      {tabs.map((tab) => {
        const active = tab.id === winSession.activeTabId;
        const node = nodes[tab.locationId];
        const title = resolveTabTitle(nodes, tab.locationId);

        return (
          <div
            key={tab.id}
            role="tab"
            aria-selected={active}
            className={`group flex items-center gap-1.5 min-w-[110px] max-w-[200px] h-6 px-2.5 rounded-[7px] text-[11.5px] font-medium cursor-pointer transition-colors ${
              active
                ? "bg-white dark:bg-white/16 shadow-xs text-[var(--text-primary)]"
                : "opacity-70 hover:opacity-100 hover:bg-black/5 dark:hover:bg-white/8"
            }`}
            onClick={() => switchTab(windowId, tab.id)}
          >
            {node ? <SmallKindIcon node={node} className="w-3.5 h-3.5 shrink-0" /> : null}
            <span className="truncate flex-1">{title}</span>
            <button
              type="button"
              aria-label={`Close ${title} tab`}
              onClick={(e) => {
                e.stopPropagation();
                closeTab(windowId, tab.id);
              }}
              className="opacity-0 group-hover:opacity-100 focus-visible:opacity-100 p-0.5 rounded hover:bg-black/10 dark:hover:bg-white/15"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
        );
      })}
      <button
        type="button"
        onClick={() => createTab(windowId, SYSTEM_IDS.DOCUMENTS)}
        aria-label="New Tab"
        title="New Tab (⌘T)"
        className="p-1 rounded-[6px] opacity-65 hover:opacity-100 hover:bg-black/8 dark:hover:bg-white/10 shrink-0"
      >
        <Plus className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}
