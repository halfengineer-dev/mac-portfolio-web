/**
 * Dynamic Wallpaper schedule, appearance coordination, and scene resolution utilities.
 * Pure functions (safe in browser and Node test environments).
 */

export const VALID_WALLPAPER_MODES = ["dynamic", "automatic", "light", "dark", "manual"];

/**
 * Returns local time as decimal hours in [0, 24).
 */
export function getLocalHourDecimal(date = new Date()) {
  const d = date instanceof Date ? date : new Date(date);
  return (
    d.getHours() +
    d.getMinutes() / 60 +
    d.getSeconds() / 3600 +
    d.getMilliseconds() / 3_600_000
  );
}

/**
 * Formats decimal hour (e.g. 7.5 -> "07:30").
 */
export function formatDecimalHour(hour) {
  const normalized = ((Number(hour) % 24) + 24) % 24;
  const totalMinutes = Math.round(normalized * 60) % (24 * 60);
  const hh = Math.floor(totalMinutes / 60);
  const mm = totalMinutes % 60;
  return `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
}

/**
 * Sorts scenes chronologically by startHour in [0, 24).
 */
export function sortScenesChronologically(scenes) {
  if (!Array.isArray(scenes)) return [];
  return [...scenes]
    .filter((s) => s && typeof s === "object" && s.src)
    .map((s) => ({
      ...s,
      startHour: ((Number(s.startHour) || 0) % 24 + 24) % 24,
    }))
    .sort((a, b) => a.startHour - b.startHour);
}

/**
 * Resolves the active scene and upcoming transition for a local Date.
 * Handles midnight wrap-around cleanly (e.g. 23:59 -> 00:00, or times before first startHour).
 */
export function resolveSceneForTime(scenes, date = new Date()) {
  const ordered = sortScenesChronologically(scenes);
  if (ordered.length === 0) {
    return {
      scene: null,
      nextScene: null,
      msUntilNextTransition: null,
      localHour: getLocalHourDecimal(date),
    };
  }
  if (ordered.length === 1) {
    return {
      scene: ordered[0],
      nextScene: null,
      msUntilNextTransition: null,
      localHour: getLocalHourDecimal(date),
    };
  }

  const localHour = getLocalHourDecimal(date);
  let activeIndex = -1;

  for (let i = 0; i < ordered.length; i += 1) {
    if (ordered[i].startHour <= localHour) {
      activeIndex = i;
    } else {
      break;
    }
  }

  // Before the earliest scene of the day (e.g., 02:00 when first scene starts at 05:00):
  // wrap around to the previous day's final scene.
  if (activeIndex === -1) {
    activeIndex = ordered.length - 1;
  }

  const nextIndex = (activeIndex + 1) % ordered.length;
  const activeScene = ordered[activeIndex];
  const nextScene = ordered[nextIndex];

  let hoursUntilNext = nextScene.startHour - localHour;
  if (hoursUntilNext <= 0) {
    hoursUntilNext += 24;
  }

  // Add a tiny 250ms buffer so timer firing right at boundary lands strictly inside next slot
  const msUntilNextTransition = Math.max(1000, Math.round(hoursUntilNext * 3_600_000) + 250);

  return {
    scene: activeScene,
    nextScene,
    msUntilNextTransition,
    localHour,
  };
}

/**
 * Picks the canonical Light or Dark scene for a dynamic wallpaper.
 */
export function pickAppearanceScene(wallpaper, targetAppearance) {
  const scenes = sortScenesChronologically(wallpaper?.scenes);
  if (scenes.length === 0) return null;

  const preferredId =
    targetAppearance === "dark" ? wallpaper?.darkSceneId : wallpaper?.lightSceneId;
  if (preferredId) {
    const match = scenes.find((s) => s.id === preferredId);
    if (match) return match;
  }

  const byTag = scenes.find((s) => s.appearance === targetAppearance);
  if (byTag) return byTag;

  if (scenes.every((s) => typeof s.luma === "number")) {
    return targetAppearance === "dark"
      ? scenes.reduce((min, s) => (s.luma < min.luma ? s : min), scenes[0])
      : scenes.reduce((max, s) => (s.luma > max.luma ? s : max), scenes[0]);
  }

  return targetAppearance === "dark" ? scenes[scenes.length - 1] : scenes[0];
}

/**
 * Resolves the effective scene for any wallpaper given mode, manual scene, and resolvedTheme.
 */
export function resolveDynamicWallpaperState({
  wallpaper,
  wallpaperMode = "dynamic",
  manualSceneId = null,
  resolvedTheme = "light",
  date = new Date(),
}) {
  if (!wallpaper) {
    return {
      isDynamicSequence: false,
      scene: null,
      nextScene: null,
      msUntilNextTransition: null,
      effectiveMode: "static",
      src: null,
    };
  }

  const scenes = sortScenesChronologically(wallpaper.scenes);
  if (wallpaper.type !== "dynamic-heic" || scenes.length <= 1) {
    const single = scenes[0] || null;
    return {
      isDynamicSequence: false,
      scene: single,
      nextScene: null,
      msUntilNextTransition: null,
      effectiveMode: "static",
      src: single?.src || wallpaper.src || null,
    };
  }

  const mode = VALID_WALLPAPER_MODES.includes(wallpaperMode) ? wallpaperMode : "dynamic";

  if (mode === "light") {
    const scene = pickAppearanceScene(wallpaper, "light");
    return {
      isDynamicSequence: true,
      scene,
      nextScene: null,
      msUntilNextTransition: null,
      effectiveMode: "light",
      src: scene?.src || wallpaper.src,
    };
  }

  if (mode === "dark") {
    const scene = pickAppearanceScene(wallpaper, "dark");
    return {
      isDynamicSequence: true,
      scene,
      nextScene: null,
      msUntilNextTransition: null,
      effectiveMode: "dark",
      src: scene?.src || wallpaper.src,
    };
  }

  if (mode === "automatic") {
    const scene = pickAppearanceScene(
      wallpaper,
      resolvedTheme === "dark" ? "dark" : "light"
    );
    return {
      isDynamicSequence: true,
      scene,
      nextScene: null,
      msUntilNextTransition: null,
      effectiveMode: "automatic",
      src: scene?.src || wallpaper.src,
    };
  }

  if (mode === "manual") {
    const manual = scenes.find((s) => s.id === manualSceneId);
    if (manual) {
      return {
        isDynamicSequence: true,
        scene: manual,
        nextScene: null,
        msUntilNextTransition: null,
        effectiveMode: "manual",
        src: manual.src,
      };
    }
  }

  const timed = resolveSceneForTime(scenes, date);
  return {
    isDynamicSequence: true,
    scene: timed.scene,
    nextScene: timed.nextScene,
    msUntilNextTransition: timed.msUntilNextTransition,
    effectiveMode: "dynamic",
    src: timed.scene?.src || wallpaper.src,
  };
}
