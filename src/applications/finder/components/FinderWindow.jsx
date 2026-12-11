import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ChevronRight, HardDrive } from "lucide-react";
import WindowFrame from "../../../components/windows/WindowFrame.jsx";
import { useCmsStore } from "../../../store/cmsStore.ts";
import { useDesktopStore } from "../../../store/desktopStore.js";
import {
  formatFileSize,
  getChildren,
  getDisplayBreadcrumbParts,
  getFolderOperationMode,
  isDescendant,
  isInTrash,
  matchesFilter,
  searchNodes,
  sortNodes,
} from "../engine/vfsEngine.js";
import { setFinderToastSink, useFinderStore } from "../store/finderStore.js";
import { SYSTEM_IDS, VIRTUAL_LOCATIONS } from "../types/finderTypes.js";
import FinderContextMenu from "./FinderContextMenu.jsx";
import {
  FinderConflictDialog,
  FinderConfirmDialog,
  NewFileDialog,
} from "./FinderDialogs.jsx";
import FinderSidebar from "./FinderSidebar.jsx";
import FinderTabBar from "./FinderTabBar.jsx";
import FinderToolbar from "./FinderToolbar.jsx";
import FinderViews from "./FinderViews.jsx";
import GetInfoPanels from "./GetInfoModal.jsx";
import GoToFolderModal from "./GoToFolderModal.jsx";
import QuickLookModal from "./QuickLookModal.jsx";

function isEditableElement(target) {
  if (!target) return false;
  const tag = target.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || target.isContentEditable;
}

function triggerBrowserDownload(filename, bytes, mimeType) {
  if (typeof document === "undefined") return;
  const blob = new Blob([bytes], { type: mimeType || "application/octet-stream" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function FinderGlobalOverlays({ onOpenItem, onDownloadItems }) {
  return (
    <>
      <QuickLookModal onOpenItem={onOpenItem} onDownloadItems={onDownloadItems} />
      <GetInfoPanels />
      <GoToFolderModal />
      <FinderConflictDialog />
      <FinderConfirmDialog />
      <NewFileDialog />
    </>
  );
}

export default function FinderWindow({ windowId = "finder", isPrimaryOverlayHost = false }) {
  const cmsData = useCmsStore((s) => s.data);
  const winState = useDesktopStore((s) => s.windows[windowId]);
  const focusedWindowId = useDesktopStore((s) => s.focusedWindowId);
  const desktopFinderLocation = useDesktopStore((s) => s.finderLocation);
  const desktopFinderFolderId = useDesktopStore((s) => s.finderFolderId);
  const finderShowToolbar = useDesktopStore((s) => s.finderShowToolbar);
  const finderShowSidebar = useDesktopStore((s) => s.finderShowSidebar);
  const toggleFinderSidebar = useDesktopStore((s) => s.toggleFinderSidebar);
  const openWindow = useDesktopStore((s) => s.openWindow);
  const openNewFinderWindow = useDesktopStore((s) => s.openNewFinderWindow);
  const closeWindow = useDesktopStore((s) => s.closeWindow);
  const showToast = useDesktopStore((s) => s.showToast);

  const hydrated = useFinderStore((s) => s.hydrated);
  const nodes = useFinderStore((s) => s.nodes);
  const recents = useFinderStore((s) => s.recents);
  const preferences = useFinderStore((s) => s.preferences);
  const winSession = useFinderStore((s) => s.windowsById[windowId]);
  const renaming = useFinderStore((s) => s.renaming);

  const hydrate = useFinderStore((s) => s.hydrate);
  const syncCmsData = useFinderStore((s) => s.syncCmsData);
  const ensureWindowSession = useFinderStore((s) => s.ensureWindowSession);
  const navigateTo = useFinderStore((s) => s.navigateTo);
  const openLegacyTargetInWindow = useFinderStore((s) => s.openLegacyTargetInWindow);
  const selectItem = useFinderStore((s) => s.selectItem);
  const selectAll = useFinderStore((s) => s.selectAll);
  const clearSelection = useFinderStore((s) => s.clearSelection);
  const setPreference = useFinderStore((s) => s.setPreference);
  const createNewFolder = useFinderStore((s) => s.createNewFolder);
  const startRename = useFinderStore((s) => s.startRename);
  const copySelection = useFinderStore((s) => s.copySelection);
  const cutSelection = useFinderStore((s) => s.cutSelection);
  const pasteIntoFolder = useFinderStore((s) => s.pasteIntoFolder);
  const duplicateSelection = useFinderStore((s) => s.duplicateSelection);
  const moveItemsToTrash = useFinderStore((s) => s.moveItemsToTrash);
  const requestPermanentDelete = useFinderStore((s) => s.requestPermanentDelete);
  const openQuickLook = useFinderStore((s) => s.openQuickLook);
  const openGetInfo = useFinderStore((s) => s.openGetInfo);
  const openGoToFolder = useFinderStore((s) => s.openGoToFolder);
  const createTab = useFinderStore((s) => s.createTab);
  const closeTab = useFinderStore((s) => s.closeTab);
  const goBack = useFinderStore((s) => s.goBack);
  const goForward = useFinderStore((s) => s.goForward);
  const goToParent = useFinderStore((s) => s.goToParent);
  const uploadFiles = useFinderStore((s) => s.uploadFiles);
  const refreshAdminFinderSession = useFinderStore((s) => s.refreshAdminFinderSession);
  const adminSession = useFinderStore((s) => s.adminSession);
  const resolveBlobUrl = useFinderStore((s) => s.resolveBlobUrl);
  const exportNodesPayload = useFinderStore((s) => s.exportNodesPayload);
  const recordRecentOpen = useFinderStore((s) => s.recordRecentOpen);

  const [isMobile, setIsMobile] = useState(
    typeof window !== "undefined" ? window.innerWidth < 640 : false
  );
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [contextMenu, setContextMenu] = useState(null);
  const searchInputRef = useRef(null);
  const fileInputRef = useRef(null);
  const lastLegacyNavRef = useRef("");
  const lastFolderNavAtRef = useRef(0);

  useEffect(() => {
    setFinderToastSink(showToast);
  }, [showToast]);

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < 640);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  useEffect(() => {
    if (!hydrated) {
      hydrate({ cmsData });
    }
  }, [hydrated, hydrate, cmsData]);

  useEffect(() => {
    if (hydrated && !adminSession.checked) {
      refreshAdminFinderSession();
    }
  }, [hydrated, adminSession.checked, refreshAdminFinderSession]);

  useEffect(() => {
    if (hydrated && cmsData) {
      syncCmsData(cmsData);
    }
  }, [hydrated, cmsData, syncCmsData]);

  useEffect(() => {
    ensureWindowSession(windowId, SYSTEM_IDS.PROJECTS);
  }, [windowId, ensureWindowSession]);

  // Honor external openWindow("finder", null, { finderLocation, finderFolderId }) calls
  useEffect(() => {
    if (!hydrated) return;
    if (windowId === "finder") {
      const token = `${desktopFinderLocation}:${desktopFinderFolderId ?? "null"}`;
      if (lastLegacyNavRef.current !== token) {
        lastLegacyNavRef.current = token;
        openLegacyTargetInWindow(windowId, desktopFinderLocation, desktopFinderFolderId);
      }
    } else if (winState?.data?.initialFolderId) {
      navigateTo(windowId, winState.data.initialFolderId, { replace: true });
    }
  }, [
    hydrated,
    windowId,
    desktopFinderLocation,
    desktopFinderFolderId,
    winState?.data?.initialFolderId,
    openLegacyTargetInWindow,
    navigateTo,
  ]);

  const activeTab = useMemo(() => {
    if (!winSession?.tabs?.length) return null;
    return winSession.tabs.find((t) => t.id === winSession.activeTabId) || winSession.tabs[0];
  }, [winSession]);

  const locationId = activeTab?.locationId || SYSTEM_IDS.PROJECTS;
  const searchQuery = activeTab?.searchQuery || "";
  const isSearchActive = searchQuery.trim().length > 0;

  // Compute displayed items
  const displayedItems = useMemo(() => {
    if (!activeTab) return [];
    const stateSnapshot = useFinderStore.getState();

    let rawList = [];
    if (isSearchActive) {
      rawList = searchNodes(stateSnapshot, searchQuery, {
        scope: activeTab.searchScope || "current",
        currentFolderId: locationId,
        filter: activeTab.activeFilter || "all",
        includeHidden: preferences.showHiddenFiles,
      });
    } else if (locationId === VIRTUAL_LOCATIONS.RECENTS) {
      const seen = new Set();
      for (const r of recents) {
        const n = nodes[r.nodeId];
        if (n && !seen.has(n.id) && !isInTrash(nodes, n.id) && !isDescendant(nodes, SYSTEM_IDS.LOCKED, n.id)) {
          seen.add(n.id);
          rawList.push(n);
        }
      }
      // Also surface recent portfolio/visitor files if recents list is short
      const recentFiles = Object.values(nodes)
        .filter(
          (n) =>
            n.type === "file" &&
            !n.isHidden &&
            !isInTrash(nodes, n.id) &&
            !isDescendant(nodes, SYSTEM_IDS.LOCKED, n.id) &&
            !seen.has(n.id)
        )
        .sort((a, b) => new Date(b.modifiedAt).getTime() - new Date(a.modifiedAt).getTime())
        .slice(0, Math.max(0, 12 - rawList.length));
      rawList = [...rawList, ...recentFiles];
    } else if (String(locationId).startsWith("tag:")) {
      const tagId = String(locationId).slice(4);
      rawList = Object.values(nodes).filter(
        (n) =>
          Array.isArray(n.tags) &&
          n.tags.includes(tagId) &&
          !isInTrash(nodes, n.id) &&
          (preferences.showHiddenFiles || (!n.isHidden && !n.name.startsWith(".")))
      );
    } else if (nodes[locationId]?.type === "folder") {
      rawList = getChildren(nodes, locationId, {
        includeHidden: preferences.showHiddenFiles,
      });
    }

    const filtered = isSearchActive
      ? rawList
      : rawList.filter((n) => matchesFilter(n, activeTab.activeFilter, stateSnapshot));

    return sortNodes(filtered, preferences.sortBy, preferences.sortDir);
  }, [
    activeTab,
    isSearchActive,
    searchQuery,
    locationId,
    nodes,
    recents,
    preferences.showHiddenFiles,
    preferences.sortBy,
    preferences.sortDir,
  ]);

  const orderedIds = useMemo(() => displayedItems.map((n) => n.id), [displayedItems]);

  const handleOpenItem = useCallback(
    async (item) => {
      if (!item) return;
      const now = Date.now();
      if (item.type === "folder") {
        if (now - lastFolderNavAtRef.current < 240) return;
        lastFolderNavAtRef.current = now;
        navigateTo(windowId, item.id);
        return;
      }
      if (now - lastFolderNavAtRef.current < 260) {
        return;
      }

      await recordRecentOpen(item.id);

      if (item.fileType === "app" && item.appTarget) {
        openWindow(item.appTarget);
        return;
      }

      if (item.fileType === "txt" || item.fileType === "md" || item.fileType === "json") {
        openWindow("txtfile", {
          ...item,
          finderNodeId: item.id,
          id: item.cmsMeta?.cmsId || item.id,
          slug: item.cmsMeta?.slug || undefined,
          description: item.cmsMeta?.description || undefined,
        });
        return;
      }

      if (item.fileType === "img") {
        const resolvedUrl = item.blobKey ? await resolveBlobUrl(item.blobKey) : item.assetUrl;
        openWindow("imgfile", {
          ...item,
          imageUrl: resolvedUrl,
        });
        return;
      }

      if (item.fileType === "pdf") {
        const isResumePdf =
          item.parentId === SYSTEM_IDS.RESUME ||
          Boolean(item.cmsMeta?.syncedWithActiveResume);
        if (isResumePdf) {
          openWindow("resume", item);
        } else {
          const resolvedUrl = item.blobKey ? await resolveBlobUrl(item.blobKey) : item.assetUrl || item.href;
          openWindow("pdffile", {
            ...item,
            pdfUrl: resolvedUrl,
          });
        }
        return;
      }

      if (item.fileType === "url" || (item.internalUrl && !item.assetUrl)) {
        openWindow(
          "safari",
          { url: item.internalUrl || item.href, newTab: true },
          { recentLabel: item.name }
        );
        return;
      }

      if (item.fileType === "audio" || item.fileType === "video") {
        openQuickLook(windowId, item.id, orderedIds);
        return;
      }

      if (item.href && item.fileType !== "txt" && item.fileType !== "md" && item.fileType !== "json") {
        openWindow(
          "safari",
          { url: item.internalUrl || item.href, newTab: true },
          { recentLabel: item.name }
        );
        return;
      }

      openQuickLook(windowId, item.id, orderedIds);
    },
    [navigateTo, windowId, recordRecentOpen, openWindow, resolveBlobUrl, openQuickLook, orderedIds]
  );

  const handleDownloadItems = useCallback(
    async (ids) => {
      const payload = await exportNodesPayload(ids);
      if (!payload) return;
      triggerBrowserDownload(payload.filename, payload.bytes, payload.mimeType);
      showToast("Download Ready", payload.filename);
    },
    [exportNodesPayload, showToast]
  );

  const handleOpenContextMenu = useCallback((e, target) => {
    e.preventDefault();
    e.stopPropagation();
    const x = Math.max(12, Math.min(window.innerWidth - 240, e.clientX));
    const y = Math.max(40, Math.min(window.innerHeight - 340, e.clientY));
    setContextMenu({ x, y, ...target });
  }, []);

  const handleNewFinderWindow = useCallback(
    (initialFolderId = null) => {
      const target = initialFolderId || locationId || SYSTEM_IDS.PROJECTS;
      if (typeof openNewFinderWindow === "function") {
        openNewFinderWindow(target);
      } else {
        openWindow("finder");
      }
    },
    [locationId, openNewFinderWindow, openWindow]
  );

  // Scoped Finder keyboard shortcut manager
  useEffect(() => {
    const onKeyDown = (e) => {
      if (focusedWindowId !== windowId) return;
      const desktop = useDesktopStore.getState();
      if (
        desktop.isSpotlightOpen ||
        desktop.isNotificationCenterOpen ||
        desktop.isControlCenterOpen ||
        desktop.isForceQuitOpen
      ) {
        return;
      }

      const fState = useFinderStore.getState();
      if (fState.quickLook.open || fState.goToFolder.open || fState.newFileModal?.open || fState.conflictDialog || fState.confirmDialog) {
        return;
      }
      if (renaming) return;

      if (e.key === "Escape") {
        if (contextMenu) {
          e.preventDefault();
          setContextMenu(null);
          return;
        }
        if ((activeTab?.selectedIds?.length || 0) > 0) {
          e.preventDefault();
          clearSelection(windowId);
          return;
        }
        return;
      }

      if (isEditableElement(e.target)) return;

      const mod = e.metaKey || e.ctrlKey;
      const key = e.key.toLowerCase();
      const selectedIds = activeTab?.selectedIds || [];

      // Space -> Quick Look
      if (e.key === " " && !mod && !e.altKey) {
        if (selectedIds.length > 0) {
          e.preventDefault();
          openQuickLook(windowId, selectedIds[0], orderedIds);
        }
        return;
      }

      // Return -> Inline Rename
      if (e.key === "Enter" && !mod && !e.shiftKey && !e.altKey) {
        if (selectedIds.length === 1) {
          e.preventDefault();
          startRename(windowId, selectedIds[0]);
        }
        return;
      }

      // Arrow keys -> item selection navigation
      if (!mod && ["arrowdown", "arrowup", "arrowleft", "arrowright"].includes(key)) {
        if (orderedIds.length === 0) return;
        e.preventDefault();
        const curIdx = selectedIds.length ? orderedIds.indexOf(selectedIds[0]) : -1;
        const delta = key === "arrowdown" || key === "arrowright" ? 1 : -1;
        const nextIdx =
          curIdx === -1
            ? delta > 0
              ? 0
              : orderedIds.length - 1
            : Math.max(0, Math.min(orderedIds.length - 1, curIdx + delta));
        selectItem(windowId, orderedIds[nextIdx]);
        return;
      }

      if (!mod) return;

      // Shift + Cmd + N -> New Folder
      if (key === "n" && e.shiftKey && !e.altKey) {
        e.preventDefault();
        e.stopPropagation();
        createNewFolder(windowId);
        return;
      }

      // Cmd + N -> New Finder Window
      if (key === "n" && !e.shiftKey && !e.altKey) {
        e.preventDefault();
        e.stopPropagation();
        handleNewFinderWindow();
        return;
      }

      // Cmd + T -> New Tab
      if (key === "t" && !e.shiftKey && !e.altKey) {
        e.preventDefault();
        createTab(windowId, locationId);
        return;
      }

      // Cmd + W -> Close Tab (or Window if last tab)
      if (key === "w" && !e.shiftKey && !e.altKey) {
        e.preventDefault();
        e.stopPropagation();
        if ((winSession?.tabs?.length || 1) > 1 && activeTab) {
          closeTab(windowId, activeTab.id);
        } else {
          closeWindow(windowId);
        }
        return;
      }

      // Cmd + F -> Focus Search
      if (key === "f" && !e.shiftKey && !e.altKey) {
        e.preventDefault();
        searchInputRef.current?.focus();
        searchInputRef.current?.select();
        return;
      }

      // Shift + Cmd + G -> Go to Folder
      if (key === "g" && e.shiftKey && !e.altKey) {
        e.preventDefault();
        openGoToFolder(windowId);
        return;
      }

      // Cmd + I -> Get Info
      if (key === "i" && !e.shiftKey && !e.altKey) {
        e.preventDefault();
        const targetInfoId = selectedIds[0] || (nodes[locationId] ? locationId : null);
        if (targetInfoId) openGetInfo(targetInfoId);
        return;
      }

      // Cmd + C / X / V / D / A
      if (key === "c" && !e.shiftKey && !e.altKey) {
        if (selectedIds.length > 0) {
          e.preventDefault();
          copySelection(windowId, selectedIds);
        }
        return;
      }
      if (key === "x" && !e.shiftKey && !e.altKey) {
        if (selectedIds.length > 0) {
          e.preventDefault();
          cutSelection(windowId, selectedIds);
        }
        return;
      }
      if (key === "v" && !e.shiftKey && !e.altKey) {
        e.preventDefault();
        pasteIntoFolder(windowId);
        return;
      }
      if (key === "d" && !e.shiftKey && !e.altKey) {
        if (selectedIds.length > 0) {
          e.preventDefault();
          duplicateSelection(windowId, selectedIds);
        }
        return;
      }
      if (key === "a" && !e.shiftKey && !e.altKey) {
        e.preventDefault();
        selectAll(windowId, orderedIds);
        return;
      }

      // Cmd + Backspace/Delete -> Move to Trash (or Delete Permanently in Trash)
      if ((e.key === "Backspace" || e.key === "Delete") && !e.shiftKey && !e.altKey) {
        if (selectedIds.length > 0) {
          e.preventDefault();
          if (locationId === SYSTEM_IDS.TRASH) {
            requestPermanentDelete(selectedIds);
          } else {
            moveItemsToTrash(windowId, selectedIds);
          }
        }
        return;
      }

      // Shift + Cmd + . -> Toggle Hidden Files
      if (e.key === "." && e.shiftKey) {
        e.preventDefault();
        setPreference("showHiddenFiles", !preferences.showHiddenFiles);
        return;
      }

      // Option + Cmd + P -> Toggle Path Bar
      if (key === "p" && e.altKey) {
        e.preventDefault();
        setPreference("showPathBar", !preferences.showPathBar);
        return;
      }

      // Cmd + / -> Toggle Status Bar
      if (e.key === "/" && !e.shiftKey) {
        e.preventDefault();
        setPreference("showStatusBar", !preferences.showStatusBar);
        return;
      }

      // Cmd + 1..4 -> View modes
      if (["1", "2", "3", "4"].includes(key) && !e.shiftKey && !e.altKey) {
        e.preventDefault();
        e.stopPropagation();
        const modeMap = { "1": "icons", "2": "list", "3": "columns", "4": "gallery" };
        setPreference("viewMode", modeMap[key]);
        return;
      }

      // Cmd + [ / ] -> Back / Forward, Cmd + ArrowUp -> Parent, Cmd + O / ArrowDown -> Open
      if (e.key === "[") {
        e.preventDefault();
        goBack(windowId);
      } else if (e.key === "]") {
        e.preventDefault();
        goForward(windowId);
      } else if (e.key === "ArrowUp" && !e.shiftKey) {
        e.preventDefault();
        goToParent(windowId);
      } else if ((key === "o" || e.key === "ArrowDown") && selectedIds.length === 1 && nodes[selectedIds[0]]) {
        e.preventDefault();
        handleOpenItem(nodes[selectedIds[0]]);
      }
    };

    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [
    focusedWindowId,
    windowId,
    renaming,
    contextMenu,
    activeTab,
    winSession,
    orderedIds,
    locationId,
    nodes,
    preferences.showHiddenFiles,
    preferences.showPathBar,
    preferences.showStatusBar,
    clearSelection,
    openQuickLook,
    startRename,
    selectItem,
    createNewFolder,
    handleNewFinderWindow,
    createTab,
    closeTab,
    closeWindow,
    openGoToFolder,
    openGetInfo,
    copySelection,
    cutSelection,
    pasteIntoFolder,
    duplicateSelection,
    selectAll,
    requestPermanentDelete,
    moveItemsToTrash,
    setPreference,
    goBack,
    goForward,
    goToParent,
    handleOpenItem,
  ]);

  const currentFolderNode = nodes[locationId];
  const breadcrumbs = useMemo(() => {
    if (!currentFolderNode) return [];
    return getDisplayBreadcrumbParts(nodes, currentFolderNode.id);
  }, [nodes, currentFolderNode]);

  const windowTitle = currentFolderNode ? `Finder — ${currentFolderNode.name}` : "Finder";
  const offsetSeed = windowId === "finder" ? 0 : (parseInt(windowId.replace(/\D/g, ""), 10) || 2) * 24;

  return (
    <>
      <WindowFrame
        windowId={windowId}
        title={windowTitle}
        hideTitleBar
        widthClass="w-[min(96vw,920px)]"
        initialPosition={{ top: 56 + offsetSeed, left: 72 + offsetSeed }}
      >
        <div className="flex flex-1 min-h-[380px] h-[min(74vh,610px)] group-data-[maximized=true]/win:h-full relative overflow-hidden">
          {/* Hidden Upload Input */}
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept=".txt,.md,.markdown,.json,.csv,.log,.pdf,.png,.jpg,.jpeg,.webp,.gif,.avif,.svg,.mp3,.wav,.m4a,.ogg,.aac,.flac,.webm,.mp4,.mov"
            className="hidden"
            onChange={(e) => {
              if (e.target.files?.length) {
                uploadFiles(windowId, e.target.files, locationId);
                e.target.value = "";
              }
            }}
          />

          {/* Sidebar */}
          {(finderShowSidebar || isMobile) && (
            <FinderSidebar
              windowId={windowId}
              activeLocationId={locationId}
              isMobile={isMobile}
              mobileDrawerOpen={mobileDrawerOpen}
              onCloseMobileDrawer={() => setMobileDrawerOpen(false)}
              onToggleSidebar={toggleFinderSidebar}
              onOpenContextMenu={handleOpenContextMenu}
            />
          )}

          {/* Main Column */}
          <div className="flex-1 min-w-0 flex flex-col bg-[var(--surface-primary)]">
            {finderShowToolbar && (
              <FinderToolbar
                windowId={windowId}
                tab={activeTab}
                sidebarVisible={finderShowSidebar}
                isMobile={isMobile}
                searchInputRef={searchInputRef}
                onToggleSidebar={toggleFinderSidebar}
                onOpenMobileDrawer={() => setMobileDrawerOpen(true)}
                onTriggerUpload={() => fileInputRef.current?.click()}
                onDownloadSelection={handleDownloadItems}
                onNewFinderWindow={() => handleNewFinderWindow()}
                onToggleViewMode={(mode) => setPreference("viewMode", mode)}
              />
            )}

            <FinderTabBar windowId={windowId} />

            <FinderViews
              windowId={windowId}
              tab={activeTab}
              items={displayedItems}
              isSearchActive={isSearchActive}
              onOpenItem={handleOpenItem}
              onOpenContextMenu={handleOpenContextMenu}
              onExternalFileDrop={(files, targetId) => uploadFiles(windowId, files, targetId)}
            />

            {/* Path Bar */}
            {preferences.showPathBar && breadcrumbs.length > 0 && !isSearchActive && (
              <div className="h-7 px-3 border-t border-[var(--os-separator)] flex items-center gap-1 text-[11px] overflow-x-auto os-scroll shrink-0 bg-black/[0.015] dark:bg-white/[0.015]">
                {breadcrumbs.map((crumb, idx) => (
                  <span key={crumb.id} className="inline-flex items-center gap-1 shrink-0">
                    {idx > 0 && <ChevronRight className="w-3 h-3 opacity-40" />}
                    <button
                      type="button"
                      onClick={() => navigateTo(windowId, crumb.id)}
                      className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded hover:bg-black/6 dark:hover:bg-white/10 ${
                        idx === breadcrumbs.length - 1 ? "font-semibold opacity-95" : "opacity-70"
                      }`}
                    >
                      {idx === 0 && <HardDrive className="w-3 h-3 opacity-70" />}
                      <span>{crumb.name}</span>
                    </button>
                  </span>
                ))}
              </div>
            )}

            {/* Status Bar */}
            {preferences.showStatusBar && (
              <div className="h-6 px-3 border-t border-[var(--os-separator)] flex items-center justify-between text-[11px] opacity-70 shrink-0 bg-black/[0.02] dark:bg-white/[0.02]">
                <span>
                  {activeTab?.selectedIds?.length
                    ? `${activeTab.selectedIds.length} of ${displayedItems.length} selected`
                    : `${displayedItems.length} item${displayedItems.length === 1 ? "" : "s"}`}
                </span>
                <span className="truncate flex items-center gap-1.5">
                  {(() => {
                    const mode = getFolderOperationMode(nodes, locationId, {
                      isAdminAuthenticated: adminSession.authenticated,
                      unlockedFolderIds: adminSession.unlockedVfsIds,
                    });
                    if (mode === "admin-unlocked") {
                      return (
                        <>
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block" />
                          <span>Admin · Editable · Production Storage</span>
                        </>
                      );
                    }
                    if (mode === "visitor-sandbox") {
                      const localBytes = Object.values(nodes)
                        .filter((n) => n.origin === "visitor")
                        .reduce((sum, n) => sum + Number(n.size || 0), 0);
                      return `Stored locally in this browser · ${formatFileSize(localBytes)} used`;
                    }
                    return "System Directory";
                  })()}
                </span>
              </div>
            )}
          </div>

          <FinderContextMenu
            menu={contextMenu}
            windowId={windowId}
            orderedIds={orderedIds}
            onClose={() => setContextMenu(null)}
            onOpenItem={handleOpenItem}
            onNewFinderWindow={handleNewFinderWindow}
            onTriggerUpload={() => fileInputRef.current?.click()}
            onDownloadItems={handleDownloadItems}
          />
        </div>
      </WindowFrame>

      {isPrimaryOverlayHost && (
        <FinderGlobalOverlays
          onOpenItem={handleOpenItem}
          onDownloadItems={handleDownloadItems}
        />
      )}
    </>
  );
}
