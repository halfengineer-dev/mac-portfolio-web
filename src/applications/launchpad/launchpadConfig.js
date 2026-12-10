import {
  APP_CATEGORIES,
  APP_REGISTRY,
  APP_REGISTRY_BY_ID,
  LAUNCHPAD_ELIGIBLE_APP_IDS,
} from "../../constants/appRegistry.js";

const VALID_LAUNCHPAD_SET = new Set(LAUNCHPAD_ELIGIBLE_APP_IDS);
const VALID_CATEGORY_SET = new Set(APP_CATEGORIES);

export const LAUNCHPAD_MIN_COLUMNS = 4;
export const LAUNCHPAD_MAX_COLUMNS = 7;
export const LAUNCHPAD_MIN_ICON_SIZE = 52;
export const LAUNCHPAD_MAX_ICON_SIZE = 92;

/**
 * @returns {import("../../types/cms").LaunchpadConfig}
 */
export function buildDefaultLaunchpadConfig() {
  /** @type {Record<string, import("../../types/cms").LaunchpadAppSettings>} */
  const apps = {};
  for (const app of APP_REGISTRY) {
    if (!VALID_LAUNCHPAD_SET.has(app.id)) continue;
    apps[app.id] = {
      id: app.id,
      visibleInLaunchpad: true,
      name: app.name,
      category: app.category,
      description: app.description,
      keywords: [...(app.keywords || [])],
      order: app.displayOrder,
    };
  }

  return {
    desktopColumns: 6,
    iconSize: 72,
    showPageIndicators: true,
    apps,
    folders: [
      {
        id: "my-projects",
        name: "My Projects",
        appIds: ["jikeleza", "swairaj", "faceonn"],
        order: 0,
      },
    ],
    pages: [
      [
        "finder",
        "safari",
        "terminal",
        "calendar",
        "weather",
        "music",
        "photos",
        "contact",
        "resume",
        "appStore",
        "systemSettings",
        "recruiter",
        "folder:my-projects",
      ],
      ["aboutThisMac", "portfolioHelp", "trash"],
    ],
  };
}

function clampInt(val, min, max, fallback) {
  const num = Number(val);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(min, Math.min(max, Math.round(num)));
}

function sanitizeText(val, maxLen = 120, fallback = "") {
  if (typeof val !== "string") return fallback;
  const trimmed = val.trim().replace(/\s+/g, " ");
  return trimmed ? trimmed.slice(0, maxLen) : fallback;
}

function sanitizeKeywords(list, fallback = []) {
  if (!Array.isArray(list)) return [...fallback];
  const seen = new Set();
  const out = [];
  for (const item of list) {
    if (typeof item !== "string") continue;
    const clean = item.trim().toLowerCase().slice(0, 48);
    if (clean && !seen.has(clean)) {
      seen.add(clean);
      out.push(clean);
    }
    if (out.length >= 24) break;
  }
  return out;
}

/**
 * Normalizes raw CMS/persisted Launchpad configuration against the centralized
 * APP_REGISTRY so invalid app IDs, nested folders, or broken pages never occur.
 * @param {Partial<import("../../types/cms").LaunchpadConfig> | null} [rawConfig]
 * @returns {import("../../types/cms").LaunchpadConfig}
 */
export function normalizeLaunchpadConfig(rawConfig = null) {
  const defaults = buildDefaultLaunchpadConfig();
  const src = rawConfig && typeof rawConfig === "object" && !Array.isArray(rawConfig) ? rawConfig : {};

  const desktopColumns = clampInt(
    src.desktopColumns,
    LAUNCHPAD_MIN_COLUMNS,
    LAUNCHPAD_MAX_COLUMNS,
    defaults.desktopColumns
  );
  const iconSize = clampInt(
    src.iconSize,
    LAUNCHPAD_MIN_ICON_SIZE,
    LAUNCHPAD_MAX_ICON_SIZE,
    defaults.iconSize
  );
  const showPageIndicators =
    typeof src.showPageIndicators === "boolean"
      ? src.showPageIndicators
      : defaults.showPageIndicators;

  // Normalize per-app overrides strictly for registered Launchpad apps
  /** @type {Record<string, import("../../types/cms").LaunchpadAppSettings>} */
  const apps = {};
  const rawApps = src.apps && typeof src.apps === "object" ? src.apps : {};
  for (const appId of LAUNCHPAD_ELIGIBLE_APP_IDS) {
    const reg = APP_REGISTRY_BY_ID[appId];
    const defApp = defaults.apps[appId];
    const cand = rawApps[appId] && typeof rawApps[appId] === "object" ? rawApps[appId] : {};
    apps[appId] = {
      id: appId,
      visibleInLaunchpad:
        typeof cand.visibleInLaunchpad === "boolean"
          ? cand.visibleInLaunchpad
          : defApp.visibleInLaunchpad,
      name: sanitizeText(cand.name, 48, reg.name),
      category: VALID_CATEGORY_SET.has(cand.category) ? cand.category : reg.category,
      description: sanitizeText(cand.description, 200, reg.description),
      keywords:
        Array.isArray(cand.keywords) && cand.keywords.length > 0
          ? sanitizeKeywords(cand.keywords, reg.keywords)
          : [...defApp.keywords],
      order: Number.isFinite(Number(cand.order)) ? Number(cand.order) : defApp.order,
    };
  }

  // Normalize folders (only registered visible/eligible apps, no duplicates across folders)
  const rawFolders = Array.isArray(src.folders) ? src.folders : defaults.folders;
  const seenFolderIds = new Set();
  const assignedToFolder = new Set();
  const folders = [];

  for (let i = 0; i < rawFolders.length; i += 1) {
    const f = rawFolders[i];
    if (!f || typeof f !== "object") continue;
    const rawId = typeof f.id === "string" ? f.id.trim().toLowerCase().replace(/[^a-z0-9-_]/g, "") : "";
    const folderId = rawId || `folder-${i + 1}`;
    if (seenFolderIds.has(folderId)) continue;
    seenFolderIds.add(folderId);

    const name = sanitizeText(f.name, 40, "Folder");
    const appIds = [];
    if (Array.isArray(f.appIds)) {
      for (const appId of f.appIds) {
        if (
          typeof appId === "string" &&
          VALID_LAUNCHPAD_SET.has(appId) &&
          !assignedToFolder.has(appId)
        ) {
          assignedToFolder.add(appId);
          appIds.push(appId);
        }
      }
    }
    folders.push({
      id: folderId,
      name,
      appIds,
      order: Number.isFinite(Number(f.order)) ? Number(f.order) : i,
    });
  }
  folders.sort((a, b) => a.order - b.order);
  const folderById = new Map(folders.map((f) => [f.id, f]));

  // Normalize pages: deduplicate tokens, remove invalid entries, ensure all visible apps appear
  const rawPages = Array.isArray(src.pages) ? src.pages : defaults.pages;
  const seenTokens = new Set();
  const pages = [];

  for (const page of rawPages) {
    if (!Array.isArray(page)) continue;
    const cleanPage = [];
    for (const token of page) {
      if (typeof token !== "string" || seenTokens.has(token)) continue;
      if (token.startsWith("folder:")) {
        const fId = token.slice("folder:".length);
        const folder = folderById.get(fId);
        if (!folder) continue;
        // Keep folder token only if it has at least 1 visible app
        const hasVisible = folder.appIds.some((aid) => apps[aid]?.visibleInLaunchpad !== false);
        if (!hasVisible) continue;
        seenTokens.add(token);
        cleanPage.push(token);
      } else if (VALID_LAUNCHPAD_SET.has(token) && !assignedToFolder.has(token)) {
        if (apps[token]?.visibleInLaunchpad === false) continue;
        seenTokens.add(token);
        cleanPage.push(token);
      }
    }
    if (cleanPage.length > 0) {
      pages.push(cleanPage);
    }
  }

  // Append any missing folders with visible apps
  for (const folder of folders) {
    const token = `folder:${folder.id}`;
    const hasVisible = folder.appIds.some((aid) => apps[aid]?.visibleInLaunchpad !== false);
    if (hasVisible && !seenTokens.has(token)) {
      seenTokens.add(token);
      if (pages.length === 0) pages.push([]);
      pages[pages.length - 1].push(token);
    }
  }

  // Append any visible standalone apps not placed in a folder or page yet
  const orderedVisibleIds = [...LAUNCHPAD_ELIGIBLE_APP_IDS]
    .filter((id) => apps[id]?.visibleInLaunchpad !== false)
    .sort((a, b) => (apps[a]?.order ?? 0) - (apps[b]?.order ?? 0));

  for (const appId of orderedVisibleIds) {
    if (assignedToFolder.has(appId) || seenTokens.has(appId)) continue;
    seenTokens.add(appId);
    if (pages.length === 0) pages.push([]);
    pages[pages.length - 1].push(appId);
  }

  return {
    desktopColumns,
    iconSize,
    showPageIndicators,
    apps,
    folders,
    pages: pages.filter((p) => p.length > 0),
  };
}

/**
 * Resolves live Launchpad application definitions by merging APP_REGISTRY,
 * Dock CMS overrides (names/icons), and Launchpad config overrides.
 */
export function resolveLaunchpadAppsMap({ launchpadConfig, dockCmsList = [] } = {}) {
  const normalized = normalizeLaunchpadConfig(launchpadConfig);
  const dockById = new Map();
  if (Array.isArray(dockCmsList)) {
    for (const item of dockCmsList) {
      if (item?.id) dockById.set(item.id, item);
    }
  }

  const map = {};
  for (const appId of LAUNCHPAD_ELIGIBLE_APP_IDS) {
    const base = APP_REGISTRY_BY_ID[appId];
    const lpOverride = normalized.apps[appId] || {};
    const dockOverride = dockById.get(appId);

    const hasCustomUploadedIcon = Boolean(
      dockOverride?.icon && dockOverride.icon !== base.icon
    );

    map[appId] = {
      ...base,
      name: lpOverride.name || dockOverride?.name || base.name,
      icon: dockOverride?.icon || base.icon,
      iconOverride: hasCustomUploadedIcon,
      category: lpOverride.category || base.category,
      description: lpOverride.description || dockOverride?.description || base.description,
      keywords: lpOverride.keywords || base.keywords,
      visibleInLaunchpad: lpOverride.visibleInLaunchpad !== false,
      order: lpOverride.order ?? base.displayOrder,
    };
  }
  return { normalizedConfig: normalized, appsById: map };
}

/**
 * Computes responsive grid dimensions so Launchpad never overflows vertically or horizontally
 * across 360x800, 390x844, 768x1024, 1280x800, 1440x900, and 1920x1080+.
 */
export function computeResponsiveGridMetrics({
  viewportWidth = 1440,
  viewportHeight = 900,
  desktopColumns = 6,
  iconSize = 72,
} = {}) {
  const safeCols = clampInt(desktopColumns, LAUNCHPAD_MIN_COLUMNS, LAUNCHPAD_MAX_COLUMNS, 6);
  const safeIcon = clampInt(iconSize, LAUNCHPAD_MIN_ICON_SIZE, LAUNCHPAD_MAX_ICON_SIZE, 72);

  let columns = safeCols;
  let effectiveIconSize = safeIcon;

  if (viewportWidth < 420) {
    columns = 3;
    effectiveIconSize = Math.min(safeIcon, 56);
  } else if (viewportWidth < 640) {
    columns = 3;
    effectiveIconSize = Math.min(safeIcon, 60);
  } else if (viewportWidth < 900) {
    columns = Math.min(safeCols, 4);
    effectiveIconSize = Math.min(safeIcon, 64);
  } else if (viewportWidth < 1180) {
    columns = Math.min(safeCols, 5);
    effectiveIconSize = Math.min(safeIcon, 68);
  }

  // Reserve vertical space for MenuBar (32), search header (76), page dots (42), Dock (104), and breathing padding
  const reservedVertical = viewportWidth < 640 ? 228 : 264;
  const availableHeight = Math.max(240, viewportHeight - reservedVertical);
  const rowHeight = effectiveIconSize + (viewportWidth < 640 ? 48 : 56);
  const maxRowsByHeight = Math.max(2, Math.floor(availableHeight / rowHeight));
  const rows = Math.min(4, maxRowsByHeight);
  const perPage = Math.max(6, columns * rows);

  return {
    columns,
    rows,
    perPage,
    effectiveIconSize,
  };
}

/**
 * Applies visitor-specific layout overrides (pages/folders) onto the published CMS config
 * while respecting admin visibility rules and chunking pages to fit `perPage`.
 */
export function buildEffectiveLaunchpadPages({
  normalizedConfig,
  appsById,
  visitorLayout = null,
  perPage = 18,
  isMobile = false,
}) {
  const baseSource =
    visitorLayout && typeof visitorLayout === "object"
      ? normalizeLaunchpadConfig({
          ...normalizedConfig,
          folders: Array.isArray(visitorLayout.folders)
            ? visitorLayout.folders
            : normalizedConfig.folders,
          pages: Array.isArray(visitorLayout.pages)
            ? visitorLayout.pages
            : normalizedConfig.pages,
        })
      : normalizedConfig;

  const folderMap = new Map(baseSource.folders.map((f) => [f.id, f]));
  const rawPages = baseSource.pages;
  const resolvedPages = [];

  for (const pageTokens of rawPages) {
    const pageItems = [];
    for (const token of pageTokens) {
      if (token.startsWith("folder:")) {
        const folderId = token.slice("folder:".length);
        const folder = folderMap.get(folderId);
        if (!folder) continue;
        const folderApps = folder.appIds
          .map((id) => appsById[id])
          .filter((a) => a && a.visibleInLaunchpad && (!isMobile || a.mobileCompatible !== false));
        if (folderApps.length === 0) continue;
        pageItems.push({
          type: "folder",
          token,
          id: folder.id,
          name: folder.name,
          apps: folderApps,
        });
      } else {
        const app = appsById[token];
        if (!app || !app.visibleInLaunchpad || (isMobile && app.mobileCompatible === false)) {
          continue;
        }
        pageItems.push({
          type: "app",
          token,
          id: app.id,
          app,
        });
      }
    }

    // Chunk any page exceeding current viewport capacity without creating empty pages
    for (let i = 0; i < pageItems.length; i += perPage) {
      const slice = pageItems.slice(i, i + perPage);
      if (slice.length > 0) {
        resolvedPages.push(slice);
      }
    }
  }

  return {
    pages: resolvedPages,
    folders: baseSource.folders,
    rawPages: baseSource.pages,
  };
}

/**
 * Case-insensitive partial search across name, category, description, and keywords.
 * Searches all visible Launchpad apps (including those inside folders).
 */
export function searchLaunchpadApps(query, appsById, { isMobile = false } = {}) {
  const q = String(query || "").trim().toLowerCase();
  if (!q) return [];

  const matches = [];
  for (const app of Object.values(appsById)) {
    if (!app || !app.visibleInLaunchpad) continue;
    if (isMobile && app.mobileCompatible === false) continue;

    const nameLower = (app.name || "").toLowerCase();
    const catLower = (app.category || "").toLowerCase();
    const descLower = (app.description || "").toLowerCase();
    const kwLower = (app.keywords || []).join(" ").toLowerCase();

    let score = 0;
    if (nameLower === q) score += 120;
    else if (nameLower.startsWith(q)) score += 80;
    else if (nameLower.includes(q)) score += 55;
    if (catLower.includes(q)) score += 30;
    if (kwLower.includes(q)) score += 25;
    if (descLower.includes(q)) score += 15;

    if (score > 0) {
      matches.push({ app, score });
    }
  }

  matches.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return (a.app.order ?? 0) - (b.app.order ?? 0);
  });

  return matches.map((m) => m.app);
}

// ---------------------------------------------------------------------------
// Visitor Drag-and-Drop Organization Helpers (Immutable & Pure)
// ---------------------------------------------------------------------------

export function reorderLaunchpadToken({ pages, folders }, sourceToken, targetToken) {
  if (!sourceToken || !targetToken || sourceToken === targetToken) {
    return { pages, folders };
  }

  let sourcePos = null;
  let targetPos = null;
  const nextPages = pages.map((p, pIdx) =>
    p.map((tok, iIdx) => {
      if (tok === sourceToken) sourcePos = { pIdx, iIdx };
      if (tok === targetToken) targetPos = { pIdx, iIdx };
      return tok;
    })
  );

  if (!sourcePos || !targetPos) return { pages, folders };

  nextPages[sourcePos.pIdx].splice(sourcePos.iIdx, 1);
  // Adjust target index if moving forward within the same page
  const insertIdx =
    sourcePos.pIdx === targetPos.pIdx && sourcePos.iIdx < targetPos.iIdx
      ? targetPos.iIdx
      : targetPos.iIdx;
  nextPages[targetPos.pIdx].splice(insertIdx, 0, sourceToken);

  return {
    pages: nextPages.filter((p) => p.length > 0),
    folders,
  };
}

export function moveTokenToPage({ pages, folders }, sourceToken, targetPageIdx) {
  if (!sourceToken) return { pages, folders };
  const nextPages = pages.map((p) => p.filter((t) => t !== sourceToken));
  while (nextPages.length <= targetPageIdx) {
    nextPages.push([]);
  }
  nextPages[targetPageIdx].push(sourceToken);
  return {
    pages: nextPages.filter((p) => p.length > 0),
    folders,
  };
}

export function createFolderFromTwoApps(
  { pages, folders },
  sourceAppId,
  targetAppId,
  folderName = "New Folder"
) {
  if (
    !sourceAppId ||
    !targetAppId ||
    sourceAppId === targetAppId ||
    sourceAppId.startsWith("folder:") ||
    targetAppId.startsWith("folder:")
  ) {
    return { pages, folders };
  }

  const existingIds = new Set(folders.map((f) => f.id));
  let counter = folders.length + 1;
  let newId = `folder-${counter}`;
  while (existingIds.has(newId)) {
    counter += 1;
    newId = `folder-${counter}`;
  }

  const folderToken = `folder:${newId}`;
  const nextFolders = [
    ...folders,
    {
      id: newId,
      name: sanitizeText(folderName, 40, "New Folder"),
      appIds: [targetAppId, sourceAppId],
      order: folders.length,
    },
  ];

  const nextPages = pages
    .map((p) =>
      p
        .filter((t) => t !== sourceAppId)
        .map((t) => (t === targetAppId ? folderToken : t))
    )
    .filter((p) => p.length > 0);

  return {
    pages: nextPages,
    folders: nextFolders,
  };
}

export function addAppToExistingFolder({ pages, folders }, appId, folderId) {
  if (!appId || !folderId || appId.startsWith("folder:")) {
    return { pages, folders };
  }
  const targetFolder = folders.find((f) => f.id === folderId);
  if (!targetFolder || targetFolder.appIds.includes(appId)) {
    return { pages, folders };
  }

  const nextFolders = folders.map((f) =>
    f.id === folderId
      ? { ...f, appIds: [...f.appIds, appId] }
      : { ...f, appIds: f.appIds.filter((id) => id !== appId) }
  );

  const nextPages = pages
    .map((p) => p.filter((t) => t !== appId))
    .filter((p) => p.length > 0);

  return {
    pages: nextPages,
    folders: nextFolders,
  };
}

export function removeAppFromLaunchpadFolder(
  { pages, folders },
  appId,
  folderId,
  targetPageIdx = 0
) {
  if (!appId || !folderId) return { pages, folders };
  const folder = folders.find((f) => f.id === folderId);
  if (!folder || !folder.appIds.includes(appId)) return { pages, folders };

  const remaining = folder.appIds.filter((id) => id !== appId);
  const folderToken = `folder:${folderId}`;

  // If folder would be left with 0 apps (or 1 app), dissolve folder cleanly or keep 1?
  // In macOS Launchpad, removing the last app dissolves the folder; keeping 1+ or dissolving at 0 is very clean.
  let nextFolders;
  let nextPages = pages.map((p) => [...p]);

  if (remaining.length === 0) {
    nextFolders = folders.filter((f) => f.id !== folderId);
    nextPages = nextPages.map((p) => p.filter((t) => t !== folderToken));
  } else {
    nextFolders = folders.map((f) =>
      f.id === folderId ? { ...f, appIds: remaining } : f
    );
  }

  const clampedIdx = Math.max(0, Math.min(targetPageIdx, nextPages.length));
  if (!nextPages[clampedIdx]) nextPages[clampedIdx] = [];
  nextPages[clampedIdx].push(appId);

  return {
    pages: nextPages.filter((p) => p.length > 0),
    folders: nextFolders,
  };
}

export function renameFolderInLayout({ pages, folders }, folderId, newName) {
  const clean = sanitizeText(newName, 40, "");
  if (!clean) return { pages, folders };
  return {
    pages,
    folders: folders.map((f) => (f.id === folderId ? { ...f, name: clean } : f)),
  };
}
