import { portfolioResources } from "./portfolioResources.js";

export const START_PAGE_URL = "safari://start";
export const SEARCH_URL_PREFIX = "safari://search";
export const UNAVAILABLE_URL_PREFIX = "safari://unavailable";

export const SEARCH_ENGINES = [
  { id: "auto", label: "Auto (Server Default)", fallbackUrl: "https://duckduckgo.com/?q=" },
  { id: "brave", label: "Brave Search", fallbackUrl: "https://search.brave.com/search?q=" },
  { id: "bing", label: "Bing", fallbackUrl: "https://www.bing.com/search?q=" },
  { id: "google", label: "Google", fallbackUrl: "https://www.google.com/search?q=" },
  { id: "duckduckgo", label: "DuckDuckGo (External)", fallbackUrl: "https://duckduckgo.com/?q=" },
];

export const START_PAGE_WALLPAPERS = [
  {
    id: "coastal",
    label: "Coastal Sunset",
    type: "image",
    value: "/images/Golden%20Coastal%20Sunset%20Bridge.png",
  },
  {
    id: "default",
    label: "Tahoe Glass",
    type: "gradient",
    value:
      "radial-gradient(circle at 18% 15%, rgba(56,189,248,0.22), transparent 45%), radial-gradient(circle at 82% 80%, rgba(168,85,247,0.18), transparent 48%), linear-gradient(160deg, rgba(242,246,255,0.92), rgba(226,234,248,0.88))",
    darkValue:
      "radial-gradient(circle at 18% 15%, rgba(56,189,248,0.16), transparent 45%), radial-gradient(circle at 82% 80%, rgba(139,92,246,0.16), transparent 48%), linear-gradient(160deg, rgba(18,22,34,0.96), rgba(14,16,26,0.96))",
  },
  {
    id: "ocean",
    label: "Pacific Blue",
    type: "gradient",
    value: "linear-gradient(135deg, #0ea5e9 0%, #1d4ed8 55%, #1e1b4b 100%)",
    darkValue: "linear-gradient(135deg, #0c4a6e 0%, #1e3a8a 55%, #0f172a 100%)",
  },
  {
    id: "slate",
    label: "Graphite",
    type: "solid",
    value: "linear-gradient(180deg, #e2e8f0 0%, #cbd5e1 100%)",
    darkValue: "linear-gradient(180deg, #181a22 0%, #101218 100%)",
  },
];

export const INITIAL_TAB_GROUPS = [
  {
    id: "default",
    name: "Start & Browsing",
    isPrivate: false,
    icon: "compass",
    presetUrls: [START_PAGE_URL],
  },
  {
    id: "mobile-apps",
    name: "Mobile Apps",
    isPrivate: false,
    icon: "smartphone",
    presetUrls: ["portfolio://projects/jikeleza", "portfolio://projects/ek-pehal"],
  },
  {
    id: "full-stack",
    name: "Full Stack",
    isPrivate: false,
    icon: "layers",
    presetUrls: ["portfolio://projects/faceonn", "portfolio://projects/ek-pehal"],
  },
  {
    id: "personal",
    name: "Portfolio",
    isPrivate: false,
    icon: "sparkles",
    presetUrls: [
      "portfolio://projects",
      "portfolio://resume",
      "portfolio://articles",
    ],
  },
  {
    id: "private",
    name: "Private",
    isPrivate: true,
    icon: "shield",
    presetUrls: [START_PAGE_URL],
  },
];

export const DEFAULT_FAVORITES = [
  {
    id: "fav-portfolio",
    title: "Portfolio",
    url: "portfolio://about",
    favicon: "/macbook.png",
    folderId: "favorites",
    accent: "#007aff",
  },
  {
    id: "fav-resume",
    title: "Resume PDF",
    url: "portfolio://resume",
    favicon: "/images/pdf.png",
    folderId: "favorites",
    accent: "#ff3b30",
  },
  {
    id: "fav-projects",
    title: "Projects",
    url: "portfolio://projects",
    favicon: "/images/folder.png",
    folderId: "favorites",
    accent: "#5856d6",
  },
  {
    id: "fav-github",
    title: "GitHub",
    url: portfolioResources.profiles.github.url,
    favicon: "/icons/github.svg",
    folderId: "favorites",
    accent: "#24292f",
  },
  {
    id: "fav-linkedin",
    title: "LinkedIn",
    url: portfolioResources.profiles.linkedin.url,
    favicon: "/icons/linkedin.svg",
    folderId: "favorites",
    accent: "#0a66c2",
  },
  {
    id: "fav-articles",
    title: "Notes",
    url: "portfolio://articles",
    favicon: "/images/safari.png",
    folderId: "favorites",
    accent: "#34c759",
  },
];

export const DEFAULT_BOOKMARK_FOLDERS = [
  { id: "favorites", name: "Favorites" },
  { id: "portfolio-projects", name: "Portfolio Projects" },
  { id: "dev-docs", name: "Developer Reference" },
];

export const DEFAULT_BOOKMARKS = [
  ...DEFAULT_FAVORITES,
  ...portfolioResources.projects.map((p) => ({
    id: `bm-proj-${p.id}`,
    title: p.title,
    url: p.liveUrl || p.internalUrl,
    favicon: p.favicon,
    folderId: "portfolio-projects",
  })),
  {
    id: "bm-mdn",
    title: "MDN Web Docs",
    url: "https://developer.mozilla.org",
    favicon: "https://developer.mozilla.org/favicon.ico",
    folderId: "dev-docs",
  },
  {
    id: "bm-react",
    title: "React Documentation",
    url: "https://react.dev",
    favicon: "https://react.dev/favicon.ico",
    folderId: "dev-docs",
  },
  {
    id: "bm-wiki",
    title: "Wikipedia",
    url: "https://en.wikipedia.org",
    favicon: "https://en.wikipedia.org/favicon.ico",
    folderId: "dev-docs",
  },
];

export const DEFAULT_READING_LIST = [
  {
    id: "rl-faceonn",
    title: "Faceonn — HD Video Conferencing (faceonn.com)",
    url: "https://faceonn.com",
    favicon: "/images/apps/faceonn/app-icon.png",
    addedAt: "2026-12-09T10:00:00.000Z",
    isRead: false,
    inaccessible: false,
  },
  {
    id: "rl-jikeleza",
    title: "Jikeleza — React Native Mobility Architecture",
    url: "portfolio://projects/jikeleza",
    favicon: "/images/safari.png",
    addedAt: "2026-12-01T10:00:00.000Z",
    isRead: false,
    inaccessible: false,
  },
  {
    id: "rl-articles",
    title: "Engineering Notes & Smart Contract Security",
    url: "portfolio://articles",
    favicon: "/images/safari.png",
    addedAt: "2026-12-03T12:00:00.000Z",
    isRead: false,
    inaccessible: false,
  },
];

export const DEFAULT_SAFARI_SETTINGS = {
  searchEngine: "auto",
  homepage: START_PAGE_URL,
  newTabBehavior: "start", // 'start' | 'homepage' | 'blank'
  startupBehavior: "restore", // 'restore' | 'start' | 'homepage'
  defaultZoom: 1,
  appearance: "system", // 'system' | 'light' | 'dark'
  toolbarStyle: "compact", // 'compact' | 'separate'
  compactTabs: true,
  developerMode: false,
  showFullAddress: false,
  enableKeyboardShortcuts: true,
  disableAnimations: false,
  startPage: {
    showFavorites: true,
    showFrequentlyVisited: true,
    showReadingList: true,
    showPrivacyReport: true,
    wallpaperId: "coastal",
    customWallpaperUrl: "",
  },
};

export const SAFARI_STORAGE_KEYS = {
  session: "sd_safari_session_v1",
  bookmarks: "sd_safari_bookmarks_v1",
  folders: "sd_safari_bookmark_folders_v1",
  readingList: "sd_safari_reading_list_v1",
  history: "sd_safari_history_v1",
  downloads: "sd_safari_downloads_v1",
  settings: "sd_safari_settings_v1",
  tabGroups: "sd_safari_tab_groups_v1",
};

export const MAX_HISTORY_ENTRIES = 300;
export const MAX_CLOSED_TABS = 20;
export const MAX_TAB_HISTORY_STACK = 50;
