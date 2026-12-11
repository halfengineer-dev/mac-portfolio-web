import { useState } from "react";
import {
  ChevronDown,
  ChevronRight,
  Clock,
  Download,
  FileText,
  Folder,
  Globe,
  HardDrive,
  Laptop,
  Lock,
  Monitor,
  PanelLeftClose,
  Radio,
  Sparkles,
  Trash2,
  Unlock,
  User,
  X,
} from "lucide-react";
import { useWindowFrameControls } from "../../../components/windows/windowControlsContext.js";
import { canAcceptDropTarget } from "../engine/vfsEngine.js";
import { useFinderStore } from "../store/finderStore.js";
import {
  BUILTIN_TAGS,
  SYSTEM_IDS,
  VIRTUAL_LOCATIONS,
} from "../types/finderTypes.js";

function getFavoriteVisual(targetId, nodes, lockedUnlocked = false) {
  if (targetId === VIRTUAL_LOCATIONS.AIRDROP) return { label: "AirDrop", Icon: Radio, color: "text-sky-500" };
  if (targetId === VIRTUAL_LOCATIONS.RECENTS) return { label: "Recents", Icon: Clock, color: "text-blue-500" };
  if (targetId === SYSTEM_IDS.APPLICATIONS) return { label: "Applications", Icon: Sparkles, color: "text-indigo-500" };
  if (targetId === SYSTEM_IDS.DESKTOP) return { label: "Desktop", Icon: Monitor, color: "text-sky-500" };
  if (targetId === SYSTEM_IDS.DOCUMENTS) return { label: "Documents", Icon: FileText, color: "text-blue-500" };
  if (targetId === SYSTEM_IDS.DOWNLOADS) return { label: "Downloads", Icon: Download, color: "text-emerald-500" };
  if (targetId === SYSTEM_IDS.PROJECTS) return { label: "Projects", Icon: Folder, color: "text-amber-500" };
  if (targetId === SYSTEM_IDS.ABOUT) return { label: "About Me", Icon: User, color: "text-purple-500" };
  if (targetId === SYSTEM_IDS.RESUME) return { label: "Resume", Icon: FileText, color: "text-rose-500" };
  if (targetId === SYSTEM_IDS.LOCKED) {
    return {
      label: nodes[targetId]?.name || "Locked Folder",
      Icon: lockedUnlocked ? Unlock : Lock,
      color: lockedUnlocked ? "text-emerald-500" : "text-amber-500",
    };
  }
  const node = nodes[targetId];
  return {
    label: node?.name || "Folder",
    Icon: Folder,
    color: "text-[var(--accent-primary)]",
  };
}

export default function FinderSidebar({
  windowId,
  activeLocationId,
  isMobile = false,
  mobileDrawerOpen = false,
  onCloseMobileDrawer,
  onToggleSidebar,
  onOpenContextMenu,
}) {
  const controls = useWindowFrameControls();
  const nodes = useFinderStore((s) => s.nodes);
  const favorites = useFinderStore((s) => s.favorites);
  const customTags = useFinderStore((s) => s.customTags);
  const collapsedSections = useFinderStore((s) => s.preferences.sidebarCollapsedSections);
  const dragState = useFinderStore((s) => s.dragState);
  const lockedUnlocked = useFinderStore((s) => s.lockedFolder.unlocked);
  const adminSession = useFinderStore((s) => s.adminSession);
  const uploadFiles = useFinderStore((s) => s.uploadFiles);
  const recentDropFolderId = useFinderStore((s) => s.recentDropFolderId);

  const navigateTo = useFinderStore((s) => s.navigateTo);
  const toggleSidebarSection = useFinderStore((s) => s.toggleSidebarSection);
  const reorderFavorites = useFinderStore((s) => s.reorderFavorites);
  const moveItems = useFinderStore((s) => s.moveItems);
  const moveItemsToTrash = useFinderStore((s) => s.moveItemsToTrash);
  const toggleTagOnNodes = useFinderStore((s) => s.toggleTagOnNodes);
  const setDragState = useFinderStore((s) => s.setDragState);

  const [dropTargetId, setDropTargetId] = useState(null);
  const [dragFavIdx, setDragFavIdx] = useState(null);

  const trashCount = Object.values(nodes).filter((n) => n.parentId === SYSTEM_IDS.TRASH).length;
  const customCmsLocations = Object.values(nodes).filter(
    (n) => n.cmsMeta?.isCustomLocation && !favorites.includes(n.id)
  );
  const showLockedInLocations = Boolean(nodes[SYSTEM_IDS.LOCKED]) && !favorites.includes(SYSTEM_IDS.LOCKED);
  const allTags = [...BUILTIN_TAGS, ...(customTags || [])];

  const handleSelectLocation = (locId) => {
    navigateTo(windowId, locId);
    if (isMobile) onCloseMobileDrawer?.();
  };

  const handleDropOnFolder = async (e, targetFolderId) => {
    e.preventDefault();
    setDropTargetId(null);

    if (dragFavIdx !== null) {
      const targetFavIdx = favorites.indexOf(targetFolderId);
      if (targetFavIdx !== -1 && targetFavIdx !== dragFavIdx) {
        await reorderFavorites(dragFavIdx, targetFavIdx);
      }
      setDragFavIdx(null);
      return;
    }

    if (e.dataTransfer?.files?.length > 0 && targetFolderId !== SYSTEM_IDS.TRASH) {
      await uploadFiles(windowId, e.dataTransfer.files, targetFolderId);
      return;
    }

    const payload = dragState;
    if (payload?.nodeIds?.length) {
      if (targetFolderId === SYSTEM_IDS.TRASH) {
        await moveItemsToTrash(windowId, payload.nodeIds);
      } else {
        await moveItems(windowId, payload.nodeIds, targetFolderId);
      }
      setDragState(null);
    }
  };

  const handleDropOnTag = async (e, tagId) => {
    e.preventDefault();
    setDropTargetId(null);
    if (dragState?.nodeIds?.length) {
      await toggleTagOnNodes(dragState.nodeIds, tagId);
      setDragState(null);
    }
  };

  const sidebarContent = (
    <aside
      aria-label="Finder Sidebar"
      className="h-full w-[212px] flex flex-col bg-[var(--surface-secondary)] border-r border-[var(--os-separator)] backdrop-blur-xl select-none shrink-0"
    >
      {/* Top Traffic Lights / Mobile Drawer Header */}
      <div
        onPointerDown={!isMobile ? controls?.onHeaderPointerDown : undefined}
        onDoubleClick={!isMobile ? controls?.onToggleMaximize : undefined}
        className="h-[46px] px-3.5 flex items-center justify-between shrink-0"
      >
        {isMobile ? (
          <div className="flex items-center gap-2">
            <img src="/images/finder.png" alt="" className="w-5 h-5 object-contain" />
            <span className="text-[13.5px] font-bold">Finder</span>
          </div>
        ) : (
          <div className="flex items-center gap-2">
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

        <button
          type="button"
          onClick={isMobile ? onCloseMobileDrawer : onToggleSidebar}
          aria-label={isMobile ? "Close sidebar" : "Hide Sidebar"}
          title={isMobile ? "Close" : "Hide Sidebar"}
          className="p-1.5 rounded-[8px] opacity-65 hover:opacity-100 hover:bg-black/8 dark:hover:bg-white/10 transition-colors"
        >
          {isMobile ? <X className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
        </button>
      </div>

      {/* Scrollable Sections */}
      <div className="flex-1 overflow-y-auto os-scroll px-2.5 pb-3 space-y-3.5">
        {/* Favorites */}
        <div>
          <button
            type="button"
            onClick={() => toggleSidebarSection("favorites")}
            className="w-full flex items-center justify-between px-2 py-1 text-[10.5px] font-semibold uppercase tracking-wider opacity-50 hover:opacity-80"
          >
            <span>Favorites</span>
            {collapsedSections?.favorites ? (
              <ChevronRight className="w-3 h-3" />
            ) : (
              <ChevronDown className="w-3 h-3" />
            )}
          </button>

          {!collapsedSections?.favorites && (
            <ul className="space-y-0.5 mt-0.5">
              {favorites.map((favId, idx) => {
                const isVirtual = Object.values(VIRTUAL_LOCATIONS).includes(favId);
                const node = nodes[favId];
                if (!isVirtual && !node) return null;

                const { label, Icon, color } = getFavoriteVisual(favId, nodes, lockedUnlocked);
                const isActive = activeLocationId === favId;
                const isDropOver = dropTargetId === favId;
                const isFlashDrop = recentDropFolderId === favId;
                const isAdminEditable =
                  adminSession.authenticated && adminSession.unlockedVfsIds.includes(favId);

                return (
                  <li key={favId}>
                    <button
                      type="button"
                      draggable
                      onDragStart={() => setDragFavIdx(idx)}
                      onDragEnd={() => {
                        setDragFavIdx(null);
                        setDropTargetId(null);
                      }}
                      onDragOver={(e) => {
                        if (dragFavIdx !== null) {
                          e.preventDefault();
                          setDropTargetId(favId);
                          return;
                        }
                        if (isVirtual) return;
                        const isExternal = Boolean(e.dataTransfer?.types?.includes("Files"));
                        const dropCheck = canAcceptDropTarget(nodes, favId, {
                          dragNodeIds: dragState?.nodeIds,
                          isExternalFiles: isExternal,
                          isAdminAuthenticated: adminSession.authenticated,
                          unlockedFolderIds: adminSession.unlockedVfsIds,
                        });
                        if (dropCheck.allowed) {
                          e.preventDefault();
                          e.dataTransfer.dropEffect = dropCheck.kind === "upload" ? "copy" : "move";
                          setDropTargetId(favId);
                        }
                      }}
                      onDragLeave={() => {
                        if (dropTargetId === favId) setDropTargetId(null);
                      }}
                      onDrop={(e) => handleDropOnFolder(e, favId)}
                      onClick={() => handleSelectLocation(favId)}
                      onContextMenu={(e) =>
                        onOpenContextMenu?.(e, {
                          kind: "sidebar-favorite",
                          targetId: favId,
                          label,
                        })
                      }
                      className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-[9px] text-[12.5px] font-medium text-left transition-colors ${
                        isDropOver || isFlashDrop
                          ? "bg-[var(--accent-primary)]/25 ring-1 ring-[var(--accent-primary)]"
                          : isActive
                          ? "bg-[var(--accent-primary)]/16 text-[var(--accent-primary)]"
                          : "hover:bg-black/6 dark:hover:bg-white/10"
                      }`}
                    >
                      <Icon className={`w-4 h-4 shrink-0 ${isActive ? "text-[var(--accent-primary)]" : color}`} />
                      <span className="truncate flex-1">{label}</span>
                      {isAdminEditable && (
                        <Unlock
                          className="w-3 h-3 text-emerald-500 shrink-0"
                          title="Admin Mode · Editable"
                        />
                      )}
                    </button>
                  </li>
                );
              })}

              {customCmsLocations.map((loc) => {
                const isActive = activeLocationId === loc.id;
                const isDropOver = dropTargetId === loc.id;
                return (
                  <li key={loc.id}>
                    <button
                      type="button"
                      onDragOver={(e) => {
                        const dropCheck = canAcceptDropTarget(nodes, loc.id, {
                          dragNodeIds: dragState?.nodeIds,
                          isExternalFiles: Boolean(e.dataTransfer?.types?.includes("Files")),
                          isAdminAuthenticated: adminSession.authenticated,
                          unlockedFolderIds: adminSession.unlockedVfsIds,
                        });
                        if (dropCheck.allowed) {
                          e.preventDefault();
                          setDropTargetId(loc.id);
                        }
                      }}
                      onDragLeave={() => {
                        if (dropTargetId === loc.id) setDropTargetId(null);
                      }}
                      onDrop={(e) => handleDropOnFolder(e, loc.id)}
                      onClick={() => handleSelectLocation(loc.id)}
                      className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-[9px] text-[12.5px] font-medium text-left transition-colors ${
                        isDropOver
                          ? "bg-[var(--accent-primary)]/25 ring-1 ring-[var(--accent-primary)]"
                          : isActive
                          ? "bg-[var(--accent-primary)]/16 text-[var(--accent-primary)]"
                          : "hover:bg-black/6 dark:hover:bg-white/10"
                      }`}
                    >
                      <Folder className="w-4 h-4 shrink-0 text-[var(--accent-primary)]" />
                      <span className="truncate flex-1">{loc.name}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Locations */}
        <div>
          <button
            type="button"
            onClick={() => toggleSidebarSection("locations")}
            className="w-full flex items-center justify-between px-2 py-1 text-[10.5px] font-semibold uppercase tracking-wider opacity-50 hover:opacity-80"
          >
            <span>Locations</span>
            {collapsedSections?.locations ? (
              <ChevronRight className="w-3 h-3" />
            ) : (
              <ChevronDown className="w-3 h-3" />
            )}
          </button>

          {!collapsedSections?.locations && (
            <ul className="space-y-0.5 mt-0.5">
              <li>
                <button
                  type="button"
                  onClick={() => handleSelectLocation(SYSTEM_IDS.ROOT)}
                  className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-[9px] text-[12.5px] font-medium text-left transition-colors ${
                    activeLocationId === SYSTEM_IDS.ROOT
                      ? "bg-[var(--accent-primary)]/16 text-[var(--accent-primary)]"
                      : "hover:bg-black/6 dark:hover:bg-white/10"
                  }`}
                >
                  <HardDrive className="w-4 h-4 shrink-0 text-slate-500" />
                  <span className="truncate">Macintosh HD</span>
                </button>
              </li>

              {showLockedInLocations && (
                <li>
                  <button
                    type="button"
                    onDragOver={(e) => {
                      const dropCheck = canAcceptDropTarget(nodes, SYSTEM_IDS.LOCKED, {
                        dragNodeIds: dragState?.nodeIds,
                        isExternalFiles: Boolean(e.dataTransfer?.types?.includes("Files")),
                        isAdminAuthenticated: adminSession.authenticated,
                        unlockedFolderIds: adminSession.unlockedVfsIds,
                      });
                      if (dropCheck.allowed) {
                        e.preventDefault();
                        setDropTargetId(SYSTEM_IDS.LOCKED);
                      }
                    }}
                    onDragLeave={() => {
                      if (dropTargetId === SYSTEM_IDS.LOCKED) setDropTargetId(null);
                    }}
                    onDrop={(e) => handleDropOnFolder(e, SYSTEM_IDS.LOCKED)}
                    onClick={() => handleSelectLocation(SYSTEM_IDS.LOCKED)}
                    className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-[9px] text-[12.5px] font-medium text-left transition-colors ${
                      dropTargetId === SYSTEM_IDS.LOCKED || recentDropFolderId === SYSTEM_IDS.LOCKED
                        ? "bg-[var(--accent-primary)]/25 ring-1 ring-[var(--accent-primary)]"
                        : activeLocationId === SYSTEM_IDS.LOCKED
                        ? "bg-[var(--accent-primary)]/16 text-[var(--accent-primary)]"
                        : "hover:bg-black/6 dark:hover:bg-white/10"
                    }`}
                  >
                    {lockedUnlocked ? (
                      <Unlock className="w-4 h-4 shrink-0 text-emerald-500" />
                    ) : (
                      <Lock className="w-4 h-4 shrink-0 text-amber-500" />
                    )}
                    <span className="truncate flex-1">{nodes[SYSTEM_IDS.LOCKED]?.name || "Locked Folder"}</span>
                  </button>
                </li>
              )}

              <li>
                <button
                  type="button"
                  onDragOver={(e) => {
                    if (dragState?.nodeIds?.length) {
                      e.preventDefault();
                      setDropTargetId(SYSTEM_IDS.TRASH);
                    }
                  }}
                  onDragLeave={() => {
                    if (dropTargetId === SYSTEM_IDS.TRASH) setDropTargetId(null);
                  }}
                  onDrop={(e) => handleDropOnFolder(e, SYSTEM_IDS.TRASH)}
                  onClick={() => handleSelectLocation(SYSTEM_IDS.TRASH)}
                  className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-[9px] text-[12.5px] font-medium text-left transition-colors ${
                    dropTargetId === SYSTEM_IDS.TRASH
                      ? "bg-rose-500/25 ring-1 ring-rose-500"
                      : activeLocationId === SYSTEM_IDS.TRASH
                      ? "bg-[var(--accent-primary)]/16 text-[var(--accent-primary)]"
                      : "hover:bg-black/6 dark:hover:bg-white/10"
                  }`}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <Trash2 className="w-4 h-4 shrink-0 text-rose-500" />
                    <span className="truncate">Trash</span>
                  </span>
                  {trashCount > 0 && (
                    <span className="text-[10.5px] px-1.5 py-0.2 rounded-full bg-black/8 dark:bg-white/12 opacity-75">
                      {trashCount}
                    </span>
                  )}
                </button>
              </li>

              <li>
                <button
                  type="button"
                  onClick={() => handleSelectLocation(VIRTUAL_LOCATIONS.NETWORK)}
                  className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-[9px] text-[12.5px] font-medium text-left transition-colors ${
                    activeLocationId === VIRTUAL_LOCATIONS.NETWORK
                      ? "bg-[var(--accent-primary)]/16 text-[var(--accent-primary)]"
                      : "hover:bg-black/6 dark:hover:bg-white/10"
                  }`}
                >
                  <Globe className="w-4 h-4 shrink-0 text-sky-500" />
                  <span className="truncate">Network</span>
                </button>
              </li>

              <li>
                <button
                  type="button"
                  onClick={() => handleSelectLocation(VIRTUAL_LOCATIONS.DEVICES)}
                  className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-[9px] text-[12.5px] font-medium text-left transition-colors ${
                    activeLocationId === VIRTUAL_LOCATIONS.DEVICES
                      ? "bg-[var(--accent-primary)]/16 text-[var(--accent-primary)]"
                      : "hover:bg-black/6 dark:hover:bg-white/10"
                  }`}
                >
                  <Laptop className="w-4 h-4 shrink-0 text-slate-500" />
                  <span className="truncate">Devices</span>
                </button>
              </li>
            </ul>
          )}
        </div>

        {/* Tags */}
        <div>
          <button
            type="button"
            onClick={() => toggleSidebarSection("tags")}
            className="w-full flex items-center justify-between px-2 py-1 text-[10.5px] font-semibold uppercase tracking-wider opacity-50 hover:opacity-80"
          >
            <span>Tags</span>
            {collapsedSections?.tags ? (
              <ChevronRight className="w-3 h-3" />
            ) : (
              <ChevronDown className="w-3 h-3" />
            )}
          </button>

          {!collapsedSections?.tags && (
            <ul className="space-y-0.5 mt-0.5">
              {allTags.map((tag) => {
                const tagLocationId = `tag:${tag.id}`;
                const isActive = activeLocationId === tagLocationId;
                const isDropOver = dropTargetId === tagLocationId;

                return (
                  <li key={tag.id}>
                    <button
                      type="button"
                      onDragOver={(e) => {
                        if (dragState?.nodeIds?.length) {
                          e.preventDefault();
                          setDropTargetId(tagLocationId);
                        }
                      }}
                      onDragLeave={() => {
                        if (dropTargetId === tagLocationId) setDropTargetId(null);
                      }}
                      onDrop={(e) => handleDropOnTag(e, tag.id)}
                      onClick={() => handleSelectLocation(tagLocationId)}
                      className={`w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-[9px] text-[12.5px] font-medium text-left transition-colors ${
                        isDropOver
                          ? "bg-[var(--accent-primary)]/20 ring-1 ring-[var(--accent-primary)]"
                          : isActive
                          ? "bg-[var(--accent-primary)]/16 text-[var(--accent-primary)]"
                          : "hover:bg-black/6 dark:hover:bg-white/10"
                      }`}
                    >
                      <span
                        style={{ backgroundColor: tag.color }}
                        className="w-2.5 h-2.5 rounded-full shrink-0 ring-1 ring-black/15 dark:ring-white/25"
                      />
                      <span className="truncate">{tag.name}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </aside>
  );

  if (isMobile) {
    if (!mobileDrawerOpen) return null;
    return (
      <div className="fixed inset-0 z-50 flex">
        <div
          className="fixed inset-0 bg-black/35 backdrop-blur-xs"
          onClick={onCloseMobileDrawer}
        />
        <div className="relative z-10 h-full shadow-2xl">{sidebarContent}</div>
      </div>
    );
  }

  return sidebarContent;
}
