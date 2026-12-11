import { create } from "zustand";
import { INITIAL_Z_INDEX, WINDOW_CONFIG } from "#constants";
import { INITIAL_BLUETOOTH_DEVICES, SIMULATED_WIFI_NETWORKS } from "../constants/systemData";
import { DEFAULT_DOCK_ORDER, normalizeDockOrder } from "../constants/dockConfig";
import {
  DEFAULT_SETTINGS_SNAPSHOT,
  extractSettingsSnapshotFromStore,
  loadSystemSettingsSnapshot,
  safeWriteSettingsSnapshot,
  SETTINGS_STORAGE_KEY,
} from "../applications/settings/store/settingsPersistence";
import { WALLPAPER_CATALOG } from "../applications/settings/config/settingsConfig";
import { fetchWallpaperLibrary, mergeWallpaperCatalog } from "../services/wallpaperLibrary";
import { trackRecruiterEvent } from "../services/cmsClient";
import { VALID_WALLPAPER_MODES } from "../utils/dynamicWallpaper";

const isInitialRecruiterRoute = () =>
  typeof window !== "undefined" &&
  (window.location.pathname === "/recruiter" || window.location.pathname.startsWith("/recruiter/"));

const getInitialRecruiterSection = () =>
  typeof window !== "undefined" ? window.location.hash.replace(/^#/, "") || null : null;

const STORAGE_KEYS = {
  appearance: "sd_os_appearance_mode",
  brightness: "sd_os_wallpaper_brightness",
  nightShift: "sd_os_night_shift",
  use24Hour: "sd_os_use_24h",
  showSeconds: "sd_os_show_seconds",
  showWeekday: "sd_os_show_weekday",
  showDate: "sd_os_show_date",
  recentSearches: "sd_os_recent_searches",
  batteryPercentMenu: "sd_os_show_battery_percent",
  hasVisitedBefore: "sd_os_has_visited",
  showStartupAnimation: "sd_os_show_startup",
  startupSoundEnabled: "sd_os_startup_sound",
  desktopWidgets: "sd_os_desktop_widgets_v2",
  desktopIcons: "sd_os_desktop_icons_v2",
  desktopHeroVisible: "sd_os_desktop_hero_v2",
  visitorOverrides: "sd_os_visitor_overrides_v1",
  recruiterPromptDismissed: "sd_os_recruiter_prompt_dismissed_v1",
  launchpadLayout: "sd_os_launchpad_layout_v1",
};

const safeReadStorage = (key, fallback) => {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === null) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
};

const safeWriteStorage = (key, value) => {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota or private-mode errors
  }
};

const getVisitorOverrides = () => {
  const val = safeReadStorage(STORAGE_KEYS.visitorOverrides, {});
  return val && typeof val === "object" && !Array.isArray(val) ? val : {};
};

const markVisitorOverride = (field) => {
  const cur = getVisitorOverrides();
  if (!cur[field]) {
    safeWriteStorage(STORAGE_KEYS.visitorOverrides, { ...cur, [field]: true });
  }
};

const getSystemPrefersDark = () => {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
};

const resolveThemeFromMode = (mode) => {
  if (mode === "dark") return "dark";
  if (mode === "light") return "light";
  return getSystemPrefersDark() ? "dark" : "light";
};

const createInitialWindows = () => {
  const clone = {};
  for (const [key, value] of Object.entries(WINDOW_CONFIG)) {
    clone[key] = { ...value };
  }
  return clone;
};

export const selectHasFullscreenWindow = (state) =>
  Object.values(state.windows || {}).some(
    (w) => Boolean(w?.isOpen && !w?.isMinimized && w?.isMaximized)
  );

export const APP_NAMES = {
  finder: "Finder",
  safari: "Safari",
  terminal: "Terminal",
  calendar: "Calendar",
  weather: "Weather",
  music: "Music",
  photos: "Photos",
  contact: "Contacts",
  resume: "Preview",
  txtfile: "TextEdit",
  imgfile: "Preview",
  systemSettings: "System Settings",
  aboutThisMac: "Finder",
  appStore: "App Store",
  portfolioHelp: "Help Viewer",
  jikeleza: "Jikeleza",
  swairaj: "Ek Pehal",
};

const initialSettings = loadSystemSettingsSnapshot();
const initialAppearance = initialSettings.appearance.mode;
const initialShowStartup = initialSettings.general.showStartupAnimation;
const initialHasVisited = safeReadStorage(STORAGE_KEYS.hasVisitedBefore, false);
const initialStartupSound = initialSettings.sound.startupSound;

const persistSettings = (get) => {
  safeWriteSettingsSnapshot(extractSettingsSnapshotFromStore(get()));
};

export function shouldDeliverNotification(state, appId = "system") {
  if (!state.notificationsEnabled) return false;
  const appPref = state.notificationApps?.[appId];
  if (appPref && (!appPref.allow || appPref.style === "none")) return false;
  const mode = state.focusMode || "off";
  if (mode === "off") return true;
  if (mode === "dnd" || mode === "sleep") return false;
  const allowed = state.focusAllowedApps?.[mode];
  if (Array.isArray(allowed)) {
    return allowed.includes(appId);
  }
  return true;
}

function resolveSettingsNavigation(tabOrRoute) {
  if (!tabOrRoute) return { screen: "general", subScreen: null };
  if (typeof tabOrRoute === "object") {
    return {
      screen: tabOrRoute.screen || "general",
      subScreen: tabOrRoute.subScreen || null,
    };
  }
  if (tabOrRoute === "datetime") return { screen: "general", subScreen: "dateTime" };
  if (tabOrRoute === "about") return { screen: "general", subScreen: "about" };
  if (tabOrRoute === "connectivity") return { screen: "wifi", subScreen: null };
  if (tabOrRoute === "moments" || tabOrRoute === "portfolioMoments") {
    return { screen: "notifications", subScreen: "moments" };
  }
  return { screen: tabOrRoute, subScreen: null };
}

export const DEFAULT_DESKTOP_WIDGETS = {
  clock: true,
  weather: true,
  terminal: true,
  music: true,
};

export const DEFAULT_DESKTOP_ICONS = {
  "mac-hd": true,
  "about-me": true,
  projects: true,
  resume: true,
  contact: true,
};

const safeReadObjectStorage = (key, fallback) => {
  const val = safeReadStorage(key, fallback);
  return val && typeof val === "object" && !Array.isArray(val) ? val : fallback;
};

const initialDesktopWidgets = {
  ...DEFAULT_DESKTOP_WIDGETS,
  ...safeReadObjectStorage(STORAGE_KEYS.desktopWidgets, DEFAULT_DESKTOP_WIDGETS),
};
const initialDesktopIcons = {
  ...DEFAULT_DESKTOP_ICONS,
  ...safeReadObjectStorage(STORAGE_KEYS.desktopIcons, DEFAULT_DESKTOP_ICONS),
};
const initialDesktopHeroVisible = safeReadStorage(STORAGE_KEYS.desktopHeroVisible, true);

export const useDesktopStore = create((set, get) => ({
  // ---------------------------------------------------------------------------
  // Startup & Boot Lifecycle (First Visit vs Returning Visitor)
  // ---------------------------------------------------------------------------
  showStartupAnimation: initialShowStartup,
  hasVisitedBefore: initialHasVisited,
  startupSoundEnabled: initialStartupSound,
  startupMode: initialHasVisited ? "short" : "full", // 'full' | 'short' | 'replay'
  startupPhase: isInitialRecruiterRoute()
    ? "complete"
    : initialShowStartup
    ? "booting"
    : "complete", // 'booting' | 'revealing' | 'complete'

  // ---------------------------------------------------------------------------
  // Recruiter Mode State
  // ---------------------------------------------------------------------------
  recruiterModeOpen: isInitialRecruiterRoute(),
  recruiterModeSection: isInitialRecruiterRoute() ? getInitialRecruiterSection() : null,
  recruiterPromptDismissed: safeReadStorage(STORAGE_KEYS.recruiterPromptDismissed, false),
  // ---------------------------------------------------------------------------
  // Windows & Active App Management
  // ---------------------------------------------------------------------------
  windows: createInitialWindows(),
  highestZIndex: INITIAL_Z_INDEX + 1,
  activeAppId: "finder",
  focusedWindowId: null,
  hiddenApps: {},
  recentItems: [
    { id: "finder", label: "Jikeleza Project", type: "project", payload: { location: "work", folderId: 5 } },
    { id: "terminal", label: "Skills & Experience", type: "window", payload: { tab: "skills" } },
    { id: "resume", label: "Sourav_Dubey_Resume.pdf", type: "window", payload: null },
  ],

  // Finder state
  finderLocation: "work", // 'work' | 'about' | 'resume' | 'trash'
  finderFolderId: null, // optional open folder inside location (e.g. 5 = Jikeleza)
  finderViewMode: "icons", // 'icons' | 'list' | 'columns' | 'gallery'
  finderShowToolbar: true,
  finderShowSidebar: true,
  finderSelectedItemId: null,

  // Terminal / Safari / Settings active subviews
  terminalTab: "skills", // 'skills' | 'experience' | 'education'
  terminalLaunchTrigger: 0,
  terminalPendingCommand: null,
  terminalDraftTrigger: 0,
  terminalDraftCommand: null,
  terminalExpandTrigger: 0,
  widgetExpandTriggers: {},
  widgetLaunchOrigins: {},
  expandedFromWidget: {},
  hiddenDesktopWidgets: {},
  settingsTab: "general",
  settingsSubScreen: null,
  settingsHistory: [{ screen: "general", subScreen: null }],
  settingsHistoryIndex: 0,

  // Desktop Widgets & Icons Visibility (all removable / clearable)
  desktopWidgets: initialDesktopWidgets,
  desktopIcons: initialDesktopIcons,
  desktopHeroVisible: initialDesktopHeroVisible,

  // ---------------------------------------------------------------------------
  // System Overlays & Menu Bar State (mutually exclusive transient panels)
  // ---------------------------------------------------------------------------
  activeMenu: null, // null | 'apple' | 'app' | 'file' | 'edit' | 'view' | 'go' | 'window' | 'help'
  isNotificationCenterOpen: false,
  isControlCenterOpen: false,
  isSpotlightOpen: false,
  isLaunchpadOpen: false,
  isForceQuitOpen: false,
  launchpadVisitorLayout: safeReadStorage("sd_os_launchpad_layout_v1", null),
  powerState: "active", // 'active' | 'sleep' | 'restarting' | 'shutdown' | 'locked'

  // ---------------------------------------------------------------------------
  // Appearance, Wallpaper, Accessibility & Display
  // ---------------------------------------------------------------------------
  appearanceMode: initialAppearance, // 'light' | 'dark' | 'auto'
  resolvedTheme: resolveThemeFromMode(initialAppearance),
  accentColor: initialSettings.appearance.accentColor,
  highlightColor: initialSettings.appearance.highlightColor,
  wallpaperTinting: initialSettings.appearance.wallpaperTinting,

  reduceMotion: initialSettings.accessibility.reduceMotion,
  reduceTransparency: initialSettings.accessibility.reduceTransparency,
  increaseContrast: initialSettings.accessibility.increaseContrast,
  textSize: initialSettings.accessibility.textSize,
  boldText: initialSettings.accessibility.boldText,
  differentiateWithoutColor: initialSettings.accessibility.differentiateWithoutColor,
  keyboardNavigation: initialSettings.accessibility.keyboardNavigation,
  focusIndicators: initialSettings.accessibility.focusIndicators,

  wallpaperCatalog: WALLPAPER_CATALOG,
  wallpaperLibraryLoaded: false,
  selectedWallpaper: initialSettings.wallpaper.selectedWallpaper,
  wallpaperMode: initialSettings.wallpaper.mode,
  manualWallpaperSceneId: initialSettings.wallpaper.manualSceneId,
  wallpaperFit: initialSettings.wallpaper.fit,
  wallpaperBgColor: initialSettings.wallpaper.bgColor,

  dockSize: initialSettings.dock.size,
  dockMagnification: initialSettings.dock.magnification,
  dockMagnificationSize: initialSettings.dock.magnificationSize,
  dockAutoHide: initialSettings.dock.autoHide,
  dockPosition: initialSettings.dock.position,
  dockMinimizeEffect: initialSettings.dock.minimizeEffect,
  dockShowRecents: initialSettings.dock.showRecents,
  desktopIconSize: initialSettings.dock.desktopIconSize,
  doubleClickWallpaper: initialSettings.dock.doubleClickWallpaper,
  dockOrder: initialSettings.dock.order,

  wallpaperBrightness: initialSettings.displays.brightness,
  nightShift: initialSettings.displays.nightShift,
  nightShiftWarmth: initialSettings.displays.nightShiftWarmth,
  trueTone: initialSettings.displays.trueTone,
  uiScale: initialSettings.displays.uiScale,
  keyboardBrightness: 70,
  isFullScreen: false,

  // ---------------------------------------------------------------------------
  // Connectivity & Control Center State (Simulated)
  // ---------------------------------------------------------------------------
  wifiEnabled: true,
  activeWifiNetwork: SIMULATED_WIFI_NETWORKS[0].name,
  customWifiName: initialSettings.general.customWifiName,
  vpnConnected: initialSettings.general.vpnConnected,
  vpnProfile: initialSettings.general.vpnProfile,
  bluetoothEnabled: true,
  bluetoothDevices: INITIAL_BLUETOOTH_DEVICES,
  airdropMode: "contacts", // 'off' | 'contacts' | 'everyone'
  focusMode: initialSettings.focus.activeMode, // 'off' | 'dnd' | 'work' | 'personal' | 'sleep' | 'coding'
  focusShowInMenuBar: initialSettings.focus.showStatusInMenuBar,
  focusAllowedApps: initialSettings.focus.allowedApps,
  screenMirroring: null, // null | string
  showBatteryPercent: initialSettings.menuBar.showBatteryPercent,
  showBatteryMenu: initialSettings.menuBar.showBattery,
  showWifiMenu: initialSettings.menuBar.showWifi,
  showBluetoothMenu: initialSettings.menuBar.showBluetooth,
  showFocusMenu: initialSettings.menuBar.showFocus,
  showSpotlightMenu: initialSettings.menuBar.showSpotlight,
  showControlCenterMenu: initialSettings.menuBar.showControlCenter,
  batteryLevel: 94,
  isCharging: true,

  // ---------------------------------------------------------------------------
  // Date, Time & Menu Bar Preferences
  // ---------------------------------------------------------------------------
  showClock: initialSettings.menuBar.showClock,
  use24Hour: initialSettings.menuBar.use24Hour,
  showSeconds: initialSettings.menuBar.showSeconds,
  showWeekday: initialSettings.menuBar.showWeekday,
  showDate: initialSettings.menuBar.showDate,
  dateFormat: initialSettings.menuBar.dateFormat,
  temperatureUnit: initialSettings.general.temperatureUnit, // 'C' | 'F'
  language: initialSettings.general.language,
  region: initialSettings.general.region,

  // ---------------------------------------------------------------------------
  // Notifications, Sound & Extra System Preferences
  // ---------------------------------------------------------------------------
  notificationsEnabled: initialSettings.notifications.enabled,
  notificationPreviews: initialSettings.notifications.showPreviews,
  notificationSounds: initialSettings.notifications.sounds,
  notificationApps: initialSettings.notifications.apps,
  uiSoundsEnabled: initialSettings.sound.uiSounds,
  automaticUpdates: initialSettings.general.automaticUpdates,
  autoUpdateCheckedAt: initialSettings.general.autoUpdateCheckedAt,
  loginLaunchApp: initialSettings.general.loginLaunchApp,
  lockScreenMessage: initialSettings.general.lockScreenMessage,
  lockScreenShowClock: initialSettings.general.lockScreenShowClock,
  sleepTimeoutMinutes: initialSettings.general.sleepTimeoutMinutes,
  visitorName: initialSettings.general.visitorName,
  visitorAvatarColor: initialSettings.general.visitorAvatarColor,
  spotlightCategories: initialSettings.general.spotlightCategories,
  sessionStartedAt: Date.now(),

  // ---------------------------------------------------------------------------
  // Music Widget (Disabled by default per requirements)
  // ---------------------------------------------------------------------------
  musicEnabled: false,
  musicPlaying: false,
  musicMuted: false,
  musicVolume: 55,
  musicProgress: 0, // 0..100

  // ---------------------------------------------------------------------------
  // Spotlight & System HUD Toast
  // ---------------------------------------------------------------------------
  recentSearches: safeReadStorage(STORAGE_KEYS.recentSearches, [
    "Jikeleza",
    "React Native",
    "Resume",
  ]),
  systemToast: null, // { id, title, message, icon }

  // ---------------------------------------------------------------------------
  // Toast helper
  // ---------------------------------------------------------------------------
  showToast: (title, message = "", options = {}) => {
    const state = get();
    const appId = options.appId || "system";
    if (!options.force && !shouldDeliverNotification(state, appId)) {
      return;
    }
    const id = Date.now();
    const hideBody =
      !options.force &&
      (state.notificationPreviews === "never" ||
        state.notificationApps?.[appId]?.previews === "never");
    set({
      systemToast: {
        id,
        title,
        message: hideBody ? "Notification preview hidden" : message,
        appId,
      },
    });
    setTimeout(() => {
      if (get().systemToast?.id === id) {
        set({ systemToast: null });
      }
    }, 3200);
  },
  dismissToast: () => set({ systemToast: null }),

  // ---------------------------------------------------------------------------
  // Menu & Panel Mutual Exclusion Actions
  // ---------------------------------------------------------------------------
  setActiveMenu: (menuId) => {
    set({
      activeMenu: menuId,
      isNotificationCenterOpen: false,
      isControlCenterOpen: false,
      isSpotlightOpen: false,
    });
  },

  toggleMenu: (menuId) => {
    const current = get().activeMenu;
    if (current === menuId) {
      set({ activeMenu: null });
    } else {
      set({
        activeMenu: menuId,
        isNotificationCenterOpen: false,
        isControlCenterOpen: false,
        isSpotlightOpen: false,
      });
    }
  },

  closeAllMenus: () => set({ activeMenu: null }),

  toggleNotificationCenter: () => {
    const next = !get().isNotificationCenterOpen;
    set({
      isNotificationCenterOpen: next,
      isControlCenterOpen: false,
      isSpotlightOpen: false,
      activeMenu: null,
    });
  },

  closeNotificationCenter: () => set({ isNotificationCenterOpen: false }),

  toggleControlCenter: () => {
    const next = !get().isControlCenterOpen;
    set({
      isControlCenterOpen: next,
      isNotificationCenterOpen: false,
      isSpotlightOpen: false,
      activeMenu: null,
    });
  },

  closeControlCenter: () => set({ isControlCenterOpen: false }),

  openSpotlight: () => {
    set({
      isSpotlightOpen: true,
      isNotificationCenterOpen: false,
      isControlCenterOpen: false,
      isLaunchpadOpen: false,
      activeMenu: null,
    });
  },

  toggleSpotlight: () => {
    const next = !get().isSpotlightOpen;
    set({
      isSpotlightOpen: next,
      isNotificationCenterOpen: false,
      isControlCenterOpen: false,
      ...(next ? { isLaunchpadOpen: false } : {}),
      activeMenu: null,
    });
  },

  closeSpotlight: () => set({ isSpotlightOpen: false }),

  openLaunchpad: () => {
    set({
      isLaunchpadOpen: true,
      activeMenu: null,
      isNotificationCenterOpen: false,
      isControlCenterOpen: false,
      isSpotlightOpen: false,
      isForceQuitOpen: false,
    });
  },

  closeLaunchpad: () => set({ isLaunchpadOpen: false }),

  toggleLaunchpad: () => {
    const next = !get().isLaunchpadOpen;
    set({
      isLaunchpadOpen: next,
      activeMenu: null,
      isNotificationCenterOpen: false,
      isControlCenterOpen: false,
      isSpotlightOpen: false,
      isForceQuitOpen: false,
    });
  },

  setLaunchpadVisitorLayout: (layout) => {
    safeWriteStorage(STORAGE_KEYS.launchpadLayout, layout);
    set({ launchpadVisitorLayout: layout });
  },

  resetLaunchpadVisitorLayout: () => {
    if (typeof window !== "undefined" && window.localStorage) {
      try {
        window.localStorage.removeItem(STORAGE_KEYS.launchpadLayout);
      } catch {
        // Ignore storage errors
      }
    }
    set({ launchpadVisitorLayout: null });
  },

  openForceQuit: () => {
    set({
      isForceQuitOpen: true,
      activeMenu: null,
      isNotificationCenterOpen: false,
      isControlCenterOpen: false,
      isSpotlightOpen: false,
      isLaunchpadOpen: false,
    });
  },

  closeForceQuit: () => set({ isForceQuitOpen: false }),

  enterRecruiterMode: ({ section = null, source = "desktop", skipHistory = false } = {}) => {
    set({
      recruiterModeOpen: true,
      recruiterModeSection: section || null,
      activeMenu: null,
      isNotificationCenterOpen: false,
      isControlCenterOpen: false,
      isSpotlightOpen: false,
      isLaunchpadOpen: false,
      isForceQuitOpen: false,
    });
    if (!skipHistory && typeof window !== "undefined") {
      const search = window.location.search || "";
      const hash = section ? `#${section}` : "";
      const nextUrl = `/recruiter${search}${hash}`;
      if (`${window.location.pathname}${window.location.search}${window.location.hash}` !== nextUrl) {
        window.history.pushState({ recruiterMode: true, section }, "", nextUrl);
      }
    }
    trackRecruiterEvent("recruiter_opened", { source });
  },

  exitRecruiterMode: ({ skipHistory = false } = {}) => {
    set({
      recruiterModeOpen: false,
      recruiterModeSection: null,
    });
    if (!skipHistory && typeof window !== "undefined") {
      const search = window.location.search || "";
      const nextUrl = `/${search}`;
      if (window.location.pathname.startsWith("/recruiter")) {
        window.history.pushState({ recruiterMode: false }, "", nextUrl);
      }
    }
    trackRecruiterEvent("recruiter_exited");
  },

  dismissRecruiterPrompt: () => {
    safeWriteStorage(STORAGE_KEYS.recruiterPromptDismissed, true);
    set({ recruiterPromptDismissed: true });
  },

  closeTopmostOverlay: () => {
    const state = get();
    if (state.isForceQuitOpen) {
      set({ isForceQuitOpen: false });
      return true;
    }
    if (state.isSpotlightOpen) {
      set({ isSpotlightOpen: false });
      return true;
    }
    if (state.isControlCenterOpen) {
      set({ isControlCenterOpen: false });
      return true;
    }
    if (state.isNotificationCenterOpen) {
      set({ isNotificationCenterOpen: false });
      return true;
    }
    if (state.activeMenu) {
      set({ activeMenu: null });
      return true;
    }
    if (state.isLaunchpadOpen) {
      set({ isLaunchpadOpen: false });
      return true;
    }
    return false;
  },

  // ---------------------------------------------------------------------------
  // Window Management Actions
  // ---------------------------------------------------------------------------
  openWindow: (id, data = null, options = {}) => {
    const state = get();
    if (id === "faceonn") {
      return state.openWindow(
        "safari",
        { url: "https://faceonn.com", newTab: true },
        { recentLabel: "Faceonn (faceonn.com)" }
      );
    }
    const target = state.windows[id];
    if (!target) return;

    const nextZ = state.highestZIndex + 1;
    const nextWindows = {
      ...state.windows,
      [id]: {
        ...target,
        isOpen: true,
        isMinimized: false,
        zIndex: nextZ,
        data: data !== undefined && data !== null ? data : target.data,
      },
    };

    const nextHidden = { ...state.hiddenApps };
    delete nextHidden[id];

    // Track recent items
    const labelMap = {
      finder: options.recentLabel || "Portfolio Finder",
      terminal: options.recentLabel || "Skills & Experience",
      calendar: options.recentLabel || "Calendar",
      weather: options.recentLabel || "Weather",
      music: options.recentLabel || "Music",
      safari: options.recentLabel || "Articles & Web",
      photos: "Work Gallery",
      contact: "Contact Sourav",
      resume: "Sourav_Dubey_Resume.pdf",
      systemSettings: "System Settings",
      aboutThisMac: "About This Mac",
      appStore: "App Store",
      portfolioHelp: "Portfolio Help",
      jikeleza: "Jikeleza (Mobile Preview)",
      swairaj: "Ek Pehal (Mobile Preview)",
      txtfile: data?.name || "Document.txt",
      imgfile: data?.name || "Image Preview",
    };

    const entry = {
      id,
      label: labelMap[id] || id,
      type: "window",
      payload: data,
    };

    const updatedRecent = [
      entry,
      ...state.recentItems.filter((item) => !(item.id === id && item.label === entry.label)),
    ].slice(0, 6);

    const updates = {
      windows: nextWindows,
      highestZIndex: nextZ,
      activeAppId: id,
      focusedWindowId: id,
      hiddenApps: nextHidden,
      recentItems: updatedRecent,
      activeMenu: null,
      isLaunchpadOpen: false,
    };

    if (options.finderLocation) {
      updates.finderLocation = options.finderLocation;
    }
    if (options.finderFolderId !== undefined) {
      updates.finderFolderId = options.finderFolderId;
    }
    if (options.terminalTab) {
      updates.terminalTab = options.terminalTab;
      updates.terminalLaunchTrigger = (state.terminalLaunchTrigger || 0) + 1;
      updates.terminalPendingCommand = options.terminalTab;
    }
    if (options.terminalCommand) {
      updates.terminalLaunchTrigger = (state.terminalLaunchTrigger || 0) + 1;
      updates.terminalPendingCommand = options.terminalCommand;
    }
    if (options.terminalDraftCommand) {
      updates.terminalDraftTrigger = (state.terminalDraftTrigger || 0) + 1;
      updates.terminalDraftCommand = options.terminalDraftCommand;
    }
    if (options.launchOrigin) {
      const wasHidden = !state.windows[id]?.isOpen || Boolean(state.windows[id]?.isMinimized);
      if (wasHidden) {
        const nextExpandTrigger = (state.widgetExpandTriggers?.[id] || 0) + 1;
        updates.widgetExpandTriggers = {
          ...(state.widgetExpandTriggers || {}),
          [id]: nextExpandTrigger,
        };
        updates.widgetLaunchOrigins = {
          ...(state.widgetLaunchOrigins || {}),
          [id]: {
            ...options.launchOrigin,
            trigger: nextExpandTrigger,
          },
        };
        updates.expandedFromWidget = {
          ...(state.expandedFromWidget || {}),
          [id]: true,
        };
      }
    } else if (state.widgetLaunchOrigins?.[id]) {
      const nextOrigins = { ...(state.widgetLaunchOrigins || {}) };
      delete nextOrigins[id];
      updates.widgetLaunchOrigins = nextOrigins;
    }
    if (options.settingsTab) {
      const targetNav = resolveSettingsNavigation(options.settingsTab);
      const history = state.settingsHistory || [{ screen: "general", subScreen: null }];
      const idx = state.settingsHistoryIndex ?? 0;
      const cur = history[idx];
      if (!cur || cur.screen !== targetNav.screen || cur.subScreen !== targetNav.subScreen) {
        const nextHist = [...history.slice(0, idx + 1), targetNav].slice(-30);
        updates.settingsTab = targetNav.screen;
        updates.settingsSubScreen = targetNav.subScreen;
        updates.settingsHistory = nextHist;
        updates.settingsHistoryIndex = nextHist.length - 1;
      } else {
        updates.settingsTab = targetNav.screen;
        updates.settingsSubScreen = targetNav.subScreen;
      }
    }

    set(updates);
  },

  closeWindow: (id) => {
    const state = get();
    const target = state.windows[id];
    if (!target) return;

    const nextWindows = { ...state.windows };
    if (id.startsWith("finder-win-")) {
      delete nextWindows[id];
    } else {
      nextWindows[id] = {
        ...target,
        isOpen: false,
        isMinimized: false,
        isMaximized: false,
        data: id === "safari" ? null : target.data,
      };
    }

    // Find next topmost visible window
    const openCandidates = Object.entries(nextWindows)
      .filter(([, w]) => w.isOpen && !w.isMinimized)
      .sort((a, b) => b[1].zIndex - a[1].zIndex);

    const nextFocused = openCandidates[0]?.[0] || null;
    const nextOrigins = { ...(state.widgetLaunchOrigins || {}) };
    delete nextOrigins[id];
    const nextExpanded = { ...(state.expandedFromWidget || {}), [id]: false };
    const nextHidden = { ...(state.hiddenDesktopWidgets || {}), [id]: false };

    set({
      windows: nextWindows,
      focusedWindowId: nextFocused,
      activeAppId: nextFocused ? (nextFocused.startsWith("finder-win-") ? "finder" : nextFocused) : "finder",
      activeMenu: null,
      widgetLaunchOrigins: nextOrigins,
      expandedFromWidget: nextExpanded,
      hiddenDesktopWidgets: nextHidden,
    });
  },

  minimizeWindow: (id) => {
    const state = get();
    const target = state.windows[id];
    if (!target || !target.isOpen) return;

    const nextWindows = {
      ...state.windows,
      [id]: { ...target, isMinimized: true },
    };

    const openCandidates = Object.entries(nextWindows)
      .filter(([, w]) => w.isOpen && !w.isMinimized)
      .sort((a, b) => b[1].zIndex - a[1].zIndex);

    const nextFocused = openCandidates[0]?.[0] || null;
    const nextOrigins = { ...(state.widgetLaunchOrigins || {}) };
    delete nextOrigins[id];
    const nextExpanded = { ...(state.expandedFromWidget || {}), [id]: false };
    const nextHidden = { ...(state.hiddenDesktopWidgets || {}), [id]: false };

    set({
      windows: nextWindows,
      focusedWindowId: nextFocused,
      activeAppId: nextFocused ? (nextFocused.startsWith("finder-win-") ? "finder" : nextFocused) : "finder",
      activeMenu: null,
      widgetLaunchOrigins: nextOrigins,
      expandedFromWidget: nextExpanded,
      hiddenDesktopWidgets: nextHidden,
    });
  },

  toggleMaximizeWindow: (id) => {
    const state = get();
    const target = state.windows[id];
    if (!target || !target.isOpen) return;

    const nextZ = state.highestZIndex + 1;
    set({
      windows: {
        ...state.windows,
        [id]: { ...target, isMaximized: !target.isMaximized, zIndex: nextZ },
      },
      highestZIndex: nextZ,
      focusedWindowId: id,
      activeAppId: id.startsWith("finder-win-") ? "finder" : id,
    });
  },

  focusWindow: (id) => {
    const state = get();
    const target = state.windows[id];
    if (!target || !target.isOpen) return;

    const nextZ = state.highestZIndex + 1;
    set({
      windows: {
        ...state.windows,
        [id]: { ...target, isMinimized: false, zIndex: nextZ },
      },
      highestZIndex: nextZ,
      focusedWindowId: id,
      activeAppId: id.startsWith("finder-win-") ? "finder" : id,
    });
  },

  bringAllToFront: () => {
    const state = get();
    let z = state.highestZIndex;
    const nextWindows = { ...state.windows };
    Object.keys(nextWindows).forEach((key) => {
      if (nextWindows[key].isOpen) {
        z += 1;
        nextWindows[key] = { ...nextWindows[key], isMinimized: false, zIndex: z };
      }
    });
    set({ windows: nextWindows, highestZIndex: z, activeMenu: null });
  },

  hideActiveApp: () => {
    const state = get();
    const targetId = state.focusedWindowId || state.activeAppId;
    if (targetId && state.windows[targetId]?.isOpen) {
      get().minimizeWindow(targetId);
    } else {
      set({ activeMenu: null });
    }
  },

  hideOtherApps: () => {
    const state = get();
    const keepId = state.focusedWindowId || state.activeAppId;
    const nextWindows = { ...state.windows };
    Object.keys(nextWindows).forEach((key) => {
      if (key !== keepId && nextWindows[key].isOpen) {
        nextWindows[key] = { ...nextWindows[key], isMinimized: true };
      }
    });
    const nextOrigins = { ...(state.widgetLaunchOrigins || {}) };
    const nextExpanded = { ...(state.expandedFromWidget || {}) };
    const nextHidden = { ...(state.hiddenDesktopWidgets || {}) };
    Object.keys(nextOrigins).forEach((k) => {
      if (k !== keepId) delete nextOrigins[k];
    });
    Object.keys(nextExpanded).forEach((k) => {
      if (k !== keepId) nextExpanded[k] = false;
    });
    Object.keys(nextHidden).forEach((k) => {
      if (k !== keepId) nextHidden[k] = false;
    });

    set({
      windows: nextWindows,
      activeMenu: null,
      widgetLaunchOrigins: nextOrigins,
      expandedFromWidget: nextExpanded,
      hiddenDesktopWidgets: nextHidden,
    });
  },

  showAllApps: () => {
    const state = get();
    const nextWindows = { ...state.windows };
    Object.keys(nextWindows).forEach((key) => {
      if (nextWindows[key].isOpen) {
        nextWindows[key] = { ...nextWindows[key], isMinimized: false };
      }
    });
    set({ windows: nextWindows, activeMenu: null });
  },

  // ---------------------------------------------------------------------------
  // Finder Navigation & View Actions
  // ---------------------------------------------------------------------------
  openNewFinderWindow: (initialFolderId = null) => {
    const state = get();
    if (!state.windows.finder?.isOpen) {
      state.openWindow("finder", initialFolderId ? { initialFolderId } : null);
      if (initialFolderId) {
        set({ finderFolderId: initialFolderId });
      }
      return "finder";
    }
    let idx = 2;
    while (state.windows[`finder-win-${idx}`]) {
      idx += 1;
    }
    const newId = `finder-win-${idx}`;
    const nextZ = state.highestZIndex + 1;
    set({
      windows: {
        ...state.windows,
        [newId]: {
          isOpen: true,
          isMinimized: false,
          isMaximized: false,
          zIndex: nextZ,
          data: initialFolderId ? { initialFolderId } : null,
        },
      },
      highestZIndex: nextZ,
      focusedWindowId: newId,
      activeAppId: "finder",
      activeMenu: null,
    });
    return newId;
  },
  setFinderLocation: (location, folderId = null) =>
    set({ finderLocation: location, finderFolderId: folderId, finderSelectedItemId: null }),
  setFinderFolderId: (folderId) => set({ finderFolderId: folderId, finderSelectedItemId: null }),
  setFinderViewMode: (mode) => set({ finderViewMode: mode, activeMenu: null }),
  toggleFinderToolbar: () =>
    set((s) => ({ finderShowToolbar: !s.finderShowToolbar, activeMenu: null })),
  toggleFinderSidebar: () =>
    set((s) => ({ finderShowSidebar: !s.finderShowSidebar, activeMenu: null })),
  setFinderSelectedItem: (itemId) => set({ finderSelectedItemId: itemId }),
  setTerminalTab: (tab) => set({ terminalTab: tab }),
  clearTerminalPendingCommand: () => set({ terminalPendingCommand: null }),
  clearTerminalDraftCommand: () => set({ terminalDraftCommand: null }),
  setDesktopWidgetHidden: (widgetId, hidden) =>
    set((s) => ({
      hiddenDesktopWidgets: {
        ...(s.hiddenDesktopWidgets || {}),
        [widgetId]: Boolean(hidden),
      },
    })),
  clearWidgetLaunchOrigin: (windowId, trigger) =>
    set((s) => {
      if (!s.widgetLaunchOrigins?.[windowId]) return {};
      if (trigger && s.widgetLaunchOrigins[windowId].trigger !== trigger) return {};
      const next = { ...s.widgetLaunchOrigins };
      delete next[windowId];
      return { widgetLaunchOrigins: next };
    }),
  setSettingsTab: (tab, subScreen = null) => {
    const target = resolveSettingsNavigation(subScreen ? { screen: tab, subScreen } : tab);
    const state = get();
    const history = state.settingsHistory || [{ screen: "general", subScreen: null }];
    const idx = state.settingsHistoryIndex ?? 0;
    const current = history[idx];
    if (current && current.screen === target.screen && current.subScreen === target.subScreen) {
      set({ settingsTab: target.screen, settingsSubScreen: target.subScreen });
      return;
    }
    const nextHistory = [...history.slice(0, idx + 1), target].slice(-30);
    set({
      settingsTab: target.screen,
      settingsSubScreen: target.subScreen,
      settingsHistory: nextHistory,
      settingsHistoryIndex: nextHistory.length - 1,
    });
  },
  settingsGoBack: () => {
    const state = get();
    const idx = state.settingsHistoryIndex ?? 0;
    if (idx <= 0) return;
    const nextIdx = idx - 1;
    const entry = state.settingsHistory[nextIdx];
    if (!entry) return;
    set({
      settingsTab: entry.screen,
      settingsSubScreen: entry.subScreen || null,
      settingsHistoryIndex: nextIdx,
    });
  },
  settingsGoForward: () => {
    const state = get();
    const idx = state.settingsHistoryIndex ?? 0;
    const history = state.settingsHistory || [];
    if (idx >= history.length - 1) return;
    const nextIdx = idx + 1;
    const entry = history[nextIdx];
    if (!entry) return;
    set({
      settingsTab: entry.screen,
      settingsSubScreen: entry.subScreen || null,
      settingsHistoryIndex: nextIdx,
    });
  },

  // ---------------------------------------------------------------------------
  // Desktop Widget & Icon Management (Removable / Clear Whole Desktop)
  // ---------------------------------------------------------------------------
  setDesktopWidgetVisible: (widgetId, visible) => {
    markVisitorOverride("desktopWidgets");
    const next = { ...get().desktopWidgets, [widgetId]: Boolean(visible) };
    safeWriteStorage(STORAGE_KEYS.desktopWidgets, next);
    set({ desktopWidgets: next });
  },

  removeDesktopWidget: (widgetId) => {
    markVisitorOverride("desktopWidgets");
    const next = { ...get().desktopWidgets, [widgetId]: false };
    safeWriteStorage(STORAGE_KEYS.desktopWidgets, next);
    set({ desktopWidgets: next });
    get().showToast("Widget Removed", "Right-click desktop to restore widgets.");
  },

  setDesktopIconVisible: (iconId, visible) => {
    markVisitorOverride("desktopIcons");
    const next = { ...get().desktopIcons, [iconId]: Boolean(visible) };
    safeWriteStorage(STORAGE_KEYS.desktopIcons, next);
    set({ desktopIcons: next });
  },

  removeDesktopIcon: (iconId) => {
    markVisitorOverride("desktopIcons");
    const next = { ...get().desktopIcons, [iconId]: false };
    safeWriteStorage(STORAGE_KEYS.desktopIcons, next);
    set({ desktopIcons: next });
    get().showToast("Item Removed", "Right-click desktop to restore folders & icons.");
  },

  setDesktopHeroVisible: (visible) => {
    markVisitorOverride("desktopHeroVisible");
    const val = Boolean(visible);
    safeWriteStorage(STORAGE_KEYS.desktopHeroVisible, val);
    set({ desktopHeroVisible: val });
  },

  clearAllDesktopWidgets: () => {
    const cleared = { clock: false, weather: false, terminal: false, music: false };
    safeWriteStorage(STORAGE_KEYS.desktopWidgets, cleared);
    set({ desktopWidgets: cleared });
  },

  clearAllDesktopIcons: () => {
    const cleared = {
      "mac-hd": false,
      "about-me": false,
      projects: false,
      resume: false,
      contact: false,
    };
    safeWriteStorage(STORAGE_KEYS.desktopIcons, cleared);
    set({ desktopIcons: cleared });
  },

  clearWholeDesktop: ({ includeHero = true } = {}) => {
    const clearedWidgets = { clock: false, weather: false, terminal: false, music: false };
    const clearedIcons = {
      "mac-hd": false,
      "about-me": false,
      projects: false,
      resume: false,
      contact: false,
    };
    safeWriteStorage(STORAGE_KEYS.desktopWidgets, clearedWidgets);
    safeWriteStorage(STORAGE_KEYS.desktopIcons, clearedIcons);
    if (includeHero) safeWriteStorage(STORAGE_KEYS.desktopHeroVisible, false);
    set((s) => ({
      desktopWidgets: clearedWidgets,
      desktopIcons: clearedIcons,
      desktopHeroVisible: includeHero ? false : s.desktopHeroVisible,
    }));
  },

  restoreDefaultDesktop: () => {
    safeWriteStorage(STORAGE_KEYS.desktopWidgets, DEFAULT_DESKTOP_WIDGETS);
    safeWriteStorage(STORAGE_KEYS.desktopIcons, DEFAULT_DESKTOP_ICONS);
    safeWriteStorage(STORAGE_KEYS.desktopHeroVisible, true);
    set({
      desktopWidgets: { ...DEFAULT_DESKTOP_WIDGETS },
      desktopIcons: { ...DEFAULT_DESKTOP_ICONS },
      desktopHeroVisible: true,
    });
  },

  // ---------------------------------------------------------------------------
  // Theme, Appearance, Accessibility, Wallpaper, Dock & Display Actions
  // ---------------------------------------------------------------------------
  setAppearanceMode: (mode) => {
    markVisitorOverride("appearanceMode");
    safeWriteStorage(STORAGE_KEYS.appearance, mode);
    set({
      appearanceMode: mode,
      resolvedTheme: resolveThemeFromMode(mode),
    });
    persistSettings(get);
  },

  syncSystemTheme: () => {
    const { appearanceMode, selectedWallpaper, wallpaperCatalog, wallpaperMode } = get();
    if (appearanceMode !== "auto") return;
    const active = wallpaperCatalog.find((w) => w.id === selectedWallpaper);
    if (active?.type === "dynamic-heic" && wallpaperMode === "dynamic") {
      return;
    }
    set({ resolvedTheme: resolveThemeFromMode("auto") });
  },

  syncAutoThemeFromScene: (sceneAppearance) => {
    const { appearanceMode, resolvedTheme } = get();
    if (appearanceMode !== "auto") return;
    if (sceneAppearance !== "light" && sceneAppearance !== "dark") return;
    if (resolvedTheme !== sceneAppearance) {
      set({ resolvedTheme: sceneAppearance });
    }
  },

  toggleDarkMode: () => {
    markVisitorOverride("appearanceMode");
    const { resolvedTheme } = get();
    const nextMode = resolvedTheme === "dark" ? "light" : "dark";
    safeWriteStorage(STORAGE_KEYS.appearance, nextMode);
    set({
      appearanceMode: nextMode,
      resolvedTheme: nextMode,
    });
    persistSettings(get);
  },

  setAccentColor: (accentColor) => {
    markVisitorOverride("accentColor");
    set({ accentColor });
    persistSettings(get);
  },

  setHighlightColor: (highlightColor) => {
    set({ highlightColor });
    persistSettings(get);
  },

  setWallpaperTinting: (val) => {
    set({ wallpaperTinting: Boolean(val) });
    persistSettings(get);
  },

  setReduceMotion: (val) => {
    set({ reduceMotion: Boolean(val) });
    persistSettings(get);
  },

  setReduceTransparency: (val) => {
    set({ reduceTransparency: Boolean(val) });
    persistSettings(get);
  },

  setIncreaseContrast: (val) => {
    set({ increaseContrast: Boolean(val) });
    persistSettings(get);
  },

  setTextSize: (textSize) => {
    set({ textSize });
    persistSettings(get);
  },

  setBoldText: (val) => {
    set({ boldText: Boolean(val) });
    persistSettings(get);
  },

  setDifferentiateWithoutColor: (val) => {
    set({ differentiateWithoutColor: Boolean(val) });
    persistSettings(get);
  },

  setKeyboardNavigation: (val) => {
    set({ keyboardNavigation: Boolean(val) });
    persistSettings(get);
  },

  setFocusIndicators: (val) => {
    set({ focusIndicators: Boolean(val) });
    persistSettings(get);
  },

  loadWallpaperLibrary: async () => {
    try {
      const discovered = await fetchWallpaperLibrary();
      set((state) => ({
        wallpaperCatalog: mergeWallpaperCatalog(state.wallpaperCatalog || WALLPAPER_CATALOG, discovered),
        wallpaperLibraryLoaded: true,
      }));
    } catch {
      set({ wallpaperLibraryLoaded: true });
    }
  },

  setSelectedWallpaper: (selectedWallpaper) => {
    markVisitorOverride("selectedWallpaper");
    const { wallpaperCatalog, wallpaperMode } = get();
    const target = wallpaperCatalog.find((w) => w.id === selectedWallpaper);
    const nextMode =
      target?.type === "dynamic-heic" && wallpaperMode === "manual"
        ? "dynamic"
        : wallpaperMode;
    set({
      selectedWallpaper,
      wallpaperMode: nextMode,
      manualWallpaperSceneId: null,
    });
    persistSettings(get);
  },

  setWallpaperMode: (mode) => {
    markVisitorOverride("wallpaperMode");
    const nextMode = VALID_WALLPAPER_MODES.includes(mode) ? mode : "dynamic";
    set((state) => ({
      wallpaperMode: nextMode,
      manualWallpaperSceneId: nextMode === "manual" ? state.manualWallpaperSceneId : null,
    }));
    persistSettings(get);
  },

  setManualWallpaperScene: (sceneId) => {
    markVisitorOverride("wallpaperMode");
    set({
      wallpaperMode: "manual",
      manualWallpaperSceneId: sceneId || null,
    });
    persistSettings(get);
  },

  setWallpaperFit: (wallpaperFit) => {
    set({ wallpaperFit });
    persistSettings(get);
  },

  setWallpaperBgColor: (wallpaperBgColor) => {
    set({ wallpaperBgColor });
    persistSettings(get);
  },

  setDockSize: (val) => {
    const clamped = Math.max(32, Math.min(60, Number(val)));
    set({ dockSize: clamped });
    persistSettings(get);
  },

  setDockMagnification: (val) => {
    set({ dockMagnification: Boolean(val) });
    persistSettings(get);
  },

  setDockMagnificationSize: (val) => {
    const clamped = Math.max(1.1, Math.min(1.65, Number(val)));
    set({ dockMagnificationSize: clamped });
    persistSettings(get);
  },

  setDockAutoHide: (val) => {
    set({ dockAutoHide: Boolean(val) });
    persistSettings(get);
  },

  setDockPosition: (dockPosition) => {
    set({ dockPosition });
    persistSettings(get);
  },

  setDockMinimizeEffect: (dockMinimizeEffect) => {
    set({ dockMinimizeEffect });
    persistSettings(get);
  },

  setDockShowRecents: (val) => {
    set({ dockShowRecents: Boolean(val) });
    persistSettings(get);
  },

  setDesktopIconSize: (desktopIconSize) => {
    set({ desktopIconSize });
    persistSettings(get);
  },

  setDoubleClickWallpaper: (doubleClickWallpaper) => {
    set({ doubleClickWallpaper });
    persistSettings(get);
  },

  setDockOrder: (order) => {
    markVisitorOverride("dockOrder");
    set({ dockOrder: normalizeDockOrder(order) });
    persistSettings(get);
  },

  resetDockOrder: () => {
    const ov = getVisitorOverrides();
    delete ov.dockOrder;
    safeWriteStorage(STORAGE_KEYS.visitorOverrides, ov);
    set({ dockOrder: [...DEFAULT_DOCK_ORDER] });
    persistSettings(get);
  },

  applyCmsDefaults: (cmsData) => {
    if (!cmsData || typeof cmsData !== "object") return;
    const overrides = getVisitorOverrides();
    const updates = {};

    if (Array.isArray(cmsData.wallpapers) && cmsData.wallpapers.length > 0) {
      updates.wallpaperCatalog = mergeWallpaperCatalog(WALLPAPER_CATALOG, cmsData.wallpapers);
      updates.wallpaperLibraryLoaded = true;
    }

    const app = cmsData.appearance || {};
    const dsk = cmsData.desktopConfig || {};

    if (!overrides.selectedWallpaper && (cmsData.defaultWallpaperId || app.defaultWallpaperId)) {
      updates.selectedWallpaper = cmsData.defaultWallpaperId || app.defaultWallpaperId;
    }
    if (!overrides.wallpaperMode && app.defaultWallpaperMode) {
      updates.wallpaperMode = app.defaultWallpaperMode;
    }
    if (!overrides.appearanceMode && app.defaultAppearance) {
      updates.appearanceMode = app.defaultAppearance;
      updates.resolvedTheme = resolveThemeFromMode(app.defaultAppearance);
    }
    if (!overrides.accentColor && app.defaultAccentColor) {
      updates.accentColor = app.defaultAccentColor;
    }
    if (!overrides.dockOrder && Array.isArray(cmsData.dock) && cmsData.dock.length > 0) {
      const cmsOrder = [...cmsData.dock]
        .sort((a, b) => (a.dockOrder ?? 0) - (b.dockOrder ?? 0))
        .map((d) => d.id);
      updates.dockOrder = normalizeDockOrder(cmsOrder);
    }
    if (typeof app.dockSize === "number") updates.dockSize = app.dockSize;
    if (typeof app.dockMagnification === "boolean") updates.dockMagnification = app.dockMagnification;
    if (typeof app.dockMagnificationSize === "number") updates.dockMagnificationSize = app.dockMagnificationSize;
    if (app.dockPosition) updates.dockPosition = app.dockPosition;
    if (typeof app.dockAutoHide === "boolean") updates.dockAutoHide = app.dockAutoHide;
    if (typeof app.wallpaperTinting === "boolean") updates.wallpaperTinting = app.wallpaperTinting;
    if (app.lockScreenMessage) updates.lockScreenMessage = app.lockScreenMessage;

    if (!overrides.desktopWidgets && dsk.widgets) {
      updates.desktopWidgets = {
        clock: dsk.widgets.clock?.visible !== false,
        weather: dsk.widgets.weather?.visible !== false,
        terminal: dsk.widgets.terminal?.visible !== false,
        music: dsk.widgets.music?.visible !== false,
      };
    }
    if (!overrides.desktopIcons && Array.isArray(dsk.desktopIcons)) {
      const iconVis = {};
      for (const item of dsk.desktopIcons) {
        iconVis[item.id] = item.visible !== false;
      }
      updates.desktopIcons = { ...DEFAULT_DESKTOP_ICONS, ...iconVis };
    }
    if (!overrides.desktopHeroVisible && typeof cmsData.profile?.hero?.visible === "boolean") {
      updates.desktopHeroVisible = cmsData.profile.hero.visible;
    }

    if (dsk.menuBar) {
      if (typeof dsk.menuBar.showClock === "boolean") updates.showClock = dsk.menuBar.showClock;
      if (typeof dsk.menuBar.showBattery === "boolean") updates.showBatteryMenu = dsk.menuBar.showBattery;
      if (typeof dsk.menuBar.showWifi === "boolean") updates.showWifiMenu = dsk.menuBar.showWifi;
      if (typeof dsk.menuBar.showBluetooth === "boolean") updates.showBluetoothMenu = dsk.menuBar.showBluetooth;
      if (dsk.menuBar.showFocus) updates.showFocusMenu = dsk.menuBar.showFocus;
      if (typeof dsk.menuBar.showSpotlight === "boolean") updates.showSpotlightMenu = dsk.menuBar.showSpotlight;
      if (typeof dsk.menuBar.showControlCenter === "boolean") updates.showControlCenterMenu = dsk.menuBar.showControlCenter;
    }

    if (Object.keys(updates).length > 0) {
      set(updates);
    }
  },

  resetToPortfolioDefaults: (cmsData) => {
    safeWriteStorage(STORAGE_KEYS.visitorOverrides, {});
    if (cmsData) {
      get().applyCmsDefaults(cmsData);
      get().showToast("Portfolio Defaults Restored", "Using the current portfolio owner defaults.");
    }
  },

  setWallpaperBrightness: (val) => {
    const clamped = Math.max(25, Math.min(100, Number(val)));
    safeWriteStorage(STORAGE_KEYS.brightness, clamped);
    set({ wallpaperBrightness: clamped });
    persistSettings(get);
  },

  toggleNightShift: () => {
    const next = !get().nightShift;
    safeWriteStorage(STORAGE_KEYS.nightShift, next);
    set({ nightShift: next });
    persistSettings(get);
  },

  setNightShiftWarmth: (val) => {
    set({ nightShiftWarmth: Math.max(15, Math.min(100, Number(val))) });
    persistSettings(get);
  },

  setTrueTone: (val) => {
    set({ trueTone: Boolean(val) });
    persistSettings(get);
  },

  setUiScale: (uiScale) => {
    set({ uiScale });
    persistSettings(get);
  },

  setKeyboardBrightness: (val) =>
    set({ keyboardBrightness: Math.max(0, Math.min(100, Number(val))) }),

  setIsFullScreen: (val) => set({ isFullScreen: val }),

  // Power States
  setPowerState: (powerState) =>
    set({
      powerState,
      activeMenu: null,
      isNotificationCenterOpen: false,
      isControlCenterOpen: false,
      isSpotlightOpen: false,
      isLaunchpadOpen: false,
      isForceQuitOpen: false,
    }),

  restartDesktop: () => {
    set({
      powerState: "restarting",
      activeMenu: null,
      isNotificationCenterOpen: false,
      isControlCenterOpen: false,
      isSpotlightOpen: false,
      isLaunchpadOpen: false,
      isForceQuitOpen: false,
    });
    setTimeout(() => {
      set({
        windows: createInitialWindows(),
        highestZIndex: INITIAL_Z_INDEX + 1,
        activeAppId: "finder",
        focusedWindowId: null,
        finderLocation: "work",
        finderFolderId: null,
        widgetExpandTriggers: {},
        widgetLaunchOrigins: {},
        expandedFromWidget: {},
        hiddenDesktopWidgets: {},
        powerState: "active",
      });
    }, 1800);
  },

  // ---------------------------------------------------------------------------
  // Connectivity & Focus Actions
  // ---------------------------------------------------------------------------
  toggleWifi: () => set((s) => ({ wifiEnabled: !s.wifiEnabled })),
  selectWifiNetwork: (name) =>
    set({ wifiEnabled: true, activeWifiNetwork: name }),
  setCustomWifiName: (name) => {
    const clean = String(name || "").slice(0, 32);
    set({
      customWifiName: clean,
      ...(clean ? { activeWifiNetwork: clean, wifiEnabled: true } : {}),
    });
    persistSettings(get);
  },

  setVpnConnected: (val) => {
    set({ vpnConnected: Boolean(val) });
    persistSettings(get);
  },
  setVpnProfile: (vpnProfile) => {
    set({ vpnProfile });
    persistSettings(get);
  },

  toggleBluetooth: () => set((s) => ({ bluetoothEnabled: !s.bluetoothEnabled })),
  toggleBluetoothDevice: (deviceId) =>
    set((s) => ({
      bluetoothEnabled: true,
      bluetoothDevices: s.bluetoothDevices.map((d) =>
        d.id === deviceId ? { ...d, connected: !d.connected } : d
      ),
    })),

  setAirdropMode: (mode) => set({ airdropMode: mode }),

  setFocusMode: (mode) => {
    set((s) => ({
      focusMode: s.focusMode === mode ? "off" : mode,
    }));
    persistSettings(get);
  },

  setActiveFocusDirect: (mode) => {
    set({ focusMode: mode });
    persistSettings(get);
  },

  setFocusShowInMenuBar: (val) => {
    set({ focusShowInMenuBar: Boolean(val) });
    persistSettings(get);
  },

  toggleFocusAllowedApp: (modeId, appId) => {
    set((s) => {
      const current = s.focusAllowedApps?.[modeId] || [];
      const nextList = current.includes(appId)
        ? current.filter((id) => id !== appId)
        : [...current, appId];
      return {
        focusAllowedApps: {
          ...s.focusAllowedApps,
          [modeId]: nextList,
        },
      };
    });
    persistSettings(get);
  },

  setScreenMirroring: (target) =>
    set((s) => ({
      screenMirroring: s.screenMirroring === target ? null : target,
    })),

  // ---------------------------------------------------------------------------
  // Notifications & Sound Settings
  // ---------------------------------------------------------------------------
  setNotificationsEnabled: (val) => {
    set({ notificationsEnabled: Boolean(val) });
    persistSettings(get);
  },

  setNotificationPreviews: (notificationPreviews) => {
    set({ notificationPreviews });
    persistSettings(get);
  },

  setNotificationSounds: (val) => {
    set({ notificationSounds: Boolean(val) });
    persistSettings(get);
  },

  updateNotificationAppPref: (appId, patch) => {
    set((s) => ({
      notificationApps: {
        ...s.notificationApps,
        [appId]: {
          ...s.notificationApps?.[appId],
          ...patch,
        },
      },
    }));
    persistSettings(get);
  },

  setUiSoundsEnabled: (val) => {
    set({ uiSoundsEnabled: Boolean(val) });
    persistSettings(get);
  },

  // ---------------------------------------------------------------------------
  // Date, Time & Menu Bar Settings
  // ---------------------------------------------------------------------------
  setShowClock: (val) => {
    set({ showClock: Boolean(val) });
    persistSettings(get);
  },
  setUse24Hour: (val) => {
    safeWriteStorage(STORAGE_KEYS.use24Hour, val);
    set({ use24Hour: val });
    persistSettings(get);
  },
  setShowSeconds: (val) => {
    safeWriteStorage(STORAGE_KEYS.showSeconds, val);
    set({ showSeconds: val });
    persistSettings(get);
  },
  setShowWeekday: (val) => {
    safeWriteStorage(STORAGE_KEYS.showWeekday, val);
    set({ showWeekday: val });
    persistSettings(get);
  },
  setShowDate: (val) => {
    safeWriteStorage(STORAGE_KEYS.showDate, val);
    set({ showDate: val });
    persistSettings(get);
  },
  setDateFormat: (dateFormat) => {
    set({ dateFormat });
    persistSettings(get);
  },
  setShowBatteryPercent: (val) => {
    safeWriteStorage(STORAGE_KEYS.batteryPercentMenu, val);
    set({ showBatteryPercent: val });
    persistSettings(get);
  },
  setShowBatteryMenu: (val) => {
    set({ showBatteryMenu: Boolean(val) });
    persistSettings(get);
  },
  setShowWifiMenu: (val) => {
    set({ showWifiMenu: Boolean(val) });
    persistSettings(get);
  },
  setShowBluetoothMenu: (val) => {
    set({ showBluetoothMenu: Boolean(val) });
    persistSettings(get);
  },
  setShowFocusMenu: (showFocusMenu) => {
    set({ showFocusMenu });
    persistSettings(get);
  },
  setShowSpotlightMenu: (val) => {
    set({ showSpotlightMenu: Boolean(val) });
    persistSettings(get);
  },
  setShowControlCenterMenu: (val) => {
    set({ showControlCenterMenu: Boolean(val) });
    persistSettings(get);
  },
  setTemperatureUnit: (temperatureUnit) => {
    set({ temperatureUnit: temperatureUnit === "F" ? "F" : "C" });
    persistSettings(get);
  },
  toggleTemperatureUnit: () => {
    set((s) => ({ temperatureUnit: s.temperatureUnit === "C" ? "F" : "C" }));
    persistSettings(get);
  },
  setLanguage: (language) => {
    set({ language });
    persistSettings(get);
  },
  setRegion: (region) => {
    set({ region });
    persistSettings(get);
  },

  // ---------------------------------------------------------------------------
  // General, Lock Screen, Users & Spotlight Settings
  // ---------------------------------------------------------------------------
  setAutomaticUpdates: (val) => {
    set({ automaticUpdates: Boolean(val) });
    persistSettings(get);
  },
  markUpdateChecked: () => {
    set({ autoUpdateCheckedAt: new Date().toISOString() });
    persistSettings(get);
  },
  setLoginLaunchApp: (loginLaunchApp) => {
    set({ loginLaunchApp });
    persistSettings(get);
  },
  setLockScreenMessage: (lockScreenMessage) => {
    set({ lockScreenMessage: String(lockScreenMessage || "").slice(0, 120) });
    persistSettings(get);
  },
  setLockScreenShowClock: (val) => {
    set({ lockScreenShowClock: Boolean(val) });
    persistSettings(get);
  },
  setSleepTimeoutMinutes: (mins) => {
    set({ sleepTimeoutMinutes: Math.max(1, Math.min(60, Number(mins))) });
    persistSettings(get);
  },
  setVisitorName: (name) => {
    const clean = String(name || "").slice(0, 40);
    set({ visitorName: clean || "Portfolio Visitor" });
    persistSettings(get);
  },
  setVisitorAvatarColor: (visitorAvatarColor) => {
    set({ visitorAvatarColor });
    persistSettings(get);
  },
  setSpotlightCategoryEnabled: (category, enabled) => {
    set((s) => ({
      spotlightCategories: {
        ...s.spotlightCategories,
        [category]: Boolean(enabled),
      },
    }));
    persistSettings(get);
  },
  clearRecentSearches: () => {
    safeWriteStorage(STORAGE_KEYS.recentSearches, []);
    set({ recentSearches: [] });
  },

  // ---------------------------------------------------------------------------
  // Reset & Clear Local Data
  // ---------------------------------------------------------------------------
  resetSystemSettings: () => {
    const d = DEFAULT_SETTINGS_SNAPSHOT;
    safeWriteSettingsSnapshot(d);
    safeWriteStorage(STORAGE_KEYS.appearance, d.appearance.mode);
    safeWriteStorage(STORAGE_KEYS.brightness, d.displays.brightness);
    safeWriteStorage(STORAGE_KEYS.nightShift, d.displays.nightShift);
    safeWriteStorage(STORAGE_KEYS.use24Hour, d.menuBar.use24Hour);
    safeWriteStorage(STORAGE_KEYS.showSeconds, d.menuBar.showSeconds);
    safeWriteStorage(STORAGE_KEYS.showWeekday, d.menuBar.showWeekday);
    safeWriteStorage(STORAGE_KEYS.showDate, d.menuBar.showDate);
    safeWriteStorage(STORAGE_KEYS.batteryPercentMenu, d.menuBar.showBatteryPercent);
    safeWriteStorage(STORAGE_KEYS.showStartupAnimation, d.general.showStartupAnimation);
    safeWriteStorage(STORAGE_KEYS.startupSoundEnabled, d.sound.startupSound);

    set({
      appearanceMode: d.appearance.mode,
      resolvedTheme: resolveThemeFromMode(d.appearance.mode),
      accentColor: d.appearance.accentColor,
      highlightColor: d.appearance.highlightColor,
      wallpaperTinting: d.appearance.wallpaperTinting,
      reduceMotion: d.accessibility.reduceMotion,
      reduceTransparency: d.accessibility.reduceTransparency,
      increaseContrast: d.accessibility.increaseContrast,
      textSize: d.accessibility.textSize,
      boldText: d.accessibility.boldText,
      differentiateWithoutColor: d.accessibility.differentiateWithoutColor,
      keyboardNavigation: d.accessibility.keyboardNavigation,
      focusIndicators: d.accessibility.focusIndicators,
      selectedWallpaper: d.wallpaper.selectedWallpaper,
      wallpaperMode: d.wallpaper.mode,
      manualWallpaperSceneId: d.wallpaper.manualSceneId,
      wallpaperFit: d.wallpaper.fit,
      wallpaperBgColor: d.wallpaper.bgColor,
      dockSize: d.dock.size,
      dockMagnification: d.dock.magnification,
      dockMagnificationSize: d.dock.magnificationSize,
      dockAutoHide: d.dock.autoHide,
      dockPosition: d.dock.position,
      dockMinimizeEffect: d.dock.minimizeEffect,
      dockShowRecents: d.dock.showRecents,
      desktopIconSize: d.dock.desktopIconSize,
      doubleClickWallpaper: d.dock.doubleClickWallpaper,
      dockOrder: [...d.dock.order],
      wallpaperBrightness: d.displays.brightness,
      nightShift: d.displays.nightShift,
      nightShiftWarmth: d.displays.nightShiftWarmth,
      trueTone: d.displays.trueTone,
      uiScale: d.displays.uiScale,
      showClock: d.menuBar.showClock,
      use24Hour: d.menuBar.use24Hour,
      showSeconds: d.menuBar.showSeconds,
      showWeekday: d.menuBar.showWeekday,
      showDate: d.menuBar.showDate,
      dateFormat: d.menuBar.dateFormat,
      showBatteryMenu: d.menuBar.showBattery,
      showBatteryPercent: d.menuBar.showBatteryPercent,
      showWifiMenu: d.menuBar.showWifi,
      showBluetoothMenu: d.menuBar.showBluetooth,
      showFocusMenu: d.menuBar.showFocus,
      showSpotlightMenu: d.menuBar.showSpotlight,
      showControlCenterMenu: d.menuBar.showControlCenter,
      notificationsEnabled: d.notifications.enabled,
      notificationPreviews: d.notifications.showPreviews,
      notificationSounds: d.notifications.sounds,
      notificationApps: d.notifications.apps,
      focusMode: d.focus.activeMode,
      focusShowInMenuBar: d.focus.showStatusInMenuBar,
      focusAllowedApps: d.focus.allowedApps,
      uiSoundsEnabled: d.sound.uiSounds,
      startupSoundEnabled: d.sound.startupSound,
      automaticUpdates: d.general.automaticUpdates,
      autoUpdateCheckedAt: d.general.autoUpdateCheckedAt,
      temperatureUnit: d.general.temperatureUnit,
      language: d.general.language,
      region: d.general.region,
      loginLaunchApp: d.general.loginLaunchApp,
      showStartupAnimation: d.general.showStartupAnimation,
      lockScreenMessage: d.general.lockScreenMessage,
      lockScreenShowClock: d.general.lockScreenShowClock,
      sleepTimeoutMinutes: d.general.sleepTimeoutMinutes,
      visitorName: d.general.visitorName,
      visitorAvatarColor: d.general.visitorAvatarColor,
      customWifiName: d.general.customWifiName,
      vpnConnected: d.general.vpnConnected,
      vpnProfile: d.general.vpnProfile,
      spotlightCategories: d.general.spotlightCategories,
      wifiEnabled: true,
      activeWifiNetwork: SIMULATED_WIFI_NETWORKS[0].name,
      bluetoothEnabled: true,
      bluetoothDevices: INITIAL_BLUETOOTH_DEVICES,
    });
    get().restoreDefaultDesktop();
    get().showToast("Settings Reset", "All portfolio preferences restored to defaults.", {
      force: true,
    });
  },

  clearPortfolioLocalData: () => {
    if (typeof window !== "undefined" && window.localStorage) {
      const keysToClear = [];
      for (let i = 0; i < window.localStorage.length; i += 1) {
        const key = window.localStorage.key(i);
        if (
          key &&
          (key.startsWith("sd_os_") ||
            key.startsWith("safari_") ||
            key.startsWith("calendar_") ||
            key.startsWith("terminal_") ||
            key === SETTINGS_STORAGE_KEY)
        ) {
          keysToClear.push(key);
        }
      }
      keysToClear.forEach((k) => {
        try {
          window.localStorage.removeItem(k);
        } catch {
          // ignore
        }
      });
    }
    get().resetSystemSettings();
    get().resetLaunchpadVisitorLayout();
    set({ recentSearches: [] });
  },

  // ---------------------------------------------------------------------------
  // Music Widget Actions (opt-in Web Audio ambient synth)
  // ---------------------------------------------------------------------------
  setMusicEnabled: (enabled) =>
    set({ musicEnabled: enabled, musicPlaying: enabled ? false : false }),
  toggleMusicPlaying: () =>
    set((s) => (s.musicEnabled ? { musicPlaying: !s.musicPlaying } : s)),
  toggleMusicMuted: () => set((s) => ({ musicMuted: !s.musicMuted })),
  setMusicVolume: (vol) => set({ musicVolume: Math.max(0, Math.min(100, Number(vol))) }),
  setMusicProgress: (progress) => set({ musicProgress: progress }),

  // ---------------------------------------------------------------------------
  // Spotlight Search History
  // ---------------------------------------------------------------------------
  addRecentSearch: (query) => {
    const trimmed = query.trim();
    if (!trimmed) return;
    const next = [trimmed, ...get().recentSearches.filter((q) => q.toLowerCase() !== trimmed.toLowerCase())].slice(0, 5);
    safeWriteStorage(STORAGE_KEYS.recentSearches, next);
    set({ recentSearches: next });
  },

  // ---------------------------------------------------------------------------
  // Startup & Welcome Lifecycle Actions
  // ---------------------------------------------------------------------------
  setStartupPhase: (phase) => set({ startupPhase: phase }),

  completeStartup: () => {
    safeWriteStorage(STORAGE_KEYS.hasVisitedBefore, true);
    const launchApp = get().loginLaunchApp;
    set({
      startupPhase: "complete",
      hasVisitedBefore: true,
      startupMode: "short",
    });
    if (launchApp && launchApp !== "none") {
      setTimeout(() => {
        useDesktopStore.getState().openWindow(launchApp);
      }, 280);
    }
  },

  setShowStartupAnimation: (enabled) => {
    safeWriteStorage(STORAGE_KEYS.showStartupAnimation, Boolean(enabled));
    set({ showStartupAnimation: Boolean(enabled) });
    persistSettings(get);
  },

  setStartupSoundEnabled: (enabled) => {
    safeWriteStorage(STORAGE_KEYS.startupSoundEnabled, Boolean(enabled));
    set({ startupSoundEnabled: Boolean(enabled) });
    persistSettings(get);
  },

  replayStartupAnimation: () =>
    set({
      startupMode: "replay",
      startupPhase: "booting",
      activeMenu: null,
      isNotificationCenterOpen: false,
      isControlCenterOpen: false,
      isSpotlightOpen: false,
      isLaunchpadOpen: false,
      isForceQuitOpen: false,
    }),
}));
