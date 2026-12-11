import { DEFAULT_FINDER_PREFERENCES, DEFAULT_SIDEBAR_FAVORITES, SYSTEM_IDS } from "../types/finderTypes.js";

const DB_NAME = "sd_os_finder_vfs_db";
const DB_VERSION = 1;
const PREFS_LS_KEY = "sd_os_finder_prefs_v1";
const VFS_STATE_KEY = "visitor_vfs_state_v1";

function openFinderDb() {
  return new Promise((resolve, reject) => {
    if (typeof window === "undefined" || !window.indexedDB) {
      reject(new Error("IndexedDB is unavailable in this browser environment."));
      return;
    }
    const req = window.indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains("vfs_state")) {
        db.createObjectStore("vfs_state", { keyPath: "key" });
      }
      if (!db.objectStoreNames.contains("file_blobs")) {
        db.createObjectStore("file_blobs", { keyPath: "key" });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error("Failed to open Finder IndexedDB."));
  });
}

function idbGet(db, storeName, key) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, "readonly");
    const req = tx.objectStore(storeName).get(key);
    req.onsuccess = () => resolve(req.result ?? null);
    req.onerror = () => reject(req.error);
  });
}

function idbPut(db, storeName, value) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, "readwrite");
    tx.objectStore(storeName).put(value);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

function idbDelete(db, storeName, key) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, "readwrite");
    tx.objectStore(storeName).delete(key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

function idbClear(db, storeName) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, "readwrite");
    tx.objectStore(storeName).clear();
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

function idbGetAll(db, storeName) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, "readonly");
    const req = tx.objectStore(storeName).getAll();
    req.onsuccess = () => resolve(req.result || []);
    req.onerror = () => reject(req.error);
  });
}

export function loadFinderPreferences() {
  if (typeof window === "undefined" || !window.localStorage) {
    return { ...DEFAULT_FINDER_PREFERENCES };
  }
  try {
    const raw = window.localStorage.getItem(PREFS_LS_KEY);
    if (!raw) return { ...DEFAULT_FINDER_PREFERENCES };
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_FINDER_PREFERENCES,
      ...parsed,
      sidebarCollapsedSections: {
        ...DEFAULT_FINDER_PREFERENCES.sidebarCollapsedSections,
        ...(parsed?.sidebarCollapsedSections || {}),
      },
    };
  } catch {
    return { ...DEFAULT_FINDER_PREFERENCES };
  }
}

export function saveFinderPreferences(prefs) {
  if (typeof window === "undefined" || !window.localStorage) return;
  try {
    window.localStorage.setItem(PREFS_LS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore localStorage quota / private browsing errors
  }
}

export function validateAndMigratePersistedState(raw) {
  if (!raw || typeof raw !== "object") return null;

  const version = Number(raw.version || 1);
  const visitorNodes = {};
  if (raw.nodes && typeof raw.nodes === "object") {
    for (const [id, node] of Object.entries(raw.nodes)) {
      if (!node || typeof node !== "object") continue;
      if (node.origin !== "visitor") continue;
      if (typeof node.name !== "string" || !node.name.trim()) continue;
      visitorNodes[id] = {
        ...node,
        id,
        tags: Array.isArray(node.tags) ? node.tags : [],
        isReadOnly: false,
        isProtectedFolder: false,
        origin: "visitor",
      };
    }
  }

  const rawFavs = Array.isArray(raw.favorites) ? raw.favorites : [...DEFAULT_SIDEBAR_FAVORITES];
  const migratedFavs =
    version < 2 && !rawFavs.includes(SYSTEM_IDS.LOCKED)
      ? [...rawFavs, SYSTEM_IDS.LOCKED]
      : rawFavs;

  return {
    version: Math.max(2, version),
    seededStarters: Boolean(raw.seededStarters),
    nodes: visitorNodes,
    trashMeta: raw.trashMeta && typeof raw.trashMeta === "object" ? raw.trashMeta : {},
    favorites: migratedFavs,
    customTags: Array.isArray(raw.customTags) ? raw.customTags : [],
    recents: Array.isArray(raw.recents) ? raw.recents.slice(0, 40) : [],
    visitorOverlays: raw.visitorOverlays && typeof raw.visitorOverlays === "object" ? raw.visitorOverlays : {},
  };
}

export function extractVisitorSnapshot(state) {
  const visitorNodes = {};
  for (const [id, node] of Object.entries(state.nodes || {})) {
    if (node && node.origin === "visitor") {
      visitorNodes[id] = node;
    }
  }
  return {
    key: VFS_STATE_KEY,
    version: Math.max(2, state.version || 2),
    seededStarters: true,
    nodes: visitorNodes,
    trashMeta: state.trashMeta || {},
    favorites: state.favorites || [...DEFAULT_SIDEBAR_FAVORITES],
    customTags: state.customTags || [],
    recents: (state.recents || []).slice(0, 40),
    visitorOverlays: state.visitorOverlays || {},
    updatedAt: new Date().toISOString(),
  };
}

export function isQuotaExceededError(err) {
  if (!err) return false;
  return (
    err.name === "QuotaExceededError" ||
    err.code === 22 ||
    err.code === 1014 ||
    /quota/i.test(String(err.message || ""))
  );
}

export function createMemoryFinderStorage() {
  let snapshot = null;
  const blobs = new Map();
  let simulateQuotaError = false;

  return {
    setSimulateQuotaError(val) {
      simulateQuotaError = Boolean(val);
    },
    async loadState() {
      return snapshot ? validateAndMigratePersistedState(structuredClone(snapshot)) : null;
    },
    async saveState(state) {
      if (simulateQuotaError) {
        const err = new Error("Storage quota exceeded");
        err.name = "QuotaExceededError";
        throw err;
      }
      snapshot = structuredClone(extractVisitorSnapshot(state));
    },
    async saveBlob(blobKey, data, mimeType = "application/octet-stream") {
      if (simulateQuotaError) {
        const err = new Error("Storage quota exceeded");
        err.name = "QuotaExceededError";
        throw err;
      }
      blobs.set(blobKey, { key: blobKey, data, mimeType, size: data?.size ?? data?.byteLength ?? 0 });
    },
    async loadBlob(blobKey) {
      return blobs.get(blobKey) || null;
    },
    async deleteBlobs(blobKeys = []) {
      for (const k of blobKeys) blobs.delete(k);
    },
    async getBlobUsageBytes() {
      let total = 0;
      for (const entry of blobs.values()) total += Number(entry.size || 0);
      return total;
    },
    async clearAll() {
      snapshot = null;
      blobs.clear();
    },
  };
}

export const browserFinderStorage = {
  async loadState() {
    try {
      const db = await openFinderDb();
      const rec = await idbGet(db, "vfs_state", VFS_STATE_KEY);
      db.close();
      return validateAndMigratePersistedState(rec);
    } catch {
      return null;
    }
  },

  async saveState(state) {
    const payload = extractVisitorSnapshot(state);
    const db = await openFinderDb();
    try {
      await idbPut(db, "vfs_state", payload);
    } finally {
      db.close();
    }
  },

  async saveBlob(blobKey, blobOrBuffer, mimeType = "application/octet-stream") {
    const db = await openFinderDb();
    try {
      const size = blobOrBuffer?.size ?? blobOrBuffer?.byteLength ?? 0;
      await idbPut(db, "file_blobs", {
        key: blobKey,
        data: blobOrBuffer,
        mimeType,
        size,
        updatedAt: new Date().toISOString(),
      });
    } finally {
      db.close();
    }
  },

  async loadBlob(blobKey) {
    if (!blobKey) return null;
    try {
      const db = await openFinderDb();
      const rec = await idbGet(db, "file_blobs", blobKey);
      db.close();
      return rec;
    } catch {
      return null;
    }
  },

  async deleteBlobs(blobKeys = []) {
    if (!blobKeys || blobKeys.length === 0) return;
    try {
      const db = await openFinderDb();
      for (const k of blobKeys) {
        if (k) await idbDelete(db, "file_blobs", k);
      }
      db.close();
    } catch {
      // Ignore cleanup failures
    }
  },

  async getBlobUsageBytes() {
    try {
      const db = await openFinderDb();
      const all = await idbGetAll(db, "file_blobs");
      db.close();
      return all.reduce((sum, item) => sum + Number(item?.size || 0), 0);
    } catch {
      return 0;
    }
  },

  async clearAll() {
    try {
      const db = await openFinderDb();
      await idbClear(db, "vfs_state");
      await idbClear(db, "file_blobs");
      db.close();
    } catch {
      // Ignore
    }
  },
};
