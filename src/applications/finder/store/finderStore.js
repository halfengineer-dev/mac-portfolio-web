import { create } from "zustand";
import { locations } from "../../../constants/index.js";
import {
  lockFinderLockedFolder,
  unlockFinderLockedFolder,
} from "../../../services/cmsClient.ts";
import {
  buildInitialVisitorStarterNodes,
  buildSystemAndCmsNodes,
  mergeSystemAndVisitorState,
  resolveLegacyFinderTarget,
} from "../engine/cmsSync.js";
import {
  browserFinderStorage,
  isQuotaExceededError,
  loadFinderPreferences,
  saveFinderPreferences,
} from "../engine/finderStorage.js";
import {
  applyNodeTags,
  copyNodesToFolder,
  createCustomTag,
  createEmptyVfsState,
  createFile,
  createFinderId,
  createFolder,
  duplicateNodes,
  emptyTrash,
  isDescendant,
  isInTrash,
  moveNodesToFolder,
  moveToTrash,
  permanentlyDeleteFromTrash,
  renameNode,
  resolveVirtualPath,
  restoreFromTrash,
  sanitizeSvgContent,
  updateFileContent,
  updateNodeComments,
  updateNodeExtensionVisibility,
  validateUploadFile,
} from "../engine/vfsEngine.js";
import { buildZipArchive } from "../engine/zipExport.js";
import {
  DEFAULT_FINDER_PREFERENCES,
  DEFAULT_SIDEBAR_FAVORITES,
  MAX_TOTAL_VISITOR_BYTES,
  SYSTEM_IDS,
  VIRTUAL_LOCATIONS,
} from "../types/finderTypes.js";

let activeStorageBackend = browserFinderStorage;
let toastSink = null;
const blobUrlCache = new Map();
const OFFLINE_LOCKED_SHA256 = "9a9fca6b1e22d1baee4bc6c99bd3423190f96f0e422d2cfad01c6cc8dfb62972";

async function sha256HexClient(text) {
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) return "";
  const bytes = new TextEncoder().encode(String(text || ""));
  const buf = await subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export function setFinderStorageBackend(backend) {
  activeStorageBackend = backend || browserFinderStorage;
}

export function setFinderToastSink(fn) {
  toastSink = typeof fn === "function" ? fn : null;
}

function emitToast(title, message = "", options = {}) {
  toastSink?.(title, message, options);
}

function createTabSession(locationId = SYSTEM_IDS.PROJECTS) {
  return {
    id: createFinderId("tab"),
    locationId,
    history: [locationId],
    historyIndex: 0,
    selectedIds: [],
    lastSelectedId: null,
    columnSelectionPath: [],
    searchQuery: "",
    searchScope: "current", // 'current' | 'subtree' | 'all'
    activeFilter: "all",
    scrollTop: 0,
  };
}

function createWindowSession(initialLocationId = SYSTEM_IDS.PROJECTS) {
  const firstTab = createTabSession(initialLocationId);
  return {
    tabs: [firstTab],
    activeTabId: firstTab.id,
  };
}

function getActiveTabFromWindow(winSession) {
  if (!winSession || !Array.isArray(winSession.tabs) || winSession.tabs.length === 0) {
    return null;
  }
  return winSession.tabs.find((t) => t.id === winSession.activeTabId) || winSession.tabs[0];
}

function updateActiveTabInWindows(windowsById, windowId, updater) {
  const existing = windowsById[windowId] || createWindowSession(SYSTEM_IDS.PROJECTS);
  const currentTab = getActiveTabFromWindow(existing) || createTabSession(SYSTEM_IDS.PROJECTS);
  const updatedTab = updater(currentTab);
  return {
    ...windowsById,
    [windowId]: {
      ...existing,
      activeTabId: updatedTab.id,
      tabs: existing.tabs.map((t) => (t.id === updatedTab.id ? updatedTab : t)),
    },
  };
}

function readRecentSearches() {
  if (typeof window === "undefined" || !window.localStorage) return [];
  try {
    const raw = window.localStorage.getItem("sd_os_finder_recent_searches_v1");
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.slice(0, 8) : [];
  } catch {
    return [];
  }
}

function writeRecentSearches(list) {
  if (typeof window === "undefined" || !window.localStorage) return;
  try {
    window.localStorage.setItem("sd_os_finder_recent_searches_v1", JSON.stringify(list.slice(0, 8)));
  } catch {
    // Ignore storage errors
  }
}

const initialPrefs = loadFinderPreferences();
const initialEmpty = createEmptyVfsState();
const initialBootNodes = buildSystemAndCmsNodes(null);
const initialStarters = buildInitialVisitorStarterNodes();

export const useFinderStore = create((set, get) => {
  const persistState = async (nextState) => {
    try {
      await activeStorageBackend.saveState({
        version: nextState.version,
        nodes: nextState.nodes,
        trashMeta: nextState.trashMeta,
        favorites: nextState.favorites,
        customTags: nextState.customTags,
        recents: nextState.recents,
        visitorOverlays: nextState.visitorOverlays,
      });
      const bytes = await activeStorageBackend.getBlobUsageBytes();
      set({ storageUsageBytes: bytes, lastError: null });
    } catch (err) {
      if (isQuotaExceededError(err)) {
        const msg = "Browser storage quota exceeded. Delete unused uploaded files or empty Trash.";
        set({ lastError: msg });
        emitToast("Storage Quota Exceeded", msg, { force: true });
      } else {
        set({ lastError: err?.message || "Failed to save Finder state." });
      }
    }
  };

  return {
    version: initialEmpty.version,
    hydrated: false,
    hydrating: false,
    lastCmsData: null,
    lastError: null,
    storageUsageBytes: 0,

    nodes: { ...initialBootNodes, ...initialStarters },
    trashMeta: {},
    favorites: [...DEFAULT_SIDEBAR_FAVORITES],
    customTags: [],
    recents: [],
    visitorOverlays: {},
    preferences: initialPrefs,

    // Per-window independent session state (windowId -> { tabs, activeTabId })
    windowsById: {
      finder: createWindowSession(SYSTEM_IDS.PROJECTS),
    },

    // Shared internal clipboard for VFS operations across Finder tabs/windows
    clipboard: null, // { mode: 'copy' | 'cut', nodeIds: string[] }

    // Transient UI interaction states
    renaming: null, // { windowId, nodeId }
    quickLook: { open: false, windowId: null, nodeId: null, itemIds: [], zoom: 1 },
    infoPanels: [], // [{ id, nodeId }]
    goToFolder: { open: false, windowId: null },
    conflictDialog: null, // { windowId, mode, targetFolderId, sourceIds, conflictingItems }
    confirmDialog: null, // { title, message, confirmLabel, danger, action, payload }
    newFileModal: null, // { windowId, parentId }
    dragState: null, // { sourceWindowId, nodeIds }
    recentSearches: readRecentSearches(),
    lockedFolder: {
      unlocked: false,
      unlocking: false,
      error: null,
      unlockToken: null,
      expiresAt: null,
      documents: null,
    },

    // -------------------------------------------------------------------------
    // Hydration & CMS Sync
    // -------------------------------------------------------------------------
    hydrate: async ({ storage, cmsData } = {}) => {
      if (storage) activeStorageBackend = storage;
      const state = get();
      if (state.hydrating) return;
      set({ hydrating: true });

      try {
        const loaded = await activeStorageBackend.loadState();
        const effectiveCms = cmsData ?? state.lastCmsData;

        let baseVisitorState;
        if (loaded) {
          baseVisitorState = loaded;
        } else {
          baseVisitorState = {
            version: 2,
            seededStarters: true,
            nodes: buildInitialVisitorStarterNodes(),
            trashMeta: {},
            favorites: [...DEFAULT_SIDEBAR_FAVORITES],
            customTags: [],
            recents: [],
            visitorOverlays: {},
          };
        }

        const merged = mergeSystemAndVisitorState(baseVisitorState, effectiveCms, {
          unlockedLockedDocs: state.lockedFolder.unlocked ? state.lockedFolder.documents : null,
        });
        const usageBytes = await activeStorageBackend.getBlobUsageBytes();

        set({
          version: Math.max(2, merged.version || 2),
          nodes: merged.nodes,
          trashMeta: merged.trashMeta || {},
          favorites: merged.favorites || [...DEFAULT_SIDEBAR_FAVORITES],
          customTags: merged.customTags || [],
          recents: merged.recents || [],
          visitorOverlays: merged.visitorOverlays || {},
          lastCmsData: effectiveCms || null,
          storageUsageBytes: usageBytes,
          hydrated: true,
          hydrating: false,
          lastError: null,
        });

        if (!loaded) {
          await persistState(get());
        }
      } catch (err) {
        set({
          hydrated: true,
          hydrating: false,
          lastError: err?.message || "Could not restore saved Finder files.",
        });
      }
    },

    syncCmsData: (cmsData) => {
      const state = get();
      const merged = mergeSystemAndVisitorState(
        {
          version: state.version,
          nodes: state.nodes,
          trashMeta: state.trashMeta,
          favorites: state.favorites,
          customTags: state.customTags,
          recents: state.recents,
          visitorOverlays: state.visitorOverlays,
        },
        cmsData,
        {
          unlockedLockedDocs: state.lockedFolder.unlocked ? state.lockedFolder.documents : null,
        }
      );
      set({
        lastCmsData: cmsData || null,
        nodes: merged.nodes,
      });
    },

    unlockLockedFolder: async (password) => {
      const state = get();
      const pw = String(password || "");
      if (!pw) {
        const msg = "Please enter the folder password.";
        set((s) => ({ lockedFolder: { ...s.lockedFolder, unlocking: false, error: msg } }));
        return { ok: false, error: msg };
      }

      set((s) => ({ lockedFolder: { ...s.lockedFolder, unlocking: true, error: null } }));

      let docs;
      let unlockToken = null;
      let expiresAt = null;

      try {
        const res = await unlockFinderLockedFolder(pw);
        docs = Array.isArray(res.documents) ? res.documents : [];
        unlockToken = res.unlockToken || null;
        expiresAt = res.expiresAt || null;
      } catch (err) {
        const statusCode = err?.statusCode;
        const cmsLive = Boolean(state.lastCmsData?.publishedVersion && state.lastCmsData.publishedVersion > 0);
        const isBackendUnreachable = !statusCode || statusCode === 404 || statusCode >= 500;

        if (!cmsLive && isBackendUnreachable) {
          const digest = await sha256HexClient(pw);
          if (digest === OFFLINE_LOCKED_SHA256) {
            const fallbackDocs = state.lastCmsData?.finder?.locations?.locked?.children || locations.locked?.children || [];
            docs = fallbackDocs;
          } else {
            const msg = "Incorrect password. Please try again.";
            set((s) => ({ lockedFolder: { ...s.lockedFolder, unlocking: false, error: msg } }));
            return { ok: false, error: msg };
          }
        } else {
          const msg = err?.message || "Incorrect password. Please try again.";
          set((s) => ({ lockedFolder: { ...s.lockedFolder, unlocking: false, error: msg } }));
          return { ok: false, error: msg };
        }
      }

      const cur = get();
      const merged = mergeSystemAndVisitorState(
        {
          version: cur.version,
          nodes: cur.nodes,
          trashMeta: cur.trashMeta,
          favorites: cur.favorites,
          customTags: cur.customTags,
          recents: cur.recents,
          visitorOverlays: cur.visitorOverlays,
        },
        cur.lastCmsData,
        { unlockedLockedDocs: docs }
      );

      set({
        nodes: merged.nodes,
        lockedFolder: {
          unlocked: true,
          unlocking: false,
          error: null,
          unlockToken,
          expiresAt,
          documents: docs,
        },
      });
      emitToast("Unlocked", "Locked Folder is now unlocked for this session.");
      return { ok: true, documents: docs };
    },

    lockLockedFolder: async () => {
      try {
        await lockFinderLockedFolder();
      } catch {
        // Ignore network errors on client lock
      }
      const cur = get();
      const merged = mergeSystemAndVisitorState(
        {
          version: cur.version,
          nodes: cur.nodes,
          trashMeta: cur.trashMeta,
          favorites: cur.favorites,
          customTags: cur.customTags,
          recents: cur.recents,
          visitorOverlays: cur.visitorOverlays,
        },
        cur.lastCmsData,
        { unlockedLockedDocs: null }
      );

      const nextWindows = { ...cur.windowsById };
      for (const [wid, win] of Object.entries(nextWindows)) {
        if (!win) continue;
        nextWindows[wid] = {
          ...win,
          tabs: win.tabs.map((t) =>
            t.locationId === SYSTEM_IDS.LOCKED
              ? { ...t, selectedIds: [], lastSelectedId: null, columnSelectionPath: [] }
              : t
          ),
        };
      }

      set({
        nodes: merged.nodes,
        windowsById: nextWindows,
        quickLook:
          cur.quickLook.open && isDescendant(cur.nodes, SYSTEM_IDS.LOCKED, cur.quickLook.nodeId)
            ? { open: false, windowId: null, nodeId: null, itemIds: [], zoom: 1 }
            : cur.quickLook,
        lockedFolder: {
          unlocked: false,
          unlocking: false,
          error: null,
          unlockToken: null,
          expiresAt: null,
          documents: null,
        },
      });
      emitToast("Locked", "Locked Folder has been locked.");
    },

    clearLockedFolderError: () =>
      set((s) => ({ lockedFolder: { ...s.lockedFolder, error: null } })),

    // -------------------------------------------------------------------------
    // Window & Tab Navigation
    // -------------------------------------------------------------------------
    ensureWindowSession: (windowId, initialLocationId = SYSTEM_IDS.PROJECTS) => {
      const state = get();
      if (state.windowsById[windowId]) return;
      set({
        windowsById: {
          ...state.windowsById,
          [windowId]: createWindowSession(initialLocationId),
        },
      });
    },

    removeWindowSession: (windowId) => {
      if (windowId === "finder") return;
      const next = { ...get().windowsById };
      delete next[windowId];
      set({ windowsById: next });
    },

    getActiveTab: (windowId = "finder") => {
      return getActiveTabFromWindow(get().windowsById[windowId]);
    },

    openLegacyTargetInWindow: (windowId, finderLocation, finderFolderId) => {
      const state = get();
      const targetId = resolveLegacyFinderTarget(state.nodes, finderLocation, finderFolderId);
      state.navigateTo(windowId, targetId, { resetSearch: true });
      return targetId;
    },

    navigateTo: (windowId, locationId, { replace = false, resetSearch = true } = {}) => {
      const state = get();
      const isSpecial =
        Object.values(VIRTUAL_LOCATIONS).includes(locationId) ||
        String(locationId || "").startsWith("tag:");
      if (!isSpecial && (!state.nodes[locationId] || state.nodes[locationId].type !== "folder")) {
        return false;
      }

      set((s) => ({
        renaming: s.renaming?.windowId === windowId ? null : s.renaming,
        windowsById: updateActiveTabInWindows(s.windowsById, windowId, (tab) => {
          if (tab.locationId === locationId && !resetSearch) return tab;
          const baseHist = tab.history.slice(0, tab.historyIndex + 1);
          let nextHistory = baseHist;
          let nextIndex = tab.historyIndex;

          if (replace && baseHist.length > 0) {
            nextHistory = [...baseHist.slice(0, -1), locationId];
            nextIndex = nextHistory.length - 1;
          } else if (baseHist[baseHist.length - 1] !== locationId) {
            nextHistory = [...baseHist, locationId].slice(-50);
            nextIndex = nextHistory.length - 1;
          }

          return {
            ...tab,
            locationId,
            history: nextHistory,
            historyIndex: nextIndex,
            selectedIds: [],
            lastSelectedId: null,
            columnSelectionPath: [],
            ...(resetSearch ? { searchQuery: "", activeFilter: "all" } : {}),
          };
        }),
      }));
      return true;
    },

    goBack: (windowId) => {
      set((s) => ({
        renaming: null,
        windowsById: updateActiveTabInWindows(s.windowsById, windowId, (tab) => {
          if (tab.historyIndex <= 0) return tab;
          const nextIndex = tab.historyIndex - 1;
          return {
            ...tab,
            locationId: tab.history[nextIndex],
            historyIndex: nextIndex,
            selectedIds: [],
            lastSelectedId: null,
            columnSelectionPath: [],
            searchQuery: "",
          };
        }),
      }));
    },

    goForward: (windowId) => {
      set((s) => ({
        renaming: null,
        windowsById: updateActiveTabInWindows(s.windowsById, windowId, (tab) => {
          if (tab.historyIndex >= tab.history.length - 1) return tab;
          const nextIndex = tab.historyIndex + 1;
          return {
            ...tab,
            locationId: tab.history[nextIndex],
            historyIndex: nextIndex,
            selectedIds: [],
            lastSelectedId: null,
            columnSelectionPath: [],
            searchQuery: "",
          };
        }),
      }));
    },

    goToParent: (windowId) => {
      const state = get();
      const tab = state.getActiveTab(windowId);
      if (!tab) return;
      const curNode = state.nodes[tab.locationId];
      if (curNode?.parentId) {
        state.navigateTo(windowId, curNode.parentId);
      }
    },

    createTab: (windowId, locationId = null) => {
      const state = get();
      const currentTab = state.getActiveTab(windowId);
      const targetLoc = locationId || currentTab?.locationId || SYSTEM_IDS.PROJECTS;
      const newTab = createTabSession(targetLoc);

      set((s) => {
        const win = s.windowsById[windowId] || createWindowSession(targetLoc);
        return {
          windowsById: {
            ...s.windowsById,
            [windowId]: {
              ...win,
              tabs: [...win.tabs, newTab],
              activeTabId: newTab.id,
            },
          },
        };
      });
      return newTab.id;
    },

    closeTab: (windowId, tabId) => {
      const state = get();
      const win = state.windowsById[windowId];
      if (!win || win.tabs.length <= 1) return false;
      const idx = win.tabs.findIndex((t) => t.id === tabId);
      if (idx === -1) return false;
      const remaining = win.tabs.filter((t) => t.id !== tabId);
      const nextActive =
        win.activeTabId === tabId
          ? remaining[Math.min(idx, remaining.length - 1)]?.id
          : win.activeTabId;
      set({
        windowsById: {
          ...state.windowsById,
          [windowId]: {
            ...win,
            tabs: remaining,
            activeTabId: nextActive,
          },
        },
      });
      return true;
    },

    switchTab: (windowId, tabId) => {
      set((s) => {
        const win = s.windowsById[windowId];
        if (!win || !win.tabs.some((t) => t.id === tabId)) return s;
        return {
          windowsById: {
            ...s.windowsById,
            [windowId]: { ...win, activeTabId: tabId },
          },
        };
      });
    },

    // -------------------------------------------------------------------------
    // Selection & View Controls
    // -------------------------------------------------------------------------
    selectItem: (windowId, nodeId, { multi = false, range = false, orderedIds = [] } = {}) => {
      set((s) => ({
        windowsById: updateActiveTabInWindows(s.windowsById, windowId, (tab) => {
          if (!nodeId) {
            return { ...tab, selectedIds: [], lastSelectedId: null };
          }
          if (range && tab.lastSelectedId && orderedIds.length > 0) {
            const start = orderedIds.indexOf(tab.lastSelectedId);
            const end = orderedIds.indexOf(nodeId);
            if (start !== -1 && end !== -1) {
              const [lo, hi] = start < end ? [start, end] : [end, start];
              const slice = orderedIds.slice(lo, hi + 1);
              const nextSelected = multi
                ? Array.from(new Set([...tab.selectedIds, ...slice]))
                : slice;
              return { ...tab, selectedIds: nextSelected };
            }
          }
          if (multi) {
            const exists = tab.selectedIds.includes(nodeId);
            const nextSelected = exists
              ? tab.selectedIds.filter((id) => id !== nodeId)
              : [...tab.selectedIds, nodeId];
            return { ...tab, selectedIds: nextSelected, lastSelectedId: nodeId };
          }
          return { ...tab, selectedIds: [nodeId], lastSelectedId: nodeId };
        }),
      }));
    },

    selectAll: (windowId, orderedIds = []) => {
      set((s) => ({
        windowsById: updateActiveTabInWindows(s.windowsById, windowId, (tab) => ({
          ...tab,
          selectedIds: [...orderedIds],
          lastSelectedId: orderedIds[orderedIds.length - 1] || null,
        })),
      }));
    },

    clearSelection: (windowId) => {
      set((s) => ({
        windowsById: updateActiveTabInWindows(s.windowsById, windowId, (tab) => ({
          ...tab,
          selectedIds: [],
          lastSelectedId: null,
        })),
      }));
    },

    setColumnSelectionPath: (windowId, pathIds) => {
      set((s) => ({
        windowsById: updateActiveTabInWindows(s.windowsById, windowId, (tab) => ({
          ...tab,
          columnSelectionPath: [...pathIds],
        })),
      }));
    },

    setSearchQuery: (windowId, query) => {
      set((s) => ({
        windowsById: updateActiveTabInWindows(s.windowsById, windowId, (tab) => ({
          ...tab,
          searchQuery: query,
        })),
      }));
    },

    setSearchScope: (windowId, scope) => {
      set((s) => ({
        windowsById: updateActiveTabInWindows(s.windowsById, windowId, (tab) => ({
          ...tab,
          searchScope: scope,
        })),
      }));
    },

    setActiveFilter: (windowId, filterId) => {
      set((s) => ({
        windowsById: updateActiveTabInWindows(s.windowsById, windowId, (tab) => ({
          ...tab,
          activeFilter: filterId,
        })),
      }));
    },

    addRecentSearch: (query) => {
      const q = String(query || "").trim();
      if (q.length < 2) return;
      const next = [q, ...get().recentSearches.filter((item) => item !== q)].slice(0, 8);
      writeRecentSearches(next);
      set({ recentSearches: next });
    },

    clearRecentSearches: () => {
      writeRecentSearches([]);
      set({ recentSearches: [] });
    },

    setPreference: (key, value) => {
      const nextPrefs = {
        ...get().preferences,
        [key]: value,
      };
      saveFinderPreferences(nextPrefs);
      set({ preferences: nextPrefs });
    },

    toggleSidebarSection: (sectionId) => {
      const prefs = get().preferences;
      const nextPrefs = {
        ...prefs,
        sidebarCollapsedSections: {
          ...prefs.sidebarCollapsedSections,
          [sectionId]: !prefs.sidebarCollapsedSections?.[sectionId],
        },
      };
      saveFinderPreferences(nextPrefs);
      set({ preferences: nextPrefs });
    },

    // -------------------------------------------------------------------------
    // Core File & Folder Operations
    // -------------------------------------------------------------------------
    createNewFolder: async (windowId, rawName = "untitled folder", { enterRename = true } = {}) => {
      const state = get();
      const tab = state.getActiveTab(windowId);
      const targetParentId = state.nodes[tab?.locationId]?.type === "folder"
        ? tab.locationId
        : SYSTEM_IDS.DOCUMENTS;

      const res = createFolder(state, targetParentId, rawName);
      if (res.error) {
        set({ lastError: res.error });
        emitToast("Cannot Create Folder", res.error);
        return { error: res.error };
      }

      set((s) => ({
        nodes: res.state.nodes,
        renaming: enterRename ? { windowId, nodeId: res.node.id } : s.renaming,
        windowsById: updateActiveTabInWindows(s.windowsById, windowId, (t) => ({
          ...t,
          selectedIds: [res.node.id],
          lastSelectedId: res.node.id,
        })),
      }));
      await persistState(get());
      return { node: res.node };
    },

    createNewFile: async (windowId, { name, fileType = "txt", content = "", parentId = null } = {}) => {
      const state = get();
      const tab = state.getActiveTab(windowId);
      const targetParentId = parentId || (
        state.nodes[tab?.locationId]?.type === "folder" ? tab.locationId : SYSTEM_IDS.DOCUMENTS
      );

      const defaultName =
        name ||
        (fileType === "md"
          ? "untitled.md"
          : fileType === "json"
          ? "untitled.json"
          : "untitled.txt");

      const starterContent =
        content ||
        (fileType === "md"
          ? "# New Note\n\nStart writing Markdown..."
          : fileType === "json"
          ? "{\n  \"name\": \"untitled\",\n  \"created\": true\n}\n"
          : "");

      const res = createFile(state, targetParentId, {
        name: defaultName,
        fileType,
        content: starterContent,
      });

      if (res.error) {
        set({ lastError: res.error });
        emitToast("Cannot Create File", res.error);
        return { error: res.error };
      }

      set((s) => ({
        nodes: res.state.nodes,
        newFileModal: null,
        windowsById: updateActiveTabInWindows(s.windowsById, windowId, (t) => ({
          ...t,
          selectedIds: [res.node.id],
          lastSelectedId: res.node.id,
        })),
      }));
      await persistState(get());
      return { node: res.node };
    },

    startRename: (windowId, nodeId) => {
      const node = get().nodes[nodeId];
      if (!node) return;
      if (node.isReadOnly || node.isProtectedFolder || node.origin !== "visitor") {
        emitToast("Read-Only Item", `"${node.name}" is protected and cannot be renamed.`);
        return;
      }
      if (isInTrash(get().nodes, nodeId)) {
        emitToast("Item in Trash", "Restore this item from Trash before renaming.");
        return;
      }
      set({ renaming: { windowId, nodeId } });
    },

    cancelRename: () => set({ renaming: null }),

    commitRename: async (nodeId, newName) => {
      const state = get();
      const res = renameNode(state, nodeId, newName);
      if (res.error) {
        emitToast("Rename Failed", res.error);
        return { error: res.error };
      }
      set({
        nodes: res.state.nodes,
        renaming: null,
      });
      await persistState(get());
      return { node: res.node };
    },

    saveVisitorFileContent: async (nodeId, newContent) => {
      const state = get();
      const res = updateFileContent(state, nodeId, newContent);
      if (res.error) {
        emitToast("Save Failed", res.error);
        return { error: res.error };
      }
      set({ nodes: res.state.nodes });
      await persistState(get());
      return { node: res.node };
    },

    copySelection: (windowId, explicitIds = null) => {
      const state = get();
      const tab = state.getActiveTab(windowId);
      const ids = explicitIds?.length ? explicitIds : tab?.selectedIds || [];
      if (ids.length === 0) return;
      set({ clipboard: { mode: "copy", nodeIds: [...ids] } });
      emitToast("Copied", `${ids.length} item${ids.length > 1 ? "s" : ""} copied to Finder clipboard`);
    },

    cutSelection: (windowId, explicitIds = null) => {
      const state = get();
      const tab = state.getActiveTab(windowId);
      const ids = explicitIds?.length ? explicitIds : tab?.selectedIds || [];
      if (ids.length === 0) return;
      const blocked = ids.find((id) => {
        const n = state.nodes[id];
        return !n || n.isReadOnly || n.isProtectedFolder || n.origin !== "visitor";
      });
      if (blocked) {
        emitToast(
          "Cannot Cut Protected Item",
          `"${state.nodes[blocked]?.name || "Item"}" is portfolio-managed and cannot be moved.`
        );
        return;
      }
      set({ clipboard: { mode: "cut", nodeIds: [...ids] } });
      emitToast("Cut", `${ids.length} item${ids.length > 1 ? "s" : ""} ready to move`);
    },

    pasteIntoFolder: async (windowId, targetFolderId = null, conflictStrategy = "ask") => {
      const state = get();
      const clip = state.clipboard;
      if (!clip || clip.nodeIds.length === 0) return { error: "Finder clipboard is empty." };

      const tab = state.getActiveTab(windowId);
      const destId = targetFolderId || tab?.locationId || SYSTEM_IDS.DOCUMENTS;

      const res =
        clip.mode === "cut"
          ? moveNodesToFolder(state, clip.nodeIds, destId, { conflictStrategy })
          : copyNodesToFolder(state, clip.nodeIds, destId, { conflictStrategy });

      if (res.conflict) {
        set({ conflictDialog: { ...res.conflict, windowId } });
        return { conflict: res.conflict };
      }
      if (res.error) {
        emitToast("Paste Failed", res.error);
        return { error: res.error };
      }

      if (res.deletedBlobKeys?.length) {
        await activeStorageBackend.deleteBlobs(res.deletedBlobKeys);
      }

      const highlightIds = res.createdIds || res.movedIds || [];
      set((s) => ({
        nodes: res.state.nodes,
        trashMeta: res.state.trashMeta,
        conflictDialog: null,
        clipboard: clip.mode === "cut" ? null : s.clipboard,
        windowsById: updateActiveTabInWindows(s.windowsById, windowId, (t) => ({
          ...t,
          selectedIds: highlightIds,
          lastSelectedId: highlightIds[highlightIds.length - 1] || null,
        })),
      }));
      await persistState(get());
      return { ids: highlightIds };
    },

    moveItems: async (windowId, sourceIds, targetFolderId, conflictStrategy = "ask") => {
      const state = get();
      if (!sourceIds?.length) return { error: "No items to move." };

      if (targetFolderId === SYSTEM_IDS.TRASH) {
        return state.moveItemsToTrash(windowId, sourceIds);
      }

      const res = moveNodesToFolder(state, sourceIds, targetFolderId, { conflictStrategy });
      if (res.conflict) {
        set({ conflictDialog: { ...res.conflict, windowId } });
        return { conflict: res.conflict };
      }
      if (res.error) {
        emitToast("Move Failed", res.error);
        return { error: res.error };
      }
      if (res.deletedBlobKeys?.length) {
        await activeStorageBackend.deleteBlobs(res.deletedBlobKeys);
      }

      set((s) => ({
        nodes: res.state.nodes,
        trashMeta: res.state.trashMeta,
        conflictDialog: null,
        windowsById: updateActiveTabInWindows(s.windowsById, windowId, (t) => ({
          ...t,
          selectedIds: [],
          lastSelectedId: null,
        })),
      }));
      await persistState(get());
      return { movedIds: res.movedIds };
    },

    resolveConflict: async (strategy) => {
      const dialog = get().conflictDialog;
      if (!dialog) return;
      if (strategy === "cancel") {
        set({ conflictDialog: null });
        return;
      }

      const state = get();
      if (dialog.mode === "copy") {
        const res = copyNodesToFolder(state, dialog.sourceIds, dialog.targetFolderId, {
          conflictStrategy: strategy,
        });
        if (res.error) {
          emitToast("Copy Failed", res.error);
          set({ conflictDialog: null });
          return;
        }
        if (res.deletedBlobKeys?.length) await activeStorageBackend.deleteBlobs(res.deletedBlobKeys);
        set({ nodes: res.state.nodes, conflictDialog: null });
        await persistState(get());
      } else {
        const res = moveNodesToFolder(state, dialog.sourceIds, dialog.targetFolderId, {
          conflictStrategy: strategy,
        });
        if (res.error) {
          emitToast("Move Failed", res.error);
          set({ conflictDialog: null });
          return;
        }
        if (res.deletedBlobKeys?.length) await activeStorageBackend.deleteBlobs(res.deletedBlobKeys);
        set({
          nodes: res.state.nodes,
          trashMeta: res.state.trashMeta,
          conflictDialog: null,
          clipboard: state.clipboard?.mode === "cut" ? null : state.clipboard,
        });
        await persistState(get());
      }
    },

    duplicateSelection: async (windowId, explicitIds = null) => {
      const state = get();
      const tab = state.getActiveTab(windowId);
      const ids = explicitIds?.length ? explicitIds : tab?.selectedIds || [];
      if (ids.length === 0) return { error: "No items selected." };

      const res = duplicateNodes(state, ids);
      if (res.error) {
        emitToast("Duplicate Failed", res.error);
        return { error: res.error };
      }

      set((s) => ({
        nodes: res.state.nodes,
        windowsById: updateActiveTabInWindows(s.windowsById, windowId, (t) => ({
          ...t,
          selectedIds: res.createdIds,
          lastSelectedId: res.createdIds[res.createdIds.length - 1] || null,
        })),
      }));
      await persistState(get());
      return { createdIds: res.createdIds };
    },

    // -------------------------------------------------------------------------
    // Trash & Restore
    // -------------------------------------------------------------------------
    moveItemsToTrash: async (windowId, explicitIds = null) => {
      const state = get();
      const tab = state.getActiveTab(windowId);
      const ids = explicitIds?.length ? explicitIds : tab?.selectedIds || [];
      if (ids.length === 0) return { error: "No items selected." };

      const res = moveToTrash(state, ids);
      if (res.error) {
        emitToast("Cannot Move to Trash", res.error);
        return { error: res.error };
      }

      set((s) => ({
        nodes: res.state.nodes,
        trashMeta: res.state.trashMeta,
        windowsById: updateActiveTabInWindows(s.windowsById, windowId, (t) => ({
          ...t,
          selectedIds: [],
          lastSelectedId: null,
        })),
      }));
      await persistState(get());
      emitToast("Moved to Trash", `${res.trashedIds.length} item${res.trashedIds.length > 1 ? "s" : ""} moved to Trash`);
      return { trashedIds: res.trashedIds };
    },

    restoreItems: async (windowId, explicitIds = null) => {
      const state = get();
      const tab = state.getActiveTab(windowId);
      const ids = explicitIds?.length ? explicitIds : tab?.selectedIds || [];
      const res = restoreFromTrash(state, ids);
      if (res.error) {
        emitToast("Restore Failed", res.error);
        return { error: res.error };
      }
      set((s) => ({
        nodes: res.state.nodes,
        trashMeta: res.state.trashMeta,
        windowsById: updateActiveTabInWindows(s.windowsById, windowId, (t) => ({
          ...t,
          selectedIds: [],
          lastSelectedId: null,
        })),
      }));
      await persistState(get());
      emitToast(
        "Restored",
        res.usedFallback
          ? "Original folder no longer exists; restored to Documents."
          : `${res.restoredIds.length} item${res.restoredIds.length > 1 ? "s" : ""} restored.`
      );
      return res;
    },

    restoreAllTrash: async (windowId) => {
      const state = get();
      const visitorTrashIds = Object.values(state.nodes)
        .filter((n) => n.parentId === SYSTEM_IDS.TRASH && n.origin === "visitor")
        .map((n) => n.id);
      if (visitorTrashIds.length === 0) {
        emitToast("Trash", "No visitor items to restore.");
        return;
      }
      return state.restoreItems(windowId, visitorTrashIds);
    },

    requestPermanentDelete: (nodeIds) => {
      const state = get();
      const deletable = (nodeIds || []).filter(
        (id) => state.nodes[id]?.origin === "visitor" && isInTrash(state.nodes, id)
      );
      if (deletable.length === 0) {
        emitToast("Protected Item", "System portfolio archive items cannot be permanently deleted.");
        return;
      }
      const first = state.nodes[deletable[0]];
      set({
        confirmDialog: {
          title:
            deletable.length === 1
              ? `Are you sure you want to permanently delete "${first.name}"?`
              : `Are you sure you want to permanently delete ${deletable.length} items?`,
          message: "You can't undo this action.",
          confirmLabel: "Delete Immediately",
          danger: true,
          action: "delete-permanent",
          payload: deletable,
        },
      });
    },

    requestEmptyTrash: () => {
      const state = get();
      const count = Object.values(state.nodes).filter(
        (n) => n.parentId === SYSTEM_IDS.TRASH && n.origin === "visitor"
      ).length;
      if (count === 0) {
        emitToast("Trash", "No visitor-deleted items in Trash.");
        return;
      }
      set({
        confirmDialog: {
          title: "Are you sure you want to permanently erase the items in the Trash?",
          message: `${count} visitor item${count > 1 ? "s" : ""} will be permanently removed. Portfolio archive items remain protected.`,
          confirmLabel: "Empty Trash",
          danger: true,
          action: "empty-trash",
          payload: null,
        },
      });
    },

    requestClearVisitorStorage: () => {
      set({
        confirmDialog: {
          title: "Reset Visitor Virtual Filesystem?",
          message:
            "All files, folders, uploads, tags, and Trash items you created in this browser will be deleted. Portfolio documents will remain intact.",
          confirmLabel: "Reset Finder Workspace",
          danger: true,
          action: "clear-storage",
          payload: null,
        },
      });
    },

    confirmPendingDialog: async () => {
      const state = get();
      const dlg = state.confirmDialog;
      if (!dlg) return;

      if (dlg.action === "delete-permanent") {
        const res = permanentlyDeleteFromTrash(state, dlg.payload || []);
        if (res.error) {
          emitToast("Delete Failed", res.error);
          set({ confirmDialog: null });
          return;
        }
        if (res.deletedBlobKeys?.length) {
          await activeStorageBackend.deleteBlobs(res.deletedBlobKeys);
        }
        set({
          nodes: res.state.nodes,
          trashMeta: res.state.trashMeta,
          confirmDialog: null,
        });
        await persistState(get());
      } else if (dlg.action === "empty-trash") {
        const res = emptyTrash(state);
        if (res.deletedBlobKeys?.length) {
          await activeStorageBackend.deleteBlobs(res.deletedBlobKeys);
        }
        set({
          nodes: res.state.nodes,
          trashMeta: res.state.trashMeta,
          confirmDialog: null,
        });
        await persistState(get());
        emitToast("Trash Emptied", "Visitor Trash items permanently deleted.");
      } else if (dlg.action === "clear-storage") {
        await state.clearVisitorWorkspace();
        set({ confirmDialog: null });
      }
    },

    cancelConfirmDialog: () => set({ confirmDialog: null }),

    clearVisitorWorkspace: async () => {
      await activeStorageBackend.clearAll();
      for (const url of blobUrlCache.values()) {
        try {
          URL.revokeObjectURL(url);
        } catch {
          // ignore
        }
      }
      blobUrlCache.clear();
      const starters = buildInitialVisitorStarterNodes();
      const baseState = {
        version: 1,
        seededStarters: true,
        nodes: starters,
        trashMeta: {},
        favorites: [...DEFAULT_SIDEBAR_FAVORITES],
        customTags: [],
        recents: [],
        visitorOverlays: {},
      };
      const merged = mergeSystemAndVisitorState(baseState, get().lastCmsData);
      set({
        nodes: merged.nodes,
        trashMeta: {},
        favorites: [...DEFAULT_SIDEBAR_FAVORITES],
        customTags: [],
        recents: [],
        visitorOverlays: {},
        storageUsageBytes: 0,
        preferences: { ...DEFAULT_FINDER_PREFERENCES },
      });
      saveFinderPreferences(DEFAULT_FINDER_PREFERENCES);
      await persistState(get());
      emitToast("Finder Reset", "Visitor virtual filesystem restored to defaults.");
    },

    // -------------------------------------------------------------------------
    // Tags, Metadata, Favorites & Recents
    // -------------------------------------------------------------------------
    toggleTagOnNodes: async (nodeIds, tagId) => {
      const state = get();
      const first = state.nodes[nodeIds[0]];
      const hasTag = first?.tags?.includes(tagId);
      const next = applyNodeTags(state, nodeIds, [tagId], {
        mode: hasTag ? "remove" : "add",
      });
      set({ nodes: next.nodes, visitorOverlays: next.visitorOverlays });
      await persistState(get());
    },

    setTagsOnNodes: async (nodeIds, tags) => {
      const next = applyNodeTags(get(), nodeIds, tags, { mode: "set" });
      set({ nodes: next.nodes, visitorOverlays: next.visitorOverlays });
      await persistState(get());
    },

    addCustomTag: async (name, color) => {
      const res = createCustomTag(get(), name, color);
      if (res.error) {
        emitToast("Tag Error", res.error);
        return { error: res.error };
      }
      set({ customTags: res.state.customTags });
      await persistState(get());
      return { tag: res.tag };
    },

    setNodeComments: async (nodeId, comments) => {
      const next = updateNodeComments(get(), nodeId, comments);
      set({ nodes: next.nodes, visitorOverlays: next.visitorOverlays });
      await persistState(get());
    },

    setNodeHideExtension: async (nodeId, hideExtension) => {
      const next = updateNodeExtensionVisibility(get(), nodeId, hideExtension);
      set({ nodes: next.nodes });
      await persistState(get());
    },

    addFavorite: async (targetId) => {
      const state = get();
      if (!state.nodes[targetId] && !Object.values(VIRTUAL_LOCATIONS).includes(targetId)) return;
      if (state.favorites.includes(targetId)) return;
      const nextFavs = [...state.favorites, targetId];
      set({ favorites: nextFavs });
      await persistState(get());
    },

    removeFavorite: async (targetId) => {
      const nextFavs = get().favorites.filter((id) => id !== targetId);
      set({ favorites: nextFavs });
      await persistState(get());
    },

    reorderFavorites: async (fromIndex, toIndex) => {
      const favs = [...get().favorites];
      if (fromIndex < 0 || fromIndex >= favs.length || toIndex < 0 || toIndex >= favs.length) return;
      const [moved] = favs.splice(fromIndex, 1);
      favs.splice(toIndex, 0, moved);
      set({ favorites: favs });
      await persistState(get());
    },

    recordRecentOpen: async (nodeId) => {
      const node = get().nodes[nodeId];
      if (!node || node.type === "folder") return;
      if (isDescendant(get().nodes, SYSTEM_IDS.LOCKED, nodeId)) return;
      const next = [
        { nodeId, openedAt: new Date().toISOString() },
        ...get().recents.filter((r) => r.nodeId !== nodeId),
      ].slice(0, 30);
      set({ recents: next });
      await persistState(get());
    },

    // -------------------------------------------------------------------------
    // Quick Look, Get Info, Go to Folder, New File Modals
    // -------------------------------------------------------------------------
    openQuickLook: (windowId, nodeId, itemIds = []) => {
      if (!nodeId || !get().nodes[nodeId]) return;
      set({
        quickLook: {
          open: true,
          windowId,
          nodeId,
          itemIds: itemIds.length > 0 ? itemIds : [nodeId],
          zoom: 1,
        },
      });
    },

    closeQuickLook: () =>
      set({ quickLook: { open: false, windowId: null, nodeId: null, itemIds: [], zoom: 1 } }),

    stepQuickLook: (delta) => {
      const ql = get().quickLook;
      if (!ql.open || ql.itemIds.length === 0) return;
      const idx = ql.itemIds.indexOf(ql.nodeId);
      if (idx === -1) return;
      const nextIdx = (idx + delta + ql.itemIds.length) % ql.itemIds.length;
      set({ quickLook: { ...ql, nodeId: ql.itemIds[nextIdx], zoom: 1 } });
    },

    setQuickLookZoom: (zoom) => {
      const clamped = Math.max(0.5, Math.min(2.5, Number(zoom) || 1));
      set((s) => ({ quickLook: { ...s.quickLook, zoom: clamped } }));
    },

    openGetInfo: (nodeId) => {
      if (!nodeId || !get().nodes[nodeId]) return;
      const existing = get().infoPanels.find((p) => p.nodeId === nodeId);
      if (existing) return;
      set((s) => ({
        infoPanels: [...s.infoPanels.slice(-3), { id: createFinderId("info"), nodeId }],
      }));
    },

    closeGetInfo: (panelId) => {
      set((s) => ({
        infoPanels: s.infoPanels.filter((p) => p.id !== panelId),
      }));
    },

    openGoToFolder: (windowId) => set({ goToFolder: { open: true, windowId } }),
    closeGoToFolder: () => set({ goToFolder: { open: false, windowId: null } }),

    submitGoToFolder: (windowId, rawPath) => {
      const state = get();
      const tab = state.getActiveTab(windowId);
      const res = resolveVirtualPath(state, rawPath, tab?.locationId || SYSTEM_IDS.HOME);
      if (res.error) return { error: res.error };
      state.navigateTo(windowId, res.folderId);
      set({ goToFolder: { open: false, windowId: null } });
      return { folderId: res.folderId };
    },

    openNewFileModal: (windowId, parentId = null) => {
      const tab = get().getActiveTab(windowId);
      const targetId = parentId || tab?.locationId || SYSTEM_IDS.DOCUMENTS;
      const target = get().nodes[targetId];
      if (!target || !target.allowVisitorChildren || isInTrash(get().nodes, targetId)) {
        emitToast(
          "Protected Folder",
          `Create files inside Documents, Desktop, or Downloads.`
        );
        return;
      }
      set({ newFileModal: { open: true, windowId, parentId: targetId } });
    },
    closeNewFileModal: () => set({ newFileModal: null }),

    setDragState: (dragState) => set({ dragState }),

    // -------------------------------------------------------------------------
    // File Upload, Blob Resolution & ZIP/Single Download
    // -------------------------------------------------------------------------
    uploadFiles: async (windowId, files, targetFolderId = null) => {
      const state = get();
      const tab = state.getActiveTab(windowId);
      const destId = targetFolderId || tab?.locationId || SYSTEM_IDS.DOCUMENTS;
      const destNode = state.nodes[destId];

      if (!destNode || destNode.type !== "folder" || !destNode.allowVisitorChildren || isInTrash(state.nodes, destId)) {
        const err = `"${destNode?.name || "This folder"}" is read-only. Upload files into Documents, Desktop, or Downloads.`;
        emitToast("Upload Blocked", err);
        return { uploaded: [], errors: [err] };
      }

      const fileArray = Array.from(files || []);
      const uploaded = [];
      const errors = [];
      let workingState = {
        ...state,
        nodes: { ...state.nodes },
      };

      const currentUsage = await activeStorageBackend.getBlobUsageBytes();
      let projectedUsage = currentUsage;

      for (const f of fileArray) {
        const validation = validateUploadFile({ name: f.name, size: f.size, type: f.type });
        if (!validation.valid) {
          errors.push(validation.error);
          continue;
        }
        if (projectedUsage + f.size > MAX_TOTAL_VISITOR_BYTES) {
          errors.push(`Browser storage limit (60 MB) reached while uploading "${f.name}".`);
          continue;
        }

        const ext = validation.extension;
        const isText = ["txt", "md", "markdown", "json", "csv", "log"].includes(ext);

        try {
          if (ext === "svg") {
            const svgText = await f.text();
            const svgCheck = sanitizeSvgContent(svgText);
            if (!svgCheck.safe) {
              errors.push(svgCheck.error);
              continue;
            }
          }

          let textContent = "";
          let blobKey = null;

          if (isText) {
            textContent = await f.text();
            if (ext === "json" && textContent.trim()) {
              try {
                JSON.parse(textContent);
              } catch {
                // Allow invalid JSON upload as text, or warn softly
              }
            }
          } else {
            blobKey = createFinderId("blob");
            await activeStorageBackend.saveBlob(blobKey, f, f.type || "application/octet-stream");
            projectedUsage += f.size;
          }

          const created = createFile(workingState, destId, {
            name: validation.sanitized,
            content: textContent,
            blobKey,
            size: f.size,
            mimeType: f.type || undefined,
          });

          if (created.error) {
            if (blobKey) await activeStorageBackend.deleteBlobs([blobKey]);
            errors.push(created.error);
            continue;
          }
          workingState = created.state;
          uploaded.push(created.node);
        } catch (err) {
          if (isQuotaExceededError(err)) {
            errors.push(`Storage quota exceeded uploading "${f.name}".`);
          } else {
            errors.push(`Failed to upload "${f.name}": ${err?.message || "Unknown error"}`);
          }
        }
      }

      if (uploaded.length > 0) {
        const uploadedIds = uploaded.map((n) => n.id);
        set((s) => ({
          nodes: workingState.nodes,
          windowsById: updateActiveTabInWindows(s.windowsById, windowId, (t) => ({
            ...t,
            selectedIds: uploadedIds,
            lastSelectedId: uploadedIds[uploadedIds.length - 1],
          })),
        }));
        await persistState(get());
        emitToast(
          "Uploaded",
          `${uploaded.length} file${uploaded.length > 1 ? "s" : ""} added to ${destNode.name}`
        );
      }

      if (errors.length > 0) {
        emitToast("Upload Warning", errors[0], { force: true });
      }

      return { uploaded, errors };
    },

    resolveBlobUrl: async (blobKey) => {
      if (!blobKey) return null;
      if (blobUrlCache.has(blobKey)) return blobUrlCache.get(blobKey);
      const record = await activeStorageBackend.loadBlob(blobKey);
      if (!record?.data) return null;
      const blob =
        record.data instanceof Blob
          ? record.data
          : new Blob([record.data], { type: record.mimeType || "application/octet-stream" });
      if (typeof URL !== "undefined" && typeof URL.createObjectURL === "function") {
        const url = URL.createObjectURL(blob);
        blobUrlCache.set(blobKey, url);
        return url;
      }
      return null;
    },

    exportNodesPayload: async (nodeIds = []) => {
      const state = get();
      const validIds = nodeIds.filter((id) => Boolean(state.nodes[id]));
      if (validIds.length === 0) return null;

      const encoder = new TextEncoder();
      const collectEntries = async (id, prefix = "") => {
        const node = state.nodes[id];
        if (!node) return [];
        if (node.type === "folder") {
          const children = Object.values(state.nodes).filter((n) => n.parentId === id);
          const nextPrefix = prefix ? `${prefix}/${node.name}` : node.name;
          const out = [];
          for (const child of children) {
            out.push(...(await collectEntries(child.id, nextPrefix)));
          }
          return out;
        }
        const entryPath = prefix ? `${prefix}/${node.name}` : node.name;
        if (node.blobKey) {
          const rec = await activeStorageBackend.loadBlob(node.blobKey);
          if (rec?.data) {
            const buf = rec.data.arrayBuffer
              ? new Uint8Array(await rec.data.arrayBuffer())
              : rec.data instanceof Uint8Array
              ? rec.data
              : new Uint8Array(rec.data);
            return [{ path: entryPath, data: buf }];
          }
        }
        if (node.assetUrl && typeof fetch === "function") {
          try {
            const resp = await fetch(node.assetUrl);
            if (resp.ok) {
              const ab = await resp.arrayBuffer();
              return [{ path: entryPath, data: new Uint8Array(ab) }];
            }
          } catch {
            // Fall through to text representation
          }
        }
        const fallbackText =
          node.content ||
          (node.href ? `[InternetShortcut]\nURL=${node.href}\n` : `${node.name}\n`);
        return [{ path: entryPath, data: encoder.encode(fallbackText) }];
      };

      // Single file download directly
      if (validIds.length === 1 && state.nodes[validIds[0]].type === "file") {
        const node = state.nodes[validIds[0]];
        const entries = await collectEntries(node.id);
        const bytes = entries[0]?.data || encoder.encode(node.content || "");
        return {
          filename: node.name,
          mimeType: node.mimeType || "application/octet-stream",
          bytes,
          isZip: false,
        };
      }

      // Folder or multiple files -> ZIP archive
      const allEntries = [];
      for (const id of validIds) {
        allEntries.push(...(await collectEntries(id)));
      }
      const zipBytes = buildZipArchive(allEntries);
      const firstNode = state.nodes[validIds[0]];
      const zipName =
        validIds.length === 1 && firstNode?.type === "folder"
          ? `${firstNode.name}.zip`
          : "Finder-Archive.zip";

      return {
        filename: zipName,
        mimeType: "application/zip",
        bytes: zipBytes,
        isZip: true,
      };
    },
  };
});
