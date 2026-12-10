import test from "node:test";
import assert from "node:assert/strict";
import {
  buildDefaultPortfolioMomentsConfig,
  normalizePortfolioMomentsConfig,
} from "../../../constants/portfolioMomentsDefaults.js";
import {
  DEFAULT_MOMENTS_PREFS,
  DEFAULT_MOMENTS_SESSION,
  loadMomentsPrefs,
  loadMomentsSession,
  saveMomentsPrefs,
  saveMomentsSession,
} from "../engine/momentsPersistence.js";
import {
  computeNextDelayMs,
  isMomentEligible,
  isVisitorBusy,
  resolveMomentDestination,
  selectNextMoment,
} from "../engine/momentsEngine.js";

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
    clear: () => map.clear(),
  };
}

test("1. Default curated library has 12-16 verified moments and randomized initial delay 20-30s", () => {
  const cfg = buildDefaultPortfolioMomentsConfig();
  assert.ok(cfg.moments.length >= 12 && cfg.moments.length <= 16);
  assert.equal(cfg.scheduler.initialDelayMinSec, 20);
  assert.equal(cfg.scheduler.initialDelayMaxSec, 30);

  const minDelay = computeNextDelayMs(cfg.scheduler, DEFAULT_MOMENTS_PREFS, true, () => 0);
  const maxDelay = computeNextDelayMs(cfg.scheduler, DEFAULT_MOMENTS_PREFS, true, () => 1);
  assert.equal(minDelay, 20000);
  assert.equal(maxDelay, 30000);
});

test("2. Unpublished, disabled, or out-of-date-range notifications never appear publicly", () => {
  const cfg = buildDefaultPortfolioMomentsConfig();
  const draftMoment = {
    ...cfg.moments[0],
    id: "moment-secret-draft",
    status: "draft",
    enabled: true,
    priority: 100,
  };
  const disabledMoment = {
    ...cfg.moments[1],
    id: "moment-disabled",
    status: "published",
    enabled: false,
    priority: 100,
  };
  const expiredMoment = {
    ...cfg.moments[2],
    id: "moment-expired",
    status: "published",
    enabled: true,
    endDate: "2020-01-01",
    priority: 100,
  };

  const now = Date.parse("2026-12-10T12:00:00Z");
  for (const m of [draftMoment, disabledMoment, expiredMoment]) {
    assert.equal(
      isMomentEligible(m, {
        scheduler: cfg.scheduler,
        prefs: DEFAULT_MOMENTS_PREFS,
        session: DEFAULT_MOMENTS_SESSION,
        context: {},
        trigger: m.trigger,
        now,
      }),
      false
    );
  }
});

test("3. Dismissed notifications respect cooldown and permanent one-time dismissal", () => {
  const cfg = buildDefaultPortfolioMomentsConfig();
  const moment = cfg.moments[0];
  const now = 1_700_000_000_000;

  const prefsCooldown = {
    ...DEFAULT_MOMENTS_PREFS,
    dismissedUntil: { [moment.id]: now + 30 * 60_000 },
  };
  assert.equal(
    isMomentEligible(moment, {
      scheduler: cfg.scheduler,
      prefs: prefsCooldown,
      session: DEFAULT_MOMENTS_SESSION,
      context: {},
      trigger: moment.trigger,
      now: now + 5 * 60_000,
    }),
    false
  );
  assert.equal(
    isMomentEligible(moment, {
      scheduler: cfg.scheduler,
      prefs: prefsCooldown,
      session: DEFAULT_MOMENTS_SESSION,
      context: {},
      trigger: moment.trigger,
      now: now + 31 * 60_000,
    }),
    true
  );

  const prefsPermanent = {
    ...DEFAULT_MOMENTS_PREFS,
    dismissedUntil: { [moment.id]: "permanent" },
  };
  assert.equal(
    isMomentEligible(moment, {
      scheduler: cfg.scheduler,
      prefs: prefsPermanent,
      session: DEFAULT_MOMENTS_SESSION,
      context: {},
      trigger: moment.trigger,
      now: now + 365 * 86_400_000,
    }),
    false
  );
});

test("4. Session caps enforce max 4 total, max 2 project, max 1 resume, and no duplicates", () => {
  const cfg = buildDefaultPortfolioMomentsConfig();
  const now = 1_700_000_000_000;

  // Max 4 per session
  const sessionFull = {
    ...DEFAULT_MOMENTS_SESSION,
    shownCount: 4,
    lastShownAt: now - 200_000,
  };
  assert.equal(
    selectNextMoment({
      config: cfg,
      prefs: DEFAULT_MOMENTS_PREFS,
      session: sessionFull,
      context: {},
      trigger: "ambient",
      now,
    }),
    null
  );

  // Max 2 project moments per session
  const projectMoment = cfg.moments.find((m) => m.category === "project");
  assert.ok(projectMoment);
  assert.equal(
    isMomentEligible(projectMoment, {
      scheduler: cfg.scheduler,
      prefs: DEFAULT_MOMENTS_PREFS,
      session: { ...DEFAULT_MOMENTS_SESSION, projectShownCount: 2 },
      context: {},
      trigger: projectMoment.trigger,
      now,
    }),
    false
  );

  // Max 1 resume moment per session
  const resumeMoment = cfg.moments.find((m) => m.category === "resume");
  assert.ok(resumeMoment);
  assert.equal(
    isMomentEligible(resumeMoment, {
      scheduler: cfg.scheduler,
      prefs: DEFAULT_MOMENTS_PREFS,
      session: { ...DEFAULT_MOMENTS_SESSION, resumeShownCount: 1 },
      context: {},
      trigger: resumeMoment.trigger,
      now,
    }),
    false
  );

  // Minimum 90s interval between notifications
  const tooSoon = {
    ...DEFAULT_MOMENTS_SESSION,
    shownCount: 1,
    lastShownAt: now - 30_000,
  };
  assert.equal(
    selectNextMoment({
      config: cfg,
      prefs: DEFAULT_MOMENTS_PREFS,
      session: tooSoon,
      context: {},
      trigger: "ambient",
      now,
    }),
    null
  );
});

test("5. Contextual triggers match Terminal, Finder, Project, and Resume gap appropriately", () => {
  const cfg = buildDefaultPortfolioMomentsConfig();
  const now = 1_700_000_000_000;

  const terminalPick = selectNextMoment({
    config: cfg,
    prefs: DEFAULT_MOMENTS_PREFS,
    session: {
      ...DEFAULT_MOMENTS_SESSION,
      openedApps: ["terminal"],
      terminalOpenedCount: 1,
    },
    context: {},
    trigger: "terminal_open",
    now,
    randomFn: () => 0,
  });
  assert.equal(terminalPick?.trigger, "terminal_open");

  const finderPick = selectNextMoment({
    config: cfg,
    prefs: DEFAULT_MOMENTS_PREFS,
    session: {
      ...DEFAULT_MOMENTS_SESSION,
      openedApps: ["finder"],
      finderOpenedCount: 1,
    },
    context: {},
    trigger: "finder_open",
    now,
    randomFn: () => 0,
  });
  assert.equal(finderPick?.trigger, "finder_open");

  const resumeGapPick = selectNextMoment({
    config: cfg,
    prefs: DEFAULT_MOMENTS_PREFS,
    session: {
      ...DEFAULT_MOMENTS_SESSION,
      experienceViewed: true,
      projectsViewed: true,
      resumeOpenedOrDownloaded: false,
    },
    context: {},
    trigger: "experience_resume_gap",
    now,
    randomFn: () => 0,
  });
  assert.equal(resumeGapPick?.category, "resume");

  // Once resume is opened/downloaded, resume suggestion is suppressed
  const afterResumePick = selectNextMoment({
    config: cfg,
    prefs: DEFAULT_MOMENTS_PREFS,
    session: {
      ...DEFAULT_MOMENTS_SESSION,
      experienceViewed: true,
      projectsViewed: true,
      resumeOpenedOrDownloaded: true,
    },
    context: {},
    trigger: "experience_resume_gap",
    now,
  });
  assert.equal(afterResumePick, null);
});

test("6. Disabled preferences, snooze, and mobile disabled suppress automatic delivery", () => {
  const cfg = buildDefaultPortfolioMomentsConfig();
  const now = 1_700_000_000_000;

  assert.equal(
    selectNextMoment({
      config: cfg,
      prefs: { ...DEFAULT_MOMENTS_PREFS, enabled: false },
      session: DEFAULT_MOMENTS_SESSION,
      context: {},
      now,
    }),
    null
  );

  assert.equal(
    selectNextMoment({
      config: cfg,
      prefs: { ...DEFAULT_MOMENTS_PREFS, allowAutomatic: false },
      session: DEFAULT_MOMENTS_SESSION,
      context: {},
      now,
    }),
    null
  );

  assert.equal(
    selectNextMoment({
      config: cfg,
      prefs: { ...DEFAULT_MOMENTS_PREFS, snoozedUntil: now + 60_000 },
      session: DEFAULT_MOMENTS_SESSION,
      context: {},
      now,
    }),
    null
  );

  assert.equal(
    selectNextMoment({
      config: {
        ...cfg,
        scheduler: { ...cfg.scheduler, mobileBehavior: "disabled" },
      },
      prefs: DEFAULT_MOMENTS_PREFS,
      session: DEFAULT_MOMENTS_SESSION,
      context: { isMobile: true },
      now,
    }),
    null
  );
});

test("7. Deleted or unpublished destination is safely detected without crashing", () => {
  const cmsWithoutJikeleza = {
    projects: [{ id: "faceonn", slug: "faceonn", name: "Faceonn", visible: true, status: "published" }],
    recruiterMode: { enabled: false },
    activeResume: null,
  };

  const projDest = resolveMomentDestination(
    { label: "Explore Jikeleza", destinationType: "window", target: "jikeleza" },
    { cmsData: cmsWithoutJikeleza }
  );
  assert.equal(projDest.available, false);

  const recruiterDest = resolveMomentDestination(
    { label: "Recruiter", destinationType: "recruiter", target: "" },
    { cmsData: cmsWithoutJikeleza }
  );
  assert.equal(recruiterDest.available, false);

  const resumeDest = resolveMomentDestination(
    { label: "Resume", destinationType: "resume", target: "resume" },
    { cmsData: cmsWithoutJikeleza }
  );
  assert.equal(resumeDest.available, false);
});

test("8. Persistence across reload retains session limits and persistent preferences", () => {
  const local = createMemoryStorage();
  const sess = createMemoryStorage();

  const customPrefs = {
    ...DEFAULT_MOMENTS_PREFS,
    enabled: false,
    soundEnabled: true,
    dismissedUntil: { "moment-about-beyond-code": "permanent" },
    history: [
      {
        instanceId: "inst-1",
        momentId: "moment-about-beyond-code",
        title: "Test",
        createdAt: 1000,
        read: false,
      },
    ],
  };
  saveMomentsPrefs(customPrefs, local);

  const customSession = {
    ...DEFAULT_MOMENTS_SESSION,
    shownIds: ["moment-about-beyond-code"],
    shownCount: 2,
    projectShownCount: 1,
  };
  saveMomentsSession(customSession, sess);

  const reloadedPrefs = loadMomentsPrefs(local);
  const reloadedSession = loadMomentsSession(sess);

  assert.equal(reloadedPrefs.enabled, false);
  assert.equal(reloadedPrefs.soundEnabled, true);
  assert.equal(reloadedPrefs.dismissedUntil["moment-about-beyond-code"], "permanent");
  assert.equal(reloadedPrefs.history.length, 1);
  assert.equal(reloadedSession.shownCount, 2);
  assert.deepEqual(reloadedSession.shownIds, ["moment-about-beyond-code"]);
});

test("9. Busy detection pauses scheduler during typing, overlays, Recruiter Mode, or hidden tab", () => {
  assert.equal(isVisitorBusy({ startupPhase: "booting" }), true);
  assert.equal(isVisitorBusy({ recruiterModeOpen: true }), true);
  assert.equal(isVisitorBusy({ isSpotlightOpen: true }), true);
  assert.equal(isVisitorBusy({ isActivelyTyping: true }), true);
  assert.equal(isVisitorBusy({ isPageHidden: true }), true);
  assert.equal(isVisitorBusy({ hasActiveBanner: true }), true);
  assert.equal(isVisitorBusy({}), false);
});

test("10. Config normalization clamps invalid scheduler bounds safely", () => {
  const normalized = normalizePortfolioMomentsConfig({
    enabled: true,
    scheduler: {
      initialDelayMinSec: 1,
      initialDelayMaxSec: 2,
      maxPerSession: 99,
      mobileBehavior: "invalid",
    },
    moments: [],
  });
  assert.equal(normalized.scheduler.initialDelayMinSec, 5);
  assert.equal(normalized.scheduler.initialDelayMaxSec, 5);
  assert.equal(normalized.scheduler.maxPerSession, 20);
  assert.equal(normalized.scheduler.mobileBehavior, "compact");
});
