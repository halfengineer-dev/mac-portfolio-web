import { useEffect, useRef, useState } from "react";
import {
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Grid2X2,
  Plus,
  Settings,
  Shield,
  X,
} from "lucide-react";
import WindowFrame from "../../../components/windows/WindowFrame.jsx";
import { useDesktopStore } from "../../../store/desktopStore.js";
import { canTabGoBack, canTabGoForward } from "../engine/NavigationManager.js";
import { useSafariShortcuts } from "../hooks/useSafariShortcuts.js";
import { useSafariStore } from "../store/safariStore.js";
import SafariAddressBar from "./SafariAddressBar.jsx";
import SafariContextMenu from "./SafariContextMenu.jsx";
import SafariSettingsModal from "./SafariSettingsModal.jsx";
import SafariSidebar from "./SafariSidebar.jsx";
import SafariTabBar from "./SafariTabBar.jsx";
import SafariTabOverview from "./SafariTabOverview.jsx";
import SafariToolbar from "./SafariToolbar.jsx";
import SafariWebView from "./SafariWebView.jsx";

export default function SafariWindow() {
  useSafariShortcuts();

  const safariWin = useDesktopStore((s) => s.windows.safari);
  const closeWindow = useDesktopStore((s) => s.closeWindow);
  const resolvedTheme = useDesktopStore((s) => s.resolvedTheme);

  const tabs = useSafariStore((s) => s.tabs);
  const activeTabId = useSafariStore((s) => s.activeTabId);
  const activeGroupId = useSafariStore((s) => s.activeGroupId);
  const tabGroups = useSafariStore((s) => s.tabGroups);
  const sidebarOpen = useSafariStore((s) => s.sidebarOpen);
  const settings = useSafariStore((s) => s.settings);

  const navigate = useSafariStore((s) => s.navigate);
  const toggleSidebar = useSafariStore((s) => s.toggleSidebar);
  const goBack = useSafariStore((s) => s.goBack);
  const goForward = useSafariStore((s) => s.goForward);
  const newTab = useSafariStore((s) => s.newTab);
  const setTabOverviewOpen = useSafariStore((s) => s.setTabOverviewOpen);
  const setSettingsOpen = useSafariStore((s) => s.setSettingsOpen);

  const [isMobile, setIsMobile] = useState(
    typeof window !== "undefined" ? window.innerWidth < 640 : false
  );
  const [mobileViewportH, setMobileViewportH] = useState(null);
  const [contextMenu, setContextMenu] = useState(null);
  const handledLaunchRef = useRef(null);

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < 640);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  // Adapt cleanly to virtual mobile keyboard height changes
  useEffect(() => {
    if (!isMobile || typeof window === "undefined" || !window.visualViewport) {
      return undefined;
    }
    const updateVp = () => setMobileViewportH(window.visualViewport.height);
    const raf = requestAnimationFrame(updateVp);
    window.visualViewport.addEventListener("resize", updateVp);
    return () => {
      cancelAnimationFrame(raf);
      window.visualViewport?.removeEventListener("resize", updateVp);
    };
  }, [isMobile]);

  // Handle external launch payloads passed via openWindow("safari", { url, newTab, groupId })
  useEffect(() => {
    const launchData = safariWin?.data;
    if (!launchData || launchData === handledLaunchRef.current) return;
    handledLaunchRef.current = launchData;

    if (launchData.groupId) {
      useSafariStore.getState().switchTabGroup(launchData.groupId);
    }
    if (launchData.url) {
      navigate(launchData.url, { newTab: Boolean(launchData.newTab) });
    }
    if (launchData.sidebarSection) {
      useSafariStore.getState().setSidebarSection(launchData.sidebarSection);
    }
  }, [safariWin?.data, navigate]);

  const activeTab = tabs.find((t) => t.id === activeTabId) || tabs[0];
  const activeGroup = tabGroups.find((g) => g.id === activeGroupId);
  const isPrivate = Boolean(activeGroup?.isPrivate || activeTab?.isPrivate);

  const safariThemeAttr =
    isPrivate || settings.appearance === "dark"
      ? "dark"
      : settings.appearance === "light"
      ? "light"
      : resolvedTheme;

  const windowTitle = isPrivate
    ? `Safari — Private (${activeTab?.customTitle || activeTab?.title || "Start Page"})`
    : `Safari — ${activeTab?.customTitle || activeTab?.title || "Start Page"}`;

  // Dedicated Mobile Full-Screen Tahoe Safari Experience (< 640px)
  if (isMobile) {
    if (!safariWin?.isOpen || safariWin?.isMinimized) return null;

    const canBack = canTabGoBack(activeTab);
    const canForward = canTabGoForward(activeTab);
    const groupTabsCount = tabs.filter((t) => t.groupId === activeGroupId).length;

    return (
      <section
        data-theme={safariThemeAttr}
        role="dialog"
        aria-label="Safari Mobile Browser"
        style={{
          height: mobileViewportH ? `${mobileViewportH}px` : "100dvh",
          paddingTop: "env(safe-area-inset-top)",
          paddingBottom: "env(safe-area-inset-bottom)",
        }}
        className={`os-surface fixed inset-x-0 top-0 z-[8900] flex flex-col overflow-hidden ${
          isPrivate ? "bg-[#151320] text-white" : "bg-[var(--surface-primary)]"
        }`}
      >
        {/* Compact Mobile Top Header */}
        <div
          className={`h-11 px-3 border-b border-[var(--os-separator)] flex items-center justify-between gap-2 shrink-0 ${
            isPrivate ? "bg-[#1e1b2e]" : "bg-[var(--surface-titlebar)] backdrop-blur-xl"
          }`}
        >
          <button
            type="button"
            onClick={() => closeWindow("safari")}
            aria-label="Close Safari"
            className="px-2.5 py-1 rounded-full bg-black/8 dark:bg-white/12 text-[12px] font-medium flex items-center gap-1"
          >
            <X className="w-3.5 h-3.5" />
            <span>Desktop</span>
          </button>

          <div className="flex items-center gap-1.5 min-w-0">
            {isPrivate && <Shield className="w-3.5 h-3.5 text-purple-400 shrink-0" />}
            <span className="text-[12.5px] font-semibold truncate">
              {activeTab?.customTitle || activeTab?.title || "Safari"}
            </span>
          </div>

          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            aria-label="Safari Settings"
            className="p-1.5 rounded-full hover:bg-black/8 dark:hover:bg-white/12"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>

        {/* Main Content Viewport */}
        <div className="relative flex-1 min-h-0 flex flex-col overflow-hidden">
          <SafariWebView
            tab={activeTab}
            isPrivate={isPrivate}
            onContextMenu={(e, payload) =>
              setContextMenu({ x: e.clientX, y: e.clientY, ...payload })
            }
          />
          <SafariTabOverview />
          <SafariSettingsModal />

          {/* Mobile Drawer for Sidebar (Bookmarks / Reading List / History / Groups / Downloads) */}
          {sidebarOpen && (
            <div className="absolute inset-0 z-40 bg-black/40 backdrop-blur-xs flex flex-col justify-end">
              <div className="h-[78%] rounded-t-[20px] bg-[var(--surface-primary)] border-t border-[var(--os-separator)] overflow-hidden flex flex-col">
                <SafariSidebar mobile onClose={() => toggleSidebar()} />
              </div>
            </div>
          )}
        </div>

        {/* Mobile Bottom Address & Navigation Bar */}
        <div
          className={`px-3 py-2 border-t border-[var(--os-separator)] space-y-2 shrink-0 ${
            isPrivate ? "bg-[#1e1b2e]" : "bg-[var(--surface-titlebar)] backdrop-blur-xl"
          }`}
        >
          <SafariAddressBar compact isPrivate={isPrivate} />
          <div className="flex items-center justify-around">
            <button
              type="button"
              disabled={!canBack}
              onClick={() => goBack()}
              aria-label="Back"
              className="p-2 rounded-lg disabled:opacity-30"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              disabled={!canForward}
              onClick={() => goForward()}
              aria-label="Forward"
              className="p-2 rounded-lg disabled:opacity-30"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => toggleSidebar()}
              aria-label="Bookmarks and History"
              className="p-2 rounded-lg"
            >
              <Bookmark className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => newTab()}
              aria-label="New Tab"
              className="p-2 rounded-lg"
            >
              <Plus className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => setTabOverviewOpen(true)}
              aria-label="Tab Overview"
              className="relative p-2 rounded-lg"
            >
              <Grid2X2 className="w-5 h-5" />
              <span className="absolute top-1 right-0.5 text-[9px] font-bold px-1 rounded-full bg-[#0a84ff] text-white">
                {groupTabsCount}
              </span>
            </button>
          </div>
        </div>

        <SafariContextMenu
          menu={contextMenu}
          onClose={() => setContextMenu(null)}
        />
      </section>
    );
  }

  // Desktop & Tablet Tahoe Safari Window
  return (
    <WindowFrame
      windowId="safari"
      title={windowTitle}
      icon={
        isPrivate ? (
          <Shield className="w-3.5 h-3.5 text-purple-400" />
        ) : (
          <img src="/images/safari.png" alt="" className="w-4 h-4 object-contain" />
        )
      }
      widthClass="w-[min(95vw,1060px)]"
      heightClass="h-[min(85dvh,720px)]"
      initialPosition={{ top: 48, left: 72 }}
    >
      <div
        data-theme={safariThemeAttr}
        className={`relative flex-1 min-h-0 flex flex-col overflow-hidden ${
          isPrivate ? "bg-[#171524] text-white" : ""
        }`}
      >
        {/* Liquid Glass Safari Toolbar */}
        <SafariToolbar isPrivate={isPrivate} />

        {/* Compact Native Tahoe Tab Bar */}
        <SafariTabBar
          isPrivate={isPrivate}
          onTabContextMenu={(e, tab) =>
            setContextMenu({ x: e.clientX, y: e.clientY, kind: "tab", tab })
          }
        />

        {/* Workspace Body (Optional Sidebar + Browser Content) */}
        <div className="relative flex-1 min-h-0 flex overflow-hidden">
          {sidebarOpen && <SafariSidebar />}

          <SafariWebView
            tab={activeTab}
            isPrivate={isPrivate}
            onContextMenu={(e, payload) =>
              setContextMenu({ x: e.clientX, y: e.clientY, ...payload })
            }
          />

          <SafariTabOverview />
          <SafariSettingsModal />
        </div>

        <SafariContextMenu
          menu={contextMenu}
          onClose={() => setContextMenu(null)}
        />
      </div>
    </WindowFrame>
  );
}
