import { WINDOW_CONFIG } from "../../../constants/index.js";
import { normalizePortfolioMomentsConfig } from "../../../constants/portfolioMomentsDefaults.js";

const CATEGORY_TO_PREF_KEY = {
  personal: "personal",
  project: "project",
  engineering: "engineering",
  tip: "tips",
  easter_egg: "easterEgg",
  resume: "professional",
  announcement: "personal",
};

export function isCategoryAllowedByPrefs(category, prefs) {
  const key = CATEGORY_TO_PREF_KEY[category];
  if (!key) return true;
  return prefs?.categories?.[key] !== false;
}

export function isWithinDateRange(moment, now = Date.now()) {
  if (moment.startDate) {
    const startMs = Date.parse(moment.startDate);
    if (Number.isFinite(startMs) && now < startMs) return false;
  }
  if (moment.endDate) {
    const endMs = Date.parse(moment.endDate);
    if (Number.isFinite(endMs) && now > endMs) return false;
  }
  return true;
}

/**
 * Verifies whether a moment's destination (project, window, recruiter mode, resume, URL)
 * is currently published and available so broken/deleted destinations are never suggested
 * automatically and Notification Center history falls back gracefully.
 */
export function resolveMomentDestination(action, context = {}) {
  if (!action || !action.destinationType) {
    return { available: true, action };
  }

  const { cmsData = null, windows = WINDOW_CONFIG, isPreviewMode = false } = context;
  const projects = Array.isArray(cmsData?.projects) ? cmsData.projects : [];
  const recruiterEnabled = cmsData?.recruiterMode?.enabled !== false || isPreviewMode;
  const activeResume = cmsData?.activeResume;

  const findPublishedProject = (slugOrId) => {
    if (!slugOrId) return null;
    const needle = String(slugOrId).toLowerCase();
    return (
      projects.find(
        (p) =>
          (p.visible !== false && p.status !== "archived" && (isPreviewMode || p.status === "published")) &&
          (String(p.slug || "").toLowerCase() === needle ||
            String(p.id || "").toLowerCase() === needle ||
            String(p.name || "").toLowerCase() === needle)
      ) || null
    );
  };

  switch (action.destinationType) {
    case "window": {
      const target = action.target;
      if (target === "jikeleza" || target === "swairaj") {
        const mappedSlug = target === "swairaj" ? "ek-pehal" : "jikeleza";
        const proj = projects.length > 0 ? findPublishedProject(mappedSlug) : { slug: mappedSlug };
        if (!proj) {
          return { available: false, reason: "Project is no longer published." };
        }
        return { available: true, action };
      }
      if (target === "faceonn") {
        const proj = projects.length > 0 ? findPublishedProject("faceonn") : { slug: "faceonn" };
        if (!proj) {
          return { available: false, reason: "Faceonn project is no longer published." };
        }
        return { available: true, action };
      }
      if (!windows || !windows[target]) {
        return { available: false, reason: `Window '${target}' is unavailable.` };
      }
      return { available: true, action };
    }

    case "project": {
      const slug = action.target;
      const proj = findPublishedProject(slug);
      if (!proj && projects.length > 0) {
        return { available: false, reason: "Project has been unpublished or removed." };
      }
      return { available: true, action, project: proj };
    }

    case "finder": {
      const target = String(action.target || "work");
      if (target.includes(":")) {
        const [loc, folderKey] = target.split(":");
        if (loc === "work" && folderKey && projects.length > 0) {
          const legacySlugMap = { "5": "jikeleza", "6": "ek-pehal", "8": "faceonn" };
          const resolvedSlug = legacySlugMap[folderKey] || folderKey;
          const proj = findPublishedProject(resolvedSlug);
          if (!proj) {
            return { available: false, reason: "Project folder is unavailable." };
          }
        }
      }
      return { available: true, action };
    }

    case "resume": {
      if (cmsData && activeResume === null) {
        return { available: false, reason: "No active resume is currently published." };
      }
      return { available: true, action };
    }

    case "recruiter": {
      if (!recruiterEnabled) {
        return { available: false, reason: "Recruiter Mode is currently disabled." };
      }
      return { available: true, action };
    }

    case "terminal_command":
    case "terminal_tab":
    case "spotlight":
    case "settings_moments":
    case "safari":
      return { available: true, action };

    case "external_url": {
      const raw = String(action.target || "").trim();
      if (!/^https?:\/\//i.test(raw)) {
        return { available: false, reason: "Invalid external link." };
      }
      return { available: true, action };
    }

    default:
      return { available: true, action };
  }
}

export function checkMomentProjectAvailability(moment, context = {}) {
  if (!moment.projectSlug) return true;
  const projects = Array.isArray(context.cmsData?.projects) ? context.cmsData.projects : [];
  if (projects.length === 0) return true;
  const needle = moment.projectSlug.toLowerCase();
  return projects.some(
    (p) =>
      p.visible !== false &&
      (context.isPreviewMode || p.status === "published") &&
      (String(p.slug || "").toLowerCase() === needle ||
        String(p.id || "").toLowerCase() === needle ||
        String(p.name || "").toLowerCase() === needle)
  );
}

export function matchesAudience(audience, context = {}) {
  const { isMobile = false, prefs = {}, session = {} } = context;
  switch (audience) {
    case "all":
    case "":
    case undefined:
      return true;
    case "desktop":
      return !isMobile;
    case "mobile":
      return isMobile;
    case "first_time":
      return !prefs.hasVisitedPortfolio;
    case "returning":
      return Boolean(prefs.hasVisitedPortfolio);
    case "finder_explorer":
      return (session.finderOpenedCount || 0) > 0 || (session.openedApps || []).includes("finder");
    case "terminal_explorer":
      return (session.terminalOpenedCount || 0) > 0 || (session.openedApps || []).includes("terminal");
    case "project_explorer":
      return (session.openedProjects?.length || 0) > 0 || Boolean(session.projectsViewed);
    case "professional_explorer":
      return Boolean(session.experienceViewed || session.resumeOpenedOrDownloaded);
    default:
      return true;
  }
}

export function isSchedulerSnoozed(prefs, session, now = Date.now()) {
  if (session?.snoozedSession) return true;
  if (typeof prefs?.snoozedUntil === "number" && prefs.snoozedUntil > now) return true;
  return false;
}

export function isVisitorBusy(context = {}) {
  const {
    startupPhase = "complete",
    powerState = "active",
    recruiterModeOpen = false,
    isSpotlightOpen = false,
    isNotificationCenterOpen = false,
    isControlCenterOpen = false,
    isForceQuitOpen = false,
    activeMenu = null,
    hasActiveBanner = false,
    isPageHidden = false,
    isActivelyTyping = false,
    isIdle = false,
    hasModalOverlay = false,
  } = context;

  if (startupPhase !== "complete") return true;
  if (powerState !== "active") return true;
  if (recruiterModeOpen) return true;
  if (isSpotlightOpen || isNotificationCenterOpen || isControlCenterOpen || isForceQuitOpen) {
    return true;
  }
  if (activeMenu) return true;
  if (hasActiveBanner) return true;
  if (isPageHidden) return true;
  if (isActivelyTyping) return true;
  if (isIdle) return true;
  if (hasModalOverlay) return true;
  return false;
}

export function isMomentEligible(moment, state = {}) {
  const {
    scheduler = {},
    prefs = {},
    session = {},
    context = {},
    trigger = "ambient",
    now = Date.now(),
  } = state;

  if (!moment || !moment.id) return false;
  if (!moment.enabled) return false;
  // Unpublished notifications must NEVER appear publicly
  if (moment.status !== "published") return false;
  if (!isWithinDateRange(moment, now)) return false;
  if (!isCategoryAllowedByPrefs(moment.category, prefs)) return false;

  // Trigger check
  const momentTrigger = moment.trigger || "ambient";
  if (trigger === "ambient") {
    if (momentTrigger !== "ambient") return false;
  } else if (momentTrigger !== trigger) {
    return false;
  }

  // Dismissal & cooldown check
  const dismissedRecord = prefs.dismissedUntil?.[moment.id];
  if (dismissedRecord === "permanent") return false;
  if (typeof dismissedRecord === "number" && dismissedRecord > now) return false;

  // Session uniqueness & impression caps
  const sessionShownIds = Array.isArray(session.shownIds) ? session.shownIds : [];
  if (sessionShownIds.includes(moment.id)) return false;

  const sessionCount = session.impressionCountsSession?.[moment.id] || 0;
  if (sessionCount >= (moment.maxImpressionsPerSession || 1)) return false;

  const totalCount = prefs.impressionCountsTotal?.[moment.id] || 0;
  if (moment.frequency === "once_ever" && totalCount >= 1) return false;
  if (moment.maxImpressionsTotal > 0 && totalCount >= moment.maxImpressionsTotal) return false;

  // Category session caps
  if (
    moment.category === "project" &&
    (session.projectShownCount || 0) >= (scheduler.maxProjectPerSession ?? 2)
  ) {
    return false;
  }
  if (
    moment.category === "resume" &&
    (session.resumeShownCount || 0) >= (scheduler.maxResumePerSession ?? 1)
  ) {
    return false;
  }

  // Context-specific relevance guards (never show redundant suggestions)
  const openWindows = context.windows || {};
  if (moment.targetApp && openWindows[moment.targetApp]?.isOpen && trigger === "ambient") {
    return false;
  }
  if (moment.category === "resume" && session.resumeOpenedOrDownloaded) {
    return false;
  }
  if (moment.primaryAction?.destinationType === "spotlight" && (session.spotlightUsedCount || 0) > 0 && trigger === "ambient") {
    return false;
  }
  if (
    moment.primaryAction?.destinationType === "recruiter" &&
    context.recruiterModeOpen
  ) {
    return false;
  }

  if (!matchesAudience(moment.targetAudience, { ...context, prefs, session })) {
    return false;
  }

  if (!checkMomentProjectAvailability(moment, context)) {
    return false;
  }

  const dest = resolveMomentDestination(moment.primaryAction, context);
  if (!dest.available) {
    return false;
  }

  return true;
}

export function selectNextMoment({
  config,
  prefs,
  session,
  context = {},
  trigger = "ambient",
  now = Date.now(),
  randomFn = Math.random,
}) {
  const normalized = normalizePortfolioMomentsConfig(config);
  if (!normalized.enabled) return null;
  if (!prefs?.enabled || !prefs?.allowAutomatic) return null;
  if (isSchedulerSnoozed(prefs, session, now)) return null;

  const scheduler = normalized.scheduler;
  if (context.isMobile && scheduler.mobileBehavior === "disabled") {
    return null;
  }

  // Enforce global session cap
  const maxSession =
    prefs.frequency === "minimal"
      ? Math.max(1, Math.floor(scheduler.maxPerSession * 0.5))
      : prefs.frequency === "frequent"
      ? scheduler.maxPerSession + 2
      : scheduler.maxPerSession;

  if ((session.shownCount || 0) >= maxSession) {
    return null;
  }

  // Enforce minimum interval between notifications
  const minIntervalSec = Math.max(scheduler.minCooldownSec || 90, scheduler.minIntervalSec || 90);
  if (session.lastShownAt && now - session.lastShownAt < minIntervalSec * 1000) {
    return null;
  }

  const eligible = normalized.moments.filter((m) =>
    isMomentEligible(m, { scheduler, prefs, session, context, trigger, now })
  );

  if (eligible.length === 0) return null;

  // Balanced scoring: priority + contextual relevance - consecutive category/project repetition + light jitter
  const scored = eligible.map((m) => {
    let score = m.priority || 70;

    if (session.lastCategory && m.category === session.lastCategory) {
      score -= 32;
    }
    if (session.lastProjectSlug && m.projectSlug && m.projectSlug === session.lastProjectSlug) {
      score -= 40;
    }
    if (m.category === "easter_egg") {
      // Keep Easter eggs rare unless explicitly triggered
      score += trigger === "about_mac_easter_egg" ? 25 : -25;
    }
    if (trigger !== "ambient" && m.trigger === trigger) {
      score += 20;
    }

    // Gentle randomized spread (0..12) so presentation order isn't robotic
    score += randomFn() * 12;

    return { moment: m, score };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored[0]?.moment || null;
}

export function computeNextDelayMs(schedulerConfig, prefs, isFirst = false, randomFn = Math.random) {
  const s = schedulerConfig || {};
  const scale =
    prefs?.frequency === "minimal" ? 1.45 : prefs?.frequency === "frequent" ? 0.75 : 1;

  const minSec = isFirst ? s.initialDelayMinSec ?? 20 : s.minIntervalSec ?? 90;
  const maxSec = isFirst
    ? Math.max(minSec, s.initialDelayMaxSec ?? 30)
    : Math.max(minSec, s.maxIntervalSec ?? 150);

  const rawSec = minSec + randomFn() * (maxSec - minSec);
  const clampedSec = isFirst ? rawSec : Math.max(s.minCooldownSec ?? 90, rawSec * scale);
  return Math.round(clampedSec * 1000);
}
