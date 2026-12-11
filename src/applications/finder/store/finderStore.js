import { create } from "zustand";
import { locations } from "../../../constants/index.js";
import {
  adminApi,
  fetchAuthStatus,
  fetchPreviewPortfolio,
  fetchPublicPortfolio,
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
  deleteVisitorNodeImmediately,
  duplicateNodes,
  emptyTrash,
  getFolderOperationMode,
  hasSiblingWithName,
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
  MAX_ADMIN_UPLOAD_FILE_BYTES,
  MAX_TOTAL_VISITOR_BYTES,
  MAX_UPLOAD_FILE_BYTES,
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

function mapCmsPermissionsToVfs(nodes, effectiveCmsIds = [], explicitCmsIds = []) {
  const effSet = new Set(effectiveCmsIds || []);
  const expSet = new Set(explicitCmsIds || []);
  const unlockedVfsIds = [];
  const explicitUnlockedVfsIds = [];
  for (const node of Object.values(nodes || {})) {
    if (node?.type === "folder" && node.cmsMeta?.cmsId) {
      if (effSet.has(node.cmsMeta.cmsId)) unlockedVfsIds.push(node.id);
      if (expSet.has(node.cmsMeta.cmsId)) explicitUnlockedVfsIds.push(node.id);
    }
  }
  return { unlockedVfsIds, explicitUnlockedVfsIds };
}

function isFolderUnlockedForAdmin(state, folderId) {
  return Boolean(
    state?.adminSession?.authenticated &&
      folderId &&
      Array.isArray(state.adminSession.unlockedVfsIds) &&
      state.adminSession.unlockedVfsIds.includes(folderId)
  );
}

let externalCmsSyncSink = null;
export function setFinderCmsSyncSink(fn) {
  externalCmsSyncSink = typeof fn === "function" ? fn : null;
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
    recentDropFolderId: null,
    uploadJobs: [],
    adminSession: {
      checked: false,
      loading: false,
      authenticated: false,
      user: null,
      explicitUnlockedCmsIds: [],
      effectiveUnlockedCmsIds: [],
      unlockedVfsIds: [],
      explicitUnlockedVfsIds: [],
    },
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
      const mappedPerms = mapCmsPermissionsToVfs(
        merged.nodes,
        state.adminSession.effectiveUnlockedCmsIds,
        state.adminSession.explicitUnlockedCmsIds
      );
      set({
        lastCmsData: cmsData || null,
        nodes: merged.nodes,
        adminSession: {
          ...state.adminSession,
          ...mappedPerms,
        },
      });
    },

    refreshAdminFinderSession: async () => {
      const state = get();
      if (state.adminSession.loading) return state.adminSession;
      set((s) => ({ adminSession: { ...s.adminSession, loading: true } }));
      try {
        const auth = await fetchAuthStatus();
        if (!auth?.authenticated) {
          const next = {
            checked: true,
            loading: false,
            authenticated: false,
            user: null,
            explicitUnlockedCmsIds: [],
            effectiveUnlockedCmsIds: [],
            unlockedVfsIds: [],
            explicitUnlockedVfsIds: [],
          };
          set({ adminSession: next });
          return next;
        }
        const perms = await adminApi.fetchFinderPermissions();
        const curNodes = get().nodes;
        const mappedPerms = mapCmsPermissionsToVfs(
          curNodes,
          perms.effectiveUnlockedIds || [],
          perms.explicitUnlockedIds || []
        );
        const next = {
          checked: true,
          loading: false,
          authenticated: true,
          user: auth.user || null,
          explicitUnlockedCmsIds: perms.explicitUnlockedIds || [],
          effectiveUnlockedCmsIds: perms.effectiveUnlockedIds || [],
          ...mappedPerms,
        };
        set({ adminSession: next });
        return next;
      } catch {
        const next = {
          checked: true,
          loading: false,
          authenticated: false,
          user: null,
          explicitUnlockedCmsIds: [],
          effectiveUnlockedCmsIds: [],
          unlockedVfsIds: [],
          explicitUnlockedVfsIds: [],
        };
        set({ adminSession: next });
        return next;
      }
    },

    refreshFinderFromServer: async ({ includeLocked = null } = {}) => {
      try {
        const cur = get();
        const shouldRefreshLocked = includeLocked ?? cur.lockedFolder.unlocked;
        const publicPayload = await fetchPublicPortfolio();
        let nextLockedDocs = cur.lockedFolder.unlocked ? cur.lockedFolder.documents : null;
        if (shouldRefreshLocked && cur.adminSession.authenticated) {
          try {
            const previewPayload = await fetchPreviewPortfolio();
            if (Array.isArray(previewPayload?.finder?.locations?.locked?.children)) {
              nextLockedDocs = previewPayload.finder.locations.locked.children;
            }
          } catch {
            // Keep existing locked docs if preview refresh fails
          }
        }
        set((s) => ({
          lockedFolder: shouldRefreshLocked
            ? { ...s.lockedFolder, documents: nextLockedDocs }
            : s.lockedFolder,
        }));
        get().syncCmsData(publicPayload);
        externalCmsSyncSink?.(publicPayload);
        if (get().adminSession.authenticated) {
          try {
            const perms = await adminApi.fetchFinderPermissions();
            const mappedPerms = mapCmsPermissionsToVfs(
              get().nodes,
              perms.effectiveUnlockedIds || [],
              perms.explicitUnlockedIds || []
            );
            set((s) => ({
              adminSession: {
                ...s.adminSession,
                explicitUnlockedCmsIds: perms.explicitUnlockedIds || [],
                effectiveUnlockedCmsIds: perms.effectiveUnlockedIds || [],
                ...mappedPerms,
              },
            }));
          } catch {
            // Ignore permission sync errors
          }
        }
      } catch {
        // Keep current state cleanly if offline
      }
    },

    unlockFolderAsAdmin: async (vfsFolderId, password = "") => {
      const state = get();
      const folderNode = state.nodes[vfsFolderId];
      const cmsId = folderNode?.cmsMeta?.cmsId;
      if (!cmsId) {
        return { ok: false, error: "This local folder does not require server unlock." };
      }
      if (!state.adminSession.authenticated) {
        const refreshed = await get().refreshAdminFinderSession();
        if (!refreshed.authenticated) {
          emitToast("Admin Authentication Required", "Sign in via /admin first to unlock persistent folders.", { force: true });
          return { ok: false, error: "Admin authentication required." };
        }
      }

      try {
        const res = await adminApi.adminUnlockFinderFolder(cmsId, password || undefined);
        const curNodes = get().nodes;
        const perms = res.permissions || { explicitUnlockedIds: [], effectiveUnlockedIds: [] };
        const mappedPerms = mapCmsPermissionsToVfs(
          curNodes,
          perms.effectiveUnlockedIds,
          perms.explicitUnlockedIds
        );

        let nextLockedState = get().lockedFolder;
        let nextUnlockedDocs = nextLockedState.unlocked ? nextLockedState.documents : null;
        if (res.lockedFolder?.ok) {
          nextUnlockedDocs = res.lockedFolder.documents || [];
          nextLockedState = {
            unlocked: true,
            unlocking: false,
            error: null,
            unlockToken: res.lockedFolder.unlockToken || null,
            expiresAt: res.lockedFolder.expiresAt || null,
            documents: nextUnlockedDocs,
          };
        }

        const merged = mergeSystemAndVisitorState(
          {
            version: get().version,
            nodes: get().nodes,
            trashMeta: get().trashMeta,
            favorites: get().favorites,
            customTags: get().customTags,
            recents: get().recents,
            visitorOverlays: get().visitorOverlays,
          },
          get().lastCmsData,
          { unlockedLockedDocs: nextUnlockedDocs }
        );
        const finalMapped = mapCmsPermissionsToVfs(
          merged.nodes,
          perms.effectiveUnlockedIds,
          perms.explicitUnlockedIds
        );

        set((s) => ({
          nodes: merged.nodes,
          lockedFolder: nextLockedState,
          adminSession: {
            ...s.adminSession,
            explicitUnlockedCmsIds: perms.explicitUnlockedIds,
            effectiveUnlockedCmsIds: perms.effectiveUnlockedIds,
            ...(finalMapped.unlockedVfsIds.length ? finalMapped : mappedPerms),
          },
        }));

        emitToast(
          "Admin Mode · Folder Unlocked",
          `"${folderNode.name}" is now editable. Changes save to production.`
        );
        return { ok: true };
      } catch (err) {
        const msg = err?.message || "Could not unlock folder as Admin.";
        emitToast("Unlock Failed", msg, { force: true });
        return { ok: false, error: msg };
      }
    },

    lockFolderAsAdmin: async (vfsFolderId) => {
      const state = get();
      const folderNode = state.nodes[vfsFolderId];
      const cmsId = folderNode?.cmsMeta?.cmsId;
      if (!cmsId || !state.adminSession.authenticated) return { ok: false };
      try {
        const res = await adminApi.adminLockFinderFolder(cmsId);
        const perms = res.permissions || { explicitUnlockedIds: [], effectiveUnlockedIds: [] };
        const mappedPerms = mapCmsPermissionsToVfs(
          get().nodes,
          perms.effectiveUnlockedIds,
          perms.explicitUnlockedIds
        );
        set((s) => ({
          adminSession: {
            ...s.adminSession,
            explicitUnlockedCmsIds: perms.explicitUnlockedIds,
            effectiveUnlockedCmsIds: perms.effectiveUnlockedIds,
            ...mappedPerms,
          },
        }));
        if (folderNode?.isLocked && get().lockedFolder.unlocked) {
          await get().lockLockedFolder();
        }
        emitToast("Folder Locked", `"${folderNode.name}" is now locked.`);
        return { ok: true };
      } catch (err) {
        emitToast("Lock Failed", err?.message || "Could not lock folder.");
        return { ok: false };
      }
    },

    flashDropTarget: (folderId) => {
      if (!folderId) return;
      set({ recentDropFolderId: folderId });
      if (typeof setTimeout !== "undefined") {
        setTimeout(() => {
          if (get().recentDropFolderId === folderId) {
            set({ recentDropFolderId: null });
          }
        }, 700);
      }
    },

    dismissUploadJob: (jobId) => {
      set((s) => ({ uploadJobs: s.uploadJobs.filter((j) => j.id !== jobId) }));
    },

    clearCompletedUploads: () => {
      set((s) => ({ uploadJobs: s.uploadJobs.filter((j) => j.status === "uploading" || j.status === "error") }));
    },

    retryUploadJob: async (windowId, jobId) => {
      const job = get().uploadJobs.find((j) => j.id === jobId);
      if (!job || !job.fileRef) return;
      get().dismissUploadJob(jobId);
      await get().uploadFiles(windowId, [job.fileRef], job.targetFolderId, {
        conflictStrategy: job.conflictMode || "ask",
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
      if (get().adminSession?.authenticated && merged.nodes[SYSTEM_IDS.LOCKED]?.cmsMeta?.cmsId) {
        try {
          const adminRes = await adminApi.adminUnlockFinderFolder(
            merged.nodes[SYSTEM_IDS.LOCKED].cmsMeta.cmsId,
            pw
          );
          const perms = adminRes.permissions || { explicitUnlockedIds: [], effectiveUnlockedIds: [] };
          const mappedPerms = mapCmsPermissionsToVfs(
            get().nodes,
            perms.effectiveUnlockedIds,
            perms.explicitUnlockedIds
          );
          set((s) => ({
            adminSession: {
              ...s.adminSession,
              explicitUnlockedCmsIds: perms.explicitUnlockedIds,
              effectiveUnlockedCmsIds: perms.effectiveUnlockedIds,
              ...mappedPerms,
            },
          }));
        } catch {
          // Keep session read-unlocked even if admin elevation call fails
        }
      }
      emitToast(
        "Unlocked",
        get().adminSession?.unlockedVfsIds?.includes(SYSTEM_IDS.LOCKED)
          ? "Locked Folder is unlocked in Admin Editable Mode."
          : "Locked Folder is now unlocked for this session."
      );
      return { ok: true, documents: docs };
    },

    lockLockedFolder: async () => {
      const wasAdminLocked = isFolderUnlockedForAdmin(get(), SYSTEM_IDS.LOCKED);
      const lockedCmsId = get().nodes[SYSTEM_IDS.LOCKED]?.cmsMeta?.cmsId;
      try {
        await lockFinderLockedFolder();
        if (wasAdminLocked && lockedCmsId) {
          const res = await adminApi.adminLockFinderFolder(lockedCmsId);
          const perms = res.permissions || { explicitUnlockedIds: [], effectiveUnlockedIds: [] };
          const mappedPerms = mapCmsPermissionsToVfs(
            get().nodes,
            perms.effectiveUnlockedIds,
            perms.explicitUnlockedIds
          );
          set((s) => ({
            adminSession: {
              ...s.adminSession,
              explicitUnlockedCmsIds: perms.explicitUnlockedIds,
              effectiveUnlockedCmsIds: perms.effectiveUnlockedIds,
              ...mappedPerms,
            },
          }));
        }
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

      if (isFolderUnlockedForAdmin(state, targetParentId) && state.nodes[targetParentId]?.cmsMeta?.cmsId) {
        try {
          const created = await adminApi.workspaceCreateFolder({
            name: rawName,
            parentId: state.nodes[targetParentId].cmsMeta.cmsId,
          });
          await get().refreshFinderFromServer();
          const newVfsNode = Object.values(get().nodes).find(
            (n) => n.type === "folder" && n.cmsMeta?.cmsId === created.folder?.id
          );
          if (newVfsNode) {
            set((s) => ({
              renaming: enterRename ? { windowId, nodeId: newVfsNode.id } : s.renaming,
              windowsById: updateActiveTabInWindows(s.windowsById, windowId, (t) => ({
                ...t,
                selectedIds: [newVfsNode.id],
                lastSelectedId: newVfsNode.id,
              })),
            }));
          }
          emitToast("Folder Created", `Saved "${created.folder?.name || rawName}" in production.`);
          return { node: newVfsNode || null, persisted: true };
        } catch (err) {
          const msg = err?.message || "Could not create persistent folder.";
          emitToast("Cannot Create Folder", msg, { force: true });
          return { error: msg };
        }
      }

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

      if (isFolderUnlockedForAdmin(state, targetParentId) && state.nodes[targetParentId]?.cmsMeta?.cmsId) {
        const mimeType =
          fileType === "md" ? "text/markdown" : fileType === "json" ? "application/json" : "text/plain";
        const fileObj = new File([starterContent], defaultName, { type: mimeType });
        set({ newFileModal: null });
        const uploadRes = await get().uploadFiles(windowId, [fileObj], targetParentId, {
          conflictStrategy: "keepBoth",
        });
        return { node: uploadRes.uploaded?.[0] || null, error: uploadRes.errors?.[0] };
      }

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
      const state = get();
      const node = state.nodes[nodeId];
      if (!node) return;
      const isCmsEditable =
        node.origin === "cms" &&
        Boolean(node.cmsMeta?.cmsId) &&
        (node.type === "file"
          ? isFolderUnlockedForAdmin(state, node.parentId)
          : isFolderUnlockedForAdmin(state, node.parentId) || isFolderUnlockedForAdmin(state, node.id));
      if (!isCmsEditable && (node.isReadOnly || node.isProtectedFolder || node.origin !== "visitor")) {
        emitToast("Read-Only Item", `"${node.name}" is protected and cannot be renamed.`);
        return;
      }
      if (isInTrash(state.nodes, nodeId)) {
        emitToast("Item in Trash", "Restore this item from Trash before renaming.");
        return;
      }
      set({ renaming: { windowId, nodeId } });
    },

    cancelRename: () => set({ renaming: null }),

    commitRename: async (nodeId, newName) => {
      const state = get();
      const node = state.nodes[nodeId];
      if (
        node?.origin === "cms" &&
        node.cmsMeta?.cmsId &&
        (node.type === "file"
          ? isFolderUnlockedForAdmin(state, node.parentId)
          : isFolderUnlockedForAdmin(state, node.parentId) || isFolderUnlockedForAdmin(state, node.id))
      ) {
        try {
          await adminApi.workspaceRenameItem({
            itemId: node.cmsMeta.cmsId,
            name: newName,
          });
          set({ renaming: null });
          await get().refreshFinderFromServer();
          emitToast("Renamed", `"${node.name}" renamed in production.`);
          return { node: get().nodes[nodeId] || null, persisted: true };
        } catch (err) {
          const msg = err?.message || "Rename failed.";
          emitToast("Rename Failed", msg, { force: true });
          return { error: msg };
        }
      }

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

      const sourceNodes = sourceIds.map((id) => state.nodes[id]).filter(Boolean);
      const hasVisitor = sourceNodes.some((n) => n.origin === "visitor");
      const hasCms = sourceNodes.some((n) => n.origin === "cms");

      if (hasVisitor && hasCms) {
        const msg = "Cannot move portfolio-managed items and local browser items together.";
        emitToast("Move Blocked", msg, { force: true });
        return { error: msg };
      }

      // Admin Persistent Move (CMS items into an Admin-unlocked destination folder)
      if (hasCms && !hasVisitor) {
        if (
          !state.adminSession.authenticated ||
          !isFolderUnlockedForAdmin(state, targetFolderId) ||
          !state.nodes[targetFolderId]?.cmsMeta?.cmsId
        ) {
          const msg = "Portfolio items are read-only here. Unlock source & destination folders as Admin to move persistent files, or copy them locally.";
          emitToast("Protected Portfolio Item", msg);
          return { error: msg };
        }
        const cmsIds = sourceNodes.map((n) => n.cmsMeta?.cmsId).filter(Boolean);
        try {
          const res = await adminApi.workspaceMoveItems({
            itemIds: cmsIds,
            targetFolderId: state.nodes[targetFolderId].cmsMeta.cmsId,
            conflictMode: conflictStrategy === "replace" || conflictStrategy === "keepBoth" ? conflictStrategy : "ask",
          });
          await get().refreshFinderFromServer();
          get().flashDropTarget(targetFolderId);
          set((s) => ({
            conflictDialog: null,
            windowsById: updateActiveTabInWindows(s.windowsById, windowId, (t) => ({
              ...t,
              selectedIds: [],
              lastSelectedId: null,
            })),
          }));
          emitToast("Moved", `Moved ${cmsIds.length} item${cmsIds.length > 1 ? "s" : ""} in production.`);
          return { movedIds: res.movedItems?.map((m) => m.item?.id) || [] };
        } catch (err) {
          if (err?.code === "DUPLICATE_FILENAME" || err?.statusCode === 409) {
            set({
              conflictDialog: {
                windowId,
                mode: "move",
                isAdminPersistent: true,
                targetFolderId,
                sourceIds,
                conflictingItems: [{ sourceId: sourceIds[0], name: err.existingName || sourceNodes[0]?.name }],
              },
            });
            return { conflict: { mode: "move", targetFolderId, sourceIds } };
          }
          const msg = err?.message || "Could not move persistent items.";
          emitToast("Move Failed", msg, { force: true });
          return { error: msg };
        }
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
      get().flashDropTarget(targetFolderId);
      await persistState(get());
      emitToast(
        "Moved",
        `Moved ${res.movedIds.length} item${res.movedIds.length > 1 ? "s" : ""} to ${state.nodes[targetFolderId]?.name || "folder"}`
      );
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
      if (dialog.mode === "upload") {
        set({ conflictDialog: null });
        if (strategy === "skip") return;
        const filesToRetry = (dialog.pendingUploads || []).map((p) => p.file).filter(Boolean);
        if (filesToRetry.length > 0) {
          await state.uploadFiles(dialog.windowId, filesToRetry, dialog.targetFolderId, {
            conflictStrategy: strategy === "replace" ? "replace" : "keepBoth",
          });
        }
        return;
      }

      if (dialog.mode === "move" && dialog.isAdminPersistent) {
        set({ conflictDialog: null });
        if (strategy === "skip") return;
        await state.moveItems(
          dialog.windowId,
          dialog.sourceIds,
          dialog.targetFolderId,
          strategy === "replace" ? "replace" : "keepBoth"
        );
        return;
      }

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

      // If all selected items belong to CMS inside Admin-unlocked folders, confirm production delete
      const nodesList = ids.map((id) => state.nodes[id]).filter(Boolean);
      const allUnlockedAdminCms =
        nodesList.length > 0 &&
        nodesList.every((n) => n.origin === "cms" && Boolean(n.cmsMeta?.cmsId) && isFolderUnlockedForAdmin(state, n.parentId));

      if (allUnlockedAdminCms) {
        const cmsIds = nodesList.map((n) => n.cmsMeta.cmsId);
        set({
          confirmDialog: {
            title:
              nodesList.length === 1
                ? `Delete "${nodesList[0].name}" from production?`
                : `Delete ${nodesList.length} portfolio items from production?`,
            message:
              "These items are saved on the server. Deleting removes them and their stored media from production.",
            confirmLabel: "Delete from Production",
            danger: true,
            action: "delete-admin-items",
            payload: { windowId, cmsIds },
          },
        });
        return { pendingConfirmation: true };
      }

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
      } else if (dlg.action === "delete-admin-items") {
        const cmsIds = dlg.payload?.cmsIds || [];
        try {
          await adminApi.workspaceDeleteItems(cmsIds);
          set({ confirmDialog: null });
          await get().refreshFinderFromServer();
          emitToast("Deleted", `${cmsIds.length} item${cmsIds.length > 1 ? "s" : ""} deleted from production.`);
        } catch (err) {
          set({ confirmDialog: null });
          emitToast("Delete Failed", err?.message || "Could not delete production items.", { force: true });
        }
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
      const state = get();
      const tab = state.getActiveTab(windowId);
      const targetId = parentId || tab?.locationId || SYSTEM_IDS.DOCUMENTS;
      const mode = getFolderOperationMode(state.nodes, targetId, {
        isAdminAuthenticated: state.adminSession.authenticated,
        unlockedFolderIds: state.adminSession.unlockedVfsIds,
      });
      if (mode === "system-locked") {
        emitToast("Invalid Location", "Open a folder before creating a file here.");
        return;
      }
      set({ newFileModal: { open: true, windowId, parentId: targetId } });
    },
    closeNewFileModal: () => set({ newFileModal: null }),

    setDragState: (dragState) => set({ dragState }),

    // -------------------------------------------------------------------------
    // File Upload (Dual-Mode: Visitor IndexedDB Sandbox vs Admin Persistent Storage)
    // -------------------------------------------------------------------------
    uploadFiles: async (windowId, files, targetFolderId = null, options = {}) => {
      const state = get();
      const tab = state.getActiveTab(windowId);
      const destId = targetFolderId || tab?.locationId || SYSTEM_IDS.DOCUMENTS;
      const destNode = state.nodes[destId];
      const conflictStrategy = options?.conflictStrategy || "ask"; // 'ask' | 'replace' | 'keepBoth' | 'skip'

      const opMode = getFolderOperationMode(state.nodes, destId, {
        isAdminAuthenticated: state.adminSession.authenticated,
        unlockedFolderIds: state.adminSession.unlockedVfsIds,
      });

      if (!destNode || destNode.type !== "folder" || opMode === "system-locked") {
        const err = `Cannot drop files into "${destNode?.name || "this location"}". Drop into a portfolio or personal folder.`;
        emitToast("Drop Not Allowed", err);
        return { uploaded: [], errors: [err] };
      }

      const fileArray = Array.from(files || []);
      if (fileArray.length === 0) return { uploaded: [], errors: [] };

      const uploaded = [];
      const errors = [];

      // -----------------------------------------------------------------------
      // PATH A: ADMIN PERSISTENT MODE (Authenticated + Server-Unlocked Folder)
      // -----------------------------------------------------------------------
      if (opMode === "admin-unlocked" && destNode.cmsMeta?.cmsId) {
        const cmsFolderId = destNode.cmsMeta.cmsId;
        const conflictingFiles = [];

        for (const f of fileArray) {
          const validation = validateUploadFile(
            { name: f.name, size: f.size, type: f.type },
            { maxBytes: MAX_ADMIN_UPLOAD_FILE_BYTES }
          );
          if (!validation.valid) {
            errors.push(validation.error);
            continue;
          }

          if (validation.extension === "svg" && typeof f.text === "function") {
            const svgText = await f.text();
            const svgCheck = sanitizeSvgContent(svgText);
            if (!svgCheck.safe) {
              errors.push(svgCheck.error);
              continue;
            }
          }

          const jobId = createFinderId("up");
          set((s) => ({
            uploadJobs: [
              ...s.uploadJobs.slice(-7),
              {
                id: jobId,
                fileName: validation.sanitized,
                fileSize: f.size,
                targetFolderId: destId,
                targetFolderName: destNode.name,
                mode: "admin",
                progress: 5,
                status: "uploading",
                error: null,
                conflictMode: conflictStrategy,
                fileRef: f,
              },
            ],
          }));

          try {
            const formData = new FormData();
            formData.append("file", f);
            formData.append("folderId", cmsFolderId);
            formData.append("name", validation.sanitized);
            formData.append("publishNow", "true");
            formData.append(
              "conflictMode",
              conflictStrategy === "replace" || conflictStrategy === "keepBoth" ? conflictStrategy : "ask"
            );

            const res = await adminApi.workspaceUploadFile(formData, (pct) => {
              set((s) => ({
                uploadJobs: s.uploadJobs.map((j) => (j.id === jobId ? { ...j, progress: pct } : j)),
              }));
            });

            uploaded.push(res.document);
            set((s) => ({
              uploadJobs: s.uploadJobs.map((j) =>
                j.id === jobId ? { ...j, progress: 100, status: "done", fileRef: null } : j
              ),
            }));
          } catch (err) {
            if (err?.code === "DUPLICATE_FILENAME" || err?.statusCode === 409) {
              set((s) => ({ uploadJobs: s.uploadJobs.filter((j) => j.id !== jobId) }));
              conflictingFiles.push({
                file: f,
                existingId: err.existingId,
                existingName: err.existingName || validation.sanitized,
                existingIsSystem: false,
              });
            } else {
              const msg = err?.message || `Failed to upload "${f.name}"`;
              errors.push(msg);
              set((s) => ({
                uploadJobs: s.uploadJobs.map((j) =>
                  j.id === jobId ? { ...j, status: "error", error: msg } : j
                ),
              }));
            }
          }
        }

        if (uploaded.length > 0) {
          await get().refreshFinderFromServer({ includeLocked: destNode.isLocked || get().lockedFolder.unlocked });
          get().flashDropTarget(destId);
          emitToast(
            "File uploaded successfully",
            `${uploaded.length} file${uploaded.length > 1 ? "s" : ""} saved permanently to ${destNode.name}`
          );
        }

        if (conflictingFiles.length > 0) {
          set({
            conflictDialog: {
              windowId,
              mode: "upload",
              isAdminPersistent: true,
              targetFolderId: destId,
              pendingUploads: conflictingFiles,
              conflictingItems: conflictingFiles.map((c) => ({ name: c.existingName })),
            },
          });
        }

        if (errors.length > 0) {
          emitToast("Upload Error", errors[0], { force: true });
        }
        return { uploaded, errors, mode: "admin" };
      }

      // -----------------------------------------------------------------------
      // PATH B: VISITOR SANDBOX MODE (Client-side IndexedDB Only — Zero Server Calls)
      // -----------------------------------------------------------------------
      let workingState = {
        ...state,
        nodes: { ...state.nodes },
        trashMeta: { ...state.trashMeta },
      };

      const currentUsage = await activeStorageBackend.getBlobUsageBytes();
      let projectedUsage = currentUsage;
      const conflictingVisitorFiles = [];
      const deletedBlobKeys = [];

      for (const f of fileArray) {
        const validation = validateUploadFile(
          { name: f.name, size: f.size, type: f.type },
          { maxBytes: MAX_UPLOAD_FILE_BYTES }
        );
        if (!validation.valid) {
          errors.push(validation.error);
          continue;
        }
        if (projectedUsage + f.size > MAX_TOTAL_VISITOR_BYTES) {
          errors.push(`Browser storage limit (60 MB) reached while adding "${f.name}".`);
          continue;
        }

        const existing = hasSiblingWithName(workingState.nodes, destId, validation.sanitized);
        if (existing) {
          if (conflictStrategy === "skip") {
            continue;
          }
          if (conflictStrategy === "ask") {
            conflictingVisitorFiles.push({
              file: f,
              existingId: existing.id,
              existingName: existing.name,
              existingIsSystem: existing.origin !== "visitor",
            });
            continue;
          }
          if (conflictStrategy === "replace") {
            if (existing.origin !== "visitor") {
              errors.push(`"${existing.name}" is a portfolio file; choose Keep Both to add yours alongside it.`);
              continue;
            }
            const removed = deleteVisitorNodeImmediately(workingState, existing.id);
            workingState = removed.state;
            deletedBlobKeys.push(...removed.deletedBlobKeys);
          }
        }

        const ext = validation.extension;
        const isText = ["txt", "md", "markdown", "json", "csv", "log"].includes(ext);

        try {
          if (ext === "svg" && typeof f.text === "function") {
            const svgText = await f.text();
            const svgCheck = sanitizeSvgContent(svgText);
            if (!svgCheck.safe) {
              errors.push(svgCheck.error);
              continue;
            }
          }

          let textContent = "";
          let blobKey = null;

          if (isText && typeof f.text === "function") {
            textContent = await f.text();
            if (ext === "json" && textContent.trim()) {
              try {
                JSON.parse(textContent);
              } catch {
                // Allow invalid JSON upload as text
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
            errors.push(`Storage quota exceeded adding "${f.name}".`);
          } else {
            errors.push(`Failed to add "${f.name}": ${err?.message || "Unknown error"}`);
          }
        }
      }

      if (deletedBlobKeys.length > 0) {
        await activeStorageBackend.deleteBlobs(deletedBlobKeys);
      }

      if (uploaded.length > 0) {
        const uploadedIds = uploaded.map((n) => n.id);
        set((s) => ({
          nodes: workingState.nodes,
          trashMeta: workingState.trashMeta,
          windowsById: updateActiveTabInWindows(s.windowsById, windowId, (t) => ({
            ...t,
            selectedIds: uploadedIds,
            lastSelectedId: uploadedIds[uploadedIds.length - 1],
          })),
        }));
        get().flashDropTarget(destId);
        await persistState(get());
        emitToast(
          "Added to Finder",
          `${uploaded.length} file${uploaded.length > 1 ? "s" : ""} dropped into ${destNode.name}`
        );
      }

      if (conflictingVisitorFiles.length > 0) {
        set({
          conflictDialog: {
            windowId,
            mode: "upload",
            isAdminPersistent: false,
            targetFolderId: destId,
            pendingUploads: conflictingVisitorFiles,
            conflictingItems: conflictingVisitorFiles.map((c) => ({ name: c.existingName })),
          },
        });
      }

      if (errors.length > 0) {
        emitToast("Upload Warning", errors[0], { force: true });
      }

      return { uploaded, errors, mode: "visitor" };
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
