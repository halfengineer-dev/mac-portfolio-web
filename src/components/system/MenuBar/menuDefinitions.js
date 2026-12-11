import { APP_NAMES } from "../../../store/desktopStore";
import { OWNER_PROFILE } from "../../../constants/systemData";
import { useCalendarStore } from "../../../applications/calendar/store/calendarStore";
import { canFolderReceiveVisitorItems } from "../../../applications/finder/engine/vfsEngine.js";
import { useFinderStore } from "../../../applications/finder/store/finderStore.js";
import { SYSTEM_IDS } from "../../../applications/finder/types/finderTypes.js";
import { useMusicStore } from "../../../applications/music/store/musicStore";
import { useSafariStore } from "../../../applications/safari/store/safariStore";
import { useWeatherStore } from "../../../applications/weather/store/weatherStore";
import { getCmsRuntimeData } from "../../../store/cmsRuntimeBridge";

export function getAppleMenuItems(store) {
  const recentSubmenu =
    store.recentItems.length > 0
      ? store.recentItems.map((item, idx) => ({
          id: `recent-${item.id}-${idx}`,
          label: item.label,
          action: () => {
            if (item.payload?.location) {
              store.openWindow("finder", null, {
                finderLocation: item.payload.location,
                finderFolderId: item.payload.folderId ?? null,
              });
            } else if (item.payload?.tab) {
              store.openWindow(item.id, null, { terminalTab: item.payload.tab });
            } else {
              store.openWindow(item.id, item.payload || null);
            }
          },
        }))
      : [{ id: "no-recent", label: "No Recent Items", disabled: true }];

  return [
    {
      id: "about-mac",
      label: "About This Mac",
      action: () => store.openWindow("aboutThisMac"),
    },
    { separator: true },
    {
      id: "system-settings",
      label: "System Settings...",
      shortcut: "⌘,",
      action: () => store.openWindow("systemSettings", null, { settingsTab: "general" }),
    },
    {
      id: "app-store",
      label: "App Store...",
      badge: "6 apps",
      action: () => store.openWindow("appStore"),
    },
    { separator: true },
    {
      id: "recent-items",
      label: "Recent Items",
      submenu: recentSubmenu,
    },
    { separator: true },
    {
      id: "force-quit",
      label: "Force Quit...",
      shortcut: "⌥⌘⎋",
      action: () => store.openForceQuit(),
    },
    { separator: true },
    {
      id: "sleep",
      label: "Sleep",
      action: () => store.setPowerState("sleep"),
    },
    {
      id: "restart",
      label: "Restart...",
      action: () => store.restartDesktop(),
    },
    {
      id: "shutdown",
      label: "Shut Down...",
      action: () => store.setPowerState("shutdown"),
    },
    { separator: true },
    {
      id: "lock-screen",
      label: "Lock Screen",
      shortcut: "⌃⌘Q",
      action: () => store.setPowerState("locked"),
    },
  ];
}

export function getApplicationMenus(store) {
  const rawActiveId = store.activeAppId || "finder";
  const activeAppId = rawActiveId.startsWith("finder-win-") ? "finder" : rawActiveId;
  const activeAppName = APP_NAMES[activeAppId] || "Finder";
  const focusedId = store.focusedWindowId;
  const focusedOpen = Boolean(focusedId && store.windows[focusedId]?.isOpen);
  const activeFinderWindowId =
    focusedId && (focusedId === "finder" || focusedId.startsWith("finder-win-"))
      ? focusedId
      : "finder";
  const finderState = useFinderStore.getState();
  const finderTab = finderState.getActiveTab(activeFinderWindowId);
  const finderCurrentFolder = finderTab ? finderState.nodes[finderTab.locationId] : null;
  const finderSelectedIds = finderTab?.selectedIds || [];
  const finderCanWrite =
    canFolderReceiveVisitorItems(finderState.nodes, finderCurrentFolder?.id) ||
    Boolean(
      finderState.adminSession?.authenticated &&
        finderState.adminSession?.unlockedVfsIds?.includes(finderCurrentFolder?.id)
    );

  const openWindowsList = Object.entries(store.windows).filter(
    ([, w]) => w.isOpen
  );

  const copyPortfolioLink = () => {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(window.location.href).catch(() => {});
    }
    store.showToast("Copied to Clipboard", OWNER_PROFILE.website);
  };

  const toggleBrowserFullScreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement
        .requestFullscreen?.()
        .then(() => store.setIsFullScreen(true))
        .catch(() => store.showToast("Full Screen", "Use browser fullscreen control if blocked."));
    } else {
      document
        .exitFullscreen?.()
        .then(() => store.setIsFullScreen(false))
        .catch(() => {});
    }
  };

  const appMenu = [
    {
      id: "about-app",
      label: `About ${activeAppName}`,
      action: () =>
        activeAppId === "finder" || activeAppId === "aboutThisMac"
          ? store.openWindow("aboutThisMac")
          : store.openWindow("portfolioHelp"),
    },
    { separator: true },
    {
      id: "app-settings",
      label: "Settings...",
      shortcut: "⌘,",
      action: () => store.openWindow("systemSettings", null, { settingsTab: "general" }),
    },
    ...(activeAppId === "finder"
      ? [
          {
            id: "empty-trash",
            label: "Open Archive (Trash)",
            action: () =>
              store.openWindow("finder", null, {
                finderLocation: "trash",
                finderFolderId: null,
              }),
          },
        ]
      : []),
    {
      id: "services",
      label: "Services",
      submenu: [
        {
          id: "svc-copy-url",
          label: "Copy Portfolio URL",
          action: copyPortfolioLink,
        },
        {
          id: "svc-github",
          label: "Open GitHub Profile",
          action: () => window.open(OWNER_PROFILE.github, "_blank", "noopener,noreferrer"),
        },
        {
          id: "svc-linkedin",
          label: "Open LinkedIn Profile",
          action: () => window.open(OWNER_PROFILE.linkedin, "_blank", "noopener,noreferrer"),
        },
      ],
    },
    { separator: true },
    {
      id: "hide-app",
      label: `Hide ${activeAppName}`,
      shortcut: "⌘H",
      disabled: !focusedOpen,
      action: () => store.hideActiveApp(),
    },
    {
      id: "hide-others",
      label: "Hide Others",
      shortcut: "⌥⌘H",
      disabled: openWindowsList.length === 0,
      action: () => store.hideOtherApps(),
    },
    {
      id: "show-all",
      label: "Show All",
      disabled: openWindowsList.length === 0,
      action: () => store.showAllApps(),
    },
  ];

  const fileMenu = [
    ...(activeAppId === "safari"
      ? [
          {
            id: "safari-new-tab",
            label: "New Tab",
            shortcut: "⌘T",
            action: () => {
              store.openWindow("safari");
              useSafariStore.getState().newTab();
            },
          },
          {
            id: "safari-new-private-tab",
            label: "New Private Tab",
            shortcut: "⇧⌘N",
            action: () => {
              store.openWindow("safari");
              useSafariStore.getState().openNewPrivateTab();
            },
          },
          {
            id: "safari-open-location",
            label: "Open Location...",
            shortcut: "⌘L",
            action: () => {
              store.openWindow("safari");
              useSafariStore.getState().triggerAddressFocus();
            },
          },
          {
            id: "safari-close-tab",
            label: "Close Tab",
            shortcut: "⌘W",
            action: () => useSafariStore.getState().closeTab(),
          },
          {
            id: "safari-reopen-tab",
            label: "Reopen Last Closed Tab",
            shortcut: "⇧⌘T",
            disabled: useSafariStore.getState().closedTabs.length === 0,
            action: () => useSafariStore.getState().reopenClosedTab(),
          },
          { separator: true },
        ]
      : []),
    ...(activeAppId === "weather"
      ? [
          {
            id: "weather-refresh",
            label: "Refresh Weather",
            shortcut: "⌘R",
            action: () => {
              const ws = useWeatherStore.getState();
              ws.ensureWeatherForLocation(ws.getActiveLocation(), { force: true });
            },
          },
          {
            id: "weather-detect-location",
            label: "Detect My Location",
            action: () => useWeatherStore.getState().detectCurrentLocation({ force: true }),
          },
          {
            id: "weather-preferences",
            label: "Units & Preferences...",
            action: () => useWeatherStore.getState().setSettingsOpen(true),
          },
          { separator: true },
        ]
      : []),
    ...(activeAppId === "calendar"
      ? [
          {
            id: "new-calendar-event",
            label: "New Event",
            shortcut: "⌘N",
            action: () => {
              store.openWindow("calendar");
              useCalendarStore.getState().openCreateEventModal();
            },
          },
          {
            id: "calendar-today",
            label: "Go to Today",
            shortcut: "⌘T",
            action: () => {
              store.openWindow("calendar");
              useCalendarStore.getState().goToToday();
            },
          },
          { separator: true },
        ]
      : []),
    ...(activeAppId === "music"
      ? [
          {
            id: "music-new-playlist",
            label: "New Playlist",
            shortcut: "⇧⌘N",
            action: () => {
              store.openWindow("music");
              useMusicStore.getState().setNewPlaylistModalOpen(true);
            },
          },
          {
            id: "music-play-pause",
            label: useMusicStore.getState().isPlaying ? "Pause" : "Play",
            shortcut: "Space",
            action: () => useMusicStore.getState().togglePlayPause(),
          },
          {
            id: "music-next",
            label: "Next Track",
            shortcut: "⌘→",
            action: () => useMusicStore.getState().nextTrack(false),
          },
          {
            id: "music-prev",
            label: "Previous Track",
            shortcut: "⌘←",
            action: () => useMusicStore.getState().previousTrack(),
          },
          { separator: true },
        ]
      : []),
    ...(activeAppId === "weather"
      ? [
          {
            id: "weather-refresh",
            label: "Refresh Weather",
            shortcut: "⌘R",
            action: () => {
              const ws = useWeatherStore.getState();
              ws.ensureWeatherForLocation(ws.getActiveLocation(), { force: true });
            },
          },
          {
            id: "weather-detect-location",
            label: "Detect My Location",
            action: () => useWeatherStore.getState().detectCurrentLocation({ force: true }),
          },
          {
            id: "weather-preferences",
            label: "Units & Preferences...",
            action: () => useWeatherStore.getState().setSettingsOpen(true),
          },
          { separator: true },
        ]
      : []),
    {
      id: "new-finder",
      label: activeAppId === "safari" ? "New Article View" : "New Finder Window",
      shortcut: "⌘N",
      action: () =>
        activeAppId === "safari"
          ? store.openWindow("safari")
          : store.openNewFinderWindow?.() ||
            store.openWindow("finder", null, { finderLocation: "work", finderFolderId: null }),
    },
    ...(activeAppId === "finder"
      ? [
          {
            id: "finder-new-tab",
            label: "New Tab",
            shortcut: "⌘T",
            action: () => {
              store.openWindow("finder");
              finderState.createTab(activeFinderWindowId);
            },
          },
          {
            id: "new-folder",
            label: "New Folder",
            shortcut: "⇧⌘N",
            disabled: !finderCanWrite,
            action: () => finderState.createNewFolder(activeFinderWindowId),
          },
          {
            id: "new-file",
            label: "New Document...",
            disabled: !finderCanWrite,
            action: () => finderState.openNewFileModal(activeFinderWindowId),
          },
        ]
      : []),
    {
      id: "open-item",
      label: "Open",
      shortcut: "⌘O",
      action: () =>
        store.openWindow("finder", null, { finderLocation: "work", finderFolderId: 5 }),
    },
    { separator: true },
    {
      id: "close-window",
      label: "Close Window",
      shortcut: "⌘W",
      disabled: !focusedOpen,
      action: () => focusedId && store.closeWindow(focusedId),
    },
    {
      id: "get-info",
      label: "Get Info",
      shortcut: "⌘I",
      action: () => {
        if (activeAppId === "finder" && (finderSelectedIds[0] || finderCurrentFolder?.id)) {
          finderState.openGetInfo(finderSelectedIds[0] || finderCurrentFolder.id);
        } else {
          store.openWindow("aboutThisMac");
        }
      },
    },
    { separator: true },
    {
      id: "move-trash",
      label: "Move to Trash",
      shortcut: "⌘⌫",
      disabled:
        activeAppId !== "finder" ||
        finderSelectedIds.length === 0 ||
        !finderSelectedIds.every((id) => finderState.nodes[id]?.origin === "visitor"),
      action: () => finderState.moveItemsToTrash(activeFinderWindowId, finderSelectedIds),
    },
  ];

  const editMenu = [
    { id: "undo", label: "Undo", shortcut: "⌘Z", disabled: true },
    { id: "redo", label: "Redo", shortcut: "⇧⌘Z", disabled: true },
    { separator: true },
    {
      id: "cut",
      label: "Cut",
      shortcut: "⌘X",
      disabled: activeAppId !== "finder" || finderSelectedIds.length === 0,
      action: () => finderState.cutSelection(activeFinderWindowId, finderSelectedIds),
    },
    {
      id: "copy",
      label: activeAppId === "finder" && finderSelectedIds.length > 0 ? "Copy" : "Copy Portfolio Link",
      shortcut: "⌘C",
      action: () =>
        activeAppId === "finder" && finderSelectedIds.length > 0
          ? finderState.copySelection(activeFinderWindowId, finderSelectedIds)
          : copyPortfolioLink(),
    },
    {
      id: "paste",
      label: "Paste",
      shortcut: "⌘V",
      disabled: activeAppId !== "finder" || !finderState.clipboard?.nodeIds?.length || !finderCanWrite,
      action: () => finderState.pasteIntoFolder(activeFinderWindowId),
    },
    {
      id: "duplicate",
      label: "Duplicate",
      shortcut: "⌘D",
      disabled: activeAppId !== "finder" || finderSelectedIds.length === 0 || !finderCanWrite,
      action: () => finderState.duplicateSelection(activeFinderWindowId, finderSelectedIds),
    },
    {
      id: "select-all",
      label: "Select All",
      shortcut: "⌘A",
      disabled: !focusedOpen,
      action: () => {
        if (activeAppId === "finder" && finderCurrentFolder) {
          const childIds = Object.values(finderState.nodes)
            .filter((n) => n.parentId === finderCurrentFolder.id)
            .map((n) => n.id);
          finderState.selectAll(activeFinderWindowId, childIds);
        } else {
          const selection = window.getSelection();
          if (selection) {
            store.showToast("Selected Content", `${activeAppName} content highlighted`);
          }
        }
      },
    },
    { separator: true },
    {
      id: "find",
      label: "Find in Portfolio...",
      shortcut: "⌘K",
      action: () => store.openSpotlight(),
    },
  ];

  const viewMenu = [
    ...(activeAppId === "safari"
      ? [
          {
            id: "safari-toggle-sidebar",
            label: useSafariStore.getState().sidebarOpen ? "Hide Sidebar" : "Show Sidebar",
            action: () => useSafariStore.getState().toggleSidebar(),
          },
          {
            id: "safari-reload",
            label: "Reload Page",
            shortcut: "⌘R",
            action: () => useSafariStore.getState().reloadTab(),
          },
          {
            id: "safari-find",
            label: "Find on Page...",
            shortcut: "⌘F",
            action: () => useSafariStore.getState().openFindBar(),
          },
          {
            id: "safari-tab-overview",
            label: "Show Tab Overview",
            action: () => useSafariStore.getState().setTabOverviewOpen(true),
          },
          { separator: true },
          {
            id: "safari-zoom-in",
            label: "Zoom In",
            shortcut: "⌘+",
            action: () => useSafariStore.getState().zoomIn(),
          },
          {
            id: "safari-zoom-out",
            label: "Zoom Out",
            shortcut: "⌘-",
            action: () => useSafariStore.getState().zoomOut(),
          },
          {
            id: "safari-zoom-reset",
            label: "Actual Size",
            shortcut: "⌘0",
            action: () => useSafariStore.getState().resetZoom(),
          },
        ]
      : activeAppId === "calendar"
      ? [
          {
            id: "cal-view-day",
            label: "By Day",
            shortcut: "⌘1",
            checked: useCalendarStore.getState().viewMode === "day",
            action: () => useCalendarStore.getState().setViewMode("day"),
          },
          {
            id: "cal-view-week",
            label: "By Week",
            shortcut: "⌘2",
            checked: useCalendarStore.getState().viewMode === "week",
            action: () => useCalendarStore.getState().setViewMode("week"),
          },
          {
            id: "cal-view-month",
            label: "By Month",
            shortcut: "⌘3",
            checked: useCalendarStore.getState().viewMode === "month",
            action: () => useCalendarStore.getState().setViewMode("month"),
          },
          {
            id: "cal-view-year",
            label: "By Year",
            shortcut: "⌘4",
            checked: useCalendarStore.getState().viewMode === "year",
            action: () => useCalendarStore.getState().setViewMode("year"),
          },
          {
            id: "cal-toggle-sidebar",
            label: useCalendarStore.getState().sidebarVisible ? "Hide Calendar List" : "Show Calendar List",
            action: () => useCalendarStore.getState().toggleSidebar(),
          },
        ]
      : activeAppId === "weather"
      ? [
          {
            id: "weather-toggle-sidebar",
            label: useWeatherStore.getState().sidebarOpen ? "Hide Locations Sidebar" : "Show Locations Sidebar",
            action: () => useWeatherStore.getState().toggleSidebar(),
          },
          {
            id: "weather-unit-c",
            label: "Celsius (°C)",
            checked: useWeatherStore.getState().units.temperature === "C",
            action: () => useWeatherStore.getState().setUnit("temperature", "C"),
          },
          {
            id: "weather-unit-f",
            label: "Fahrenheit (°F)",
            checked: useWeatherStore.getState().units.temperature === "F",
            action: () => useWeatherStore.getState().setUnit("temperature", "F"),
          },
        ]
      : activeAppId === "music"
      ? [
          {
            id: "music-toggle-sidebar",
            label: useMusicStore.getState().sidebarCollapsed ? "Show Sidebar" : "Hide Sidebar",
            action: () => useMusicStore.getState().toggleSidebar(),
          },
          {
            id: "music-toggle-queue",
            label: useMusicStore.getState().isQueueOpen ? "Hide Playing Next Queue" : "Show Playing Next Queue",
            action: () => useMusicStore.getState().toggleQueue(),
          },
          {
            id: "music-toggle-lyrics",
            label: useMusicStore.getState().isLyricsOpen ? "Hide Lyrics" : "Show Lyrics",
            action: () => useMusicStore.getState().toggleLyrics(),
          },
          {
            id: "music-toggle-mini",
            label: useMusicStore.getState().miniPlayerOpen ? "Hide Mini Player" : "Show Mini Player",
            action: () => useMusicStore.getState().toggleMiniPlayer(),
          },
          {
            id: "music-now-playing",
            label: "Now Playing",
            action: () => useMusicStore.getState().setNowPlayingOpen(true),
          },
        ]
      : [
          {
            id: "view-icons",
            label: "As Icons",
            shortcut: "⌘1",
            checked: finderState.preferences.viewMode === "icons",
            action: () => {
              finderState.setPreference("viewMode", "icons");
              store.setFinderViewMode("icons");
              store.openWindow("finder");
            },
          },
          {
            id: "view-list",
            label: "As List",
            shortcut: "⌘2",
            checked: finderState.preferences.viewMode === "list",
            action: () => {
              finderState.setPreference("viewMode", "list");
              store.setFinderViewMode("list");
              store.openWindow("finder");
            },
          },
          {
            id: "view-columns",
            label: "As Columns",
            shortcut: "⌘3",
            checked: finderState.preferences.viewMode === "columns",
            action: () => {
              finderState.setPreference("viewMode", "columns");
              store.setFinderViewMode("columns");
              store.openWindow("finder");
            },
          },
          {
            id: "view-gallery",
            label: "As Gallery",
            shortcut: "⌘4",
            checked: finderState.preferences.viewMode === "gallery",
            action: () => {
              finderState.setPreference("viewMode", "gallery");
              store.setFinderViewMode("gallery");
              store.openWindow("finder");
            },
          },
          { separator: true },
          {
            id: "toggle-pathbar",
            label: finderState.preferences.showPathBar ? "Hide Path Bar" : "Show Path Bar",
            shortcut: "⌥⌘P",
            action: () => finderState.setPreference("showPathBar", !finderState.preferences.showPathBar),
          },
          {
            id: "toggle-statusbar",
            label: finderState.preferences.showStatusBar ? "Hide Status Bar" : "Show Status Bar",
            shortcut: "⌘/",
            action: () => finderState.setPreference("showStatusBar", !finderState.preferences.showStatusBar),
          },
          {
            id: "toggle-toolbar",
            label: store.finderShowToolbar ? "Hide Toolbar" : "Show Toolbar",
            action: () => store.toggleFinderToolbar(),
          },
          {
            id: "toggle-sidebar",
            label: store.finderShowSidebar ? "Hide Sidebar" : "Show Sidebar",
            action: () => store.toggleFinderSidebar(),
          },
        ]),
    { separator: true },
    {
      id: "clear-desktop",
      label: "Clear Whole Desktop",
      action: () => store.clearWholeDesktop({ includeHero: true }),
    },
    {
      id: "restore-desktop",
      label: "Restore Default Desktop",
      action: () => store.restoreDefaultDesktop(),
    },
    { separator: true },
    {
      id: "fullscreen",
      label: focusedOpen
        ? store.windows[focusedId]?.isMaximized
          ? "Exit Full Screen"
          : "Enter Full Screen"
        : store.isFullScreen
        ? "Exit Full Screen"
        : "Enter Full Screen",
      shortcut: "⌃⌘F",
      action: () =>
        focusedOpen
          ? store.toggleMaximizeWindow(focusedId)
          : toggleBrowserFullScreen(),
    },
  ];

  const goMenu = [
    {
      id: "go-home",
      label: "Home",
      shortcut: "⌘1",
      action: () =>
        store.openWindow("finder", null, {
          finderLocation: "work",
          finderFolderId: null,
          recentLabel: "Home",
        }),
    },
    {
      id: "go-about",
      label: "About Me",
      shortcut: "⌘2",
      action: () =>
        store.openWindow("finder", null, {
          finderLocation: "about",
          finderFolderId: null,
          recentLabel: "About Me",
        }),
    },
    {
      id: "go-projects",
      label: "Projects",
      shortcut: "⌘3",
      action: () =>
        store.openWindow("finder", null, {
          finderLocation: "work",
          finderFolderId: null,
          recentLabel: "Projects",
        }),
    },
    {
      id: "go-skills",
      label: "Skills",
      shortcut: "⌘4",
      action: () =>
        store.openWindow("terminal", null, {
          terminalTab: "skills",
          recentLabel: "Skills",
        }),
    },
    {
      id: "go-experience",
      label: "Experience",
      action: () =>
        store.openWindow("terminal", null, {
          terminalTab: "experience",
          recentLabel: "Experience",
        }),
    },
    {
      id: "go-documents",
      label: "Documents",
      action: () => {
        store.openWindow("finder");
        finderState.navigateTo(activeFinderWindowId, SYSTEM_IDS.DOCUMENTS);
      },
    },
    {
      id: "go-desktop",
      label: "Desktop",
      action: () => {
        store.openWindow("finder");
        finderState.navigateTo(activeFinderWindowId, SYSTEM_IDS.DESKTOP);
      },
    },
    {
      id: "go-downloads",
      label: "Downloads",
      action: () => {
        store.openWindow("finder");
        finderState.navigateTo(activeFinderWindowId, SYSTEM_IDS.DOWNLOADS);
      },
    },
    {
      id: "go-to-folder",
      label: "Go to Folder...",
      shortcut: "⇧⌘G",
      action: () => {
        store.openWindow("finder");
        finderState.openGoToFolder(activeFinderWindowId);
      },
    },
    { separator: true },
    {
      id: "go-contact",
      label: "Contact",
      action: () => store.openWindow("contact"),
    },
    {
      id: "go-resume",
      label: "Resume",
      action: () => store.openWindow("resume"),
    },
    { separator: true },
    {
      id: "go-recruiter-mode",
      label: "Recruiter Mode",
      shortcut: "⌥⇧R",
      action: () => store.enterRecruiterMode({ source: "menu-go" }),
    },
  ];

  const cmsRuntime = getCmsRuntimeData();
  const recruiterEnabled = cmsRuntime?.recruiterMode?.enabled !== false || Boolean(cmsRuntime?.isPreview);

  const portfolioMenu = [
    {
      id: "portfolio-recruiter-mode",
      label: "Recruiter Mode",
      shortcut: "⌥⇧R",
      disabled: !recruiterEnabled,
      checked: Boolean(store.recruiterModeOpen),
      action: () => store.enterRecruiterMode({ source: "menubar-portfolio" }),
    },
    { separator: true },
    {
      id: "portfolio-recruiter-experience",
      label: "Work Experience",
      disabled: !recruiterEnabled,
      action: () => store.enterRecruiterMode({ section: "experience", source: "menubar-portfolio" }),
    },
    {
      id: "portfolio-recruiter-projects",
      label: "Featured Projects",
      disabled: !recruiterEnabled,
      action: () => store.enterRecruiterMode({ section: "projects", source: "menubar-portfolio" }),
    },
    {
      id: "portfolio-recruiter-contact",
      label: "Contact & Availability",
      disabled: !recruiterEnabled,
      action: () => store.enterRecruiterMode({ section: "contact", source: "menubar-portfolio" }),
    },
    { separator: true },
    {
      id: "portfolio-download-resume",
      label: "Download Latest Resume",
      action: () => {
        const a = document.createElement("a");
        a.href = "/api/public/resume/file?download=1";
        a.download = cmsRuntime?.activeResume?.displayName || "Sourav_Dubey_Resume.pdf";
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
      },
    },
    {
      id: "portfolio-download-profile-pdf",
      label: "Download Professional Profile (PDF)",
      action: () => {
        const a = document.createElement("a");
        a.href = "/api/public/recruiter/profile.pdf?download=1";
        a.download = "Sourav_Dubey_Professional_Profile.pdf";
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
      },
    },
  ];

  const windowMenu = [
    {
      id: "win-minimize",
      label: "Minimize",
      shortcut: "⌘M",
      disabled: !focusedOpen,
      action: () => focusedId && store.minimizeWindow(focusedId),
    },
    {
      id: "win-zoom",
      label: focusedOpen && store.windows[focusedId]?.isMaximized ? "Exit Full Screen" : "Enter Full Screen",
      disabled: !focusedOpen,
      action: () => focusedId && store.toggleMaximizeWindow(focusedId),
    },
    { separator: true },
    {
      id: "win-bring-front",
      label: "Bring All to Front",
      disabled: openWindowsList.length === 0,
      action: () => store.bringAllToFront(),
    },
    { separator: true },
    ...(openWindowsList.length > 0
      ? openWindowsList.map(([winId, winState]) => ({
          id: `win-item-${winId}`,
          label: `${APP_NAMES[winId] || winId}${winState.isMinimized ? " (Minimized)" : ""}`,
          checked: store.focusedWindowId === winId && !winState.isMinimized,
          action: () => store.focusWindow(winId),
        }))
      : [{ id: "no-open-windows", label: "No Open Windows", disabled: true }]),
  ];

  const helpMenu = [
    {
      id: "help-portfolio",
      label: "Portfolio Help",
      action: () => store.openWindow("portfolioHelp", { tab: "overview" }),
    },
    {
      id: "help-shortcuts",
      label: "Keyboard Shortcuts",
      action: () => store.openWindow("portfolioHelp", { tab: "shortcuts" }),
    },
    { separator: true },
    {
      id: "help-about",
      label: "About This Portfolio",
      action: () => store.openWindow("aboutThisMac"),
    },
  ];

  return {
    activeAppName,
    categories: [
      { id: "app", label: activeAppName, bold: true, items: appMenu },
      { id: "file", label: "File", items: fileMenu },
      { id: "edit", label: "Edit", items: editMenu },
      { id: "view", label: "View", items: viewMenu },
      { id: "go", label: "Go", items: goMenu },
      { id: "portfolio", label: "Portfolio", items: portfolioMenu },
      { id: "window", label: "Window", items: windowMenu },
      { id: "help", label: "Help", items: helpMenu },
    ],
  };
}
