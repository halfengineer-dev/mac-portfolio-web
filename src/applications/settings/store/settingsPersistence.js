import {
  ACCENT_COLORS,
  FOCUS_PRESETS,
  HIGHLIGHT_COLORS,
  WALLPAPER_BG_COLORS,
  WALLPAPER_CATALOG,
} from "../config/settingsConfig.js";
import { DEFAULT_DOCK_ORDER, normalizeDockOrder } from "../../../constants/dockConfig.js";
import { VALID_WALLPAPER_MODES } from "../../../utils/dynamicWallpaper.js";

export const SETTINGS_STORAGE_KEY = "sd_os_system_settings_v1";
export const SETTINGS_SCHEMA_VERSION = 1;

export const LEGACY_STORAGE_KEYS = {
  appearance: "sd_os_appearance_mode",
  brightness: "sd_os_wallpaper_brightness",
  nightShift: "sd_os_night_shift",
  use24Hour: "sd_os_use_24h",
  showSeconds: "sd_os_show_seconds",
  showWeekday: "sd_os_show_weekday",
  showDate: "sd_os_show_date",
  batteryPercentMenu: "sd_os_show_battery_percent",
  showStartupAnimation: "sd_os_show_startup",
  startupSoundEnabled: "sd_os_startup_sound",
};

export const DEFAULT_NOTIFICATION_APPS = {
  calendar: { allow: true, style: "alerts", sounds: true, badges: true, previews: "always" },
  weather: { allow: true, style: "alerts", sounds: true, badges: true, previews: "always" },
  music: { allow: true, style: "banners", sounds: false, badges: true, previews: "always" },
  safari: { allow: true, style: "banners", sounds: true, badges: true, previews: "always" },
  finder: { allow: true, style: "banners", sounds: false, badges: true, previews: "always" },
  terminal: { allow: true, style: "banners", sounds: false, badges: true, previews: "always" },
  systemSettings: { allow: true, style: "banners", sounds: false, badges: false, previews: "always" },
  portfolioMoments: { allow: true, style: "banners", sounds: false, badges: true, previews: "always" },
  system: { allow: true, style: "banners", sounds: true, badges: true, previews: "always" },
};

export const DEFAULT_FOCUS_ALLOWED_APPS = Object.fromEntries(
  FOCUS_PRESETS.map((p) => [p.id, [...p.defaultAllowed]])
);

export const DEFAULT_SPOTLIGHT_CATEGORIES = {
  Projects: true,
  Skills: true,
  Experience: true,
  Education: true,
  Applications: true,
  "Calendar Events": true,
  "Safari Projects": true,
  Music: true,
  System: true,
};

export const DEFAULT_SETTINGS_SNAPSHOT = {
  schemaVersion: SETTINGS_SCHEMA_VERSION,
  appearance: {
    mode: "auto", // 'light' | 'dark' | 'auto'
    accentColor: "blue",
    highlightColor: "accent",
    wallpaperTinting: true,
  },
  accessibility: {
    reduceMotion: false,
    reduceTransparency: false,
    increaseContrast: false,
    textSize: "default", // 'default' | 'large' | 'larger'
    boldText: false,
    differentiateWithoutColor: false,
    keyboardNavigation: true,
    focusIndicators: false,
  },
  wallpaper: {
    selectedWallpaper: "golden-sunset",
    mode: "dynamic", // 'dynamic' | 'automatic' | 'light' | 'dark' | 'manual'
    manualSceneId: null,
    fit: "fill", // 'fill' | 'fit' | 'stretch' | 'center'
    bgColor: WALLPAPER_BG_COLORS[0],
  },
  dock: {
    size: 44, // 32..60
    magnification: true,
    magnificationSize: 1.36, // 1.15..1.65
    autoHide: false,
    position: "bottom", // 'bottom' | 'left' | 'right'
    minimizeEffect: "genie", // 'genie' | 'scale'
    showRecents: true,
    desktopIconSize: "medium", // 'small' | 'medium' | 'large'
    doubleClickWallpaper: "none", // 'none' | 'reveal-desktop' | 'spotlight'
    order: [...DEFAULT_DOCK_ORDER],
  },
  displays: {
    brightness: 100, // 25..100
    nightShift: false,
    nightShiftWarmth: 45, // 15..100
    trueTone: false,
    uiScale: "default", // 'compact' | 'default' | 'comfortable'
  },
  menuBar: {
    showClock: true,
    use24Hour: false,
    showSeconds: false,
    showWeekday: true,
    showDate: true,
    dateFormat: "short", // 'short' | 'medium' | 'numeric'
    showBattery: true,
    showBatteryPercent: true,
    showWifi: true,
    showBluetooth: true,
    showFocus: "always", // 'always' | 'active' | 'never'
    showSpotlight: true,
    showControlCenter: true,
  },
  notifications: {
    enabled: true,
    showPreviews: "always", // 'always' | 'unlocked' | 'never'
    sounds: true,
    apps: DEFAULT_NOTIFICATION_APPS,
  },
  focus: {
    activeMode: "off", // 'off' | 'dnd' | 'work' | 'personal' | 'sleep' | 'coding'
    showStatusInMenuBar: true,
    allowedApps: DEFAULT_FOCUS_ALLOWED_APPS,
  },
  sound: {
    uiSounds: false,
    startupSound: false,
  },
  general: {
    automaticUpdates: true,
    autoUpdateCheckedAt: null,
    temperatureUnit: "C", // 'C' | 'F'
    language: "English (India)",
    region: "India",
    loginLaunchApp: "none", // 'none' | 'finder' | 'safari' | 'terminal'
    showStartupAnimation: true,
    lockScreenMessage: "Portfolio of Sourav Dubey — Full Stack, Mobile & Web3",
    lockScreenShowClock: true,
    sleepTimeoutMinutes: 10,
    visitorName: "Portfolio Visitor",
    visitorAvatarColor: "#007aff",
    customWifiName: "",
    vpnConnected: false,
    vpnProfile: "WireGuard · Portfolio Dev Tunnel",
    spotlightCategories: DEFAULT_SPOTLIGHT_CATEGORIES,
  },
};

function safeReadKey(key, fallback) {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === null) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export function safeWriteSettingsSnapshot(snapshot) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(snapshot));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

const VALID_MODES = new Set(["light", "dark", "auto"]);
const VALID_ACCENTS = new Set(ACCENT_COLORS.map((c) => c.id));
const VALID_HIGHLIGHTS = new Set(HIGHLIGHT_COLORS.map((c) => c.id));
const VALID_WALLPAPERS = new Set(WALLPAPER_CATALOG.map((w) => w.id));
const VALID_WALLPAPER_MODE_SET = new Set(VALID_WALLPAPER_MODES);
const VALID_FITS = new Set(["fill", "fit", "stretch", "center"]);
const VALID_POSITIONS = new Set(["bottom", "left", "right"]);
const VALID_TEXT_SIZES = new Set(["default", "large", "larger"]);
const VALID_SCALES = new Set(["compact", "default", "comfortable"]);
const VALID_FOCUS = new Set(["off", "dnd", "work", "personal", "sleep", "coding"]);
const VALID_PREVIEWS = new Set(["always", "unlocked", "never"]);
const VALID_NOTIF_STYLES = new Set(["banners", "alerts", "none"]);

function clamp(val, min, max, fallback) {
  const num = Number(val);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(min, Math.min(max, num));
}

function asBool(val, fallback) {
  return typeof val === "boolean" ? val : fallback;
}

function sanitizeSnapshot(raw) {
  const d = DEFAULT_SETTINGS_SNAPSHOT;
  const src = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};

  const appSrc = src.notifications?.apps && typeof src.notifications.apps === "object"
    ? src.notifications.apps
    : {};
  const sanitizedApps = {};
  for (const [appId, defApp] of Object.entries(d.notifications.apps)) {
    const candidate = appSrc[appId] && typeof appSrc[appId] === "object" ? appSrc[appId] : {};
    sanitizedApps[appId] = {
      allow: asBool(candidate.allow, defApp.allow),
      style: VALID_NOTIF_STYLES.has(candidate.style) ? candidate.style : defApp.style,
      sounds: asBool(candidate.sounds, defApp.sounds),
      badges: asBool(candidate.badges, defApp.badges),
      previews: VALID_PREVIEWS.has(candidate.previews) ? candidate.previews : defApp.previews,
    };
  }

  const allowedSrc = src.focus?.allowedApps && typeof src.focus.allowedApps === "object"
    ? src.focus.allowedApps
    : {};
  const sanitizedAllowed = {};
  for (const [modeId, defList] of Object.entries(d.focus.allowedApps)) {
    sanitizedAllowed[modeId] = Array.isArray(allowedSrc[modeId])
      ? allowedSrc[modeId].filter((id) => typeof id === "string")
      : [...defList];
  }

  const spotSrc = src.general?.spotlightCategories && typeof src.general.spotlightCategories === "object"
    ? src.general.spotlightCategories
    : {};
  const sanitizedSpot = {};
  for (const [cat, defVal] of Object.entries(d.general.spotlightCategories)) {
    sanitizedSpot[cat] = asBool(spotSrc[cat], defVal);
  }

  return {
    schemaVersion: SETTINGS_SCHEMA_VERSION,
    appearance: {
      mode: VALID_MODES.has(src.appearance?.mode) ? src.appearance.mode : d.appearance.mode,
      accentColor: VALID_ACCENTS.has(src.appearance?.accentColor)
        ? src.appearance.accentColor
        : d.appearance.accentColor,
      highlightColor: VALID_HIGHLIGHTS.has(src.appearance?.highlightColor)
        ? src.appearance.highlightColor
        : d.appearance.highlightColor,
      wallpaperTinting: asBool(src.appearance?.wallpaperTinting, d.appearance.wallpaperTinting),
    },
    accessibility: {
      reduceMotion: asBool(src.accessibility?.reduceMotion, d.accessibility.reduceMotion),
      reduceTransparency: asBool(
        src.accessibility?.reduceTransparency,
        d.accessibility.reduceTransparency
      ),
      increaseContrast: asBool(
        src.accessibility?.increaseContrast,
        d.accessibility.increaseContrast
      ),
      textSize: VALID_TEXT_SIZES.has(src.accessibility?.textSize)
        ? src.accessibility.textSize
        : d.accessibility.textSize,
      boldText: asBool(src.accessibility?.boldText, d.accessibility.boldText),
      differentiateWithoutColor: asBool(
        src.accessibility?.differentiateWithoutColor,
        d.accessibility.differentiateWithoutColor
      ),
      keyboardNavigation: asBool(
        src.accessibility?.keyboardNavigation,
        d.accessibility.keyboardNavigation
      ),
      focusIndicators: asBool(src.accessibility?.focusIndicators, d.accessibility.focusIndicators),
    },
    wallpaper: {
      selectedWallpaper:
        VALID_WALLPAPERS.has(src.wallpaper?.selectedWallpaper) ||
        (typeof src.wallpaper?.selectedWallpaper === "string" &&
          src.wallpaper.selectedWallpaper.startsWith("custom-"))
          ? src.wallpaper.selectedWallpaper
          : d.wallpaper.selectedWallpaper,
      mode: VALID_WALLPAPER_MODE_SET.has(src.wallpaper?.mode)
        ? src.wallpaper.mode
        : d.wallpaper.mode,
      manualSceneId:
        typeof src.wallpaper?.manualSceneId === "string" && src.wallpaper.manualSceneId.trim()
          ? src.wallpaper.manualSceneId.trim()
          : null,
      fit: VALID_FITS.has(src.wallpaper?.fit) ? src.wallpaper.fit : d.wallpaper.fit,
      bgColor:
        typeof src.wallpaper?.bgColor === "string" && /^#[0-9a-fA-F]{3,8}$/.test(src.wallpaper.bgColor)
          ? src.wallpaper.bgColor
          : d.wallpaper.bgColor,
    },
    dock: {
      size: clamp(src.dock?.size, 32, 60, d.dock.size),
      magnification: asBool(src.dock?.magnification, d.dock.magnification),
      magnificationSize: clamp(src.dock?.magnificationSize, 1.1, 1.65, d.dock.magnificationSize),
      autoHide: asBool(src.dock?.autoHide, d.dock.autoHide),
      position: VALID_POSITIONS.has(src.dock?.position) ? src.dock.position : d.dock.position,
      minimizeEffect:
        src.dock?.minimizeEffect === "scale" || src.dock?.minimizeEffect === "genie"
          ? src.dock.minimizeEffect
          : d.dock.minimizeEffect,
      showRecents: asBool(src.dock?.showRecents, d.dock.showRecents),
      desktopIconSize:
        ["small", "medium", "large"].includes(src.dock?.desktopIconSize)
          ? src.dock.desktopIconSize
          : d.dock.desktopIconSize,
      doubleClickWallpaper:
        ["none", "reveal-desktop", "spotlight"].includes(src.dock?.doubleClickWallpaper)
          ? src.dock.doubleClickWallpaper
          : d.dock.doubleClickWallpaper,
      order: normalizeDockOrder(src.dock?.order, d.dock.order),
    },
    displays: {
      brightness: clamp(src.displays?.brightness, 25, 100, d.displays.brightness),
      nightShift: asBool(src.displays?.nightShift, d.displays.nightShift),
      nightShiftWarmth: clamp(src.displays?.nightShiftWarmth, 15, 100, d.displays.nightShiftWarmth),
      trueTone: asBool(src.displays?.trueTone, d.displays.trueTone),
      uiScale: VALID_SCALES.has(src.displays?.uiScale) ? src.displays.uiScale : d.displays.uiScale,
    },
    menuBar: {
      showClock: asBool(src.menuBar?.showClock, d.menuBar.showClock),
      use24Hour: asBool(src.menuBar?.use24Hour, d.menuBar.use24Hour),
      showSeconds: asBool(src.menuBar?.showSeconds, d.menuBar.showSeconds),
      showWeekday: asBool(src.menuBar?.showWeekday, d.menuBar.showWeekday),
      showDate: asBool(src.menuBar?.showDate, d.menuBar.showDate),
      dateFormat: ["short", "medium", "numeric"].includes(src.menuBar?.dateFormat)
        ? src.menuBar.dateFormat
        : d.menuBar.dateFormat,
      showBattery: asBool(src.menuBar?.showBattery, d.menuBar.showBattery),
      showBatteryPercent: asBool(src.menuBar?.showBatteryPercent, d.menuBar.showBatteryPercent),
      showWifi: asBool(src.menuBar?.showWifi, d.menuBar.showWifi),
      showBluetooth: asBool(src.menuBar?.showBluetooth, d.menuBar.showBluetooth),
      showFocus: ["always", "active", "never"].includes(src.menuBar?.showFocus)
        ? src.menuBar.showFocus
        : d.menuBar.showFocus,
      showSpotlight: asBool(src.menuBar?.showSpotlight, d.menuBar.showSpotlight),
      showControlCenter: asBool(src.menuBar?.showControlCenter, d.menuBar.showControlCenter),
    },
    notifications: {
      enabled: asBool(src.notifications?.enabled, d.notifications.enabled),
      showPreviews: VALID_PREVIEWS.has(src.notifications?.showPreviews)
        ? src.notifications.showPreviews
        : d.notifications.showPreviews,
      sounds: asBool(src.notifications?.sounds, d.notifications.sounds),
      apps: sanitizedApps,
    },
    focus: {
      activeMode: VALID_FOCUS.has(src.focus?.activeMode)
        ? src.focus.activeMode
        : d.focus.activeMode,
      showStatusInMenuBar: asBool(
        src.focus?.showStatusInMenuBar,
        d.focus.showStatusInMenuBar
      ),
      allowedApps: sanitizedAllowed,
    },
    sound: {
      uiSounds: asBool(src.sound?.uiSounds, d.sound.uiSounds),
      startupSound: asBool(src.sound?.startupSound, d.sound.startupSound),
    },
    general: {
      automaticUpdates: asBool(src.general?.automaticUpdates, d.general.automaticUpdates),
      autoUpdateCheckedAt:
        typeof src.general?.autoUpdateCheckedAt === "string"
          ? src.general.autoUpdateCheckedAt
          : null,
      temperatureUnit: src.general?.temperatureUnit === "F" ? "F" : "C",
      language:
        typeof src.general?.language === "string" && src.general.language.trim()
          ? src.general.language
          : d.general.language,
      region:
        typeof src.general?.region === "string" && src.general.region.trim()
          ? src.general.region
          : d.general.region,
      loginLaunchApp: ["none", "finder", "safari", "terminal", "calendar", "weather", "music"].includes(
        src.general?.loginLaunchApp
      )
        ? src.general.loginLaunchApp
        : d.general.loginLaunchApp,
      showStartupAnimation: asBool(
        src.general?.showStartupAnimation,
        d.general.showStartupAnimation
      ),
      lockScreenMessage:
        typeof src.general?.lockScreenMessage === "string"
          ? src.general.lockScreenMessage.slice(0, 120)
          : d.general.lockScreenMessage,
      lockScreenShowClock: asBool(
        src.general?.lockScreenShowClock,
        d.general.lockScreenShowClock
      ),
      sleepTimeoutMinutes: clamp(
        src.general?.sleepTimeoutMinutes,
        1,
        60,
        d.general.sleepTimeoutMinutes
      ),
      visitorName:
        typeof src.general?.visitorName === "string" && src.general.visitorName.trim()
          ? src.general.visitorName.slice(0, 40)
          : d.general.visitorName,
      visitorAvatarColor:
        typeof src.general?.visitorAvatarColor === "string" &&
        /^#[0-9a-fA-F]{3,8}$/.test(src.general.visitorAvatarColor)
          ? src.general.visitorAvatarColor
          : d.general.visitorAvatarColor,
      customWifiName:
        typeof src.general?.customWifiName === "string"
          ? src.general.customWifiName.slice(0, 32)
          : "",
      vpnConnected: asBool(src.general?.vpnConnected, d.general.vpnConnected),
      vpnProfile:
        typeof src.general?.vpnProfile === "string"
          ? src.general.vpnProfile
          : d.general.vpnProfile,
      spotlightCategories: sanitizedSpot,
    },
  };
}

export function loadSystemSettingsSnapshot() {
  const existing = safeReadKey(SETTINGS_STORAGE_KEY, null);
  if (existing && typeof existing === "object") {
    return sanitizeSnapshot(existing);
  }

  // Migrate legacy scattered keys cleanly on first load
  const migrated = sanitizeSnapshot({
    appearance: {
      mode: safeReadKey(LEGACY_STORAGE_KEYS.appearance, "auto"),
    },
    displays: {
      brightness: safeReadKey(LEGACY_STORAGE_KEYS.brightness, 100),
      nightShift: safeReadKey(LEGACY_STORAGE_KEYS.nightShift, false),
    },
    menuBar: {
      use24Hour: safeReadKey(LEGACY_STORAGE_KEYS.use24Hour, false),
      showSeconds: safeReadKey(LEGACY_STORAGE_KEYS.showSeconds, false),
      showWeekday: safeReadKey(LEGACY_STORAGE_KEYS.showWeekday, true),
      showDate: safeReadKey(LEGACY_STORAGE_KEYS.showDate, true),
      showBatteryPercent: safeReadKey(LEGACY_STORAGE_KEYS.batteryPercentMenu, true),
    },
    sound: {
      startupSound: safeReadKey(LEGACY_STORAGE_KEYS.startupSoundEnabled, false),
    },
    general: {
      showStartupAnimation: safeReadKey(LEGACY_STORAGE_KEYS.showStartupAnimation, true),
    },
  });

  safeWriteSettingsSnapshot(migrated);
  return migrated;
}

export function extractSettingsSnapshotFromStore(state) {
  return {
    schemaVersion: SETTINGS_SCHEMA_VERSION,
    appearance: {
      mode: state.appearanceMode,
      accentColor: state.accentColor,
      highlightColor: state.highlightColor,
      wallpaperTinting: state.wallpaperTinting,
    },
    accessibility: {
      reduceMotion: state.reduceMotion,
      reduceTransparency: state.reduceTransparency,
      increaseContrast: state.increaseContrast,
      textSize: state.textSize,
      boldText: state.boldText,
      differentiateWithoutColor: state.differentiateWithoutColor,
      keyboardNavigation: state.keyboardNavigation,
      focusIndicators: state.focusIndicators,
    },
    wallpaper: {
      selectedWallpaper: state.selectedWallpaper,
      mode: state.wallpaperMode,
      manualSceneId: state.manualWallpaperSceneId,
      fit: state.wallpaperFit,
      bgColor: state.wallpaperBgColor,
    },
    dock: {
      size: state.dockSize,
      magnification: state.dockMagnification,
      magnificationSize: state.dockMagnificationSize,
      autoHide: state.dockAutoHide,
      position: state.dockPosition,
      minimizeEffect: state.dockMinimizeEffect,
      showRecents: state.dockShowRecents,
      desktopIconSize: state.desktopIconSize,
      doubleClickWallpaper: state.doubleClickWallpaper,
      order: normalizeDockOrder(state.dockOrder),
    },
    displays: {
      brightness: state.wallpaperBrightness,
      nightShift: state.nightShift,
      nightShiftWarmth: state.nightShiftWarmth,
      trueTone: state.trueTone,
      uiScale: state.uiScale,
    },
    menuBar: {
      showClock: state.showClock,
      use24Hour: state.use24Hour,
      showSeconds: state.showSeconds,
      showWeekday: state.showWeekday,
      showDate: state.showDate,
      dateFormat: state.dateFormat,
      showBattery: state.showBatteryMenu,
      showBatteryPercent: state.showBatteryPercent,
      showWifi: state.showWifiMenu,
      showBluetooth: state.showBluetoothMenu,
      showFocus: state.showFocusMenu,
      showSpotlight: state.showSpotlightMenu,
      showControlCenter: state.showControlCenterMenu,
    },
    notifications: {
      enabled: state.notificationsEnabled,
      showPreviews: state.notificationPreviews,
      sounds: state.notificationSounds,
      apps: state.notificationApps,
    },
    focus: {
      activeMode: state.focusMode,
      showStatusInMenuBar: state.focusShowInMenuBar,
      allowedApps: state.focusAllowedApps,
    },
    sound: {
      uiSounds: state.uiSoundsEnabled,
      startupSound: state.startupSoundEnabled,
    },
    general: {
      automaticUpdates: state.automaticUpdates,
      autoUpdateCheckedAt: state.autoUpdateCheckedAt,
      temperatureUnit: state.temperatureUnit,
      language: state.language,
      region: state.region,
      loginLaunchApp: state.loginLaunchApp,
      showStartupAnimation: state.showStartupAnimation,
      lockScreenMessage: state.lockScreenMessage,
      lockScreenShowClock: state.lockScreenShowClock,
      sleepTimeoutMinutes: state.sleepTimeoutMinutes,
      visitorName: state.visitorName,
      visitorAvatarColor: state.visitorAvatarColor,
      customWifiName: state.customWifiName,
      vpnConnected: state.vpnConnected,
      vpnProfile: state.vpnProfile,
      spotlightCategories: state.spotlightCategories,
    },
  };
}
