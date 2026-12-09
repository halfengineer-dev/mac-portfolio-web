import {
  DEFAULT_BOOKMARK_FOLDERS,
  DEFAULT_BOOKMARKS,
  DEFAULT_READING_LIST,
  DEFAULT_SAFARI_SETTINGS,
  INITIAL_TAB_GROUPS,
  SAFARI_STORAGE_KEYS,
  START_PAGE_URL,
} from "../config/safariConfig.js";
import { createBrowserTab } from "../types/safariTypes.js";

export function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

let activeStorage = null;

export function setSafariStorageForTests(storageBackend) {
  activeStorage = storageBackend;
}

function getStorage() {
  if (activeStorage) return activeStorage;
  if (typeof window !== "undefined" && window.localStorage) {
    return window.localStorage;
  }
  return null;
}

export function readSafariStorage(key, fallback) {
  const store = getStorage();
  if (!store) return fallback;
  try {
    const raw = store.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

export function writeSafariStorage(key, value) {
  const store = getStorage();
  if (!store) return;
  try {
    store.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore quota or restricted storage errors
  }
}

export function removeSafariStorage(key) {
  const store = getStorage();
  if (!store) return;
  try {
    store.removeItem(key);
  } catch {
    // Ignore
  }
}

export function loadPersistedSafariState() {
  const settingsRaw = readSafariStorage(SAFARI_STORAGE_KEYS.settings, null);
  const settings = {
    ...DEFAULT_SAFARI_SETTINGS,
    ...(settingsRaw && typeof settingsRaw === "object" ? settingsRaw : {}),
    startPage: {
      ...DEFAULT_SAFARI_SETTINGS.startPage,
      ...(settingsRaw?.startPage && typeof settingsRaw.startPage === "object"
        ? settingsRaw.startPage
        : {}),
    },
  };

  const bookmarks = readSafariStorage(SAFARI_STORAGE_KEYS.bookmarks, DEFAULT_BOOKMARKS);
  const bookmarkFolders = readSafariStorage(
    SAFARI_STORAGE_KEYS.folders,
    DEFAULT_BOOKMARK_FOLDERS
  );
  const readingList = readSafariStorage(
    SAFARI_STORAGE_KEYS.readingList,
    DEFAULT_READING_LIST
  );
  const history = readSafariStorage(SAFARI_STORAGE_KEYS.history, []);
  const downloads = readSafariStorage(SAFARI_STORAGE_KEYS.downloads, []);
  const tabGroups = readSafariStorage(SAFARI_STORAGE_KEYS.tabGroups, INITIAL_TAB_GROUPS);

  const savedSession =
    settings.startupBehavior === "restore"
      ? readSafariStorage(SAFARI_STORAGE_KEYS.session, null)
      : null;

  let tabs = [];
  let activeTabId = null;
  let activeGroupId = "default";

  if (
    savedSession &&
    Array.isArray(savedSession.tabs) &&
    savedSession.tabs.length > 0
  ) {
    // Never restore private tabs from storage
    tabs = savedSession.tabs
      .filter((t) => !t.isPrivate)
      .map((t) => ({
        ...t,
        isLoading: false,
        loadProgress: 100,
      }));
    if (tabs.length > 0) {
      activeGroupId =
        savedSession.activeGroupId && savedSession.activeGroupId !== "private"
          ? savedSession.activeGroupId
          : "default";
      activeTabId = tabs.some((t) => t.id === savedSession.activeTabId)
        ? savedSession.activeTabId
        : tabs[0].id;
    }
  }

  if (tabs.length === 0) {
    const startUrl =
      settings.startupBehavior === "homepage" && settings.homepage
        ? settings.homepage
        : START_PAGE_URL;
    const firstTab = createBrowserTab({
      groupId: "default",
      url: startUrl,
      title: startUrl === START_PAGE_URL ? "Start Page" : startUrl,
      pageType: startUrl === START_PAGE_URL ? "start" : "external",
      zoom: settings.defaultZoom || 1,
    });
    tabs = [firstTab];
    activeTabId = firstTab.id;
  }

  return {
    settings,
    bookmarks: Array.isArray(bookmarks) ? bookmarks : DEFAULT_BOOKMARKS,
    bookmarkFolders: Array.isArray(bookmarkFolders)
      ? bookmarkFolders
      : DEFAULT_BOOKMARK_FOLDERS,
    readingList: Array.isArray(readingList) ? readingList : DEFAULT_READING_LIST,
    history: Array.isArray(history) ? history : [],
    downloads: Array.isArray(downloads) ? downloads : [],
    tabGroups: Array.isArray(tabGroups) ? tabGroups : INITIAL_TAB_GROUPS,
    tabs,
    activeTabId,
    activeGroupId,
  };
}

export function persistSafariSession({ tabs, activeTabId, activeGroupId }) {
  // Strictly strip private tabs & private group from persistent storage
  const nonPrivateTabs = tabs.filter((t) => !t.isPrivate && t.groupId !== "private");
  const safeGroupId = activeGroupId === "private" ? "default" : activeGroupId;
  const safeTabId = nonPrivateTabs.some((t) => t.id === activeTabId)
    ? activeTabId
    : nonPrivateTabs[0]?.id || null;

  writeSafariStorage(SAFARI_STORAGE_KEYS.session, {
    tabs: nonPrivateTabs,
    activeTabId: safeTabId,
    activeGroupId: safeGroupId,
  });
}
