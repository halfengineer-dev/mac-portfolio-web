export const MOMENTS_PREFS_STORAGE_KEY = "sd_os_portfolio_moments_prefs_v1";
export const MOMENTS_SESSION_STORAGE_KEY = "sd_os_portfolio_moments_session_v1";
const MAX_HISTORY_ITEMS = 30;

export const DEFAULT_MOMENTS_PREFS = {
  enabled: true,
  allowAutomatic: true,
  soundEnabled: false,
  frequency: "balanced", // 'minimal' | 'balanced' | 'frequent'
  categories: {
    project: true,
    tips: true,
    personal: true,
    professional: true,
    engineering: true,
    easterEgg: true,
  },
  dismissedUntil: {}, // { [momentId]: number | "permanent" }
  impressionCountsTotal: {}, // { [momentId]: number }
  completedDiscoveries: [], // string[]
  snoozedUntil: null, // number | null
  hasVisitedPortfolio: false,
  history: [],
};

export const DEFAULT_MOMENTS_SESSION = {
  sessionId: "",
  startedAt: 0,
  shownIds: [],
  impressionCountsSession: {},
  shownCount: 0,
  projectShownCount: 0,
  resumeShownCount: 0,
  lastShownAt: null,
  lastCategory: null,
  lastProjectSlug: null,
  snoozedSession: false,
  openedApps: [],
  openedProjects: [],
  finderOpenedCount: 0,
  terminalOpenedCount: 0,
  spotlightUsedCount: 0,
  experienceViewed: false,
  projectsViewed: false,
  resumeOpenedOrDownloaded: false,
  aboutMacEasterEggUnlocked: false,
};

function getSafeLocalStorage(override) {
  if (override !== undefined) return override;
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage || null;
  } catch {
    return null;
  }
}

function getSafeSessionStorage(override) {
  if (override !== undefined) return override;
  if (typeof window === "undefined") return null;
  try {
    return window.sessionStorage || null;
  } catch {
    return null;
  }
}

function safeJsonParse(raw, fallback) {
  if (!raw || typeof raw !== "string") return fallback;
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
}

export function sanitizeMomentsPrefs(raw) {
  const src = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
  const d = DEFAULT_MOMENTS_PREFS;
  const catSrc = src.categories && typeof src.categories === "object" ? src.categories : {};
  const dismissedSrc =
    src.dismissedUntil && typeof src.dismissedUntil === "object" ? src.dismissedUntil : {};
  const countsSrc =
    src.impressionCountsTotal && typeof src.impressionCountsTotal === "object"
      ? src.impressionCountsTotal
      : {};

  const sanitizedDismissed = {};
  for (const [k, v] of Object.entries(dismissedSrc)) {
    if (v === "permanent" || (typeof v === "number" && Number.isFinite(v) && v > 0)) {
      sanitizedDismissed[k] = v;
    }
  }

  const sanitizedCounts = {};
  for (const [k, v] of Object.entries(countsSrc)) {
    if (typeof v === "number" && Number.isFinite(v) && v >= 0) {
      sanitizedCounts[k] = Math.floor(v);
    }
  }

  return {
    enabled: typeof src.enabled === "boolean" ? src.enabled : d.enabled,
    allowAutomatic:
      typeof src.allowAutomatic === "boolean" ? src.allowAutomatic : d.allowAutomatic,
    soundEnabled: typeof src.soundEnabled === "boolean" ? src.soundEnabled : d.soundEnabled,
    frequency: ["minimal", "balanced", "frequent"].includes(src.frequency)
      ? src.frequency
      : d.frequency,
    categories: {
      project: typeof catSrc.project === "boolean" ? catSrc.project : d.categories.project,
      tips: typeof catSrc.tips === "boolean" ? catSrc.tips : d.categories.tips,
      personal: typeof catSrc.personal === "boolean" ? catSrc.personal : d.categories.personal,
      professional:
        typeof catSrc.professional === "boolean"
          ? catSrc.professional
          : d.categories.professional,
      engineering:
        typeof catSrc.engineering === "boolean"
          ? catSrc.engineering
          : d.categories.engineering,
      easterEgg:
        typeof catSrc.easterEgg === "boolean" ? catSrc.easterEgg : d.categories.easterEgg,
    },
    dismissedUntil: sanitizedDismissed,
    impressionCountsTotal: sanitizedCounts,
    completedDiscoveries: Array.isArray(src.completedDiscoveries)
      ? src.completedDiscoveries.filter((x) => typeof x === "string").slice(0, 100)
      : [],
    snoozedUntil:
      typeof src.snoozedUntil === "number" && Number.isFinite(src.snoozedUntil)
        ? src.snoozedUntil
        : null,
    hasVisitedPortfolio: Boolean(src.hasVisitedPortfolio),
    history: Array.isArray(src.history)
      ? src.history
          .filter((h) => h && typeof h === "object" && h.instanceId && h.momentId)
          .slice(0, MAX_HISTORY_ITEMS)
      : [],
  };
}

export function sanitizeMomentsSession(raw, now = Date.now()) {
  const src = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
  const countsSrc =
    src.impressionCountsSession && typeof src.impressionCountsSession === "object"
      ? src.impressionCountsSession
      : {};
  const sanitizedCounts = {};
  for (const [k, v] of Object.entries(countsSrc)) {
    if (typeof v === "number" && Number.isFinite(v) && v >= 0) {
      sanitizedCounts[k] = Math.floor(v);
    }
  }

  return {
    sessionId:
      typeof src.sessionId === "string" && src.sessionId
        ? src.sessionId
        : `sess-${now.toString(36)}`,
    startedAt:
      typeof src.startedAt === "number" && Number.isFinite(src.startedAt) && src.startedAt > 0
        ? src.startedAt
        : now,
    shownIds: Array.isArray(src.shownIds)
      ? src.shownIds.filter((x) => typeof x === "string")
      : [],
    impressionCountsSession: sanitizedCounts,
    shownCount:
      typeof src.shownCount === "number" && Number.isFinite(src.shownCount)
        ? Math.max(0, Math.floor(src.shownCount))
        : 0,
    projectShownCount:
      typeof src.projectShownCount === "number" && Number.isFinite(src.projectShownCount)
        ? Math.max(0, Math.floor(src.projectShownCount))
        : 0,
    resumeShownCount:
      typeof src.resumeShownCount === "number" && Number.isFinite(src.resumeShownCount)
        ? Math.max(0, Math.floor(src.resumeShownCount))
        : 0,
    lastShownAt:
      typeof src.lastShownAt === "number" && Number.isFinite(src.lastShownAt)
        ? src.lastShownAt
        : null,
    lastCategory: typeof src.lastCategory === "string" ? src.lastCategory : null,
    lastProjectSlug: typeof src.lastProjectSlug === "string" ? src.lastProjectSlug : null,
    snoozedSession: Boolean(src.snoozedSession),
    openedApps: Array.isArray(src.openedApps)
      ? src.openedApps.filter((x) => typeof x === "string")
      : [],
    openedProjects: Array.isArray(src.openedProjects)
      ? src.openedProjects.filter((x) => typeof x === "string")
      : [],
    finderOpenedCount:
      typeof src.finderOpenedCount === "number" ? Math.max(0, Math.floor(src.finderOpenedCount)) : 0,
    terminalOpenedCount:
      typeof src.terminalOpenedCount === "number"
        ? Math.max(0, Math.floor(src.terminalOpenedCount))
        : 0,
    spotlightUsedCount:
      typeof src.spotlightUsedCount === "number"
        ? Math.max(0, Math.floor(src.spotlightUsedCount))
        : 0,
    experienceViewed: Boolean(src.experienceViewed),
    projectsViewed: Boolean(src.projectsViewed),
    resumeOpenedOrDownloaded: Boolean(src.resumeOpenedOrDownloaded),
    aboutMacEasterEggUnlocked: Boolean(src.aboutMacEasterEggUnlocked),
  };
}

export function loadMomentsPrefs(storageOverride) {
  const storage = getSafeLocalStorage(storageOverride);
  if (!storage) return sanitizeMomentsPrefs(DEFAULT_MOMENTS_PREFS);
  try {
    const raw = storage.getItem(MOMENTS_PREFS_STORAGE_KEY);
    return sanitizeMomentsPrefs(safeJsonParse(raw, DEFAULT_MOMENTS_PREFS));
  } catch {
    return sanitizeMomentsPrefs(DEFAULT_MOMENTS_PREFS);
  }
}

export function saveMomentsPrefs(prefs, storageOverride) {
  const storage = getSafeLocalStorage(storageOverride);
  if (!storage) return;
  try {
    storage.setItem(MOMENTS_PREFS_STORAGE_KEY, JSON.stringify(sanitizeMomentsPrefs(prefs)));
  } catch {
    // Ignore storage quota or private browsing errors
  }
}

export function loadMomentsSession(storageOverride, now = Date.now()) {
  const storage = getSafeSessionStorage(storageOverride);
  if (!storage) return sanitizeMomentsSession(DEFAULT_MOMENTS_SESSION, now);
  try {
    const raw = storage.getItem(MOMENTS_SESSION_STORAGE_KEY);
    return sanitizeMomentsSession(safeJsonParse(raw, DEFAULT_MOMENTS_SESSION), now);
  } catch {
    return sanitizeMomentsSession(DEFAULT_MOMENTS_SESSION, now);
  }
}

export function saveMomentsSession(session, storageOverride) {
  const storage = getSafeSessionStorage(storageOverride);
  if (!storage) return;
  try {
    storage.setItem(MOMENTS_SESSION_STORAGE_KEY, JSON.stringify(sanitizeMomentsSession(session)));
  } catch {
    // Ignore storage errors
  }
}
