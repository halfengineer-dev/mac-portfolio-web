export const MUSIC_STORAGE_KEY = "sd_os_music_v1";
const MUSIC_IDB_NAME = "sd_os_music_db";
const MUSIC_IDB_STORE = "state";
const MUSIC_IDB_RECORD = "music_snapshot_v1";

export const DEFAULT_PERSISTED_MUSIC_STATE = {
  volume: 70,
  muted: false,
  shuffle: false,
  repeatMode: "off", // 'off' | 'all' | 'one'
  favorites: [], // string[]
  playlists: [], // [{ id, name, description, songIds, createdAt, updatedAt }]
  recentlyPlayed: [], // [{ songId, playedAt }]
  lastTrackId: null,
  lastPosition: 0,
  queueIds: [],
  queueIndex: -1,
  playContext: null,
  miniPlayerOpen: false,
};

function sanitizeSnapshot(raw) {
  if (!raw || typeof raw !== "object") return { ...DEFAULT_PERSISTED_MUSIC_STATE };
  return {
    volume:
      typeof raw.volume === "number" && Number.isFinite(raw.volume)
        ? Math.max(0, Math.min(100, raw.volume))
        : DEFAULT_PERSISTED_MUSIC_STATE.volume,
    muted: Boolean(raw.muted),
    shuffle: Boolean(raw.shuffle),
    repeatMode: ["off", "all", "one"].includes(raw.repeatMode) ? raw.repeatMode : "off",
    favorites: Array.isArray(raw.favorites)
      ? raw.favorites.filter((id) => typeof id === "string")
      : [],
    playlists: Array.isArray(raw.playlists)
      ? raw.playlists
          .filter((p) => p && typeof p.id === "string" && typeof p.name === "string")
          .map((p) => ({
            id: p.id,
            name: p.name.trim() || "Untitled Playlist",
            description: typeof p.description === "string" ? p.description : "",
            songIds: Array.isArray(p.songIds)
              ? p.songIds.filter((id) => typeof id === "string")
              : [],
            createdAt: p.createdAt || new Date().toISOString(),
            updatedAt: p.updatedAt || new Date().toISOString(),
          }))
      : [],
    recentlyPlayed: Array.isArray(raw.recentlyPlayed)
      ? raw.recentlyPlayed
          .filter((r) => r && typeof r.songId === "string")
          .slice(0, 40)
      : [],
    lastTrackId: typeof raw.lastTrackId === "string" ? raw.lastTrackId : null,
    lastPosition:
      typeof raw.lastPosition === "number" && Number.isFinite(raw.lastPosition) && raw.lastPosition >= 0
        ? raw.lastPosition
        : 0,
    queueIds: Array.isArray(raw.queueIds)
      ? raw.queueIds.filter((id) => typeof id === "string")
      : [],
    queueIndex:
      typeof raw.queueIndex === "number" && Number.isInteger(raw.queueIndex)
        ? raw.queueIndex
        : -1,
    playContext:
      raw.playContext && typeof raw.playContext === "object" ? raw.playContext : null,
    miniPlayerOpen: Boolean(raw.miniPlayerOpen),
  };
}

export function loadMusicStateSync() {
  if (typeof window === "undefined" || !window.localStorage) {
    return { ...DEFAULT_PERSISTED_MUSIC_STATE };
  }
  try {
    const raw = window.localStorage.getItem(MUSIC_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_PERSISTED_MUSIC_STATE };
    return sanitizeSnapshot(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_PERSISTED_MUSIC_STATE };
  }
}

export function saveMusicStateSync(snapshot) {
  const clean = sanitizeSnapshot(snapshot);
  if (typeof window !== "undefined" && window.localStorage) {
    try {
      window.localStorage.setItem(MUSIC_STORAGE_KEY, JSON.stringify(clean));
    } catch {
      // Ignore quota errors
    }
  }
  saveMusicStateToIndexedDB(clean).catch(() => {});
}

function openMusicDb() {
  if (typeof indexedDB === "undefined") return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(MUSIC_IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(MUSIC_IDB_STORE)) {
          db.createObjectStore(MUSIC_IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function saveMusicStateToIndexedDB(snapshot) {
  const db = await openMusicDb();
  if (!db) return;
  try {
    await new Promise((resolve) => {
      const tx = db.transaction(MUSIC_IDB_STORE, "readwrite");
      tx.objectStore(MUSIC_IDB_STORE).put(snapshot, MUSIC_IDB_RECORD);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } finally {
    db.close();
  }
}

export async function loadMusicStateFromIndexedDB() {
  const db = await openMusicDb();
  if (!db) return null;
  try {
    return await new Promise((resolve) => {
      const tx = db.transaction(MUSIC_IDB_STORE, "readonly");
      const req = tx.objectStore(MUSIC_IDB_STORE).get(MUSIC_IDB_RECORD);
      req.onsuccess = () => resolve(req.result ? sanitizeSnapshot(req.result) : null);
      req.onerror = () => resolve(null);
    });
  } finally {
    db.close();
  }
}
