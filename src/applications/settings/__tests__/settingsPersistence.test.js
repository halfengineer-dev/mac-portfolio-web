import assert from "node:assert/strict";
import test from "node:test";
import {
  GENERAL_SUBSCREENS,
  SETTINGS_SEARCH_ITEMS,
  SIDEBAR_GROUPS,
  WALLPAPER_CATALOG,
} from "../config/settingsConfig.js";
import {
  DEFAULT_SETTINGS_SNAPSHOT,
  LEGACY_STORAGE_KEYS,
  SETTINGS_STORAGE_KEY,
  loadSystemSettingsSnapshot,
  safeWriteSettingsSnapshot,
} from "../store/settingsPersistence.js";

function withMockLocalStorage(initialEntries, fn) {
  const store = new Map(Object.entries(initialEntries || {}));
  const prevWindow = globalThis.window;
  globalThis.window = {
    localStorage: {
      getItem: (k) => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => store.set(k, String(v)),
      removeItem: (k) => store.delete(k),
      clear: () => store.clear(),
    },
  };
  try {
    return fn(store);
  } finally {
    if (prevWindow === undefined) {
      delete globalThis.window;
    } else {
      globalThis.window = prevWindow;
    }
  }
}

test("Settings config covers all required sidebar categories and General subscreens", () => {
  const allCategoryIds = SIDEBAR_GROUPS.flatMap((g) => g.items.map((i) => i.id));
  assert.ok(allCategoryIds.includes("general"));
  assert.ok(allCategoryIds.includes("appearance"));
  assert.ok(allCategoryIds.includes("wallpaper"));
  assert.ok(allCategoryIds.includes("desktopDock"));
  assert.ok(allCategoryIds.includes("menuBar"));
  assert.ok(allCategoryIds.includes("displays"));
  assert.ok(allCategoryIds.includes("accessibility"));
  assert.ok(allCategoryIds.includes("notifications"));
  assert.ok(allCategoryIds.includes("focus"));
  assert.ok(allCategoryIds.includes("privacy"));
  assert.ok(allCategoryIds.includes("wifi"));
  assert.ok(allCategoryIds.includes("bluetooth"));
  assert.ok(allCategoryIds.includes("battery"));
  assert.ok(allCategoryIds.includes("usersGroups"));
  assert.ok(allCategoryIds.includes("internetAccounts"));
  assert.ok(allCategoryIds.includes("gameCenter"));

  assert.equal(GENERAL_SUBSCREENS.length, 13);
  assert.ok(WALLPAPER_CATALOG.some((w) => w.id === "am-pm"));
  assert.ok(WALLPAPER_CATALOG.some((w) => w.id === "golden-sunset"));
  assert.ok(SETTINGS_SEARCH_ITEMS.some((s) => s.screen === "wallpaper"));
  assert.ok(SETTINGS_SEARCH_ITEMS.some((s) => s.screen === "appearance"));
});

test("Corrupted stored JSON and out-of-range values fall back safely to defaults", () => {
  withMockLocalStorage(
    {
      [SETTINGS_STORAGE_KEY]: "{invalid-json",
    },
    () => {
      const loaded = loadSystemSettingsSnapshot();
      assert.equal(loaded.appearance.mode, DEFAULT_SETTINGS_SNAPSHOT.appearance.mode);
      assert.equal(loaded.dock.size, DEFAULT_SETTINGS_SNAPSHOT.dock.size);
      assert.equal(loaded.wallpaper.selectedWallpaper, "golden-sunset");
      assert.equal(loaded.wallpaper.mode, "dynamic");
    }
  );

  withMockLocalStorage(
    {
      [SETTINGS_STORAGE_KEY]: JSON.stringify({
        appearance: { mode: "neon-invalid", accentColor: "unknown" },
        dock: { size: 999, position: "top" },
        displays: { brightness: -50 },
        wallpaper: { selectedWallpaper: "nonexistent", fit: "tile", mode: "bogus" },
      }),
    },
    () => {
      const loaded = loadSystemSettingsSnapshot();
      assert.equal(loaded.appearance.mode, "auto");
      assert.equal(loaded.appearance.accentColor, "blue");
      assert.equal(loaded.dock.size, 60);
      assert.equal(loaded.dock.position, "bottom");
      assert.equal(loaded.displays.brightness, 25);
      assert.equal(loaded.wallpaper.selectedWallpaper, "golden-sunset");
      assert.equal(loaded.wallpaper.mode, "dynamic");
      assert.equal(loaded.wallpaper.fit, "fill");
    }
  );
});

test("Dynamic wallpaper mode, manual scene, and custom-* wallpapers persist cleanly", () => {
  withMockLocalStorage({}, () => {
    const base = loadSystemSettingsSnapshot();
    base.wallpaper.selectedWallpaper = "custom-mountain-sunset";
    base.wallpaper.mode = "manual";
    base.wallpaper.manualSceneId = "evening";
    safeWriteSettingsSnapshot(base);

    const reloaded = loadSystemSettingsSnapshot();
    assert.equal(reloaded.wallpaper.selectedWallpaper, "custom-mountain-sunset");
    assert.equal(reloaded.wallpaper.mode, "manual");
    assert.equal(reloaded.wallpaper.manualSceneId, "evening");
  });
});

test("Legacy scattered storage keys migrate cleanly into v1 settings snapshot", () => {
  withMockLocalStorage(
    {
      [LEGACY_STORAGE_KEYS.appearance]: JSON.stringify("dark"),
      [LEGACY_STORAGE_KEYS.use24Hour]: JSON.stringify(true),
      [LEGACY_STORAGE_KEYS.nightShift]: JSON.stringify(true),
      [LEGACY_STORAGE_KEYS.brightness]: JSON.stringify(80),
    },
    (store) => {
      const migrated = loadSystemSettingsSnapshot();
      assert.equal(migrated.appearance.mode, "dark");
      assert.equal(migrated.menuBar.use24Hour, true);
      assert.equal(migrated.displays.nightShift, true);
      assert.equal(migrated.displays.brightness, 80);
      assert.ok(store.has(SETTINGS_STORAGE_KEY));

      migrated.wallpaper.selectedWallpaper = "tahoe-liquid";
      safeWriteSettingsSnapshot(migrated);
      const reloaded = loadSystemSettingsSnapshot();
      assert.equal(reloaded.wallpaper.selectedWallpaper, "tahoe-liquid");
    }
  );
});

test("Dock order persists and sanitizes unknown or duplicate IDs", () => {
  withMockLocalStorage(
    {
      [SETTINGS_STORAGE_KEY]: JSON.stringify({
        dock: {
          order: ["resume", "invalid-id", "finder", "resume"],
        },
      }),
    },
    () => {
      const loaded = loadSystemSettingsSnapshot();
      assert.equal(loaded.dock.order[0], "resume");
      assert.equal(loaded.dock.order[1], "finder");
      assert.ok(!loaded.dock.order.includes("invalid-id"));
      assert.equal(loaded.dock.order.length, DEFAULT_SETTINGS_SNAPSHOT.dock.order.length);
    }
  );
});
