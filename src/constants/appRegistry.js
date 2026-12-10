/**
 * Centralized Application Registry for SouravOS (macOS Tahoe 26).
 * Single source of truth consumed by the Dock, Launchpad, Spotlight,
 * System Menus, and Admin CMS.
 *
 * Every registered entry maps to an existing, functional window or OS destination.
 */

export const APP_CATEGORIES = [
  "System",
  "Internet",
  "Productivity",
  "Development",
  "Media",
  "Portfolio",
];

export const APP_REGISTRY = [
  {
    id: "finder",
    name: "Finder",
    icon: "/images/finder.png",
    customIcon: null,
    category: "System",
    description: "Browse portfolio projects, bio, resume, and interactive files.",
    keywords: [
      "finder",
      "files",
      "folders",
      "projects",
      "portfolio",
      "about",
      "bio",
      "documents",
      "macintosh hd",
      "explore",
    ],
    kind: "window",
    windowId: "finder",
    available: true,
    visibleInDock: true,
    visibleInLaunchpad: true,
    displayOrder: 0,
    badge: null,
    defaultFolder: null,
    roundedSquircle: false,
    focusOnlyOnReclick: false,
    mobileCompatible: true,
  },
  {
    id: "launchpad",
    name: "Launchpad",
    icon: null,
    customIcon: "launchpad",
    category: "System",
    description: "Full-screen application launcher to discover and open apps.",
    keywords: ["launchpad", "apps", "launcher", "applications", "grid", "discover"],
    kind: "overlay",
    windowId: null,
    available: true,
    visibleInDock: true,
    visibleInLaunchpad: false,
    displayOrder: 1,
    badge: null,
    defaultFolder: null,
    roundedSquircle: false,
    focusOnlyOnReclick: false,
    mobileCompatible: true,
  },
  {
    id: "safari",
    name: "Safari",
    icon: "/images/safari.png",
    customIcon: null,
    category: "Internet",
    description: "Multi-tab web browser, engineering articles, and live project previews.",
    keywords: [
      "safari",
      "browser",
      "web",
      "internet",
      "articles",
      "blog",
      "search",
      "bookmarks",
      "links",
    ],
    kind: "window",
    windowId: "safari",
    available: true,
    visibleInDock: true,
    visibleInLaunchpad: true,
    displayOrder: 2,
    badge: null,
    defaultFolder: null,
    roundedSquircle: false,
    focusOnlyOnReclick: false,
    mobileCompatible: true,
  },
  {
    id: "calendar",
    name: "Calendar",
    icon: "/images/clock.png",
    customIcon: "calendar",
    category: "Productivity",
    description: "Day, Week, Month, and Year views with events and reminders.",
    keywords: ["calendar", "events", "schedule", "agenda", "reminders", "date", "milestones"],
    kind: "window",
    windowId: "calendar",
    available: true,
    visibleInDock: true,
    visibleInLaunchpad: true,
    displayOrder: 3,
    badge: null,
    defaultFolder: null,
    roundedSquircle: false,
    focusOnlyOnReclick: false,
    mobileCompatible: true,
  },
  {
    id: "weather",
    name: "Weather",
    icon: "/images/weather-night.png",
    customIcon: "weather",
    category: "Productivity",
    description: "Live forecasts, 10-day outlook, air quality, and interactive map.",
    keywords: ["weather", "forecast", "temperature", "climate", "aqi", "wind", "rain", "sun"],
    kind: "window",
    windowId: "weather",
    available: true,
    visibleInDock: true,
    visibleInLaunchpad: true,
    displayOrder: 4,
    badge: null,
    defaultFolder: null,
    roundedSquircle: false,
    focusOnlyOnReclick: false,
    mobileCompatible: true,
  },
  {
    id: "music",
    name: "Music",
    icon: "/images/gal4.png",
    customIcon: "music",
    category: "Media",
    description: "Local audio library, playlists, playback queue, lyrics, and mini player.",
    keywords: ["music", "songs", "audio", "playlists", "tracks", "player", "lyrics", "albums"],
    kind: "window",
    windowId: "music",
    available: true,
    visibleInDock: true,
    visibleInLaunchpad: true,
    displayOrder: 5,
    badge: null,
    defaultFolder: null,
    roundedSquircle: false,
    focusOnlyOnReclick: false,
    mobileCompatible: true,
  },
  {
    id: "photos",
    name: "Gallery",
    icon: "/images/photos.png",
    customIcon: null,
    category: "Media",
    description: "UI snapshots, mobile product visuals, and project gallery.",
    keywords: ["photos", "gallery", "images", "pictures", "screenshots", "ui", "showcase"],
    kind: "window",
    windowId: "photos",
    available: true,
    visibleInDock: true,
    visibleInLaunchpad: true,
    displayOrder: 6,
    badge: null,
    defaultFolder: null,
    roundedSquircle: false,
    focusOnlyOnReclick: false,
    mobileCompatible: true,
  },
  {
    id: "jikeleza",
    name: "Jikeleza",
    icon: "/images/apps/jikeleza/app-icon.png",
    customIcon: null,
    category: "Portfolio",
    description: "Interactive Ride-Hailing mobile emulator (Passenger & Driver modes).",
    keywords: [
      "jikeleza",
      "project",
      "ride hailing",
      "react native",
      "mobile",
      "emulator",
      "driver",
      "rider",
      "cab",
      "map",
    ],
    kind: "window",
    windowId: "jikeleza",
    available: true,
    visibleInDock: true,
    visibleInLaunchpad: true,
    displayOrder: 7,
    badge: null,
    defaultFolder: "my-projects",
    roundedSquircle: true,
    focusOnlyOnReclick: true,
    mobileCompatible: true,
  },
  {
    id: "swairaj",
    name: "Ek Pehal",
    icon: "/images/apps/swairaj/app-icon.png",
    customIcon: null,
    category: "Portfolio",
    description: "Civic engagement & governance mobile app interactive preview.",
    keywords: [
      "ek pehal",
      "swairaj",
      "project",
      "civic",
      "social",
      "react native",
      "mobile",
      "emulator",
      "governance",
    ],
    kind: "window",
    windowId: "swairaj",
    available: true,
    visibleInDock: true,
    visibleInLaunchpad: true,
    displayOrder: 8,
    badge: null,
    defaultFolder: "my-projects",
    roundedSquircle: true,
    focusOnlyOnReclick: true,
    mobileCompatible: true,
  },
  {
    id: "faceonn",
    name: "Faceonn",
    icon: "/images/apps/faceonn/app-icon.png",
    customIcon: null,
    category: "Portfolio",
    description: "HD WebRTC video conferencing platform at faceonn.com.",
    keywords: [
      "faceonn",
      "project",
      "video",
      "conferencing",
      "webrtc",
      "meetings",
      "safari",
      "web app",
    ],
    kind: "custom",
    windowId: "safari",
    available: true,
    visibleInDock: true,
    visibleInLaunchpad: true,
    displayOrder: 9,
    badge: null,
    defaultFolder: "my-projects",
    roundedSquircle: true,
    focusOnlyOnReclick: false,
    mobileCompatible: true,
  },
  {
    id: "contact",
    name: "Contact",
    icon: "/images/contact.png",
    customIcon: null,
    category: "Productivity",
    description: "Connect via email, GitHub, LinkedIn, LeetCode, and socials.",
    keywords: ["contact", "email", "social", "github", "linkedin", "leetcode", "hire", "phone"],
    kind: "window",
    windowId: "contact",
    available: true,
    visibleInDock: true,
    visibleInLaunchpad: true,
    displayOrder: 10,
    badge: null,
    defaultFolder: null,
    roundedSquircle: false,
    focusOnlyOnReclick: false,
    mobileCompatible: true,
  },
  {
    id: "terminal",
    name: "Terminal",
    icon: "/images/terminal-dock.png",
    customIcon: null,
    category: "Development",
    description: "Interactive zsh developer shell, tech stack, experience, and education.",
    keywords: [
      "terminal",
      "developer",
      "cli",
      "shell",
      "zsh",
      "skills",
      "experience",
      "education",
      "code",
      "git",
    ],
    kind: "window",
    windowId: "terminal",
    available: true,
    visibleInDock: true,
    visibleInLaunchpad: true,
    displayOrder: 11,
    badge: null,
    defaultFolder: null,
    roundedSquircle: false,
    focusOnlyOnReclick: false,
    mobileCompatible: true,
  },
  {
    id: "resume",
    name: "Resume",
    icon: "/images/pdf.png",
    customIcon: null,
    category: "Portfolio",
    description: "Interactive CV preview and downloadable PDF resume.",
    keywords: ["resume", "cv", "pdf", "credentials", "experience", "download", "hire"],
    kind: "window",
    windowId: "resume",
    available: true,
    visibleInDock: true,
    visibleInLaunchpad: true,
    displayOrder: 12,
    badge: null,
    defaultFolder: null,
    roundedSquircle: false,
    focusOnlyOnReclick: false,
    mobileCompatible: true,
  },
  {
    id: "appStore",
    name: "App Store",
    icon: "/images/appstore-dock.png",
    customIcon: null,
    category: "System",
    description: "Explore portfolio apps, mobile previews, and shipped products.",
    keywords: ["app store", "apps", "catalog", "projects", "discover", "software"],
    kind: "window",
    windowId: "appStore",
    available: true,
    visibleInDock: true,
    visibleInLaunchpad: true,
    displayOrder: 13,
    badge: null,
    defaultFolder: null,
    roundedSquircle: false,
    focusOnlyOnReclick: false,
    mobileCompatible: true,
  },
  {
    id: "recruiter",
    name: "Recruiter Mode",
    icon: "/images/profile.png",
    customIcon: "recruiter",
    category: "Portfolio",
    description: "Focused professional profile, experience, projects, and hiring contact.",
    keywords: [
      "recruiter",
      "hire",
      "professional",
      "profile",
      "interview",
      "summary",
      "portfolio",
      "career",
    ],
    kind: "overlay",
    windowId: null,
    available: true,
    visibleInDock: false,
    visibleInLaunchpad: true,
    displayOrder: 14,
    badge: "Pro",
    defaultFolder: null,
    roundedSquircle: true,
    focusOnlyOnReclick: false,
    mobileCompatible: true,
  },
  {
    id: "systemSettings",
    name: "Settings",
    icon: "/images/settings-dock.png",
    customIcon: null,
    category: "System",
    description: "Customize appearance, wallpaper, Dock, Menu Bar, and accessibility.",
    keywords: [
      "settings",
      "preferences",
      "system settings",
      "wallpaper",
      "theme",
      "dark mode",
      "dock",
      "display",
    ],
    kind: "window",
    windowId: "systemSettings",
    available: true,
    visibleInDock: false,
    dockSystemSection: true,
    visibleInLaunchpad: true,
    displayOrder: 15,
    badge: null,
    defaultFolder: null,
    roundedSquircle: false,
    focusOnlyOnReclick: false,
    mobileCompatible: true,
  },
  {
    id: "aboutThisMac",
    name: "About This Mac",
    icon: "/macbook.png",
    customIcon: "aboutThisMac",
    category: "System",
    description: "System specifications, SouravOS version, and owner details.",
    keywords: ["about", "mac", "system", "specs", "hardware", "os", "version", "souravos"],
    kind: "window",
    windowId: "aboutThisMac",
    available: true,
    visibleInDock: false,
    visibleInLaunchpad: true,
    displayOrder: 16,
    badge: null,
    defaultFolder: "system-utilities",
    roundedSquircle: false,
    focusOnlyOnReclick: false,
    mobileCompatible: true,
  },
  {
    id: "portfolioHelp",
    name: "Help",
    icon: "/images/plain.png",
    customIcon: "portfolioHelp",
    category: "System",
    description: "Navigation guide and keyboard shortcuts for SouravOS.",
    keywords: ["help", "shortcuts", "guide", "keyboard", "tips", "manual", "docs"],
    kind: "window",
    windowId: "portfolioHelp",
    available: true,
    visibleInDock: false,
    visibleInLaunchpad: true,
    displayOrder: 17,
    badge: null,
    defaultFolder: "system-utilities",
    roundedSquircle: false,
    focusOnlyOnReclick: false,
    mobileCompatible: true,
  },
  {
    id: "trash",
    name: "Archive",
    icon: "/images/trash.png",
    customIcon: null,
    category: "System",
    description: "Legacy prototypes and archived snapshots in Finder.",
    keywords: ["archive", "trash", "bin", "legacy", "prototypes"],
    kind: "trash",
    windowId: "finder",
    available: true,
    visibleInDock: false,
    dockSystemSection: true,
    visibleInLaunchpad: true,
    displayOrder: 18,
    badge: null,
    defaultFolder: "system-utilities",
    roundedSquircle: false,
    focusOnlyOnReclick: false,
    mobileCompatible: true,
  },
];

export const APP_REGISTRY_BY_ID = Object.fromEntries(
  APP_REGISTRY.map((app) => [app.id, app])
);

export const LAUNCHPAD_ELIGIBLE_APP_IDS = APP_REGISTRY.filter(
  (app) => app.visibleInLaunchpad && app.available
).map((app) => app.id);

export const DOCK_ELIGIBLE_APP_IDS = APP_REGISTRY.filter(
  (app) => app.visibleInDock || app.dockSystemSection
).map((app) => app.id);

export function getRegisteredApp(appId) {
  return APP_REGISTRY_BY_ID[appId] || null;
}

/**
 * Unified application launcher used by Dock, Launchpad, and Spotlight.
 * Delegates exclusively to the existing window/overlay state management.
 */
export function launchRegisteredApp(appId, store, { safariStore = null } = {}) {
  const app = getRegisteredApp(appId);
  if (!app || !app.available || !store) return false;

  if (appId === "launchpad") {
    store.toggleLaunchpad?.();
    return true;
  }

  // Close Launchpad cleanly when launching any destination app
  if (store.isLaunchpadOpen) {
    store.closeLaunchpad?.();
  }

  if (appId === "recruiter") {
    store.enterRecruiterMode?.({ source: "launchpad" });
    return true;
  }

  if (appId === "trash") {
    store.openWindow?.("finder", null, {
      finderLocation: "trash",
      finderFolderId: null,
      recentLabel: "Archive",
    });
    return true;
  }

  if (appId === "faceonn") {
    if (safariStore) {
      const existingTab = safariStore.tabs?.find(
        (t) =>
          !t.isPrivate &&
          /^https?:\/\/(?:www\.)?faceonn\.com(?:[/?#]|$)/i.test(t.url || "")
      );
      if (existingTab) {
        safariStore.switchTab?.(existingTab.id);
        store.openWindow?.("safari", null, { recentLabel: "Faceonn (faceonn.com)" });
        return true;
      }
    }
    store.openWindow?.(
      "safari",
      { url: "https://faceonn.com", newTab: true },
      { recentLabel: "Faceonn (faceonn.com)" }
    );
    return true;
  }

  if (appId === "finder") {
    const windows = store.windows || {};
    const openFinders = Object.entries(windows)
      .filter(([id, w]) => (id === "finder" || id.startsWith("finder-win-")) && w?.isOpen)
      .sort((a, b) => (b[1]?.zIndex || 0) - (a[1]?.zIndex || 0));
    if (openFinders.length > 0) {
      const [topId] = openFinders[0];
      store.focusWindow?.(topId);
    } else {
      store.openWindow?.("finder");
    }
    return true;
  }

  const targetWinId = app.windowId || app.id;
  const existingWin = store.windows?.[targetWinId];
  if (existingWin?.isOpen) {
    store.focusWindow?.(targetWinId);
  } else {
    store.openWindow?.(targetWinId);
  }
  return true;
}
