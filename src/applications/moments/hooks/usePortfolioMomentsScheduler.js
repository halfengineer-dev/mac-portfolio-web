import { useEffect, useRef } from "react";
import { useCalendarStore } from "../../calendar/store/calendarStore";
import { useCmsStore } from "../../../store/cmsStore";
import { useDesktopStore } from "../../../store/desktopStore";
import {
  computeNextDelayMs,
  isVisitorBusy,
  selectNextMoment,
} from "../engine/momentsEngine";
import { useMomentsStore } from "../store/momentsStore";

const CONTEXT_CHECK_DELAY_MS = 2400;
const RETURN_FROM_IDLE_DELAY_MS = 4500;

function isTypingElement(target) {
  if (!target) return false;
  const tag = target.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || Boolean(target.isContentEditable);
}

/**
 * Single centralized Portfolio Moments scheduler.
 * - Uses one central timer (never per-notification timers).
 * - Monitors visitor engagement, idle/visibility state, and contextual app triggers.
 * - Never interrupts typing, modals, overlays, or active demos.
 */
export function usePortfolioMomentsScheduler() {
  const timerRef = useRef(null);
  const contextTimerRef = useRef(null);
  const desktopIdleTimerRef = useRef(null);
  const prevStateRef = useRef({
    finderOpen: false,
    terminalOpen: false,
    spotlightOpen: false,
    recruiterOpen: false,
    projectKey: "",
    startupPhase: "booting",
  });

  useEffect(() => {
    const clearAllTimers = () => {
      if (timerRef.current) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      if (contextTimerRef.current) {
        window.clearTimeout(contextTimerRef.current);
        contextTimerRef.current = null;
      }
      if (desktopIdleTimerRef.current) {
        window.clearTimeout(desktopIdleTimerRef.current);
        desktopIdleTimerRef.current = null;
      }
    };

    const buildContextSnapshot = () => {
      const d = useDesktopStore.getState();
      const cmsState = useCmsStore.getState();
      const calState = useCalendarStore.getState();
      const mState = useMomentsStore.getState();
      const now = Date.now();
      const schedulerCfg = cmsState.data?.portfolioMoments?.scheduler || {};

      const isActivelyTyping =
        schedulerCfg.pauseDuringActiveTyping !== false &&
        (now - (mState.lastKeystrokeAt || 0) < 3500 ||
          (typeof document !== "undefined" && isTypingElement(document.activeElement)));

      const hasActiveBanner =
        Boolean(d.systemToast) || (calState.activeNotifications?.length || 0) > 0;

      const isMobile = typeof window !== "undefined" ? window.innerWidth < 640 : false;
      const isPageHidden =
        typeof document !== "undefined" ? document.visibilityState === "hidden" : false;

      const idleLimitMs = Math.max(5, schedulerCfg.idleThresholdSec ?? 18) * 1000;
      const isIdle = mState.isIdle || now - (mState.lastActivityAt || now) > idleLimitMs;

      return {
        startupPhase: d.startupPhase,
        powerState: d.powerState,
        recruiterModeOpen: d.recruiterModeOpen,
        isSpotlightOpen: d.isSpotlightOpen,
        isNotificationCenterOpen: d.isNotificationCenterOpen,
        isControlCenterOpen: d.isControlCenterOpen,
        isForceQuitOpen: d.isForceQuitOpen,
        activeMenu: d.activeMenu,
        windows: d.windows,
        cmsData: cmsState.data,
        isPreviewMode: cmsState.isPreviewMode,
        hasActiveBanner,
        isPageHidden,
        isActivelyTyping,
        isIdle,
        isMobile,
        now,
      };
    };

    const attemptTrigger = (trigger = "ambient") => {
      const mState = useMomentsStore.getState();
      if (mState.activeMoment) return false;

      const context = buildContextSnapshot();
      if (isVisitorBusy(context)) return false;

      const config = context.cmsData?.portfolioMoments;
      const candidate = selectNextMoment({
        config,
        prefs: mState.prefs,
        session: mState.session,
        context,
        trigger,
        now: context.now,
      });

      if (!candidate) return false;
      return mState.presentMoment(candidate, { manual: false, source: trigger });
    };

    const scheduleNextAmbient = (customDelayMs = null) => {
      if (timerRef.current) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }

      const d = useDesktopStore.getState();
      if (d.startupPhase !== "complete" || d.recruiterModeOpen) return;

      const mState = useMomentsStore.getState();
      const cmsData = useCmsStore.getState().data;
      const config = cmsData?.portfolioMoments;
      if (!config?.enabled || !mState.prefs?.enabled || !mState.prefs?.allowAutomatic) {
        return;
      }

      const isFirst = (mState.session?.shownCount || 0) === 0;
      const delayMs =
        typeof customDelayMs === "number"
          ? customDelayMs
          : computeNextDelayMs(config.scheduler, mState.prefs, isFirst);

      timerRef.current = window.setTimeout(() => {
        timerRef.current = null;
        const ctx = buildContextSnapshot();
        if (isVisitorBusy(ctx)) {
          // Visitor is busy or idle; gently re-check later without piling up expired items
          scheduleNextAmbient(15000);
          return;
        }

        const shown = attemptTrigger("ambient");
        if (shown) {
          scheduleNextAmbient();
        } else {
          // If no ambient moment matched right now, re-check after a moderate backoff
          scheduleNextAmbient(30000);
        }
      }, delayMs);
    };

    const scheduleContextCheck = (trigger, delayMs = CONTEXT_CHECK_DELAY_MS) => {
      if (contextTimerRef.current) {
        window.clearTimeout(contextTimerRef.current);
      }
      contextTimerRef.current = window.setTimeout(() => {
        contextTimerRef.current = null;
        const shown = attemptTrigger(trigger);
        if (shown) {
          scheduleNextAmbient();
        }
      }, delayMs);
    };

    const scheduleDesktopIdlePrompt = () => {
      if (desktopIdleTimerRef.current) {
        window.clearTimeout(desktopIdleTimerRef.current);
      }
      const d = useDesktopStore.getState();
      if (d.startupPhase !== "complete" || d.recruiterModeOpen) return;
      const anyOpen = Object.values(d.windows || {}).some((w) => w?.isOpen);
      if (anyOpen) return;

      const sec =
        useCmsStore.getState().data?.portfolioMoments?.scheduler?.desktopIdleTriggerSec ?? 16;
      desktopIdleTimerRef.current = window.setTimeout(() => {
        desktopIdleTimerRef.current = null;
        const cur = useDesktopStore.getState();
        const stillEmpty = !Object.values(cur.windows || {}).some((w) => w?.isOpen);
        if (stillEmpty) {
          const shown = attemptTrigger("desktop_idle");
          if (shown) scheduleNextAmbient();
        }
      }, sec * 1000);
    };

    // Activity listeners (passive & lightweight)
    let lastPointerTick = 0;
    const onPointerActivity = () => {
      const now = Date.now();
      if (now - lastPointerTick < 1500) return;
      lastPointerTick = now;
      const wasIdle = useMomentsStore.getState().isIdle;
      useMomentsStore.getState().recordActivity({ isKeystroke: false });
      if (wasIdle && !timerRef.current) {
        scheduleNextAmbient(RETURN_FROM_IDLE_DELAY_MS);
      }
    };

    const onKeyActivity = () => {
      const wasIdle = useMomentsStore.getState().isIdle;
      useMomentsStore.getState().recordActivity({ isKeystroke: true });
      if (wasIdle && !timerRef.current) {
        scheduleNextAmbient(RETURN_FROM_IDLE_DELAY_MS);
      }
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        useMomentsStore.getState().setPaused(true);
        if (timerRef.current) {
          window.clearTimeout(timerRef.current);
          timerRef.current = null;
        }
      } else {
        useMomentsStore.getState().setPaused(false);
        useMomentsStore.getState().recordActivity({ isKeystroke: false });
        scheduleNextAmbient(RETURN_FROM_IDLE_DELAY_MS);
      }
    };

    window.addEventListener("pointerdown", onPointerActivity, { passive: true });
    window.addEventListener("pointermove", onPointerActivity, { passive: true });
    window.addEventListener("wheel", onPointerActivity, { passive: true });
    window.addEventListener("keydown", onKeyActivity, { passive: true });
    document.addEventListener("visibilitychange", onVisibilityChange);

    // Watch Desktop Store transitions cleanly without re-creating listeners
    const unsubDesktop = useDesktopStore.subscribe((state) => {
      const prev = prevStateRef.current;
      const mStore = useMomentsStore.getState();

      // Startup completed -> start initial delay and mark visited on unload/completion
      if (state.startupPhase === "complete" && prev.startupPhase !== "complete") {
        scheduleNextAmbient();
        scheduleDesktopIdlePrompt();
      }

      // Leaving / entering Recruiter Mode
      if (state.recruiterModeOpen !== prev.recruiterOpen) {
        if (state.recruiterModeOpen) {
          if (timerRef.current) {
            window.clearTimeout(timerRef.current);
            timerRef.current = null;
          }
        } else if (state.startupPhase === "complete") {
          scheduleNextAmbient(RETURN_FROM_IDLE_DELAY_MS);
        }
      }

      // Spotlight first use -> hint after closing Spotlight
      if (!state.isSpotlightOpen && prev.spotlightOpen) {
        mStore.recordSpotlightUsed();
        if (useMomentsStore.getState().session.spotlightUsedCount === 1) {
          scheduleContextCheck("spotlight_first_use", 2000);
        }
      }

      // Track newly opened windows & projects
      const finderOpen = Boolean(state.windows?.finder?.isOpen);
      const terminalOpen = Boolean(state.windows?.terminal?.isOpen);
      const resumeOpen = Boolean(state.windows?.resume?.isOpen);
      const jikelezaOpen = Boolean(state.windows?.jikeleza?.isOpen);
      const swairajOpen = Boolean(state.windows?.swairaj?.isOpen);
      const safariOpen = Boolean(state.windows?.safari?.isOpen);

      if (resumeOpen) {
        mStore.recordAppOpened("resume");
      }

      // Detect Finder opened
      if (finderOpen && !prev.finderOpen) {
        mStore.recordAppOpened("finder", {
          finderLocation: state.finderLocation,
          projectSlug: state.finderFolderId ? String(state.finderFolderId) : undefined,
        });
        if (useMomentsStore.getState().session.finderOpenedCount === 1) {
          scheduleContextCheck("finder_open", 2500);
        }
      }

      // Detect Terminal opened
      if (terminalOpen && !prev.terminalOpen) {
        mStore.recordAppOpened("terminal", { terminalTab: state.terminalTab });
        scheduleContextCheck("terminal_open", 2400);
      }

      // Detect project exploration (Jikeleza / Ek Pehal / Faceonn / Finder project folder)
      const activeProjectKey = jikelezaOpen
        ? "jikeleza"
        : swairajOpen
        ? "ek-pehal"
        : safariOpen && String(state.windows?.safari?.data?.url || "").includes("faceonn")
        ? "faceonn"
        : finderOpen && state.finderLocation === "work" && state.finderFolderId
        ? String(state.finderFolderId)
        : "";

      if (activeProjectKey && activeProjectKey !== prev.projectKey) {
        const appId = jikelezaOpen ? "jikeleza" : swairajOpen ? "swairaj" : safariOpen ? "faceonn" : "finder";
        mStore.recordAppOpened(appId, { projectSlug: activeProjectKey });
        const projDelay =
          (useCmsStore.getState().data?.portfolioMoments?.scheduler?.projectDelaySec ?? 8) * 1000;
        scheduleContextCheck("project_open", projDelay);
      }

      // Track other apps for multi-app exploration and experience-resume gap
      const openAppIds = Object.entries(state.windows || {})
        .filter(([, w]) => w?.isOpen)
        .map(([k]) => k);
      for (const appId of openAppIds) {
        if (!useMomentsStore.getState().session.openedApps.includes(appId)) {
          mStore.recordAppOpened(appId, {
            terminalTab: appId === "terminal" ? state.terminalTab : undefined,
            finderLocation: appId === "finder" ? state.finderLocation : undefined,
          });
        }
      }

      const sess = useMomentsStore.getState().session;
      if (
        sess.experienceViewed &&
        sess.projectsViewed &&
        !sess.resumeOpenedOrDownloaded &&
        !sess.shownIds.includes("moment-resume-overview")
      ) {
        scheduleContextCheck("experience_resume_gap", 5000);
      } else if (
        sess.openedApps.length >= 3 &&
        !sess.shownIds.includes("moment-recruiter-mode")
      ) {
        scheduleContextCheck("multi_app_session", 6000);
      }

      prevStateRef.current = {
        finderOpen,
        terminalOpen,
        spotlightOpen: state.isSpotlightOpen,
        recruiterOpen: state.recruiterModeOpen,
        projectKey: activeProjectKey,
        startupPhase: state.startupPhase,
      };
    });

    // Initialize if startup is already complete (e.g. returning visitor with startup animation off)
    const initDesktop = useDesktopStore.getState();
    prevStateRef.current = {
      finderOpen: Boolean(initDesktop.windows?.finder?.isOpen),
      terminalOpen: Boolean(initDesktop.windows?.terminal?.isOpen),
      spotlightOpen: initDesktop.isSpotlightOpen,
      recruiterOpen: initDesktop.recruiterModeOpen,
      projectKey: "",
      startupPhase: initDesktop.startupPhase,
    };
    if (initDesktop.startupPhase === "complete") {
      scheduleNextAmbient();
      scheduleDesktopIdlePrompt();
    }

    // Mark returning visitor flag once user has interacted in a session
    const visitedTimer = window.setTimeout(() => {
      useMomentsStore.getState().markPortfolioVisited();
    }, 10000);

    return () => {
      clearAllTimers();
      window.clearTimeout(visitedTimer);
      window.removeEventListener("pointerdown", onPointerActivity);
      window.removeEventListener("pointermove", onPointerActivity);
      window.removeEventListener("wheel", onPointerActivity);
      window.removeEventListener("keydown", onKeyActivity);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      unsubDesktop();
    };
  }, []);
}
