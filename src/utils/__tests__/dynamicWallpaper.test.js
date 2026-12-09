import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { WALLPAPER_CATALOG } from "../../applications/settings/config/settingsConfig.js";
import {
  resolveDynamicWallpaperState,
  resolveSceneForTime,
} from "../dynamicWallpaper.js";
import { mergeWallpaperCatalog } from "../../services/wallpaperLibrary.js";
import { scanAndBuildWallpaperLibrary } from "../../../scripts/wallpaperLibraryScanner.js";

const amPm = WALLPAPER_CATALOG.find((w) => w.id === "am-pm");

function localDateAt(hour, minute = 0, second = 0) {
  return new Date(2026, 11, 9, hour, minute, second, 0);
}

test("AM_PM selects correct scene for each local time-of-day window", () => {
  assert.ok(amPm && amPm.scenes.length === 6);

  const cases = [
    [0, 0, "late-night", "morning"],
    [3, 30, "late-night", "morning"],
    [7, 0, "morning", "midday"],
    [11, 59, "morning", "midday"],
    [12, 0, "midday", "afternoon"],
    [15, 0, "afternoon", "evening"],
    [17, 0, "evening", "night"],
    [19, 0, "night", "late-night"],
    [23, 59, "night", "late-night"],
  ];

  for (const [hh, mm, expectedId, expectedNext] of cases) {
    const res = resolveSceneForTime(amPm.scenes, localDateAt(hh, mm));
    assert.equal(res.scene.id, expectedId, `Expected ${expectedId} at ${hh}:${mm}`);
    assert.equal(res.nextScene.id, expectedNext, `Expected next ${expectedNext} at ${hh}:${mm}`);
    assert.ok(res.msUntilNextTransition >= 1000);
  }
});

test("Midnight transition wraps cleanly across 23:59:50 -> 00:00:00 and pre-dawn wrap", () => {
  const beforeMidnight = resolveSceneForTime(amPm.scenes, localDateAt(23, 59, 50));
  assert.equal(beforeMidnight.scene.id, "night");
  assert.equal(beforeMidnight.nextScene.id, "late-night");
  // ~10s + 250ms buffer
  assert.ok(beforeMidnight.msUntilNextTransition <= 11_000);

  const atMidnight = resolveSceneForTime(amPm.scenes, localDateAt(0, 0, 0));
  assert.equal(atMidnight.scene.id, "late-night");
  assert.equal(atMidnight.nextScene.id, "morning");

  // Schedule whose first scene starts at 05:00 should wrap 02:00 to the final night scene
  const customScenes = [
    { id: "morning", startHour: 5, src: "/a.webp", appearance: "light" },
    { id: "day", startHour: 11, src: "/b.webp", appearance: "light" },
    { id: "night", startHour: 20, src: "/c.webp", appearance: "dark" },
  ];
  const at2am = resolveSceneForTime(customScenes, localDateAt(2, 0));
  assert.equal(at2am.scene.id, "night");
  assert.equal(at2am.nextScene.id, "morning");
});

test("Manual mode locks scene and Dynamic mode resumes local-time schedule", () => {
  const manual = resolveDynamicWallpaperState({
    wallpaper: amPm,
    wallpaperMode: "manual",
    manualSceneId: "evening",
    resolvedTheme: "light",
    date: localDateAt(10, 0),
  });
  assert.equal(manual.effectiveMode, "manual");
  assert.equal(manual.scene.id, "evening");
  assert.equal(manual.nextScene, null);
  assert.equal(manual.msUntilNextTransition, null);

  const backToDynamic = resolveDynamicWallpaperState({
    wallpaper: amPm,
    wallpaperMode: "dynamic",
    manualSceneId: "evening",
    resolvedTheme: "light",
    date: localDateAt(10, 0),
  });
  assert.equal(backToDynamic.effectiveMode, "dynamic");
  assert.equal(backToDynamic.scene.id, "morning");
});

test("Light, Dark, and Automatic modes respect appearance settings", () => {
  const forcedLight = resolveDynamicWallpaperState({
    wallpaper: amPm,
    wallpaperMode: "light",
    resolvedTheme: "dark",
    date: localDateAt(23, 0),
  });
  assert.equal(forcedLight.scene.id, "morning");

  const forcedDark = resolveDynamicWallpaperState({
    wallpaper: amPm,
    wallpaperMode: "dark",
    resolvedTheme: "light",
    date: localDateAt(12, 0),
  });
  assert.equal(forcedDark.scene.id, "night");

  const autoDark = resolveDynamicWallpaperState({
    wallpaper: amPm,
    wallpaperMode: "automatic",
    resolvedTheme: "dark",
    date: localDateAt(12, 0),
  });
  assert.equal(autoDark.scene.id, "night");

  const autoLight = resolveDynamicWallpaperState({
    wallpaper: amPm,
    wallpaperMode: "automatic",
    resolvedTheme: "light",
    date: localDateAt(23, 0),
  });
  assert.equal(autoLight.scene.id, "morning");
});

test("Single-image fallback produces static state without fake transitions", () => {
  const singleFrame = {
    id: "single",
    type: "image",
    src: "/images/wallpaper.png",
  };
  const state = resolveDynamicWallpaperState({
    wallpaper: singleFrame,
    wallpaperMode: "dynamic",
    date: localDateAt(14, 0),
  });
  assert.equal(state.isDynamicSequence, false);
  assert.equal(state.effectiveMode, "static");
  assert.equal(state.nextScene, null);
  assert.equal(state.src, "/images/wallpaper.png");
});

test("Wallpaper library scanner auto-discovers custom images placed in public/wallpapers/", () => {
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "wp-scan-"));
  try {
    const wpDir = path.join(tmpRoot, "public", "wallpapers");
    fs.mkdirSync(wpDir, { recursive: true });
    fs.writeFileSync(path.join(wpDir, "Tokyo Dusk.webp"), "RIFFxxxxWEBP");
    fs.writeFileSync(path.join(wpDir, "Nordic Peak.png"), "PNG");

    const library = scanAndBuildWallpaperLibrary(tmpRoot, { write: true });
    assert.equal(library.wallpapers.length, 2);
    assert.ok(library.wallpapers.some((w) => w.id === "custom-tokyo-dusk" && w.src === "/wallpapers/Tokyo Dusk.webp"));
    assert.ok(library.wallpapers.some((w) => w.id === "custom-nordic-peak" && w.name === "Nordic Peak"));

    const merged = mergeWallpaperCatalog(WALLPAPER_CATALOG, library.wallpapers);
    assert.ok(merged.some((w) => w.id === "am-pm"));
    assert.ok(merged.some((w) => w.id === "custom-tokyo-dusk"));
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});
