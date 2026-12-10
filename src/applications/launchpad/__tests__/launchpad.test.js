import assert from "node:assert/strict";
import test from "node:test";
import {
  APP_REGISTRY,
  APP_REGISTRY_BY_ID,
  LAUNCHPAD_ELIGIBLE_APP_IDS,
  launchRegisteredApp,
} from "../../../constants/appRegistry.js";
import { DEFAULT_DOCK_ORDER, DOCK_PRIMARY_APPS } from "../../../constants/dockConfig.js";
import {
  addAppToExistingFolder,
  buildDefaultLaunchpadConfig,
  buildEffectiveLaunchpadPages,
  computeResponsiveGridMetrics,
  createFolderFromTwoApps,
  moveTokenToPage,
  normalizeLaunchpadConfig,
  removeAppFromLaunchpadFolder,
  renameFolderInLayout,
  reorderLaunchpadToken,
  resolveLaunchpadAppsMap,
  searchLaunchpadApps,
} from "../launchpadConfig.js";

test("Centralized APP_REGISTRY powers Dock with Launchpad placed right after Finder", () => {
  assert.equal(DOCK_PRIMARY_APPS[0].id, "finder");
  assert.equal(DOCK_PRIMARY_APPS[1].id, "launchpad");
  assert.equal(DEFAULT_DOCK_ORDER[1], "launchpad");
  assert.ok(!LAUNCHPAD_ELIGIBLE_APP_IDS.includes("launchpad"));

  for (const app of APP_REGISTRY) {
    assert.ok(app.id && app.name && app.category && app.description);
    assert.ok(Array.isArray(app.keywords) && app.keywords.length > 0);
  }
});

test("launchRegisteredApp focuses open windows, closes Launchpad, and routes special apps", () => {
  const calls = [];
  const mockStore = {
    isLaunchpadOpen: true,
    windows: {
      safari: { isOpen: true, isMinimized: false, zIndex: 1005 },
      terminal: { isOpen: false, isMinimized: false, zIndex: 1000 },
      finder: { isOpen: false, isMinimized: false, zIndex: 1000 },
    },
    toggleLaunchpad: () => calls.push(["toggleLaunchpad"]),
    closeLaunchpad: () => calls.push(["closeLaunchpad"]),
    focusWindow: (id) => calls.push(["focusWindow", id]),
    openWindow: (id, data, opts) =>
      calls.push(
        data === undefined && opts === undefined
          ? ["openWindow", id]
          : ["openWindow", id, data, opts]
      ),
    enterRecruiterMode: (opts) => calls.push(["enterRecruiterMode", opts]),
  };

  // Already-open Safari focuses existing window and closes Launchpad
  assert.equal(launchRegisteredApp("safari", mockStore), true);
  assert.deepEqual(calls, [
    ["closeLaunchpad"],
    ["focusWindow", "safari"],
  ]);

  // Closed Terminal opens window and closes Launchpad
  calls.length = 0;
  assert.equal(launchRegisteredApp("terminal", mockStore), true);
  assert.deepEqual(calls, [
    ["closeLaunchpad"],
    ["openWindow", "terminal"],
  ]);

  // Recruiter Mode launches existing Recruiter Mode overlay
  calls.length = 0;
  assert.equal(launchRegisteredApp("recruiter", mockStore), true);
  assert.deepEqual(calls, [
    ["closeLaunchpad"],
    ["enterRecruiterMode", { source: "launchpad" }],
  ]);

  // Trash launches Finder in trash location
  calls.length = 0;
  assert.equal(launchRegisteredApp("trash", mockStore), true);
  assert.equal(calls[1][0], "openWindow");
  assert.equal(calls[1][1], "finder");
  assert.equal(calls[1][3].finderLocation, "trash");

  // Unknown app ID is safely rejected
  assert.equal(launchRegisteredApp("nonexistent-app", mockStore), false);
});

test("normalizeLaunchpadConfig validates IDs, clamps appearance bounds, and avoids duplicates", () => {
  const normalized = normalizeLaunchpadConfig({
    desktopColumns: 99,
    iconSize: 12,
    showPageIndicators: false,
    apps: {
      finder: { visibleInLaunchpad: true, name: "Finder Pro" },
      "fake-app": { visibleInLaunchpad: true, name: "Fake" },
      portfolioHelp: { visibleInLaunchpad: false },
    },
    folders: [
      {
        id: "my-projects",
        name: "My Projects",
        appIds: ["jikeleza", "swairaj", "fake-app", "jikeleza"],
        order: 0,
      },
      {
        id: "empty-folder",
        name: "Empty",
        appIds: [],
        order: 1,
      },
    ],
    pages: [
      ["finder", "finder", "fake-app", "folder:my-projects", "folder:empty-folder"],
      [],
    ],
  });

  assert.equal(normalized.desktopColumns, 7);
  assert.equal(normalized.iconSize, 52);
  assert.equal(normalized.showPageIndicators, false);
  assert.equal(normalized.apps.finder.name, "Finder Pro");
  assert.equal(normalized.apps["fake-app"], undefined);
  assert.equal(normalized.apps.portfolioHelp.visibleInLaunchpad, false);

  const projFolder = normalized.folders.find((f) => f.id === "my-projects");
  assert.deepEqual(projFolder.appIds, ["jikeleza", "swairaj"]);

  // No empty pages and no hidden/duplicate apps
  assert.ok(normalized.pages.every((p) => p.length > 0));
  const flatTokens = normalized.pages.flat();
  assert.equal(new Set(flatTokens).size, flatTokens.length);
  assert.ok(!flatTokens.includes("portfolioHelp"));
  assert.ok(!flatTokens.includes("folder:empty-folder"));
  // faceonn was removed from folder so it should appear automatically as standalone app
  assert.ok(flatTokens.includes("faceonn"));
});

test("computeResponsiveGridMetrics adapts cleanly across all tested viewport sizes", () => {
  const sizes = [
    [1920, 1080, 6],
    [1440, 900, 6],
    [1280, 800, 6],
    [768, 1024, 4],
    [390, 844, 3],
    [360, 800, 3],
  ];

  for (const [viewportWidth, viewportHeight, expectedCols] of sizes) {
    const m = computeResponsiveGridMetrics({
      viewportWidth,
      viewportHeight,
      desktopColumns: 6,
      iconSize: 72,
    });
    assert.equal(m.columns, expectedCols, `Failed columns for ${viewportWidth}x${viewportHeight}`);
    assert.ok(m.rows >= 2 && m.rows <= 4);
    assert.ok(m.perPage >= 6);
    assert.ok(m.effectiveIconSize >= 52 && m.effectiveIconSize <= 72);
  }
});

test("searchLaunchpadApps performs real-time partial matching across names, keywords, and folders", () => {
  const defaults = buildDefaultLaunchpadConfig();
  const { appsById } = resolveLaunchpadAppsMap({ launchpadConfig: defaults });

  const termResults = searchLaunchpadApps("term", appsById);
  assert.equal(termResults[0].id, "terminal");

  const filesResults = searchLaunchpadApps("files", appsById);
  assert.ok(filesResults.some((a) => a.id === "finder"));

  const musicResults = searchLaunchpadApps("MUSIC", appsById);
  assert.equal(musicResults[0].id, "music");

  // Apps inside folders (e.g., Jikeleza in My Projects) remain directly searchable
  const jikResults = searchLaunchpadApps("jike", appsById);
  assert.equal(jikResults[0].id, "jikeleza");

  const emptyResults = searchLaunchpadApps("zzznonexistentapp", appsById);
  assert.equal(emptyResults.length, 0);
});

test("buildEffectiveLaunchpadPages paginates overflow without empty pages", () => {
  const { normalizedConfig, appsById } = resolveLaunchpadAppsMap({
    launchpadConfig: buildDefaultLaunchpadConfig(),
  });

  const mobileLayout = buildEffectiveLaunchpadPages({
    normalizedConfig,
    appsById,
    perPage: 6,
    isMobile: true,
  });

  // Page 1 has 13 items -> splits into 6 + 6 + 1, Page 2 has 3 items -> total 4 non-empty pages
  assert.equal(mobileLayout.pages.length, 4);
  assert.ok(mobileLayout.pages.every((p) => p.length > 0 && p.length <= 6));
});

test("Drag-and-drop layout helpers reorder, create folders, add, rename, and remove cleanly", () => {
  const initial = {
    pages: [["finder", "safari", "terminal", "music"], ["resume", "contact"]],
    folders: [],
  };

  // Reorder terminal before safari
  const reordered = reorderLaunchpadToken(initial, "terminal", "safari");
  assert.deepEqual(reordered.pages[0], ["finder", "terminal", "safari", "music"]);

  // Create folder from terminal + safari
  const withFolder = createFolderFromTwoApps(reordered, "terminal", "safari", "Dev & Web");
  assert.equal(withFolder.folders.length, 1);
  assert.deepEqual(withFolder.folders[0].appIds, ["safari", "terminal"]);
  const folderToken = `folder:${withFolder.folders[0].id}`;
  assert.ok(withFolder.pages[0].includes(folderToken));
  assert.ok(!withFolder.pages[0].includes("terminal"));
  assert.ok(!withFolder.pages[0].includes("safari"));

  // Add music to existing folder
  const added = addAppToExistingFolder(withFolder, "music", withFolder.folders[0].id);
  assert.deepEqual(added.folders[0].appIds, ["safari", "terminal", "music"]);
  assert.ok(!added.pages[0].includes("music"));

  // Rename folder
  const renamed = renameFolderInLayout(added, added.folders[0].id, "Workspace");
  assert.equal(renamed.folders[0].name, "Workspace");

  // Remove app from folder back to page 1
  const removed = removeAppFromLaunchpadFolder(renamed, "music", renamed.folders[0].id, 1);
  assert.deepEqual(removed.folders[0].appIds, ["safari", "terminal"]);
  assert.ok(removed.pages[1].includes("music"));

  // Move resume to page 0
  const movedPage = moveTokenToPage(removed, "resume", 0);
  assert.ok(movedPage.pages[0].includes("resume"));
  assert.ok(!movedPage.pages[1].includes("resume"));

  // Sanity: Registry matches APP_REGISTRY_BY_ID
  assert.equal(APP_REGISTRY_BY_ID.launchpad.visibleInDock, true);
});
