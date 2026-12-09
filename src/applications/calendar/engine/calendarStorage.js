import {
  DEFAULT_CALENDAR_SETTINGS,
  createDefaultCalendars,
  createSampleEvents,
} from "../data/defaultCalendarData.js";

const DB_NAME = "sd_os_calendar_db";
const DB_VERSION = 1;
const LS_FALLBACK_KEY = "sd_os_calendar_fallback_v1";

function openIndexedDb() {
  return new Promise((resolve, reject) => {
    if (typeof window === "undefined" || !window.indexedDB) {
      reject(new Error("IndexedDB unavailable"));
      return;
    }
    const request = window.indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains("calendars")) {
        db.createObjectStore("calendars", { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains("events")) {
        db.createObjectStore("events", { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains("kv")) {
        db.createObjectStore("kv", { keyPath: "key" });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error("Failed to open IndexedDB"));
  });
}

function idbGetAll(db, storeName) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, "readonly");
    const store = tx.objectStore(storeName);
    const req = store.getAll();
    req.onsuccess = () => resolve(req.result || []);
    req.onerror = () => reject(req.error);
  });
}

function idbGetKey(db, key) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction("kv", "readonly");
    const req = tx.objectStore("kv").get(key);
    req.onsuccess = () => resolve(req.result?.value);
    req.onerror = () => reject(req.error);
  });
}

function idbPutAll(db, storeName, items) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, "readwrite");
    const store = tx.objectStore(storeName);
    store.clear();
    for (const item of items) {
      store.put(item);
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

function idbPutKey(db, key, value) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction("kv", "readwrite");
    tx.objectStore("kv").put({ key, value });
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

function readLocalFallback() {
  if (typeof window === "undefined" || !window.localStorage) return null;
  try {
    const raw = window.localStorage.getItem(LS_FALLBACK_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : null;
  } catch {
    return null;
  }
}

function writeLocalFallback(payload) {
  if (typeof window === "undefined" || !window.localStorage) return;
  try {
    window.localStorage.setItem(LS_FALLBACK_KEY, JSON.stringify(payload));
  } catch {
    // Ignore quota / private mode errors
  }
}

export function createMemoryStorageBackend() {
  let state = null;
  return {
    async read() {
      return state ? structuredClone(state) : null;
    },
    async write(payload) {
      state = structuredClone(payload);
    },
  };
}

export const browserStorageBackend = {
  async read() {
    try {
      const db = await openIndexedDb();
      const [initialized, calendars, events, settings, dismissedReminders] = await Promise.all([
        idbGetKey(db, "initialized"),
        idbGetAll(db, "calendars"),
        idbGetAll(db, "events"),
        idbGetKey(db, "settings"),
        idbGetKey(db, "dismissedReminders"),
      ]);
      db.close();
      if (!initialized) {
        const ls = readLocalFallback();
        if (ls?.initialized) return ls;
        return null;
      }
      return {
        initialized: true,
        calendars,
        events,
        settings: { ...DEFAULT_CALENDAR_SETTINGS, ...(settings || {}) },
        dismissedReminders: Array.isArray(dismissedReminders) ? dismissedReminders : [],
      };
    } catch {
      return readLocalFallback();
    }
  },

  async write(payload) {
    writeLocalFallback(payload);
    try {
      const db = await openIndexedDb();
      await Promise.all([
        idbPutAll(db, "calendars", payload.calendars || []),
        idbPutAll(db, "events", payload.events || []),
        idbPutKey(db, "settings", payload.settings || DEFAULT_CALENDAR_SETTINGS),
        idbPutKey(db, "dismissedReminders", payload.dismissedReminders || []),
        idbPutKey(db, "initialized", Boolean(payload.initialized)),
      ]);
      db.close();
    } catch {
      // LocalStorage fallback already written
    }
  },
};

export class CalendarPersistence {
  constructor(backend = browserStorageBackend) {
    this.backend = backend;
  }

  /**
   * Loads stored calendar data or seeds initial calendars and sample events once.
   * Never overwrites user-created or user-modified data on subsequent visits.
   */
  async loadOrInitialize(now = new Date()) {
    const existing = await this.backend.read();
    if (existing && existing.initialized) {
      const calendars =
        Array.isArray(existing.calendars) && existing.calendars.length > 0
          ? existing.calendars
          : createDefaultCalendars(now);
      const events = Array.isArray(existing.events) ? existing.events : [];
      const settings = { ...DEFAULT_CALENDAR_SETTINGS, ...(existing.settings || {}) };
      const dismissedReminders = Array.isArray(existing.dismissedReminders)
        ? existing.dismissedReminders
        : [];
      return { calendars, events, settings, dismissedReminders };
    }

    const seeded = {
      initialized: true,
      calendars: createDefaultCalendars(now),
      events: createSampleEvents(now),
      settings: { ...DEFAULT_CALENDAR_SETTINGS },
      dismissedReminders: [],
    };
    await this.backend.write(seeded);
    return seeded;
  }

  async saveAll({ calendars, events, settings, dismissedReminders = [] }) {
    await this.backend.write({
      initialized: true,
      calendars,
      events,
      settings,
      dismissedReminders,
    });
  }

  async resetDemoData(now = new Date()) {
    const fresh = {
      initialized: true,
      calendars: createDefaultCalendars(now),
      events: createSampleEvents(now),
      settings: { ...DEFAULT_CALENDAR_SETTINGS },
      dismissedReminders: [],
    };
    await this.backend.write(fresh);
    return fresh;
  }
}

export const defaultCalendarPersistence = new CalendarPersistence();
