import { useEffect, useMemo, useState } from "react";
import { Menu, X } from "lucide-react";
import AppStoreDetailView from "../../../applications/appstore/AppStoreDetailView";
import AppStoreDiscoverView from "../../../applications/appstore/AppStoreDiscoverView";
import AppStoreSidebar from "../../../applications/appstore/AppStoreSidebar";
import { APP_STORE_NAV, buildAppStoreCatalog } from "../../../applications/appstore/appStoreCatalog";
import { useCmsStore } from "../../../store/cmsStore";
import { useDesktopStore } from "../../../store/desktopStore";
import WindowFrame from "../../windows/WindowFrame";
import { useWindowFrameControls } from "../../windows/windowControlsContext";

function AppStoreBody() {
  const controls = useWindowFrameControls();
  const openWindow = useDesktopStore((s) => s.openWindow);
  const cmsData = useCmsStore((s) => s.data);

  const [activeTab, setActiveTab] = useState("discover");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedItemId, setSelectedItemId] = useState(null);
  const [isMobile, setIsMobile] = useState(
    typeof window !== "undefined" ? window.innerWidth < 640 : false
  );
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < 640);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  const catalog = useMemo(() => buildAppStoreCatalog(cmsData), [cmsData]);

  const selectedItem = useMemo(
    () => catalog.allItems.find((item) => item.id === selectedItemId) || null,
    [catalog.allItems, selectedItemId]
  );

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (q) {
      return catalog.allItems.filter((item) =>
        [
          item.name,
          item.subtitle,
          item.category,
          item.description,
          item.platform,
          ...(item.techStack || []),
        ]
          .join(" ")
          .toLowerCase()
          .includes(q)
      );
    }

    switch (activeTab) {
      case "projects":
        return catalog.projects;
      case "mobile":
        return catalog.projects.filter((p) =>
          /mobile|ios|android|react native/i.test(`${p.category} ${p.platform} ${(p.techStack || []).join(" ")}`)
        );
      case "fullstack":
        return catalog.projects.filter((p) =>
          /full stack|web|next\.js|webrtc/i.test(`${p.category} ${p.platform} ${(p.techStack || []).join(" ")}`)
        );
      case "system":
        return catalog.systemApps;
      case "updates":
        return catalog.projects.filter((p) => /shipped|live/i.test(p.status || "Shipped"));
      default:
        return catalog.allItems;
    }
  }, [activeTab, catalog.allItems, catalog.projects, catalog.systemApps, searchQuery]);

  const heading = useMemo(() => {
    if (searchQuery.trim()) return "Search Results";
    return APP_STORE_NAV.find((n) => n.id === activeTab)?.label || "Discover";
  }, [activeTab, searchQuery]);

  const handleLaunchItem = (item) => {
    if (!item) return;
    if (item.launchWindow) {
      openWindow(item.launchWindow);
      return;
    }
    if (item.launchUrl) {
      openWindow(
        "safari",
        { url: item.launchUrl, newTab: true },
        { recentLabel: item.name }
      );
      return;
    }
    if (item.internalUrl) {
      openWindow(
        "safari",
        { url: item.internalUrl, newTab: true },
        { recentLabel: item.name }
      );
    }
  };

  const handleOpenCaseStudy = (item) => {
    if (!item?.internalUrl) return;
    openWindow(
      "safari",
      { url: item.internalUrl, newTab: true },
      { recentLabel: `${item.name} Case Study` }
    );
  };

  const handleOpenInFinder = (item) => {
    if (!item?.finderFolderKey) return;
    openWindow("finder", null, {
      finderLocation: "work",
      finderFolderId: item.finderFolderKey,
      recentLabel: item.name,
    });
  };

  const handleSelectTab = (tabId) => {
    setActiveTab(tabId);
    setSelectedItemId(null);
    setSearchQuery("");
    setMobileMenuOpen(false);
  };

  return (
    <div className="flex flex-1 min-h-0 overflow-hidden bg-[#f5f6fa]/95 dark:bg-[#1e2025]/96 relative">
      {/* Desktop / Tablet Persistent Tahoe Sidebar */}
      {!isMobile && (
        <AppStoreSidebar
          activeTab={activeTab}
          onSelectTab={handleSelectTab}
          searchQuery={searchQuery}
          onSearchChange={(val) => {
            setSearchQuery(val);
            if (selectedItemId) setSelectedItemId(null);
          }}
          shippedCount={catalog.projects.length}
          profileAvatar={cmsData?.profile?.profileAvatar || cmsData?.profile?.profileImage}
          profileName={cmsData?.profile?.fullName}
          onHeaderPointerDown={controls?.onHeaderPointerDown}
          onClose={controls?.onClose}
          onMinimize={controls?.onMinimize}
          onToggleMaximize={controls?.onToggleMaximize}
          isMaximized={controls?.isMaximized}
        />
      )}

      {/* Main Content Workspace */}
      <div className="flex-1 min-w-0 min-h-0 flex flex-col overflow-hidden bg-[var(--surface-primary)]">
        {/* Top Draggable Glass Chrome / Mobile Bar */}
        <div
          onPointerDown={!isMobile ? controls?.onHeaderPointerDown : undefined}
          onDoubleClick={!isMobile ? controls?.onToggleMaximize : undefined}
          className="h-[46px] px-4 flex items-center justify-between gap-2 shrink-0 select-none"
        >
          {isMobile ? (
            <>
              <button
                type="button"
                onClick={() => setMobileMenuOpen((v) => !v)}
                aria-label="Toggle App Store categories"
                className="p-1.5 rounded-lg hover:bg-black/8 dark:hover:bg-white/12"
              >
                {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
              </button>
              <span className="text-[13px] font-semibold truncate">
                {selectedItem ? selectedItem.name : heading}
              </span>
              <button
                type="button"
                onClick={controls?.onClose}
                aria-label="Close App Store"
                className="p-1.5 rounded-lg hover:bg-black/8 dark:hover:bg-white/12"
              >
                <X className="w-4 h-4" />
              </button>
            </>
          ) : (
            <div className="flex-1" />
          )}
        </div>

        {/* Mobile Drawer */}
        {isMobile && mobileMenuOpen && (
          <div className="absolute inset-x-0 top-[46px] bottom-0 z-40 bg-[var(--surface-primary)] flex flex-col">
            <AppStoreSidebar
              activeTab={activeTab}
              onSelectTab={handleSelectTab}
              searchQuery={searchQuery}
              onSearchChange={(val) => {
                setSearchQuery(val);
                if (selectedItemId) setSelectedItemId(null);
              }}
              shippedCount={catalog.projects.length}
              profileAvatar={cmsData?.profile?.profileAvatar || cmsData?.profile?.profileImage}
              profileName={cmsData?.profile?.fullName}
              isMobileView
            />
          </div>
        )}

        {selectedItem ? (
          <AppStoreDetailView
            item={selectedItem}
            onBack={() => setSelectedItemId(null)}
            onLaunch={handleLaunchItem}
            onOpenInSafariCaseStudy={handleOpenCaseStudy}
            onOpenInFinder={handleOpenInFinder}
          />
        ) : (
          <AppStoreDiscoverView
            heading={heading}
            activeTab={activeTab}
            searchQuery={searchQuery}
            projects={catalog.projects}
            systemApps={catalog.systemApps}
            filteredItems={filteredItems}
            onSelectItem={(item) => setSelectedItemId(item.id)}
            onLaunchItem={handleLaunchItem}
            onNavigateTab={handleSelectTab}
          />
        )}
      </div>
    </div>
  );
}

export default function AppStoreWindow() {
  return (
    <WindowFrame
      windowId="appStore"
      title="App Store"
      hideTitleBar={true}
      widthClass="w-[min(95vw,1040px)]"
      heightClass="h-[min(86dvh,720px)]"
      initialPosition={{ top: 50, left: 90 }}
    >
      <AppStoreBody />
    </WindowFrame>
  );
}
