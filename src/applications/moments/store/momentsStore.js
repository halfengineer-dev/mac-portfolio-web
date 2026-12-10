import { create } from "zustand";
import { trackPortfolioMomentEvent } from "../../../services/cmsClient";
import { useCmsStore } from "../../../store/cmsStore";
import { shouldDeliverNotification, useDesktopStore } from "../../../store/desktopStore";
import {
  DEFAULT_MOMENTS_PREFS,
  DEFAULT_MOMENTS_SESSION,
  loadMomentsPrefs,
  loadMomentsSession,
  sanitizeMomentsPrefs,
  sanitizeMomentsSession,
  saveMomentsPrefs,
  saveMomentsSession,
} from "../engine/momentsPersistence";
import { resolveMomentDestination } from "../engine/momentsEngine";
import { playSubtleMomentChime } from "../utils/momentSound";

const MAX_HISTORY_ITEMS = 30;

function updatePrefsAndSave(set, get, updater) {
  const nextPrefs = sanitizeMomentsPrefs(updater(get().prefs));
  saveMomentsPrefs(nextPrefs);
  set({ prefs: nextPrefs });
  return nextPrefs;
}

function updateSessionAndSave(set, get, updater) {
  const nextSession = sanitizeMomentsSession(updater(get().session));
  saveMomentsSession(nextSession);
  set({ session: nextSession });
  return nextSession;
}

const initialPrefs = loadMomentsPrefs();
const initialSession = loadMomentsSession();

export const useMomentsStore = create((set, get) => ({
  prefs: initialPrefs,
  session: initialSession,
  activeMoment: null, // { instanceId, moment, shownAt, stepIndex, source }
  lastActivityAt: Date.now(),
  lastKeystrokeAt: 0,
  isIdle: false,
  isPaused: false,

  markPortfolioVisited: () => {
    const { prefs } = get();
    if (!prefs.hasVisitedPortfolio) {
      updatePrefsAndSave(set, get, (p) => ({ ...p, hasVisitedPortfolio: true }));
    }
  },

  recordActivity: ({ isKeystroke = false } = {}) => {
    const now = Date.now();
    set((s) => ({
      lastActivityAt: now,
      lastKeystrokeAt: isKeystroke ? now : s.lastKeystrokeAt,
      isIdle: false,
    }));
  },

  setIdle: (idle) => set({ isIdle: Boolean(idle) }),
  setPaused: (paused) => set({ isPaused: Boolean(paused) }),

  recordAppOpened: (appId, meta = {}) => {
    if (!appId) return;
    updateSessionAndSave(set, get, (s) => {
      const openedApps = s.openedApps.includes(appId)
        ? s.openedApps
        : [...s.openedApps, appId];
      const next = {
        ...s,
        openedApps,
        finderOpenedCount: appId === "finder" ? s.finderOpenedCount + 1 : s.finderOpenedCount,
        terminalOpenedCount:
          appId === "terminal" ? s.terminalOpenedCount + 1 : s.terminalOpenedCount,
      };
      if (appId === "resume") {
        next.resumeOpenedOrDownloaded = true;
      }
      if (appId === "terminal" && meta.terminalTab === "experience") {
        next.experienceViewed = true;
      }
      if (appId === "finder" && meta.finderLocation === "work") {
        next.projectsViewed = true;
      }
      if (meta.projectSlug) {
        next.projectsViewed = true;
        if (!s.openedProjects.includes(meta.projectSlug)) {
          next.openedProjects = [...s.openedProjects, meta.projectSlug];
        }
      }
      if (appId === "jikeleza" || appId === "swairaj" || appId === "faceonn") {
        const slug = appId === "swairaj" ? "ek-pehal" : appId;
        next.projectsViewed = true;
        if (!s.openedProjects.includes(slug)) {
          next.openedProjects = [...s.openedProjects, slug];
        }
      }
      return next;
    });
  },

  recordSpotlightUsed: () => {
    updateSessionAndSave(set, get, (s) => ({
      ...s,
      spotlightUsedCount: (s.spotlightUsedCount || 0) + 1,
    }));
  },

  recordResumeConsumed: () => {
    updateSessionAndSave(set, get, (s) => ({
      ...s,
      resumeOpenedOrDownloaded: true,
    }));
  },

  unlockAboutMacEasterEgg: () => {
    updateSessionAndSave(set, get, (s) => ({
      ...s,
      aboutMacEasterEggUnlocked: true,
    }));
  },

  presentMoment: (moment, { manual = false, source = "scheduler" } = {}) => {
    if (!moment || !moment.id) return false;
    const state = get();
    if (!manual && state.activeMoment) return false;

    const desktopState = useDesktopStore.getState();
    if (!manual && !shouldDeliverNotification(desktopState, "portfolioMoments")) {
      return false;
    }

    const now = Date.now();
    const instanceId = `${moment.id}-${now.toString(36)}`;

    const historyEntry = {
      instanceId,
      momentId: moment.id,
      title: moment.title,
      description: moment.description,
      category: moment.category,
      template: moment.template || "standard",
      icon: moment.icon || "sparkles",
      sourceApp: moment.sourceApp || "Portfolio",
      categoryLabel: moment.categoryLabel || "",
      imageUrl: moment.imageUrl || "",
      primaryAction: moment.primaryAction || null,
      secondaryAction: moment.secondaryAction || null,
      sequenceSteps: Array.isArray(moment.sequenceSteps) ? moment.sequenceSteps : [],
      projectSlug: moment.projectSlug || "",
      createdAt: now,
      read: false,
      dismissed: false,
      clicked: false,
    };

    if (!manual) {
      updateSessionAndSave(set, get, (s) => ({
        ...s,
        shownIds: s.shownIds.includes(moment.id) ? s.shownIds : [...s.shownIds, moment.id],
        impressionCountsSession: {
          ...s.impressionCountsSession,
          [moment.id]: (s.impressionCountsSession?.[moment.id] || 0) + 1,
        },
        shownCount: s.shownCount + 1,
        projectShownCount:
          moment.category === "project" ? s.projectShownCount + 1 : s.projectShownCount,
        resumeShownCount:
          moment.category === "resume" ? s.resumeShownCount + 1 : s.resumeShownCount,
        lastShownAt: now,
        lastCategory: moment.category,
        lastProjectSlug: moment.projectSlug || s.lastProjectSlug,
      }));
    }

    updatePrefsAndSave(set, get, (p) => ({
      ...p,
      impressionCountsTotal: {
        ...p.impressionCountsTotal,
        [moment.id]: (p.impressionCountsTotal?.[moment.id] || 0) + 1,
      },
      history: [
        historyEntry,
        ...p.history.filter((h) => h.instanceId !== instanceId),
      ].slice(0, MAX_HISTORY_ITEMS),
    }));

    set({
      activeMoment: {
        instanceId,
        moment,
        shownAt: now,
        stepIndex: 0,
        source,
      },
    });

    if (
      state.prefs.soundEnabled &&
      desktopState.notificationSounds &&
      desktopState.focusMode !== "dnd" &&
      desktopState.focusMode !== "sleep"
    ) {
      playSubtleMomentChime();
    }

    if (!manual) {
      trackPortfolioMomentEvent("moment_impression", {
        momentId: moment.id,
        category: moment.category,
        trigger: moment.trigger,
        source,
      });
    }

    return true;
  },

  advanceSequenceStep: () => {
    const active = get().activeMoment;
    if (!active) return;
    const total = active.moment?.sequenceSteps?.length || 0;
    if (active.stepIndex + 1 < total) {
      set({
        activeMoment: {
          ...active,
          stepIndex: active.stepIndex + 1,
        },
      });
    } else {
      updatePrefsAndSave(set, get, (p) => ({
        ...p,
        completedDiscoveries: p.completedDiscoveries.includes(active.moment.id)
          ? p.completedDiscoveries
          : [...p.completedDiscoveries, active.moment.id],
      }));
      trackPortfolioMomentEvent("moment_sequence_complete", {
        momentId: active.moment.id,
        category: active.moment.category,
      });
    }
  },

  setSequenceStep: (idx) => {
    const active = get().activeMoment;
    if (!active) return;
    const total = active.moment?.sequenceSteps?.length || 0;
    const clamped = Math.max(0, Math.min(Math.max(0, total - 1), Number(idx) || 0));
    set({
      activeMoment: {
        ...active,
        stepIndex: clamped,
      },
    });
  },

  dismissActiveMoment: ({ reason = "dismiss", permanent = false } = {}) => {
    const active = get().activeMoment;
    if (!active) return;
    const { moment, instanceId } = active;
    const now = Date.now();

    const isPermanent =
      permanent || moment.isOneTime || moment.dismissBehavior === "permanent";
    const cooldownMs = Math.max(1, moment.cooldownMinutes || 90) * 60_000;

    if (reason !== "auto") {
      updatePrefsAndSave(set, get, (p) => ({
        ...p,
        dismissedUntil: {
          ...p.dismissedUntil,
          [moment.id]: isPermanent ? "permanent" : now + cooldownMs,
        },
        history: p.history.map((h) =>
          h.instanceId === instanceId ? { ...h, dismissed: true, read: true } : h
        ),
      }));

      trackPortfolioMomentEvent("moment_dismiss", {
        momentId: moment.id,
        category: moment.category,
        trigger: moment.trigger,
        source: reason,
      });
    }

    set({ activeMoment: null });
  },

  snoozeMoments: (duration = "30m") => {
    const active = get().activeMoment;
    const now = Date.now();
    if (duration === "session") {
      updateSessionAndSave(set, get, (s) => ({ ...s, snoozedSession: true }));
    } else {
      const mins = duration === "1h" ? 60 : 30;
      updatePrefsAndSave(set, get, (p) => ({
        ...p,
        snoozedUntil: now + mins * 60_000,
      }));
    }

    if (active) {
      trackPortfolioMomentEvent("moment_snooze", {
        momentId: active.moment.id,
        category: active.moment.category,
        source: duration,
      });
    }

    set({ activeMoment: null });
    useDesktopStore.getState().showToast(
      "Portfolio Moments Snoozed",
      duration === "session"
        ? "Paused until your next browser session."
        : duration === "1h"
        ? "Paused for 1 hour."
        : "Paused for 30 minutes."
    );
  },

  executeMomentAction: (momentOrEntry, actionSide = "primary", { fromHistory = false } = {}) => {
    if (!momentOrEntry) return false;
    const moment = momentOrEntry.moment || momentOrEntry;
    const action =
      actionSide === "secondary" ? moment.secondaryAction : moment.primaryAction;

    const desktop = useDesktopStore.getState();
    const cmsState = useCmsStore.getState();
    const resolved = resolveMomentDestination(action, {
      cmsData: cmsState.data,
      windows: desktop.windows,
      isPreviewMode: cmsState.isPreviewMode,
    });

    const instanceId =
      momentOrEntry.instanceId || get().activeMoment?.instanceId || null;

    if (instanceId) {
      updatePrefsAndSave(set, get, (p) => ({
        ...p,
        history: p.history.map((h) =>
          h.instanceId === instanceId ? { ...h, read: true, clicked: true } : h
        ),
        completedDiscoveries: p.completedDiscoveries.includes(moment.id)
          ? p.completedDiscoveries
          : [...p.completedDiscoveries, moment.id],
      }));
    }

    trackPortfolioMomentEvent("moment_click", {
      momentId: moment.id || moment.momentId,
      category: moment.category,
      trigger: moment.trigger,
      source: fromHistory ? "notification-center" : actionSide,
    });

    if (!resolved.available) {
      // Try graceful fallback if configured, otherwise notify safely without breaking UI
      if (action?.fallbackTarget && action.fallbackTarget.startsWith("finder:")) {
        const [, loc, folder] = action.fallbackTarget.split(":");
        desktop.closeNotificationCenter();
        desktop.openWindow("finder", null, {
          finderLocation: loc || "work",
          finderFolderId: folder || null,
        });
        set({ activeMoment: null });
        return true;
      }
      desktop.showToast(
        "Destination Unavailable",
        resolved.reason || "This portfolio item is no longer published.",
        { force: true }
      );
      set({ activeMoment: null });
      return false;
    }

    if (fromHistory) {
      desktop.closeNotificationCenter();
    }

    if (!action) {
      set({ activeMoment: null });
      return true;
    }

    switch (action.destinationType) {
      case "window":
        desktop.openWindow(action.target);
        break;
      case "project": {
        const slug = String(action.target || "").toLowerCase();
        if (slug === "jikeleza") {
          desktop.openWindow("jikeleza");
        } else if (slug === "ek-pehal" || slug === "swairaj") {
          desktop.openWindow("swairaj");
        } else if (slug === "faceonn") {
          desktop.openWindow("faceonn");
        } else {
          desktop.openWindow("finder", null, {
            finderLocation: "work",
            finderFolderId: slug || null,
            recentLabel: moment.title,
          });
        }
        break;
      }
      case "finder": {
        const raw = String(action.target || "work");
        const [loc, folder] = raw.split(":");
        desktop.openWindow("finder", null, {
          finderLocation: loc || "work",
          finderFolderId: folder || null,
        });
        break;
      }
      case "terminal_command":
        if (action.prefillOnly !== false) {
          desktop.openWindow("terminal", null, {
            terminalDraftCommand: action.target || "whoami",
          });
        } else {
          desktop.openWindow("terminal", null, {
            terminalCommand: action.target || "whoami",
          });
        }
        break;
      case "terminal_tab":
        desktop.openWindow("terminal", null, {
          terminalTab: action.target || "skills",
        });
        break;
      case "spotlight":
        desktop.openSpotlight();
        break;
      case "recruiter":
        desktop.enterRecruiterMode({
          section: action.target || null,
          source: "portfolio-moment",
        });
        break;
      case "resume":
        get().recordResumeConsumed();
        desktop.openWindow("resume");
        break;
      case "safari":
        desktop.openWindow("safari", {
          url: action.target || "portfolio://projects",
          newTab: true,
        });
        break;
      case "settings_moments":
        desktop.openWindow("systemSettings", null, {
          settingsTab: { screen: "notifications", subScreen: "moments" },
        });
        break;
      case "external_url":
        if (typeof window !== "undefined" && /^https?:\/\//i.test(action.target)) {
          window.open(action.target, "_blank", "noopener,noreferrer");
        }
        break;
      default:
        break;
    }

    set({ activeMoment: null });
    return true;
  },

  markHistoryRead: (instanceId) => {
    updatePrefsAndSave(set, get, (p) => ({
      ...p,
      history: p.history.map((h) =>
        h.instanceId === instanceId ? { ...h, read: true } : h
      ),
    }));
  },

  markAllHistoryRead: () => {
    updatePrefsAndSave(set, get, (p) => ({
      ...p,
      history: p.history.map((h) => ({ ...h, read: true })),
    }));
  },

  dismissHistoryItem: (instanceId) => {
    updatePrefsAndSave(set, get, (p) => ({
      ...p,
      history: p.history.filter((h) => h.instanceId !== instanceId),
    }));
  },

  clearHistory: () => {
    updatePrefsAndSave(set, get, (p) => ({ ...p, history: [] }));
  },

  setMomentsEnabled: (enabled) => {
    const next = Boolean(enabled);
    updatePrefsAndSave(set, get, (p) => ({ ...p, enabled: next }));
    if (!next) {
      set({ activeMoment: null });
    }
  },

  setAllowAutomatic: (allowAutomatic) => {
    const next = Boolean(allowAutomatic);
    updatePrefsAndSave(set, get, (p) => ({ ...p, allowAutomatic: next }));
    if (!next) {
      set({ activeMoment: null });
    }
  },

  setSoundEnabled: (soundEnabled) => {
    updatePrefsAndSave(set, get, (p) => ({ ...p, soundEnabled: Boolean(soundEnabled) }));
  },

  setFrequency: (frequency) => {
    if (!["minimal", "balanced", "frequent"].includes(frequency)) return;
    updatePrefsAndSave(set, get, (p) => ({ ...p, frequency }));
  },

  setCategoryEnabled: (catKey, enabled) => {
    updatePrefsAndSave(set, get, (p) => ({
      ...p,
      categories: {
        ...p.categories,
        [catKey]: Boolean(enabled),
      },
    }));
  },

  clearSnooze: () => {
    updatePrefsAndSave(set, get, (p) => ({ ...p, snoozedUntil: null }));
    updateSessionAndSave(set, get, (s) => ({ ...s, snoozedSession: false }));
  },

  resetVisitorPreferences: () => {
    const freshPrefs = sanitizeMomentsPrefs(DEFAULT_MOMENTS_PREFS);
    const freshSession = sanitizeMomentsSession(DEFAULT_MOMENTS_SESSION);
    saveMomentsPrefs(freshPrefs);
    saveMomentsSession(freshSession);
    set({ prefs: freshPrefs, session: freshSession, activeMoment: null });
  },
}));
