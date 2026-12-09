import { useRef, useState } from "react";
import {
  BookmarkPlus,
  ChevronLeft,
  ChevronRight,
  Code2,
  Copy,
  Download,
  ExternalLink,
  Grid2X2,
  PanelLeft,
  Plus,
  Settings,
  Share,
  Shield,
} from "lucide-react";
import { useOutsideClick } from "../../../hooks/useOutsideClick.js";
import { useDesktopStore } from "../../../store/desktopStore.js";
import { START_PAGE_URL } from "../config/safariConfig.js";
import { canTabGoBack, canTabGoForward } from "../engine/NavigationManager.js";
import { isExternalHttpUrl } from "../engine/URLResolver.js";
import { useSafariStore } from "../store/safariStore.js";
import SafariAddressBar from "./SafariAddressBar.jsx";

export default function SafariToolbar({ isPrivate = false }) {
  const tabs = useSafariStore((s) => s.tabs);
  const activeTabId = useSafariStore((s) => s.activeTabId);
  const sidebarOpen = useSafariStore((s) => s.sidebarOpen);
  const tabOverviewOpen = useSafariStore((s) => s.tabOverviewOpen);
  const downloads = useSafariStore((s) => s.downloads);
  const settings = useSafariStore((s) => s.settings);
  const developerPanelOpen = useSafariStore((s) => s.developerPanelOpen);

  const toggleSidebar = useSafariStore((s) => s.toggleSidebar);
  const goBack = useSafariStore((s) => s.goBack);
  const goForward = useSafariStore((s) => s.goForward);
  const newTab = useSafariStore((s) => s.newTab);
  const setTabOverviewOpen = useSafariStore((s) => s.setTabOverviewOpen);
  const setSettingsOpen = useSafariStore((s) => s.setSettingsOpen);
  const setDeveloperPanelOpen = useSafariStore((s) => s.setDeveloperPanelOpen);
  const addToReadingList = useSafariStore((s) => s.addToReadingList);
  const toggleCurrentBookmark = useSafariStore((s) => s.toggleCurrentBookmark);
  const closePrivateSession = useSafariStore((s) => s.closePrivateSession);

  const showToast = useDesktopStore((s) => s.showToast);

  const [shareOpen, setShareOpen] = useState(false);
  const shareRef = useRef(null);
  useOutsideClick(shareRef, () => setShareOpen(false), shareOpen);

  const activeTab = tabs.find((t) => t.id === activeTabId) || tabs[0];
  const canBack = canTabGoBack(activeTab);
  const canForward = canTabGoForward(activeTab);
  const activeUrl = activeTab?.url || START_PAGE_URL;
  const inProgressDownloads = downloads.filter((d) => d.status === "in_progress").length;

  const handleCopyUrl = () => {
    navigator.clipboard?.writeText(activeUrl).catch(() => {});
    showToast("Link Copied", activeUrl);
    setShareOpen(false);
  };

  return (
    <div
      className={`h-[46px] px-2.5 sm:px-3 flex items-center justify-between gap-2 border-b border-[var(--os-separator)] shrink-0 ${
        isPrivate
          ? "bg-[#221f33]/95 text-white"
          : "bg-[var(--surface-titlebar)] backdrop-blur-xl"
      }`}
    >
      {/* Left Navigation Cluster */}
      <div className="flex items-center gap-1 shrink-0">
        <button
          type="button"
          onClick={() => toggleSidebar()}
          aria-label="Toggle Safari Sidebar"
          title="Show Sidebar"
          className={`p-1.5 rounded-[8px] transition-colors ${
            sidebarOpen
              ? "bg-[#0a84ff]/16 text-[#0a84ff]"
              : "opacity-75 hover:opacity-100 hover:bg-black/8 dark:hover:bg-white/12"
          }`}
        >
          <PanelLeft className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-0.5 ml-0.5">
          <button
            type="button"
            disabled={!canBack}
            onClick={() => goBack()}
            aria-label="Back"
            title="Back (⌘[)"
            className="p-1.5 rounded-[8px] hover:bg-black/8 dark:hover:bg-white/12 disabled:opacity-30 disabled:pointer-events-none"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            disabled={!canForward}
            onClick={() => goForward()}
            aria-label="Forward"
            title="Forward (⌘])"
            className="p-1.5 rounded-[8px] hover:bg-black/8 dark:hover:bg-white/12 disabled:opacity-30 disabled:pointer-events-none"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {isPrivate && (
          <div className="hidden md:flex items-center gap-1 ml-1 px-2 py-0.5 rounded-full bg-purple-500/25 border border-purple-300/30 text-[11px] font-medium text-purple-200">
            <Shield className="w-3 h-3" />
            <span>Private</span>
            <button
              type="button"
              onClick={closePrivateSession}
              title="Close Private Session and clear private tabs"
              className="ml-1 underline hover:text-white"
            >
              Exit
            </button>
          </div>
        )}
      </div>

      {/* Center Address & Search Bar */}
      <SafariAddressBar isPrivate={isPrivate} />

      {/* Right Action Cluster */}
      <div className="flex items-center gap-1 shrink-0 relative">
        {/* Share Menu */}
        <div ref={shareRef} className="relative">
          <button
            type="button"
            onClick={() => setShareOpen((v) => !v)}
            aria-label="Share"
            title="Share & Page Actions"
            className="p-1.5 rounded-[8px] opacity-75 hover:opacity-100 hover:bg-black/8 dark:hover:bg-white/12"
          >
            <Share className="w-4 h-4" />
          </button>

          {shareOpen && (
            <div className="tahoe-glass-elevated absolute right-0 top-9 z-50 w-52 rounded-[13px] p-1.5 text-[12px] shadow-2xl">
              <button
                type="button"
                onClick={handleCopyUrl}
                className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-[8px] hover:bg-[#0a84ff] hover:text-white text-left"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>Copy Link</span>
              </button>
              <button
                type="button"
                disabled={activeUrl === START_PAGE_URL}
                onClick={() => {
                  const added = toggleCurrentBookmark();
                  showToast(added ? "Bookmarked" : "Bookmark Removed", activeTab?.title || "");
                  setShareOpen(false);
                }}
                className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-[8px] hover:bg-[#0a84ff] hover:text-white text-left disabled:opacity-40"
              >
                <BookmarkPlus className="w-3.5 h-3.5" />
                <span>Toggle Bookmark</span>
              </button>
              <button
                type="button"
                disabled={activeUrl === START_PAGE_URL}
                onClick={() => {
                  addToReadingList({
                    title: activeTab?.title || activeUrl,
                    url: activeUrl,
                    favicon: activeTab?.favicon,
                  });
                  showToast("Added to Reading List", activeTab?.title || "");
                  setShareOpen(false);
                }}
                className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-[8px] hover:bg-[#0a84ff] hover:text-white text-left disabled:opacity-40"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add to Reading List</span>
              </button>
              {isExternalHttpUrl(activeUrl) && (
                <a
                  href={activeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setShareOpen(false)}
                  className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-[8px] hover:bg-[#0a84ff] hover:text-white text-left"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Open in Real Browser</span>
                </a>
              )}
            </div>
          )}
        </div>

        {/* Downloads Button */}
        <button
          type="button"
          onClick={() => toggleSidebar("downloads")}
          aria-label="Downloads"
          title="Downloads"
          className="relative p-1.5 rounded-[8px] opacity-75 hover:opacity-100 hover:bg-black/8 dark:hover:bg-white/12"
        >
          <Download className="w-4 h-4" />
          {(inProgressDownloads > 0 || downloads.length > 0) && (
            <span
              className={`absolute -top-0.5 -right-0.5 min-w-[14px] h-[14px] px-0.5 rounded-full text-[9px] font-bold flex items-center justify-center ${
                inProgressDownloads > 0
                  ? "bg-[#0a84ff] text-white"
                  : "bg-black/20 dark:bg-white/25"
              }`}
            >
              {downloads.length}
            </span>
          )}
        </button>

        {/* Developer Mode Inspector Toggle */}
        {settings.developerMode && (
          <button
            type="button"
            onClick={() => setDeveloperPanelOpen(!developerPanelOpen)}
            aria-label="Developer Inspector"
            title="Developer Inspector"
            className={`p-1.5 rounded-[8px] transition-colors ${
              developerPanelOpen
                ? "bg-[#0a84ff]/16 text-[#0a84ff]"
                : "opacity-75 hover:opacity-100 hover:bg-black/8 dark:hover:bg-white/12"
            }`}
          >
            <Code2 className="w-4 h-4" />
          </button>
        )}

        {/* New Tab */}
        <button
          type="button"
          onClick={() => newTab()}
          aria-label="New Tab"
          title="New Tab (⌘T)"
          className="hidden sm:flex p-1.5 rounded-[8px] opacity-75 hover:opacity-100 hover:bg-black/8 dark:hover:bg-white/12"
        >
          <Plus className="w-4 h-4" />
        </button>

        {/* Tab Overview */}
        <button
          type="button"
          onClick={() => setTabOverviewOpen(!tabOverviewOpen)}
          aria-label="Show All Tabs"
          title="Tab Overview"
          className={`p-1.5 rounded-[8px] transition-colors ${
            tabOverviewOpen
              ? "bg-[#0a84ff]/16 text-[#0a84ff]"
              : "opacity-75 hover:opacity-100 hover:bg-black/8 dark:hover:bg-white/12"
          }`}
        >
          <Grid2X2 className="w-4 h-4" />
        </button>

        {/* Browser Settings */}
        <button
          type="button"
          onClick={() => setSettingsOpen(true)}
          aria-label="Safari Settings"
          title="Safari Settings"
          className="p-1.5 rounded-[8px] opacity-75 hover:opacity-100 hover:bg-black/8 dark:hover:bg-white/12"
        >
          <Settings className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
