import { useState } from "react";
import { Code2, Eye, Globe, Shield, Trash2, X } from "lucide-react";
import { useDesktopStore } from "../../../store/desktopStore.js";
import { SEARCH_ENGINES, START_PAGE_URL } from "../config/safariConfig.js";
import { useSafariStore } from "../store/safariStore.js";

const TABS = [
  { id: "general", label: "General", icon: Globe },
  { id: "appearance", label: "Appearance", icon: Eye },
  { id: "privacy", label: "Privacy", icon: Shield },
  { id: "advanced", label: "Advanced", icon: Code2 },
];

export default function SafariSettingsModal() {
  const settingsOpen = useSafariStore((s) => s.settingsOpen);
  const setSettingsOpen = useSafariStore((s) => s.setSettingsOpen);
  const settings = useSafariStore((s) => s.settings);
  const updateSettings = useSafariStore((s) => s.updateSettings);
  const clearHistory = useSafariStore((s) => s.clearHistory);
  const clearAllBrowsingData = useSafariStore((s) => s.clearAllBrowsingData);
  const resetBrowserSettings = useSafariStore((s) => s.resetBrowserSettings);
  const switchTabGroup = useSafariStore((s) => s.switchTabGroup);
  const history = useSafariStore((s) => s.history);
  const bookmarks = useSafariStore((s) => s.bookmarks);
  const downloads = useSafariStore((s) => s.downloads);

  const showToast = useDesktopStore((s) => s.showToast);

  const [activeTab, setActiveTab] = useState("general");
  const [homepageDraft, setHomepageDraft] = useState(
    settings.homepage || START_PAGE_URL
  );
  const [confirmReset, setConfirmReset] = useState(false);

  if (!settingsOpen) return null;

  return (
    <div
      role="dialog"
      aria-label="Safari Settings"
      className="absolute inset-0 z-50 bg-black/35 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={() => setSettingsOpen(false)}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="tahoe-glass-elevated w-full max-w-lg rounded-[18px] overflow-hidden shadow-2xl flex flex-col max-h-[85%]"
      >
        {/* Header */}
        <div className="px-4 py-3 border-b border-[var(--os-separator)] flex items-center justify-between">
          <div className="text-[14px] font-bold">Safari Settings</div>
          <button
            type="button"
            onClick={() => setSettingsOpen(false)}
            aria-label="Close Settings"
            className="p-1 rounded-full hover:bg-black/8 dark:hover:bg-white/12"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab Strip */}
        <div className="px-4 py-2 border-b border-[var(--os-separator)] grid grid-cols-4 gap-1 bg-black/[0.02] dark:bg-white/[0.02]">
          {TABS.map((t) => {
            const Icon = t.icon;
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`py-1.5 px-2 rounded-[9px] text-[11.5px] font-medium flex flex-col sm:flex-row items-center justify-center gap-1.5 transition-colors ${
                  active
                    ? "bg-[#0a84ff] text-white shadow-xs"
                    : "hover:bg-black/6 dark:hover:bg-white/10 opacity-75 hover:opacity-100"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div className="p-4 overflow-y-auto os-scroll space-y-4 text-[12.5px]">
          {activeTab === "general" && (
            <div className="space-y-3.5">
              <label className="block space-y-1">
                <span className="font-medium">Search Engine</span>
                <select
                  value={settings.searchEngine}
                  onChange={(e) => updateSettings({ searchEngine: e.target.value })}
                  className="w-full px-2.5 py-1.5 rounded-[8px] bg-black/6 dark:bg-white/10 border border-[var(--os-separator)] outline-none"
                >
                  {SEARCH_ENGINES.map((eng) => (
                    <option key={eng.id} value={eng.id}>
                      {eng.label}
                    </option>
                  ))}
                </select>
              </label>

              <div className="space-y-1">
                <span className="font-medium block">Homepage</span>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={homepageDraft}
                    onChange={(e) => setHomepageDraft(e.target.value)}
                    className="flex-1 px-2.5 py-1.5 rounded-[8px] bg-black/6 dark:bg-white/10 border border-[var(--os-separator)] outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      updateSettings({
                        homepage: homepageDraft.trim() || START_PAGE_URL,
                      });
                      showToast("Homepage Updated", homepageDraft.trim() || START_PAGE_URL);
                    }}
                    className="px-3 py-1.5 rounded-[8px] bg-[#0a84ff] text-white text-[12px] font-medium"
                  >
                    Save
                  </button>
                </div>
              </div>

              <label className="block space-y-1">
                <span className="font-medium">New Tabs Open With</span>
                <select
                  value={settings.newTabBehavior}
                  onChange={(e) => updateSettings({ newTabBehavior: e.target.value })}
                  className="w-full px-2.5 py-1.5 rounded-[8px] bg-black/6 dark:bg-white/10 border border-[var(--os-separator)] outline-none"
                >
                  <option value="start">Start Page</option>
                  <option value="homepage">Homepage</option>
                </select>
              </label>

              <label className="block space-y-1">
                <span className="font-medium">Safari Opens With</span>
                <select
                  value={settings.startupBehavior}
                  onChange={(e) => updateSettings({ startupBehavior: e.target.value })}
                  className="w-full px-2.5 py-1.5 rounded-[8px] bg-black/6 dark:bg-white/10 border border-[var(--os-separator)] outline-none"
                >
                  <option value="restore">All tabs from last session</option>
                  <option value="start">A new Start Page</option>
                  <option value="homepage">Homepage</option>
                </select>
              </label>

              <label className="block space-y-1">
                <span className="font-medium">
                  Default Page Zoom ({Math.round((settings.defaultZoom || 1) * 100)}%)
                </span>
                <input
                  type="range"
                  min="0.7"
                  max="1.5"
                  step="0.1"
                  value={settings.defaultZoom || 1}
                  onChange={(e) =>
                    updateSettings({ defaultZoom: Number(e.target.value) })
                  }
                  className="w-full accent-[#0a84ff]"
                />
              </label>
            </div>
          )}

          {activeTab === "appearance" && (
            <div className="space-y-3.5">
              <label className="block space-y-1">
                <span className="font-medium">Browser Appearance</span>
                <select
                  value={settings.appearance}
                  onChange={(e) => updateSettings({ appearance: e.target.value })}
                  className="w-full px-2.5 py-1.5 rounded-[8px] bg-black/6 dark:bg-white/10 border border-[var(--os-separator)] outline-none"
                >
                  <option value="system">Follow macOS Appearance</option>
                  <option value="light">Light</option>
                  <option value="dark">Dark</option>
                </select>
              </label>

              <label className="flex items-center justify-between py-1.5 cursor-pointer">
                <span>Compact Tab Bar Layout</span>
                <input
                  type="checkbox"
                  checked={Boolean(settings.compactTabs)}
                  onChange={(e) => updateSettings({ compactTabs: e.target.checked })}
                  className="accent-[#0a84ff]"
                />
              </label>
            </div>
          )}

          {activeTab === "privacy" && (
            <div className="space-y-3.5">
              <div className="p-3 rounded-[11px] bg-purple-500/10 border border-purple-500/20 space-y-2">
                <div className="font-semibold text-purple-600 dark:text-purple-300">
                  Private Browsing Session
                </div>
                <p className="text-[11.5px] opacity-80 leading-relaxed">
                  Private tabs isolate session history and are never persisted to local
                  storage. Note: this is a simulated browser privacy mode inside the web
                  app, not a replacement for a native private browser.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    switchTabGroup("private");
                    setSettingsOpen(false);
                  }}
                  className="px-3 py-1.5 rounded-[8px] bg-purple-600 text-white text-[11.5px] font-medium"
                >
                  Open Private Tab Group
                </button>
              </div>

              <div className="p-3 rounded-[11px] border border-[var(--os-separator)] space-y-2">
                <div className="font-semibold">Persisted Browser Data</div>
                <div className="text-[11.5px] opacity-75">
                  History entries: {history.length} · Bookmarks: {bookmarks.length} ·
                  Downloads: {downloads.length}
                </div>
                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      clearHistory();
                      showToast("History Cleared", "All Safari history removed.");
                    }}
                    className="px-3 py-1.5 rounded-[8px] bg-black/7 dark:bg-white/10 hover:bg-[#ff3b30] hover:text-white text-[11.5px] font-medium"
                  >
                    Clear History
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      clearAllBrowsingData();
                      showToast(
                        "Session Cleared",
                        "Cleared history, downloads, and active tabs."
                      );
                    }}
                    className="px-3 py-1.5 rounded-[8px] bg-[#ff3b30]/15 text-[#ff3b30] hover:bg-[#ff3b30] hover:text-white text-[11.5px] font-medium inline-flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Clear Session Data
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeTab === "advanced" && (
            <div className="space-y-3">
              {[
                {
                  key: "developerMode",
                  label: "Show Developer Web Inspector",
                  sub: "Adds a Developer Inspector toggle in the Safari toolbar.",
                },
                {
                  key: "showFullAddress",
                  label: "Show Full Website Address",
                  sub: "Always display full https:// protocol and query parameters.",
                },
                {
                  key: "enableKeyboardShortcuts",
                  label: "Enable Safari Keyboard Shortcuts",
                  sub: "Cmd+T, Cmd+W, Cmd+L, Cmd+R, Cmd+F, Cmd+[, Cmd+], Cmd+1..9.",
                },
                {
                  key: "disableAnimations",
                  label: "Reduce Safari UI Animations",
                  sub: "Disables GSAP micro-transitions inside Safari.",
                },
              ].map((item) => (
                <label
                  key={item.key}
                  className="flex items-start justify-between gap-3 py-1.5 cursor-pointer"
                >
                  <div>
                    <div className="font-medium">{item.label}</div>
                    <div className="text-[11px] opacity-60">{item.sub}</div>
                  </div>
                  <input
                    type="checkbox"
                    checked={Boolean(settings[item.key])}
                    onChange={(e) =>
                      updateSettings({ [item.key]: e.target.checked })
                    }
                    className="mt-1 accent-[#0a84ff]"
                  />
                </label>
              ))}

              <div className="pt-3 border-t border-[var(--os-separator)]">
                {!confirmReset ? (
                  <button
                    type="button"
                    onClick={() => setConfirmReset(true)}
                    className="px-3 py-1.5 rounded-[8px] bg-black/7 dark:bg-white/10 hover:bg-[#ff3b30] hover:text-white text-[12px] font-medium"
                  >
                    Reset Safari Settings to Defaults
                  </button>
                ) : (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        resetBrowserSettings();
                        setConfirmReset(false);
                        showToast("Safari Reset", "Settings restored to defaults.");
                      }}
                      className="px-3 py-1.5 rounded-[8px] bg-[#ff3b30] text-white text-[12px] font-medium"
                    >
                      Confirm Reset
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmReset(false)}
                      className="px-3 py-1.5 rounded-[8px] bg-black/10 dark:bg-white/10 text-[12px]"
                    >
                      Cancel
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
