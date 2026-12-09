import { MAX_TAB_HISTORY_STACK } from "../config/safariConfig.js";
import { createHistoryStackEntry } from "../types/safariTypes.js";
import { getSecurityInfo } from "./URLResolver.js";

export function canTabGoBack(tab) {
  return Boolean(tab && Array.isArray(tab.historyStack) && tab.historyIndex > 0);
}

export function canTabGoForward(tab) {
  return Boolean(
    tab &&
      Array.isArray(tab.historyStack) &&
      tab.historyIndex < tab.historyStack.length - 1
  );
}

export function pushNavigationEntry(tab, target, { replace = false } = {}) {
  const stack = Array.isArray(tab.historyStack) ? [...tab.historyStack] : [];
  const current = stack[tab.historyIndex];

  const entry = createHistoryStackEntry({
    url: target.url,
    title: target.title || target.url,
    favicon: target.favicon || "/images/safari.png",
    pageType: target.pageType || "external",
    query: target.query || "",
  });

  let nextStack;
  let nextIndex;

  if (replace && stack.length > 0) {
    stack[tab.historyIndex] = entry;
    nextStack = stack;
    nextIndex = tab.historyIndex;
  } else if (current && current.url === entry.url && current.pageType === entry.pageType) {
    // Navigating to same URL updates current entry rather than bloating stack
    stack[tab.historyIndex] = { ...current, ...entry, id: current.id };
    nextStack = stack;
    nextIndex = tab.historyIndex;
  } else {
    const truncated = stack.slice(0, tab.historyIndex + 1);
    truncated.push(entry);
    if (truncated.length > MAX_TAB_HISTORY_STACK) {
      truncated.shift();
    }
    nextStack = truncated;
    nextIndex = nextStack.length - 1;
  }

  return {
    ...tab,
    url: entry.url,
    title: entry.title,
    favicon: entry.favicon,
    pageType: entry.pageType,
    query: entry.query,
    error: target.error || null,
    historyStack: nextStack,
    historyIndex: nextIndex,
    metadata: {
      ...tab.metadata,
      security: getSecurityInfo(entry.url),
    },
  };
}

export function stepTabBack(tab) {
  if (!canTabGoBack(tab)) return tab;
  const nextIndex = tab.historyIndex - 1;
  const entry = tab.historyStack[nextIndex];
  return {
    ...tab,
    url: entry.url,
    title: entry.title,
    favicon: entry.favicon,
    pageType: entry.pageType,
    query: entry.query || "",
    error: null,
    isLoading: entry.pageType === "external",
    loadProgress: entry.pageType === "external" ? 25 : 100,
    historyIndex: nextIndex,
    metadata: {
      ...tab.metadata,
      security: getSecurityInfo(entry.url),
    },
  };
}

export function stepTabForward(tab) {
  if (!canTabGoForward(tab)) return tab;
  const nextIndex = tab.historyIndex + 1;
  const entry = tab.historyStack[nextIndex];
  return {
    ...tab,
    url: entry.url,
    title: entry.title,
    favicon: entry.favicon,
    pageType: entry.pageType,
    query: entry.query || "",
    error: null,
    isLoading: entry.pageType === "external",
    loadProgress: entry.pageType === "external" ? 25 : 100,
    historyIndex: nextIndex,
    metadata: {
      ...tab.metadata,
      security: getSecurityInfo(entry.url),
    },
  };
}

export function updateCurrentTabMeta(tab, patch = {}) {
  const stack = Array.isArray(tab.historyStack) ? [...tab.historyStack] : [];
  if (stack[tab.historyIndex]) {
    stack[tab.historyIndex] = {
      ...stack[tab.historyIndex],
      ...(patch.title ? { title: patch.title } : {}),
      ...(patch.favicon ? { favicon: patch.favicon } : {}),
      ...(patch.pageType ? { pageType: patch.pageType } : {}),
    };
  }
  return {
    ...tab,
    ...patch,
    historyStack: stack,
    metadata: {
      ...tab.metadata,
      ...(patch.metadata || {}),
    },
  };
}
