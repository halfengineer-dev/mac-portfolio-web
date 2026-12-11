import { useEffect, useRef, useState } from "react";
import {
  ArrowDownUp,
  Check,
  ChevronLeft,
  ChevronRight,
  Columns3,
  Download,
  Eye,
  FilePlus,
  FolderPlus,
  GalleryHorizontal,
  Info,
  Layers,
  LayoutGrid,
  List,
  Lock,
  Menu,
  MoreHorizontal,
  PanelLeft,
  Plus,
  Search,
  Share,
  Star,
  Tag,
  Unlock,
  Upload,
  X,
} from "lucide-react";
import { useWindowFrameControls } from "../../../components/windows/windowControlsContext.js";
import { useOutsideClick } from "../../../hooks/useOutsideClick.js";
import { useDesktopStore } from "../../../store/desktopStore.js";
import { getFolderOperationMode, getVirtualPath } from "../engine/vfsEngine.js";
import { useFinderStore } from "../store/finderStore.js";
import {
  BUILTIN_TAGS,
  FINDER_GROUP_FIELDS,
  FINDER_SORT_FIELDS,
  SYSTEM_IDS,
  VIRTUAL_LOCATIONS,
} from "../types/finderTypes.js";

function getLocationTitle(nodes, locationId) {
  if (locationId === VIRTUAL_LOCATIONS.AIRDROP) return "AirDrop";
  if (locationId === VIRTUAL_LOCATIONS.RECENTS) return "Recents";
  if (locationId === VIRTUAL_LOCATIONS.NETWORK) return "Network";
  if (locationId === VIRTUAL_LOCATIONS.DEVICES) return "Devices";
  if (String(locationId || "").startsWith("tag:")) {
    const tagId = String(locationId).slice(4);
    const match = BUILTIN_TAGS.find((t) => t.id === tagId);
    return `Tag: ${match?.name || tagId}`;
  }
  return nodes[locationId]?.name || "Finder";
}

export default function FinderToolbar({
  windowId,
  tab,
  sidebarVisible,
  isMobile,
  searchInputRef,
  onToggleSidebar,
  onOpenMobileDrawer,
  onTriggerUpload,
  onDownloadSelection,
  onNewFinderWindow,
  onToggleViewMode,
}) {
  const controls = useWindowFrameControls();
  const nodes = useFinderStore((s) => s.nodes);
  const favorites = useFinderStore((s) => s.favorites);
  const customTags = useFinderStore((s) => s.customTags);
  const preferences = useFinderStore((s) => s.preferences);
  const recentSearches = useFinderStore((s) => s.recentSearches);
  const adminSession = useFinderStore((s) => s.adminSession);
  const unlockFolderAsAdmin = useFinderStore((s) => s.unlockFolderAsAdmin);
  const lockFolderAsAdmin = useFinderStore((s) => s.lockFolderAsAdmin);

  const goBack = useFinderStore((s) => s.goBack);
  const goForward = useFinderStore((s) => s.goForward);
  const setPreference = useFinderStore((s) => s.setPreference);
  const setSearchQuery = useFinderStore((s) => s.setSearchQuery);
  const setSearchScope = useFinderStore((s) => s.setSearchScope);
  const addRecentSearch = useFinderStore((s) => s.addRecentSearch);
  const clearRecentSearches = useFinderStore((s) => s.clearRecentSearches);
  const createNewFolder = useFinderStore((s) => s.createNewFolder);
  const openNewFileModal = useFinderStore((s) => s.openNewFileModal);
  const openGetInfo = useFinderStore((s) => s.openGetInfo);
  const openGoToFolder = useFinderStore((s) => s.openGoToFolder);
  const createTab = useFinderStore((s) => s.createTab);
  const toggleTagOnNodes = useFinderStore((s) => s.toggleTagOnNodes);
  const addCustomTag = useFinderStore((s) => s.addCustomTag);
  const addFavorite = useFinderStore((s) => s.addFavorite);
  const removeFavorite = useFinderStore((s) => s.removeFavorite);
  const requestClearVisitorStorage = useFinderStore((s) => s.requestClearVisitorStorage);
  const showToast = useDesktopStore((s) => s.showToast);

  const [openMenu, setOpenMenu] = useState(null); // null | 'group' | 'sort' | 'share' | 'tags' | 'more'
  const [searchFocused, setSearchFocused] = useState(false);
  const [draftSearch, setDraftSearch] = useState({ tabId: tab?.id || null, text: tab?.searchQuery || "" });
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [newTagName, setNewTagName] = useState("");
  const [newTagColor, setNewTagColor] = useState("#007aff");

  const localSearch =
    draftSearch.tabId === (tab?.id || null) ? draftSearch.text : tab?.searchQuery || "";
  const setLocalSearch = (text) =>
    setDraftSearch({ tabId: tab?.id || null, text });

  const toolbarRef = useRef(null);
  useOutsideClick(
    toolbarRef,
    () => {
      setOpenMenu(null);
      setSearchFocused(false);
    },
    Boolean(openMenu || searchFocused)
  );

  // Debounced live search update
  useEffect(() => {
    const timer = setTimeout(() => {
      if ((tab?.searchQuery || "") !== localSearch) {
        setSearchQuery(windowId, localSearch);
      }
    }, 120);
    return () => clearTimeout(timer);
  }, [localSearch, tab?.searchQuery, windowId, setSearchQuery]);

  const canGoBack = (tab?.historyIndex || 0) > 0;
  const canGoForward = (tab?.historyIndex || 0) < (tab?.history?.length || 1) - 1;
  const currentNode = nodes[tab?.locationId];
  const folderMode = getFolderOperationMode(nodes, currentNode?.id, {
    isAdminAuthenticated: adminSession.authenticated,
    unlockedFolderIds: adminSession.unlockedVfsIds,
  });
  const canWriteHere = Boolean(currentNode?.type === "folder" && folderMode !== "system-locked");
  const isAdminCmsFolder = Boolean(adminSession.authenticated && currentNode?.cmsMeta?.cmsId);
  const isAdminFolderUnlocked = folderMode === "admin-unlocked";
  const title = getLocationTitle(nodes, tab?.locationId);
  const selectedIds = tab?.selectedIds || [];
  const allTags = [...BUILTIN_TAGS, ...(customTags || [])];
  const isFavorited = favorites.includes(tab?.locationId);

  const toggleMenu = (name) => setOpenMenu((cur) => (cur === name ? null : name));

  const handleCopyPath = () => {
    const p = currentNode ? getVirtualPath(nodes, currentNode.id) : "/";
    navigator.clipboard?.writeText(p).catch(() => {});
    showToast("Path Copied", p);
    setOpenMenu(null);
  };

  const handleCopyPortfolioUrl = () => {
    if (typeof window !== "undefined") {
      navigator.clipboard?.writeText(window.location.href).catch(() => {});
      showToast("Copied Link", window.location.href);
    }
    setOpenMenu(null);
  };

  if (isMobile) {
    return (
      <div ref={toolbarRef} className="border-b border-[var(--os-separator)] bg-black/[0.02] dark:bg-white/[0.02] shrink-0">
        <div className="h-[46px] px-2.5 flex items-center justify-between gap-1.5">
          <div className="flex items-center gap-1 min-w-0">
            <button
              type="button"
              onClick={controls?.onClose}
              aria-label="Close Finder"
              className="px-2 py-1 rounded-full bg-black/[0.06] dark:bg-white/[0.1] text-[11.5px] font-medium inline-flex items-center gap-1"
            >
              <X className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onOpenMobileDrawer}
              aria-label="Open Finder Sidebar"
              className="p-1.5 rounded-[8px] hover:bg-black/8 dark:hover:bg-white/10"
            >
              <Menu className="w-4 h-4" />
            </button>
            <button
              type="button"
              disabled={!canGoBack}
              onClick={() => goBack(windowId)}
              aria-label="Back"
              className="p-1.5 rounded-[8px] disabled:opacity-30"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-[13px] font-semibold truncate">{title}</span>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setMobileSearchOpen((v) => !v)}
              aria-label="Search"
              className={`p-1.5 rounded-[8px] ${mobileSearchOpen ? "bg-[var(--accent-primary)]/15 text-[var(--accent-primary)]" : ""}`}
            >
              <Search className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() =>
                onToggleViewMode(
                  preferences.viewMode === "icons"
                    ? "list"
                    : preferences.viewMode === "list"
                    ? "columns"
                    : "icons"
                )
              }
              aria-label="Switch View"
              className="p-1.5 rounded-[8px] bg-black/[0.05] dark:bg-white/[0.08]"
            >
              {preferences.viewMode === "list" ? (
                <List className="w-4 h-4" />
              ) : preferences.viewMode === "columns" ? (
                <Columns3 className="w-4 h-4" />
              ) : (
                <LayoutGrid className="w-4 h-4" />
              )}
            </button>
            <div className="relative">
              <button
                type="button"
                onClick={() => toggleMenu("more")}
                aria-label="More actions"
                className="p-1.5 rounded-[8px] hover:bg-black/8 dark:hover:bg-white/10"
              >
                <MoreHorizontal className="w-4 h-4" />
              </button>
              {openMenu === "more" && (
                <div className="tahoe-glass-elevated absolute right-0 top-9 z-50 w-56 rounded-[12px] p-1.5 text-[12.5px] shadow-xl">
                  <button
                    type="button"
                    disabled={!canWriteHere}
                    onClick={() => {
                      createNewFolder(windowId);
                      setOpenMenu(null);
                    }}
                    className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-[8px] hover:bg-[var(--accent-primary)] hover:text-white disabled:opacity-40 text-left"
                  >
                    <FolderPlus className="w-3.5 h-3.5" />
                    <span>New Folder</span>
                  </button>
                  <button
                    type="button"
                    disabled={!canWriteHere}
                    onClick={() => {
                      openNewFileModal(windowId);
                      setOpenMenu(null);
                    }}
                    className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-[8px] hover:bg-[var(--accent-primary)] hover:text-white disabled:opacity-40 text-left"
                  >
                    <FilePlus className="w-3.5 h-3.5" />
                    <span>New Document...</span>
                  </button>
                  <button
                    type="button"
                    disabled={!canWriteHere}
                    onClick={() => {
                      onTriggerUpload();
                      setOpenMenu(null);
                    }}
                    className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-[8px] hover:bg-[var(--accent-primary)] hover:text-white disabled:opacity-40 text-left"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload Files...</span>
                  </button>
                  <div className="my-1 h-[1px] bg-[var(--os-separator)]" />
                  <button
                    type="button"
                    onClick={() => {
                      openGoToFolder(windowId);
                      setOpenMenu(null);
                    }}
                    className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-[8px] hover:bg-[var(--accent-primary)] hover:text-white text-left"
                  >
                    <span>Go to Folder...</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {mobileSearchOpen && (
          <div className="px-2.5 pb-2">
            <div className="relative flex items-center">
              <Search className="w-3.5 h-3.5 absolute left-2.5 opacity-50 pointer-events-none" />
              <input
                ref={searchInputRef}
                type="search"
                value={localSearch}
                onChange={(e) => setLocalSearch(e.target.value)}
                placeholder="Search files & folders..."
                className="w-full h-8 pl-8 pr-7 rounded-[9px] bg-black/[0.06] dark:bg-white/[0.1] text-[12.5px] outline-none"
              />
              {localSearch && (
                <button
                  type="button"
                  onClick={() => setLocalSearch("")}
                  aria-label="Clear search"
                  className="absolute right-2 opacity-60"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      ref={toolbarRef}
      onPointerDown={controls?.onHeaderPointerDown}
      onDoubleClick={controls?.onToggleMaximize}
      className="h-[46px] px-3 border-b border-[var(--os-separator)] flex items-center justify-between gap-2 bg-black/[0.02] dark:bg-white/[0.02] shrink-0 select-none"
    >
      {/* Left: Traffic Lights (if sidebar hidden), Sidebar Toggle, Back/Forward, Title */}
      <div className="flex items-center gap-1.5 min-w-0">
        {!sidebarVisible && (
          <div className="flex items-center gap-2 mr-1.5">
            <button
              type="button"
              aria-label="Close Finder"
              onClick={controls?.onClose}
              className="w-3 h-3 rounded-full bg-[#ff5f57] hover:brightness-90 border border-black/15 flex items-center justify-center group"
            >
              <span className="text-[9px] font-bold text-black/65 opacity-0 group-hover:opacity-100 leading-none">
                ×
              </span>
            </button>
            <button
              type="button"
              aria-label="Minimize Finder"
              onClick={controls?.onMinimize}
              className="w-3 h-3 rounded-full bg-[#febc2e] hover:brightness-90 border border-black/15 flex items-center justify-center group"
            >
              <span className="text-[9px] font-bold text-black/65 opacity-0 group-hover:opacity-100 leading-none">
                −
              </span>
            </button>
            <button
              type="button"
              aria-label={controls?.isMaximized ? "Exit Full Screen" : "Enter Full Screen"}
              onClick={controls?.onToggleMaximize}
              className="w-3 h-3 rounded-full bg-[#28c840] hover:brightness-90 border border-black/15 flex items-center justify-center group"
            >
              <span className="text-[8px] font-bold text-black/65 opacity-0 group-hover:opacity-100 leading-none">
                +
              </span>
            </button>
          </div>
        )}

        {!sidebarVisible && (
          <button
            type="button"
            onClick={onToggleSidebar}
            title="Show Sidebar"
            aria-label="Show Sidebar"
            className="p-1.5 rounded-[7px] hover:bg-black/8 dark:hover:bg-white/10 opacity-75 hover:opacity-100"
          >
            <PanelLeft className="w-4 h-4" />
          </button>
        )}

        <div className="flex items-center gap-0.5">
          <button
            type="button"
            disabled={!canGoBack}
            onClick={() => goBack(windowId)}
            title="Back"
            aria-label="Back"
            className="w-7 h-7 rounded-[7px] flex items-center justify-center hover:bg-black/8 dark:hover:bg-white/10 disabled:opacity-25 transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            disabled={!canGoForward}
            onClick={() => goForward(windowId)}
            title="Forward"
            aria-label="Forward"
            className="w-7 h-7 rounded-[7px] flex items-center justify-center hover:bg-black/8 dark:hover:bg-white/10 disabled:opacity-25 transition-colors"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <h1 className="text-[13px] font-semibold truncate ml-1">{title}</h1>
      </div>

      {/* Center / Right Controls */}
      <div className="flex items-center gap-1.5 shrink-0">
        {/* View Mode Switcher */}
        <div
          role="group"
          aria-label="View mode"
          className="flex items-center gap-0.5 p-0.5 rounded-[8px] bg-black/[0.06] dark:bg-white/[0.1]"
        >
          {[
            { id: "icons", icon: LayoutGrid, label: "As Icons (⌘1)" },
            { id: "list", icon: List, label: "As List (⌘2)" },
            { id: "columns", icon: Columns3, label: "As Columns (⌘3)" },
            { id: "gallery", icon: GalleryHorizontal, label: "As Gallery (⌘4)" },
          ].map((mode) => {
            const Icon = mode.icon;
            const active = preferences.viewMode === mode.id;
            return (
              <button
                key={mode.id}
                type="button"
                title={mode.label}
                aria-label={mode.label}
                aria-pressed={active}
                onClick={() => onToggleViewMode(mode.id)}
                className={`p-1.5 rounded-[6px] transition-colors ${
                  active
                    ? "bg-white dark:bg-white/20 shadow-xs text-[var(--accent-primary)]"
                    : "opacity-65 hover:opacity-100"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
              </button>
            );
          })}
        </div>

        {/* Group Selector */}
        <div className="relative">
          <button
            type="button"
            title="Use Groups"
            aria-label="Grouping options"
            onClick={() => toggleMenu("group")}
            className={`p-1.5 rounded-[7px] hover:bg-black/8 dark:hover:bg-white/10 ${
              preferences.groupBy !== "none" ? "text-[var(--accent-primary)] bg-[var(--accent-primary)]/12" : "opacity-75"
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
          </button>
          {openMenu === "group" && (
            <div className="tahoe-glass-elevated absolute right-0 top-9 z-50 w-44 rounded-[12px] p-1.5 text-[12px] shadow-xl">
              <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider opacity-50">
                Group By
              </div>
              {FINDER_GROUP_FIELDS.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => {
                    setPreference("groupBy", g.id);
                    setOpenMenu(null);
                  }}
                  className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-[7px] hover:bg-[var(--accent-primary)] hover:text-white"
                >
                  <span>{g.label}</span>
                  {preferences.groupBy === g.id && <Check className="w-3.5 h-3.5" />}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Sort Selector */}
        <div className="relative">
          <button
            type="button"
            title="Sort By"
            aria-label="Sort options"
            onClick={() => toggleMenu("sort")}
            className="p-1.5 rounded-[7px] opacity-75 hover:opacity-100 hover:bg-black/8 dark:hover:bg-white/10"
          >
            <ArrowDownUp className="w-3.5 h-3.5" />
          </button>
          {openMenu === "sort" && (
            <div className="tahoe-glass-elevated absolute right-0 top-9 z-50 w-44 rounded-[12px] p-1.5 text-[12px] shadow-xl">
              <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider opacity-50">
                Sort By
              </div>
              {FINDER_SORT_FIELDS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => {
                    if (preferences.sortBy === f.id) {
                      setPreference("sortDir", preferences.sortDir === "asc" ? "desc" : "asc");
                    } else {
                      setPreference("sortBy", f.id);
                      setPreference("sortDir", "asc");
                    }
                    setOpenMenu(null);
                  }}
                  className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-[7px] hover:bg-[var(--accent-primary)] hover:text-white"
                >
                  <span>{f.label}</span>
                  {preferences.sortBy === f.id && (
                    <span className="text-[10.5px] opacity-80">
                      {preferences.sortDir === "asc" ? "↑" : "↓"}
                    </span>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Share */}
        <div className="relative">
          <button
            type="button"
            title="Share & Export"
            aria-label="Share"
            onClick={() => toggleMenu("share")}
            className="p-1.5 rounded-[7px] opacity-75 hover:opacity-100 hover:bg-black/8 dark:hover:bg-white/10"
          >
            <Share className="w-3.5 h-3.5" />
          </button>
          {openMenu === "share" && (
            <div className="tahoe-glass-elevated absolute right-0 top-9 z-50 w-52 rounded-[12px] p-1.5 text-[12px] shadow-xl">
              <button
                type="button"
                onClick={handleCopyPath}
                className="w-full text-left px-2.5 py-1.5 rounded-[7px] hover:bg-[var(--accent-primary)] hover:text-white"
              >
                Copy Virtual Path
              </button>
              <button
                type="button"
                onClick={handleCopyPortfolioUrl}
                className="w-full text-left px-2.5 py-1.5 rounded-[7px] hover:bg-[var(--accent-primary)] hover:text-white"
              >
                Copy Portfolio Link
              </button>
              {selectedIds.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    onDownloadSelection(selectedIds);
                    setOpenMenu(null);
                  }}
                  className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-[7px] hover:bg-[var(--accent-primary)] hover:text-white"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>
                    {selectedIds.length > 1 || nodes[selectedIds[0]]?.type === "folder"
                      ? "Export Selected as ZIP"
                      : "Download Selected File"}
                  </span>
                </button>
              )}
            </div>
          )}
        </div>

        {/* Tags Popover */}
        <div className="relative">
          <button
            type="button"
            title="Edit Tags"
            aria-label="Tags"
            onClick={() => toggleMenu("tags")}
            className={`p-1.5 rounded-[7px] hover:bg-black/8 dark:hover:bg-white/10 ${
              selectedIds.length > 0 ? "opacity-85 hover:opacity-100" : "opacity-45"
            }`}
          >
            <Tag className="w-3.5 h-3.5" />
          </button>
          {openMenu === "tags" && (
            <div className="tahoe-glass-elevated absolute right-0 top-9 z-50 w-56 rounded-[12px] p-2 text-[12px] shadow-xl space-y-2">
              <div className="text-[10.5px] font-semibold uppercase tracking-wider opacity-50 px-1">
                {selectedIds.length > 0
                  ? `Tags (${selectedIds.length} selected)`
                  : "Select an item to tag"}
              </div>
              <div className="space-y-0.5 max-h-44 overflow-y-auto os-scroll">
                {allTags.map((tag) => {
                  const activeOnFirst =
                    selectedIds.length > 0 && nodes[selectedIds[0]]?.tags?.includes(tag.id);
                  return (
                    <button
                      key={tag.id}
                      type="button"
                      disabled={selectedIds.length === 0}
                      onClick={() => toggleTagOnNodes(selectedIds, tag.id)}
                      className="w-full flex items-center justify-between px-2 py-1 rounded-[7px] hover:bg-black/6 dark:hover:bg-white/10 disabled:opacity-40"
                    >
                      <span className="flex items-center gap-2">
                        <span
                          style={{ backgroundColor: tag.color }}
                          className="w-2.5 h-2.5 rounded-full"
                        />
                        <span>{tag.name}</span>
                      </span>
                      {activeOnFirst && <Check className="w-3.5 h-3.5 text-[var(--accent-primary)]" />}
                    </button>
                  );
                })}
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!newTagName.trim()) return;
                  addCustomTag(newTagName.trim(), newTagColor).then((res) => {
                    if (res?.tag && selectedIds.length > 0) {
                      toggleTagOnNodes(selectedIds, res.tag.id);
                    }
                  });
                  setNewTagName("");
                }}
                className="pt-1.5 border-t border-[var(--os-separator)] flex items-center gap-1"
              >
                <input
                  type="color"
                  value={newTagColor}
                  onChange={(e) => setNewTagColor(e.target.value)}
                  aria-label="Custom tag color"
                  className="w-6 h-6 rounded cursor-pointer bg-transparent border-0 p-0"
                />
                <input
                  type="text"
                  value={newTagName}
                  onChange={(e) => setNewTagName(e.target.value)}
                  placeholder="New tag..."
                  className="flex-1 min-w-0 h-6 px-2 rounded bg-black/6 dark:bg-white/10 text-[11.5px] outline-none"
                />
                <button
                  type="submit"
                  className="px-2 h-6 rounded bg-[var(--accent-primary)] text-white text-[11px] font-medium"
                >
                  Add
                </button>
              </form>
            </div>
          )}
        </div>

        {/* Admin Folder Lock/Unlock Pill */}
        {isAdminCmsFolder && (
          <button
            type="button"
            title={
              isAdminFolderUnlocked
                ? "Admin Mode active: drag-and-drop & edits save to production. Click to lock."
                : "Click to unlock this folder for persistent Admin edits"
            }
            onClick={() => {
              if (isAdminFolderUnlocked) {
                lockFolderAsAdmin(currentNode.id);
              } else if (!currentNode.isLocked) {
                unlockFolderAsAdmin(currentNode.id);
              }
            }}
            className={`hidden sm:inline-flex items-center gap-1 px-2 py-1 rounded-[7px] text-[11px] font-medium transition-colors ${
              isAdminFolderUnlocked
                ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/25"
                : "bg-amber-500/15 text-amber-700 dark:text-amber-300 hover:bg-amber-500/25"
            }`}
          >
            {isAdminFolderUnlocked ? (
              <Unlock className="w-3 h-3" />
            ) : (
              <Lock className="w-3 h-3" />
            )}
            <span>{isAdminFolderUnlocked ? "Editable" : "Unlock Admin"}</span>
          </button>
        )}

        {/* More Actions */}
        <div className="relative">
          <button
            type="button"
            title="More Actions"
            aria-label="More actions"
            onClick={() => toggleMenu("more")}
            className="p-1.5 rounded-[7px] opacity-75 hover:opacity-100 hover:bg-black/8 dark:hover:bg-white/10"
          >
            <MoreHorizontal className="w-3.5 h-3.5" />
          </button>
          {openMenu === "more" && (
            <div className="tahoe-glass-elevated absolute right-0 top-9 z-50 w-60 rounded-[12px] p-1.5 text-[12px] shadow-xl">
              <button
                type="button"
                disabled={!canWriteHere}
                onClick={() => {
                  createNewFolder(windowId);
                  setOpenMenu(null);
                }}
                className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-[7px] hover:bg-[var(--accent-primary)] hover:text-white disabled:opacity-40"
              >
                <span className="flex items-center gap-2">
                  <FolderPlus className="w-3.5 h-3.5" />
                  <span>New Folder</span>
                </span>
                <span className="text-[10.5px] opacity-65">⇧⌘N</span>
              </button>
              <button
                type="button"
                disabled={!canWriteHere}
                onClick={() => {
                  openNewFileModal(windowId);
                  setOpenMenu(null);
                }}
                className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-[7px] hover:bg-[var(--accent-primary)] hover:text-white disabled:opacity-40"
              >
                <FilePlus className="w-3.5 h-3.5" />
                <span>New Text / Markdown / JSON...</span>
              </button>
              <button
                type="button"
                disabled={!canWriteHere}
                onClick={() => {
                  onTriggerUpload();
                  setOpenMenu(null);
                }}
                className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-[7px] hover:bg-[var(--accent-primary)] hover:text-white disabled:opacity-40"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Upload Files...</span>
              </button>

              <div className="my-1 h-[1px] bg-[var(--os-separator)]" />

              {selectedIds.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    openGetInfo(selectedIds[0]);
                    setOpenMenu(null);
                  }}
                  className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-[7px] hover:bg-[var(--accent-primary)] hover:text-white"
                >
                  <span className="flex items-center gap-2">
                    <Info className="w-3.5 h-3.5" />
                    <span>Get Info</span>
                  </span>
                  <span className="text-[10.5px] opacity-65">⌘I</span>
                </button>
              )}

              {currentNode?.type === "folder" && tab.locationId !== SYSTEM_IDS.TRASH && (
                <button
                  type="button"
                  onClick={() => {
                    if (isFavorited) removeFavorite(tab.locationId);
                    else addFavorite(tab.locationId);
                    setOpenMenu(null);
                  }}
                  className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-[7px] hover:bg-[var(--accent-primary)] hover:text-white"
                >
                  <Star className="w-3.5 h-3.5" />
                  <span>{isFavorited ? "Remove from Favorites" : "Add to Favorites"}</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  createTab(windowId, tab.locationId);
                  setOpenMenu(null);
                }}
                className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-[7px] hover:bg-[var(--accent-primary)] hover:text-white"
              >
                <span className="flex items-center gap-2">
                  <Plus className="w-3.5 h-3.5" />
                  <span>New Tab</span>
                </span>
                <span className="text-[10.5px] opacity-65">⌘T</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onNewFinderWindow?.();
                  setOpenMenu(null);
                }}
                className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-[7px] hover:bg-[var(--accent-primary)] hover:text-white"
              >
                <span>New Finder Window</span>
                <span className="text-[10.5px] opacity-65">⌘N</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  openGoToFolder(windowId);
                  setOpenMenu(null);
                }}
                className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-[7px] hover:bg-[var(--accent-primary)] hover:text-white"
              >
                <span>Go to Folder...</span>
                <span className="text-[10.5px] opacity-65">⇧⌘G</span>
              </button>

              <div className="my-1 h-[1px] bg-[var(--os-separator)]" />

              {preferences.viewMode === "icons" && (
                <div className="px-2.5 py-1.5 space-y-1">
                  <div className="flex items-center justify-between text-[11px] opacity-70">
                    <span>Icon Size</span>
                    <span>{preferences.iconSize}px</span>
                  </div>
                  <input
                    type="range"
                    min={44}
                    max={92}
                    value={preferences.iconSize}
                    onChange={(e) => setPreference("iconSize", Number(e.target.value))}
                    className="w-full accent-[var(--accent-primary)]"
                  />
                </div>
              )}

              <button
                type="button"
                onClick={() => setPreference("showHiddenFiles", !preferences.showHiddenFiles)}
                className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-[7px] hover:bg-[var(--accent-primary)] hover:text-white"
              >
                <span className="flex items-center gap-2">
                  <Eye className="w-3.5 h-3.5" />
                  <span>Show Hidden Files</span>
                </span>
                {preferences.showHiddenFiles && <Check className="w-3.5 h-3.5" />}
              </button>

              <button
                type="button"
                onClick={() => setPreference("showPathBar", !preferences.showPathBar)}
                className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-[7px] hover:bg-[var(--accent-primary)] hover:text-white"
              >
                <span>Show Path Bar</span>
                {preferences.showPathBar && <Check className="w-3.5 h-3.5" />}
              </button>

              <button
                type="button"
                onClick={() => setPreference("showStatusBar", !preferences.showStatusBar)}
                className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-[7px] hover:bg-[var(--accent-primary)] hover:text-white"
              >
                <span>Show Status Bar</span>
                {preferences.showStatusBar && <Check className="w-3.5 h-3.5" />}
              </button>

              <div className="my-1 h-[1px] bg-[var(--os-separator)]" />

              <button
                type="button"
                onClick={() => {
                  requestClearVisitorStorage();
                  setOpenMenu(null);
                }}
                className="w-full text-left px-2.5 py-1.5 rounded-[7px] text-rose-500 hover:bg-rose-500 hover:text-white"
              >
                Reset Visitor Storage...
              </button>
            </div>
          )}
        </div>

        {/* Spotlight-style Search Input */}
        <div className="relative flex items-center ml-1">
          <Search className="w-3.5 h-3.5 absolute left-2.5 opacity-50 pointer-events-none" />
          <input
            ref={searchInputRef}
            type="search"
            value={localSearch}
            onFocus={() => setSearchFocused(true)}
            onChange={(e) => setLocalSearch(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && localSearch.trim()) {
                addRecentSearch(localSearch.trim());
                setSearchFocused(false);
              } else if (e.key === "Escape") {
                setLocalSearch("");
                setSearchQuery(windowId, "");
                setSearchFocused(false);
              }
            }}
            placeholder="Search"
            aria-label="Search Finder"
            className="w-32 focus:w-48 transition-all h-7 pl-7 pr-6 rounded-[8px] bg-black/[0.06] dark:bg-white/[0.1] border border-transparent focus:border-[var(--accent-primary)] text-[12px] outline-none placeholder:opacity-55"
          />
          {localSearch && (
            <button
              type="button"
              onClick={() => {
                setLocalSearch("");
                setSearchQuery(windowId, "");
              }}
              aria-label="Clear search"
              className="absolute right-1.5 p-0.5 rounded-full opacity-60 hover:opacity-100"
            >
              <X className="w-3 h-3" />
            </button>
          )}

          {/* Search Scope & Recent Searches Dropdown */}
          {searchFocused && (
            <div className="tahoe-glass-elevated absolute right-0 top-9 z-50 w-64 rounded-[12px] p-2 text-[12px] shadow-xl space-y-2">
              <div>
                <div className="px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider opacity-50">
                  Search Scope
                </div>
                <div className="flex gap-1 mt-1">
                  {[
                    { id: "current", label: "Current Folder" },
                    { id: "subtree", label: "Subfolders" },
                    { id: "all", label: "This Mac" },
                  ].map((sc) => (
                    <button
                      key={sc.id}
                      type="button"
                      onClick={() => setSearchScope(windowId, sc.id)}
                      className={`flex-1 py-1 px-1.5 rounded-[7px] text-[11px] font-medium transition-colors ${
                        tab?.searchScope === sc.id
                          ? "bg-[var(--accent-primary)] text-white"
                          : "bg-black/5 dark:bg-white/10 hover:bg-black/10"
                      }`}
                    >
                      {sc.label}
                    </button>
                  ))}
                </div>
              </div>

              {recentSearches.length > 0 && (
                <div className="pt-1 border-t border-[var(--os-separator)]">
                  <div className="flex items-center justify-between px-1.5 py-0.5">
                    <span className="text-[10px] font-semibold uppercase tracking-wider opacity-50">
                      Recent Searches
                    </span>
                    <button
                      type="button"
                      onClick={clearRecentSearches}
                      className="text-[10.5px] text-[var(--accent-primary)] hover:underline"
                    >
                      Clear
                    </button>
                  </div>
                  <div className="mt-1 space-y-0.5">
                    {recentSearches.map((term) => (
                      <button
                        key={term}
                        type="button"
                        onClick={() => {
                          setLocalSearch(term);
                          setSearchQuery(windowId, term);
                          setSearchFocused(false);
                        }}
                        className="w-full text-left px-2 py-1 rounded-[7px] hover:bg-[var(--accent-primary)] hover:text-white truncate"
                      >
                        {term}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
