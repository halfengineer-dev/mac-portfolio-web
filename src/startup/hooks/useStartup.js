import { dockApps, WINDOW_CONFIG } from "#constants";
import { useDesktopStore } from "../../store/desktopStore";
import { ESSENTIAL_DESKTOP_ASSETS } from "../config/greetings";
import { INITIALIZATION_STEPS } from "../types/startupTypes";

export function preloadImageAsset(src, timeoutMs = 1800) {
  return new Promise((resolve) => {
    if (typeof Image === "undefined") {
      resolve(false);
      return;
    }

    let settled = false;
    const finish = (ok) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      resolve(ok);
    };

    const timer = window.setTimeout(() => finish(false), timeoutMs);
    const img = new Image();
    img.onload = () => {
      if (typeof img.decode === "function") {
        img.decode().then(() => finish(true)).catch(() => finish(true));
      } else {
        finish(true);
      }
    };
    img.onerror = () => finish(false);
    img.src = src;
  });
}

function waitForFonts(timeoutMs = 1200) {
  if (typeof document === "undefined" || !document.fonts?.ready) {
    return Promise.resolve();
  }
  return Promise.race([
    document.fonts.ready.catch(() => {}),
    new Promise((resolve) => window.setTimeout(resolve, timeoutMs)),
  ]);
}

function nextFrame() {
  if (typeof window === "undefined" || !window.requestAnimationFrame) {
    return Promise.resolve();
  }
  return new Promise((resolve) => window.requestAnimationFrame(() => resolve()));
}

/**
 * Runs genuine, non-blocking startup initialization steps and reports
 * monotonic progress. Never hangs if an optional asset or font fails.
 */
export async function runMacOSStartupInitialization({
  mode = "full",
  onProgress,
  abortedRef,
}) {
  const isShort = mode === "short";
  const stepDelayMs = isShort ? 110 : 210;

  const report = (stepIndex) => {
    if (abortedRef?.current) return;
    const step = INITIALIZATION_STEPS[stepIndex];
    if (step) {
      onProgress?.(step.pct, step.label);
    }
  };

  const pause = (ms) =>
    new Promise((resolve) => {
      setTimeout(resolve, ms);
    });

  try {
    // 1. Loading startup assets (fonts & core metadata)
    report(0);
    await Promise.all([waitForFonts(isShort ? 700 : 1200), pause(stepDelayMs)]);

    // 2. Initializing the desktop environment & appearance
    report(1);
    const store = useDesktopStore.getState();
    store.syncSystemTheme();
    if (typeof document !== "undefined") {
      const root = document.documentElement;
      root.dataset.theme = store.resolvedTheme;
      root.dataset.appearance = store.appearanceMode;
      if (store.resolvedTheme === "dark") root.classList.add("dark");
      else root.classList.remove("dark");
    }
    await pause(stepDelayMs);

    // 3. Initializing application registry
    report(2);
    const registryReady =
      Boolean(WINDOW_CONFIG && Object.keys(WINDOW_CONFIG).length > 0) &&
      Array.isArray(dockApps);
    if (!registryReady) {
      throw new Error("Application registry verification failed");
    }
    await pause(stepDelayMs);

    // 4. Preparing desktop wallpaper
    report(3);
    await Promise.all([
      preloadImageAsset(ESSENTIAL_DESKTOP_ASSETS[0], isShort ? 1000 : 1800),
      pause(stepDelayMs),
    ]);

    // 5. Initializing window manager
    report(4);
    await nextFrame();
    await pause(stepDelayMs);

    // 6. Preparing desktop widgets & dock icons (non-blocking race with timeout)
    report(5);
    await Promise.all([
      Promise.all(
        ESSENTIAL_DESKTOP_ASSETS.slice(1).map((src) =>
          preloadImageAsset(src, isShort ? 700 : 1200)
        )
      ),
      pause(stepDelayMs),
    ]);

    // 7. Finalizing startup
    report(6);
    await pause(isShort ? 160 : 280);
  } catch {
    // Graceful fallback: always complete startup even if a nonessential step errors
    report(6);
  }
}

export function playMacOSStartupChime() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }

    const now = ctx.currentTime;
    const master = ctx.createGain();
    master.gain.setValueAtTime(0.0001, now);
    master.gain.exponentialRampToValueAtTime(0.07, now + 0.14);
    master.gain.exponentialRampToValueAtTime(0.0001, now + 1.9);
    master.connect(ctx.destination);

    // Subtle warm harmonic chord
    [261.63, 392.0, 493.88, 587.33].forEach((freq) => {
      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.value = freq;
      osc.connect(master);
      osc.start(now);
      osc.stop(now + 1.95);
    });

    window.setTimeout(() => {
      ctx.close().catch(() => {});
    }, 2300);
  } catch {
    // Silently respect browser autoplay restrictions
  }
}
