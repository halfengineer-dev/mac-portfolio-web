import { useState } from "react";
import { Globe, Loader2, Plus, Shield, X } from "lucide-react";
import { useSafariStore } from "../store/safariStore.js";

export default function SafariTabBar({ isPrivate = false, onTabContextMenu }) {
  const tabs = useSafariStore((s) => s.tabs);
  const activeTabId = useSafariStore((s) => s.activeTabId);
  const activeGroupId = useSafariStore((s) => s.activeGroupId);
  const settings = useSafariStore((s) => s.settings);

  const switchTab = useSafariStore((s) => s.switchTab);
  const closeTab = useSafariStore((s) => s.closeTab);
  const newTab = useSafariStore((s) => s.newTab);
  const reorderTabs = useSafariStore((s) => s.reorderTabs);
  const renameTab = useSafariStore((s) => s.renameTab);

  const [dragIndex, setDragIndex] = useState(null);
  const [editingTabId, setEditingTabId] = useState(null);
  const [editValue, setEditValue] = useState("");

  const groupTabs = tabs.filter((t) => t.groupId === activeGroupId);
  if (groupTabs.length === 0) return null;

  const commitRename = (tabId) => {
    renameTab(tabId, editValue);
    setEditingTabId(null);
  };

  return (
    <div
      onDoubleClick={(e) => {
        if (e.target === e.currentTarget) {
          newTab();
        }
      }}
      className={`h-[34px] px-2 flex items-center gap-1 border-b border-[var(--os-separator)] overflow-x-auto os-scroll select-none shrink-0 ${
        isPrivate
          ? "bg-[#1a1826]/95 text-white"
          : "bg-black/[0.025] dark:bg-white/[0.03]"
      }`}
    >
      {groupTabs.map((tab, idx) => {
        const isActive = tab.id === activeTabId;
        const label = tab.customTitle || tab.title || "New Tab";

        return (
          <div
            key={tab.id}
            draggable={editingTabId !== tab.id}
            onDragStart={() => setDragIndex(idx)}
            onDragOver={(e) => e.preventDefault()}
            onDrop={() => {
              if (dragIndex !== null && dragIndex !== idx) {
                reorderTabs(dragIndex, idx);
              }
              setDragIndex(null);
            }}
            onDragEnd={() => setDragIndex(null)}
            onClick={() => switchTab(tab.id)}
            onAuxClick={(e) => {
              if (e.button === 1) {
                e.preventDefault();
                closeTab(tab.id);
              }
            }}
            onContextMenu={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onTabContextMenu?.(e, tab);
            }}
            onDoubleClick={(e) => {
              e.stopPropagation();
              setEditingTabId(tab.id);
              setEditValue(label);
            }}
            title={`${label} — Double-click to rename, drag to reorder`}
            className={`group relative flex items-center gap-1.5 rounded-[8px] px-2 transition-all cursor-pointer shrink-0 ${
              settings.compactTabs ? "h-[26px] min-w-[116px] max-w-[190px]" : "h-[28px] min-w-[136px] max-w-[220px]"
            } ${
              isActive
                ? isPrivate
                  ? "bg-purple-500/25 text-white ring-1 ring-purple-300/35 shadow-xs"
                  : "bg-white/95 dark:bg-white/16 shadow-xs ring-1 ring-black/8 dark:ring-white/15 font-medium"
                : isPrivate
                ? "hover:bg-white/10 text-white/75"
                : "hover:bg-black/6 dark:hover:bg-white/8 opacity-75 hover:opacity-100"
            }`}
          >
            {/* Close Button */}
            <button
              type="button"
              aria-label={`Close ${label}`}
              onClick={(e) => {
                e.stopPropagation();
                closeTab(tab.id);
              }}
              className={`w-4 h-4 rounded-full flex items-center justify-center shrink-0 transition-opacity ${
                isActive
                  ? "opacity-65 hover:opacity-100 hover:bg-black/10 dark:hover:bg-white/15"
                  : "opacity-0 group-hover:opacity-75 hover:!opacity-100 hover:bg-black/10 dark:hover:bg-white/15"
              }`}
            >
              <X className="w-2.5 h-2.5" />
            </button>

            {/* Favicon or Loading Spinner */}
            <span className="w-3.5 h-3.5 flex items-center justify-center shrink-0">
              {tab.isLoading ? (
                <Loader2 className="w-3 h-3 animate-spin text-[#0a84ff]" />
              ) : tab.isPrivate ? (
                <Shield className="w-3 h-3 text-purple-300" />
              ) : tab.favicon ? (
                <img
                  src={tab.favicon}
                  alt=""
                  onError={(e) => {
                    e.currentTarget.style.display = "none";
                  }}
                  className="w-3.5 h-3.5 rounded-[3px] object-contain"
                />
              ) : (
                <Globe className="w-3 h-3 opacity-60" />
              )}
            </span>

            {/* Title / Inline Rename */}
            {editingTabId === tab.id ? (
              <input
                type="text"
                value={editValue}
                autoFocus
                onClick={(e) => e.stopPropagation()}
                onChange={(e) => setEditValue(e.target.value)}
                onBlur={() => commitRename(tab.id)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") commitRename(tab.id);
                  if (e.key === "Escape") setEditingTabId(null);
                }}
                className="flex-1 min-w-0 bg-transparent text-[11.5px] outline-none border-b border-[#0a84ff]"
              />
            ) : (
              <span className="flex-1 min-w-0 truncate text-[11.5px] text-center">
                {label}
              </span>
            )}
          </div>
        );
      })}

      {/* Compact New Tab Button at end of tab strip */}
      <button
        type="button"
        aria-label="Open new tab"
        title="New Tab (⌘T)"
        onClick={() => newTab()}
        className="w-6 h-6 rounded-[7px] flex items-center justify-center opacity-65 hover:opacity-100 hover:bg-black/8 dark:hover:bg-white/12 shrink-0"
      >
        <Plus className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}
