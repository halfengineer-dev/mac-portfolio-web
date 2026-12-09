import { create } from "zustand";
import {
  INITIAL_TAB_GROUPS,
  SAFARI_STORAGE_KEYS,
  START_PAGE_URL,
} from "../config/safariConfig.js";
import {
  addBookmarkItem,
  addReadingListEntry,
  createBookmarkFolder,
  markReadingListError,
  removeBookmarkByUrl,
  removeBookmarkItem,
  removeReadingListEntry,
  reorderBookmarks,
  toggleReadingListRead,
  updateBookmarkItem,
} from "../engine/BookmarkManager.js";
import {
  loadPersistedSafariState,
  persistSafariSession,
  removeSafariStorage,
  writeSafariStorage,
} from "../engine/BrowserEngine.js";
import { performSafariDownload } from "../engine/DownloadManager.js";
import {
  getFrequentlyVisitedSites,
  recordHistoryVisit,
} from "../engine/HistoryManager.js";
import {
  canTabGoBack,
  canTabGoForward,
  pushNavigationEntry,
  stepTabBack,
  stepTabForward,
  updateCurrentTabMeta,
} from "../engine/NavigationManager.js";
import {
  cancelSearchForTab,
  executeTabSearch,
} from "../engine/SearchManager.js";
import {
  addTabToState,
  closeTabInState,
  createTabFromTarget,
  duplicateTabInState,
  reorderTabsInGroup,
} from "../engine/TabManager.js";
import { resolveAddressInput } from "../engine/URLResolver.js";
import { createBrowserTab, generateSafariId } from "../types/safariTypes.js";

const externalCheckControllers = new Map();

function cancelExternalCheck(tabId) {
  const ctrl = externalCheckControllers.get(tabId);
  if (ctrl) {
    ctrl.abort();
    externalCheckControllers.delete(tabId);
  }
}

const initialState = loadPersistedSafariState();

export const useSafariStore = create((set, get) => ({
  // Core browser state
  tabs: initialState.tabs,
  activeTabId: initialState.activeTabId,
  activeGroupId: initialState.activeGroupId,
  tabGroups: initialState.tabGroups,
  closedTabs: [],
  bookmarks: initialState.bookmarks,
  bookmarkFolders: initialState.bookmarkFolders,
  readingList: initialState.readingList,
  history: initialState.history,
  downloads: initialState.downloads,
  settings: initialState.settings,

  // Transient UI state
  sidebarOpen: false,
  sidebarSection: "bookmarks", // 'bookmarks' | 'reading-list' | 'history' | 'tab-groups' | 'downloads'
  tabOverviewOpen: false,
  settingsOpen: false,
  developerPanelOpen: false,
  findOpen: false,
  findQuery: "",
  findMatchCount: 0,
  findActiveIndex: 0,
  addressFocusNonce: 0,
  reloadNonceByTab: {},
  searchStateByTab: {},

  // ---------------------------------------------------------------------------
  // Helpers
  // ---------------------------------------------------------------------------
  getActiveTab: () => {
    const s = get();
    return s.tabs.find((t) => t.id === s.activeTabId) || s.tabs[0] || null;
  },

  isCurrentGroupPrivate: () => {
    const s = get();
    const g = s.tabGroups.find((grp) => grp.id === s.activeGroupId);
    return Boolean(g?.isPrivate || s.getActiveTab()?.isPrivate);
  },

  getFrequentlyVisited: () => {
    return getFrequentlyVisitedSites(get().history, 6);
  },

  // ---------------------------------------------------------------------------
  // Navigation & Search
  // ---------------------------------------------------------------------------
  navigate: async (rawInput, options = {}) => {
    const {
      tabId: requestedTabId = null,
      replace = false,
      newTab = false,
      background = false,
      groupId = null,
    } = options;

    if (newTab) {
      const created = get().newTab(START_PAGE_URL, {
        groupId: groupId || get().activeGroupId,
        background,
      });
      await get().navigate(rawInput, { tabId: created.id, replace: true });
      return;
    }

    const state = get();
    const targetTab =
      state.tabs.find((t) => t.id === (requestedTabId || state.activeTabId)) ||
      state.tabs[0];
    if (!targetTab) return;

    const tabId = targetTab.id;
    cancelSearchForTab(tabId);
    cancelExternalCheck(tabId);

    const resolved = resolveAddressInput(rawInput, { preferHttps: true });

    // Offline guard for remote http(s) URLs
    if (
      resolved.kind === "external" &&
      typeof navigator !== "undefined" &&
      navigator.onLine === false
    ) {
      const offlineTarget = {
        ...resolved,
        pageType: "unavailable",
        error: {
          code: "OFFLINE",
          title: "You Are Not Connected to the Internet",
          message: `Safari can't open "${resolved.url}" because your device appears to be offline.`,
          canOpenExternally: true,
        },
      };
      const updated = pushNavigationEntry(targetTab, offlineTarget, { replace });
      updated.isLoading = false;
      updated.loadProgress = 100;
      set((s) => ({
        tabs: s.tabs.map((t) => (t.id === tabId ? updated : t)),
      }));
      persistSafariSession(get());
      return;
    }

    const updatedTab = pushNavigationEntry(targetTab, resolved, { replace });

    if (resolved.pageType === "external") {
      updatedTab.isLoading = true;
      updatedTab.loadProgress = 30;
    } else if (resolved.pageType === "search") {
      updatedTab.isLoading = true;
      updatedTab.loadProgress = 45;
    } else {
      updatedTab.isLoading = false;
      updatedTab.loadProgress = 100;
    }

    // Record visit in persistent history ONLY when not in private browsing & valid destination
    let nextHistory = state.history;
    if (
      !updatedTab.isPrivate &&
      resolved.pageType !== "start" &&
      resolved.pageType !== "invalid"
    ) {
      nextHistory = recordHistoryVisit(
        state.history,
        {
          url: updatedTab.url,
          title: updatedTab.title,
          favicon: updatedTab.favicon,
        },
        { isPrivate: updatedTab.isPrivate }
      );
      writeSafariStorage(SAFARI_STORAGE_KEYS.history, nextHistory);
    }

    set((s) => ({
      tabs: s.tabs.map((t) => (t.id === tabId ? updatedTab : t)),
      history: nextHistory,
      tabOverviewOpen: false,
      reloadNonceByTab: {
        ...s.reloadNonceByTab,
        [tabId]: (s.reloadNonceByTab[tabId] || 0) + 1,
      },
    }));

    persistSafariSession(get());

    // Handle Search execution
    if (resolved.pageType === "search") {
      await get().runSearchForTab(tabId, resolved.query, 1);
      return;
    }

    // Handle External URL header/embed compatibility probe
    if (resolved.pageType === "external" && resolved.url.startsWith("http")) {
      await get().probeExternalUrl(tabId, resolved.url);
    }
  },

  runSearchForTab: async (tabId, query, page = 1) => {
    const engine = get().settings.searchEngine || "auto";
    set((s) => ({
      tabs: s.tabs.map((t) =>
        t.id === tabId ? { ...t, isLoading: true, loadProgress: 55 } : t
      ),
      searchStateByTab: {
        ...s.searchStateByTab,
        [tabId]: {
          ...(page > 1 ? s.searchStateByTab[tabId] : {}),
          status: page > 1 ? "loading_more" : "loading",
          query,
          page,
        },
      },
    }));

    const result = await executeTabSearch({ tabId, query, page, engine });
    if (result.status === "aborted") return;

    set((s) => {
      const prev = s.searchStateByTab[tabId];
      const mergedResults =
        page > 1 && prev?.query === query && Array.isArray(prev?.results)
          ? [...prev.results, ...result.results]
          : result.results;

      return {
        tabs: s.tabs.map((t) =>
          t.id === tabId ? { ...t, isLoading: false, loadProgress: 100 } : t
        ),
        searchStateByTab: {
          ...s.searchStateByTab,
          [tabId]: {
            ...result,
            results: mergedResults,
          },
        },
      };
    });
  },

  probeExternalUrl: async (tabId, url) => {
    if (typeof fetch === "undefined") return;
    cancelExternalCheck(tabId);
    const ctrl = new AbortController();
    externalCheckControllers.set(tabId, ctrl);

    try {
      const res = await fetch(
        `/api/page-check?url=${encodeURIComponent(url)}`,
        { signal: ctrl.signal, headers: { Accept: "application/json" } }
      );
      const ct = res.headers?.get?.("content-type") || "";
      if (!res.ok || !ct.includes("application/json")) {
        return;
      }
      const info = await res.json();

      const currentTab = get().tabs.find((t) => t.id === tabId);
      if (!currentTab || currentTab.url !== url) return;

      if (info.reachable === false) {
        const failed = updateCurrentTabMeta(currentTab, {
          pageType: "unavailable",
          isLoading: false,
          loadProgress: 100,
          error: {
            code: "UNREACHABLE",
            title: "Safari Can't Connect to the Server",
            message:
              info.blockReason ||
              `Safari couldn't reach ${url}. The site may be offline or blocking automated checks.`,
            canOpenExternally: true,
          },
        });
        set((s) => ({
          tabs: s.tabs.map((t) => (t.id === tabId ? failed : t)),
        }));
        persistSafariSession(get());
        return;
      }

      if (info.embeddable === false) {
        const blocked = updateCurrentTabMeta(currentTab, {
          title: info.title || currentTab.title,
          favicon: info.favicon || currentTab.favicon,
          pageType: "unavailable",
          isLoading: false,
          loadProgress: 100,
          error: {
            code: "EMBED_BLOCKED",
            title: "This Website Prevents Embedded Browsing",
            message:
              info.blockReason ||
              "The destination website restricts embedding inside another web application via security headers.",
            canOpenExternally: true,
          },
          metadata: {
            embedCheck: info,
          },
        });
        // Mark reading list item inaccessible only if unreachable; blocked embeds are still valid externally
        set((s) => ({
          tabs: s.tabs.map((t) => (t.id === tabId ? blocked : t)),
        }));
        persistSafariSession(get());
        return;
      }

      // Update real title & favicon if discovered
      const updated = updateCurrentTabMeta(currentTab, {
        title: info.title || currentTab.title,
        favicon: info.favicon || currentTab.favicon,
        metadata: { embedCheck: info },
      });
      set((s) => ({
        tabs: s.tabs.map((t) => (t.id === tabId ? updated : t)),
      }));
    } catch {
      // Ignore probe abort or static-host absence; iframe will still attempt load
    } finally {
      if (externalCheckControllers.get(tabId) === ctrl) {
        externalCheckControllers.delete(tabId);
      }
    }
  },

  markTabLoaded: (tabId) => {
    set((s) => ({
      tabs: s.tabs.map((t) =>
        t.id === tabId ? { ...t, isLoading: false, loadProgress: 100 } : t
      ),
    }));
  },

  markTabUnavailable: (tabId, error) => {
    const current = get().tabs.find((t) => t.id === tabId);
    if (!current) return;
    const nextReadingList = markReadingListError(
      get().readingList,
      current.url,
      error?.code === "UNREACHABLE"
    );
    writeSafariStorage(SAFARI_STORAGE_KEYS.readingList, nextReadingList);
    set((s) => ({
      readingList: nextReadingList,
      tabs: s.tabs.map((t) =>
        t.id === tabId
          ? {
              ...t,
              pageType: "unavailable",
              isLoading: false,
              loadProgress: 100,
              error: {
                code: error?.code || "LOAD_ERROR",
                title: error?.title || "Page Failed to Load",
                message:
                  error?.message ||
                  "The website could not be displayed inside Safari.",
                canOpenExternally: true,
              },
            }
          : t
      ),
    }));
  },

  goBack: (tabId = null) => {
    const state = get();
    const id = tabId || state.activeTabId;
    const tab = state.tabs.find((t) => t.id === id);
    if (!canTabGoBack(tab)) return;

    cancelSearchForTab(id);
    cancelExternalCheck(id);

    const prevTab = stepTabBack(tab);
    set((s) => ({
      tabs: s.tabs.map((t) => (t.id === id ? prevTab : t)),
    }));
    persistSafariSession(get());

    if (prevTab.pageType === "search" && prevTab.query) {
      const existing = get().searchStateByTab[id];
      if (!existing || existing.query !== prevTab.query) {
        get().runSearchForTab(id, prevTab.query, 1);
      }
    } else if (prevTab.pageType === "external" && prevTab.url.startsWith("http")) {
      get().probeExternalUrl(id, prevTab.url);
    }
  },

  goForward: (tabId = null) => {
    const state = get();
    const id = tabId || state.activeTabId;
    const tab = state.tabs.find((t) => t.id === id);
    if (!canTabGoForward(tab)) return;

    cancelSearchForTab(id);
    cancelExternalCheck(id);

    const nextTab = stepTabForward(tab);
    set((s) => ({
      tabs: s.tabs.map((t) => (t.id === id ? nextTab : t)),
    }));
    persistSafariSession(get());

    if (nextTab.pageType === "search" && nextTab.query) {
      const existing = get().searchStateByTab[id];
      if (!existing || existing.query !== nextTab.query) {
        get().runSearchForTab(id, nextTab.query, 1);
      }
    } else if (nextTab.pageType === "external" && nextTab.url.startsWith("http")) {
      get().probeExternalUrl(id, nextTab.url);
    }
  },

  reloadTab: (tabId = null) => {
    const state = get();
    const id = tabId || state.activeTabId;
    const tab = state.tabs.find((t) => t.id === id);
    if (!tab) return;

    if (tab.pageType === "search" && tab.query) {
      get().runSearchForTab(id, tab.query, 1);
      return;
    }

    if (tab.pageType === "unavailable" || tab.pageType === "external") {
      const resetTab = {
        ...tab,
        pageType: tab.url.startsWith("http") ? "external" : tab.pageType,
        error: null,
        isLoading: true,
        loadProgress: 25,
      };
      set((s) => ({
        tabs: s.tabs.map((t) => (t.id === id ? resetTab : t)),
        reloadNonceByTab: {
          ...s.reloadNonceByTab,
          [id]: (s.reloadNonceByTab[id] || 0) + 1,
        },
      }));
      if (resetTab.url.startsWith("http")) {
        get().probeExternalUrl(id, resetTab.url);
      }
      return;
    }

    set((s) => ({
      reloadNonceByTab: {
        ...s.reloadNonceByTab,
        [id]: (s.reloadNonceByTab[id] || 0) + 1,
      },
    }));
  },

  stopLoading: (tabId = null) => {
    const id = tabId || get().activeTabId;
    cancelSearchForTab(id);
    cancelExternalCheck(id);
    set((s) => ({
      tabs: s.tabs.map((t) =>
        t.id === id ? { ...t, isLoading: false, loadProgress: 100 } : t
      ),
    }));
  },

  // ---------------------------------------------------------------------------
  // Tab & Tab Group Management
  // ---------------------------------------------------------------------------
  newTab: (rawUrl = null, options = {}) => {
    const state = get();
    const behavior = state.settings.newTabBehavior || "start";
    const defaultUrl =
      rawUrl ||
      (behavior === "homepage" ? state.settings.homepage || START_PAGE_URL : START_PAGE_URL);

    const res = addTabToState(state, defaultUrl, options);
    set({
      tabs: res.tabs,
      activeGroupId: res.activeGroupId,
      activeTabId: res.activeTabId,
      tabOverviewOpen: false,
    });
    persistSafariSession(get());
    return res.newTab;
  },

  openNewPrivateTab: (rawUrl = START_PAGE_URL) => {
    return get().newTab(rawUrl, { groupId: "private", isPrivate: true });
  },

  closeTab: (tabId = null) => {
    const state = get();
    const id = tabId || state.activeTabId;
    cancelSearchForTab(id);
    cancelExternalCheck(id);

    const res = closeTabInState(state, id);
    if (!res) return null;

    set((s) => {
      const nextSearch = { ...s.searchStateByTab };
      delete nextSearch[id];
      return {
        tabs: res.tabs,
        activeTabId: res.activeTabId,
        closedTabs: res.closedTabs,
        searchStateByTab: nextSearch,
      };
    });
    persistSafariSession(get());
    return res;
  },

  switchTab: (tabId) => {
    const tab = get().tabs.find((t) => t.id === tabId);
    if (!tab) return;
    set({
      activeTabId: tabId,
      activeGroupId: tab.groupId,
      tabOverviewOpen: false,
    });
    persistSafariSession(get());
  },

  switchTabByIndex: (oneBasedIndex) => {
    const s = get();
    const groupTabs = s.tabs.filter((t) => t.groupId === s.activeGroupId);
    const target =
      oneBasedIndex === 9
        ? groupTabs[groupTabs.length - 1]
        : groupTabs[oneBasedIndex - 1];
    if (target) {
      s.switchTab(target.id);
    }
  },

  duplicateTab: (tabId = null) => {
    const state = get();
    const res = duplicateTabInState(state, tabId || state.activeTabId);
    if (!res) return;
    set({ tabs: res.tabs, activeTabId: res.activeTabId });
    persistSafariSession(get());
  },

  renameTab: (tabId, customTitle) => {
    const clean = String(customTitle || "").trim();
    set((s) => ({
      tabs: s.tabs.map((t) =>
        t.id === tabId ? { ...t, customTitle: clean || null } : t
      ),
    }));
    persistSafariSession(get());
  },

  reorderTabs: (fromIndex, toIndex) => {
    const s = get();
    const nextTabs = reorderTabsInGroup(s.tabs, s.activeGroupId, fromIndex, toIndex);
    set({ tabs: nextTabs });
    persistSafariSession(get());
  },

  reopenClosedTab: () => {
    const state = get();
    if (state.closedTabs.length === 0) return;
    const [latest, ...rest] = state.closedTabs;
    const targetGroupId =
      latest.groupId && latest.groupId !== "private" ? latest.groupId : "default";
    const tab = createTabFromTarget(latest.url, {
      groupId: targetGroupId,
      isPrivate: false,
      zoom: state.settings.defaultZoom || 1,
    });
    set({
      tabs: [...state.tabs, tab],
      activeGroupId: targetGroupId,
      activeTabId: tab.id,
      closedTabs: rest,
    });
    persistSafariSession(get());
  },

  switchTabGroup: (groupId) => {
    const state = get();
    const group = state.tabGroups.find((g) => g.id === groupId);
    if (!group) return;

    const existingTabs = state.tabs.filter((t) => t.groupId === groupId);
    if (existingTabs.length > 0) {
      set({
        activeGroupId: groupId,
        activeTabId: existingTabs[0].id,
      });
      persistSafariSession(get());
      return;
    }

    // Seed preset tabs for project groups or private mode
    const presetUrls =
      Array.isArray(group.presetUrls) && group.presetUrls.length > 0
        ? group.presetUrls
        : [START_PAGE_URL];

    const createdTabs = presetUrls.map((url) =>
      createTabFromTarget(url, {
        groupId,
        isPrivate: Boolean(group.isPrivate),
        zoom: state.settings.defaultZoom || 1,
      })
    );

    set((s) => ({
      tabs: [...s.tabs, ...createdTabs],
      activeGroupId: groupId,
      activeTabId: createdTabs[0].id,
    }));
    persistSafariSession(get());
  },

  createTabGroup: (name) => {
    const clean = String(name || "").trim();
    if (!clean) return;
    const id = generateSafariId("grp");
    const newGroup = {
      id,
      name: clean,
      isPrivate: false,
      icon: "folder",
      presetUrls: [START_PAGE_URL],
    };
    const firstTab = createBrowserTab({
      groupId: id,
      zoom: get().settings.defaultZoom || 1,
    });
    const nextGroups = [...get().tabGroups, newGroup];
    writeSafariStorage(
      SAFARI_STORAGE_KEYS.tabGroups,
      nextGroups.filter((g) => !g.isPrivate)
    );
    set((s) => ({
      tabGroups: nextGroups,
      tabs: [...s.tabs, firstTab],
      activeGroupId: id,
      activeTabId: firstTab.id,
    }));
    persistSafariSession(get());
  },

  closePrivateSession: () => {
    const state = get();
    const privateIds = state.tabs
      .filter((t) => t.isPrivate || t.groupId === "private")
      .map((t) => t.id);

    privateIds.forEach((id) => {
      cancelSearchForTab(id);
      cancelExternalCheck(id);
    });

    const nonPrivate = state.tabs.filter(
      (t) => !t.isPrivate && t.groupId !== "private"
    );
    let nextTabs = nonPrivate;
    let nextActive = nonPrivate.find((t) => t.groupId === "default")?.id || nonPrivate[0]?.id;

    if (nextTabs.length === 0) {
      const fallback = createBrowserTab({ groupId: "default" });
      nextTabs = [fallback];
      nextActive = fallback.id;
    }

    set((s) => {
      const nextSearch = { ...s.searchStateByTab };
      privateIds.forEach((id) => delete nextSearch[id]);
      return {
        tabs: nextTabs,
        activeGroupId: "default",
        activeTabId: nextActive,
        searchStateByTab: nextSearch,
      };
    });
    persistSafariSession(get());
  },

  // ---------------------------------------------------------------------------
  // Zoom, Find, Scroll & UI Controls
  // ---------------------------------------------------------------------------
  zoomIn: (tabId = null) => {
    const id = tabId || get().activeTabId;
    set((s) => ({
      tabs: s.tabs.map((t) =>
        t.id === id
          ? { ...t, zoom: Math.min(2, Number(((t.zoom || 1) + 0.1).toFixed(2))) }
          : t
      ),
    }));
  },

  zoomOut: (tabId = null) => {
    const id = tabId || get().activeTabId;
    set((s) => ({
      tabs: s.tabs.map((t) =>
        t.id === id
          ? { ...t, zoom: Math.max(0.6, Number(((t.zoom || 1) - 0.1).toFixed(2))) }
          : t
      ),
    }));
  },

  resetZoom: (tabId = null) => {
    const id = tabId || get().activeTabId;
    const def = get().settings.defaultZoom || 1;
    set((s) => ({
      tabs: s.tabs.map((t) => (t.id === id ? { ...t, zoom: def } : t)),
    }));
  },

  setTabScrollTop: (tabId, scrollTop) => {
    set((s) => ({
      tabs: s.tabs.map((t) => (t.id === tabId ? { ...t, scrollTop } : t)),
    }));
  },

  toggleSidebar: (section = null) => {
    set((s) => {
      if (section && (!s.sidebarOpen || s.sidebarSection !== section)) {
        return { sidebarOpen: true, sidebarSection: section };
      }
      return { sidebarOpen: !s.sidebarOpen };
    });
  },

  setSidebarSection: (section) => set({ sidebarOpen: true, sidebarSection: section }),
  setTabOverviewOpen: (open) => set({ tabOverviewOpen: Boolean(open) }),
  setSettingsOpen: (open) => set({ settingsOpen: Boolean(open) }),
  setDeveloperPanelOpen: (open) => set({ developerPanelOpen: Boolean(open) }),
  triggerAddressFocus: () =>
    set((s) => ({ addressFocusNonce: s.addressFocusNonce + 1 })),

  openFindBar: () => set({ findOpen: true }),
  closeFindBar: () =>
    set({ findOpen: false, findQuery: "", findMatchCount: 0, findActiveIndex: 0 }),
  setFindQuery: (findQuery) => set({ findQuery, findActiveIndex: 0 }),
  setFindMatchCount: (findMatchCount) =>
    set((s) => ({
      findMatchCount,
      findActiveIndex:
        findMatchCount === 0
          ? 0
          : Math.min(s.findActiveIndex, findMatchCount - 1),
    })),
  stepFindMatch: (delta) =>
    set((s) => {
      if (s.findMatchCount <= 0) return s;
      const next =
        (s.findActiveIndex + delta + s.findMatchCount) % s.findMatchCount;
      return { findActiveIndex: next };
    }),

  // ---------------------------------------------------------------------------
  // Bookmarks, Reading List, History, Downloads
  // ---------------------------------------------------------------------------
  addBookmark: ({ title, url, favicon, folderId = "favorites" }) => {
    const next = addBookmarkItem(get().bookmarks, { title, url, favicon, folderId });
    writeSafariStorage(SAFARI_STORAGE_KEYS.bookmarks, next);
    set({ bookmarks: next });
  },

  toggleCurrentBookmark: () => {
    const tab = get().getActiveTab();
    if (!tab || !tab.url || tab.url === START_PAGE_URL) return false;
    const exists = get().bookmarks.some((b) => b.url === tab.url);
    if (exists) {
      const next = removeBookmarkByUrl(get().bookmarks, tab.url);
      writeSafariStorage(SAFARI_STORAGE_KEYS.bookmarks, next);
      set({ bookmarks: next });
      return false;
    }
    const next = addBookmarkItem(get().bookmarks, {
      title: tab.customTitle || tab.title,
      url: tab.url,
      favicon: tab.favicon,
      folderId: "favorites",
    });
    writeSafariStorage(SAFARI_STORAGE_KEYS.bookmarks, next);
    set({ bookmarks: next });
    return true;
  },

  updateBookmark: (id, patch) => {
    const next = updateBookmarkItem(get().bookmarks, id, patch);
    writeSafariStorage(SAFARI_STORAGE_KEYS.bookmarks, next);
    set({ bookmarks: next });
  },

  deleteBookmark: (id) => {
    const next = removeBookmarkItem(get().bookmarks, id);
    writeSafariStorage(SAFARI_STORAGE_KEYS.bookmarks, next);
    set({ bookmarks: next });
  },

  moveBookmark: (fromId, toId) => {
    const next = reorderBookmarks(get().bookmarks, fromId, toId);
    writeSafariStorage(SAFARI_STORAGE_KEYS.bookmarks, next);
    set({ bookmarks: next });
  },

  addBookmarkFolder: (name) => {
    const next = createBookmarkFolder(get().bookmarkFolders, name);
    writeSafariStorage(SAFARI_STORAGE_KEYS.folders, next);
    set({ bookmarkFolders: next });
  },

  addToReadingList: ({ title, url, favicon }) => {
    const next = addReadingListEntry(get().readingList, { title, url, favicon });
    writeSafariStorage(SAFARI_STORAGE_KEYS.readingList, next);
    set({ readingList: next });
  },

  toggleReadingListItemRead: (id) => {
    const next = toggleReadingListRead(get().readingList, id);
    writeSafariStorage(SAFARI_STORAGE_KEYS.readingList, next);
    set({ readingList: next });
  },

  removeReadingListItem: (id) => {
    const next = removeReadingListEntry(get().readingList, id);
    writeSafariStorage(SAFARI_STORAGE_KEYS.readingList, next);
    set({ readingList: next });
  },

  removeHistoryItem: (id) => {
    const next = get().history.filter((h) => h.id !== id);
    writeSafariStorage(SAFARI_STORAGE_KEYS.history, next);
    set({ history: next });
  },

  clearHistory: () => {
    writeSafariStorage(SAFARI_STORAGE_KEYS.history, []);
    set({ history: [] });
  },

  startDownload: async (url, filename = null) => {
    await performSafariDownload({
      url,
      filename,
      onCreate: (record) => {
        set((s) => {
          const next = [record, ...s.downloads].slice(0, 40);
          writeSafariStorage(SAFARI_STORAGE_KEYS.downloads, next);
          return { downloads: next };
        });
      },
      onProgress: (id, progress, sizeBytes, mimeType) => {
        set((s) => ({
          downloads: s.downloads.map((d) =>
            d.id === id ? { ...d, progress, sizeBytes, mimeType } : d
          ),
        }));
      },
      onComplete: (id, { sizeBytes, mimeType }) => {
        set((s) => {
          const next = s.downloads.map((d) =>
            d.id === id
              ? {
                  ...d,
                  status: "completed",
                  progress: 100,
                  sizeBytes,
                  mimeType,
                  completedAt: new Date().toISOString(),
                }
              : d
          );
          writeSafariStorage(SAFARI_STORAGE_KEYS.downloads, next);
          return { downloads: next };
        });
      },
      onError: (id, error, status = "failed") => {
        set((s) => {
          const next = s.downloads.map((d) =>
            d.id === id ? { ...d, status, error, progress: 0 } : d
          );
          writeSafariStorage(SAFARI_STORAGE_KEYS.downloads, next);
          return { downloads: next };
        });
      },
    });
  },

  removeDownload: (id) => {
    const next = get().downloads.filter((d) => d.id !== id);
    writeSafariStorage(SAFARI_STORAGE_KEYS.downloads, next);
    set({ downloads: next });
  },

  clearDownloads: () => {
    writeSafariStorage(SAFARI_STORAGE_KEYS.downloads, []);
    set({ downloads: [] });
  },

  // ---------------------------------------------------------------------------
  // Settings & Data Reset
  // ---------------------------------------------------------------------------
  updateSettings: (patch) => {
    const current = get().settings;
    const next = {
      ...current,
      ...patch,
      startPage: {
        ...current.startPage,
        ...(patch.startPage || {}),
      },
    };
    writeSafariStorage(SAFARI_STORAGE_KEYS.settings, next);
    set({ settings: next });
  },

  clearAllBrowsingData: () => {
    get().closePrivateSession();
    const freshTab = createBrowserTab({ groupId: "default" });
    writeSafariStorage(SAFARI_STORAGE_KEYS.history, []);
    writeSafariStorage(SAFARI_STORAGE_KEYS.downloads, []);
    set({
      history: [],
      downloads: [],
      closedTabs: [],
      tabs: [freshTab],
      activeTabId: freshTab.id,
      activeGroupId: "default",
      searchStateByTab: {},
    });
    persistSafariSession(get());
  },

  resetBrowserSettings: () => {
    removeSafariStorage(SAFARI_STORAGE_KEYS.settings);
    const fresh = loadPersistedSafariState();
    set({ settings: fresh.settings });
  },

  syncCmsLinks: (safariLinks, projects) => {
    if (!Array.isArray(safariLinks) || safariLinks.length === 0) return;
    set((state) => {
      const cmsBookmarks = safariLinks
        .filter((l) => l.visible !== false)
        .map((l) => ({
          id: l.id,
          title: l.title,
          url: l.url,
          favicon: l.favicon || "/images/safari.png",
          folderId: l.folderId || (l.category === "project" ? "portfolio-projects" : "favorites"),
          accent: l.accent || "#007aff",
        }));
      if (Array.isArray(projects)) {
        const existingUrls = new Set(cmsBookmarks.map((b) => b.url));
        for (const p of projects) {
          if (p.visible === false || p.showInSafari === false) continue;
          const url = p.liveUrl || `portfolio://projects/${p.slug || p.id}`;
          if (!existingUrls.has(url)) {
            cmsBookmarks.push({
              id: `bm-proj-${p.slug || p.id}`,
              title: p.name || p.title,
              url,
              favicon: p.logoUrl || "/images/folder.png",
              folderId: "portfolio-projects",
              accent: "#5856d6",
            });
          }
        }
      }
      const cmsIds = new Set(cmsBookmarks.map((b) => b.id));
      const userBookmarks = state.bookmarks.filter(
        (b) => !b.id.startsWith("fav-") && !b.id.startsWith("bm-proj-") && !cmsIds.has(b.id)
      );
      return { bookmarks: [...cmsBookmarks, ...userBookmarks] };
    });
  },

  resetStoreForTests: () => {
    const fresh = loadPersistedSafariState();
    set({
      tabs: fresh.tabs,
      activeTabId: fresh.activeTabId,
      activeGroupId: fresh.activeGroupId,
      tabGroups: INITIAL_TAB_GROUPS,
      closedTabs: [],
      bookmarks: fresh.bookmarks,
      bookmarkFolders: fresh.bookmarkFolders,
      readingList: fresh.readingList,
      history: fresh.history,
      downloads: fresh.downloads,
      settings: fresh.settings,
      sidebarOpen: false,
      tabOverviewOpen: false,
      settingsOpen: false,
      developerPanelOpen: false,
      findOpen: false,
      findQuery: "",
      searchStateByTab: {},
    });
  },
}));
