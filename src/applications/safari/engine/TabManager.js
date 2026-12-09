import { MAX_CLOSED_TABS, START_PAGE_URL } from "../config/safariConfig.js";
import { createBrowserTab, generateSafariId } from "../types/safariTypes.js";
import { resolveAddressInput } from "./URLResolver.js";

export function createTabFromTarget(rawUrlOrTarget, options = {}) {
  const resolved =
    typeof rawUrlOrTarget === "string"
      ? resolveAddressInput(rawUrlOrTarget)
      : rawUrlOrTarget || resolveAddressInput(START_PAGE_URL);

  return createBrowserTab({
    groupId: options.groupId || "default",
    isPrivate: Boolean(options.isPrivate),
    url: resolved.url,
    title: resolved.title,
    favicon: resolved.favicon || "/images/safari.png",
    pageType: resolved.pageType,
    query: resolved.query || "",
    zoom: options.zoom || 1,
  });
}

export function getTabsForGroup(tabs, groupId) {
  return tabs.filter((t) => t.groupId === groupId);
}

export function addTabToState(state, rawUrl = START_PAGE_URL, options = {}) {
  const groupId = options.groupId || state.activeGroupId || "default";
  const group = state.tabGroups.find((g) => g.id === groupId);
  const isPrivate = Boolean(options.isPrivate ?? group?.isPrivate);

  const tab = createTabFromTarget(rawUrl, {
    groupId,
    isPrivate,
    zoom: options.zoom ?? state.settings.defaultZoom ?? 1,
  });

  if (resolvedNeedsLoading(tab.pageType)) {
    tab.isLoading = true;
    tab.loadProgress = 20;
  }

  const nextTabs = [...state.tabs, tab];
  return {
    tabs: nextTabs,
    activeGroupId: groupId,
    activeTabId: options.background ? state.activeTabId : tab.id,
    newTab: tab,
  };
}

function resolvedNeedsLoading(pageType) {
  return pageType === "external" || pageType === "search";
}

export function closeTabInState(state, tabId) {
  const target = state.tabs.find((t) => t.id === tabId);
  if (!target) return null;

  const groupTabs = state.tabs.filter((t) => t.groupId === target.groupId);
  const idxInGroup = groupTabs.findIndex((t) => t.id === tabId);

  const remaining = state.tabs.filter((t) => t.id !== tabId);

  // Never persist or allow restoring private tabs into non-private recently-closed stack
  const closedTabs = target.isPrivate
    ? state.closedTabs
    : [
        {
          url: target.url,
          title: target.title,
          favicon: target.favicon,
          pageType: target.pageType,
          query: target.query,
          groupId: target.groupId,
          closedAt: new Date().toISOString(),
        },
        ...state.closedTabs,
      ].slice(0, MAX_CLOSED_TABS);

  const remainingInGroup = remaining.filter((t) => t.groupId === target.groupId);

  // If the last tab in a group is closed, spawn a fresh Start Page in that group
  let finalTabs = remaining;
  let nextActiveTabId = state.activeTabId;

  if (remainingInGroup.length === 0) {
    const replacement = createBrowserTab({
      groupId: target.groupId,
      isPrivate: target.isPrivate,
      zoom: state.settings.defaultZoom || 1,
    });
    finalTabs = [...remaining, replacement];
    nextActiveTabId = replacement.id;
  } else if (state.activeTabId === tabId) {
    const neighbor =
      remainingInGroup[Math.min(idxInGroup, remainingInGroup.length - 1)] ||
      remainingInGroup[0];
    nextActiveTabId = neighbor.id;
  }

  return {
    tabs: finalTabs,
    activeTabId: nextActiveTabId,
    closedTabs,
    wasOnlyTabInWindow: state.tabs.length === 1,
  };
}

export function duplicateTabInState(state, tabId) {
  const source = state.tabs.find((t) => t.id === tabId);
  if (!source) return null;

  const copy = {
    ...source,
    id: generateSafariId("tab"),
    historyStack: source.historyStack.map((entry) => ({
      ...entry,
      id: generateSafariId("nav"),
    })),
    isLoading: false,
    loadProgress: 100,
  };

  const idx = state.tabs.findIndex((t) => t.id === tabId);
  const nextTabs = [...state.tabs];
  nextTabs.splice(idx + 1, 0, copy);

  return {
    tabs: nextTabs,
    activeTabId: copy.id,
  };
}

export function reorderTabsInGroup(tabs, groupId, fromIndex, toIndex) {
  const groupTabs = tabs.filter((t) => t.groupId === groupId);
  const otherTabs = tabs.filter((t) => t.groupId !== groupId);

  if (
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= groupTabs.length ||
    toIndex >= groupTabs.length ||
    fromIndex === toIndex
  ) {
    return tabs;
  }

  const reordered = [...groupTabs];
  const [moved] = reordered.splice(fromIndex, 1);
  reordered.splice(toIndex, 0, moved);

  return [...otherTabs, ...reordered];
}
