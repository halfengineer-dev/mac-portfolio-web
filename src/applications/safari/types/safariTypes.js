import { START_PAGE_URL } from "../config/safariConfig.js";

let idCounter = 0;

export function generateSafariId(prefix = "sf") {
  idCounter += 1;
  return `${prefix}_${Date.now().toString(36)}_${idCounter.toString(36)}`;
}

export function createHistoryStackEntry({
  url = START_PAGE_URL,
  title = "Start Page",
  favicon = "/images/safari.png",
  pageType = "start",
  query = "",
  timestamp = new Date().toISOString(),
} = {}) {
  return {
    id: generateSafariId("nav"),
    url,
    title,
    favicon,
    pageType,
    query,
    timestamp,
  };
}

export function createBrowserTab({
  id = generateSafariId("tab"),
  groupId = "default",
  isPrivate = false,
  url = START_PAGE_URL,
  title = "Start Page",
  customTitle = null,
  favicon = "/images/safari.png",
  pageType = "start",
  query = "",
  zoom = 1,
} = {}) {
  const initialEntry = createHistoryStackEntry({
    url,
    title,
    favicon,
    pageType,
    query,
  });

  return {
    id,
    groupId,
    isPrivate,
    url,
    title,
    customTitle,
    favicon,
    pageType, // 'start' | 'search' | 'portfolio' | 'pdf' | 'external' | 'unavailable' | 'invalid'
    query,
    isLoading: false,
    loadProgress: 0,
    error: null, // { code, title, message, canOpenExternally }
    zoom,
    scrollTop: 0,
    historyStack: [initialEntry],
    historyIndex: 0,
    metadata: {
      securityLabel: url.startsWith("https://")
        ? "Secure (HTTPS)"
        : url.startsWith("portfolio://") || url.startsWith("safari://")
        ? "Internal Portfolio Resource"
        : "Standard Connection",
      embedCheck: null,
    },
  };
}

export function createHistoryRecord({
  url,
  title,
  favicon = "/images/safari.png",
  visitedAt = new Date().toISOString(),
}) {
  return {
    id: generateSafariId("hist"),
    url,
    title: title || url,
    favicon,
    visitedAt,
  };
}

export function createBookmarkRecord({
  title,
  url,
  favicon = "/images/safari.png",
  folderId = "favorites",
}) {
  return {
    id: generateSafariId("bm"),
    title: title || url,
    url,
    favicon,
    folderId,
    createdAt: new Date().toISOString(),
  };
}

export function createReadingListRecord({
  title,
  url,
  favicon = "/images/safari.png",
}) {
  return {
    id: generateSafariId("rl"),
    title: title || url,
    url,
    favicon,
    addedAt: new Date().toISOString(),
    isRead: false,
    inaccessible: false,
  };
}

export function createDownloadRecord({
  filename,
  url,
  mimeType = "application/octet-stream",
  sizeBytes = null,
  status = "in_progress", // 'in_progress' | 'completed' | 'failed' | 'unsupported'
  progress = 0,
  error = null,
}) {
  return {
    id: generateSafariId("dl"),
    filename,
    url,
    mimeType,
    sizeBytes,
    status,
    progress,
    error,
    startedAt: new Date().toISOString(),
    completedAt: status === "completed" ? new Date().toISOString() : null,
  };
}
