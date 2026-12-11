export const FINDER_VIEW_MODES = ["icons", "list", "columns", "gallery"];

export const FINDER_SORT_FIELDS = [
  { id: "name", label: "Name" },
  { id: "modifiedAt", label: "Date Modified" },
  { id: "createdAt", label: "Date Created" },
  { id: "size", label: "Size" },
  { id: "kind", label: "Kind" },
  { id: "tags", label: "Tags" },
];

export const FINDER_GROUP_FIELDS = [
  { id: "none", label: "None" },
  { id: "kind", label: "Kind" },
  { id: "modifiedAt", label: "Date Modified" },
  { id: "createdAt", label: "Date Created" },
  { id: "tags", label: "Tags" },
];

export const FINDER_FILTERS = [
  { id: "all", label: "All Items" },
  { id: "folders", label: "Folders" },
  { id: "documents", label: "Documents" },
  { id: "images", label: "Images" },
  { id: "audio", label: "Audio" },
  { id: "pdf", label: "PDFs" },
  { id: "recent", label: "Recently Modified" },
  { id: "favorites", label: "Favorites" },
  { id: "tagged", label: "Tagged" },
];

export const BUILTIN_TAGS = [
  { id: "red", name: "Red", color: "#ff3b30" },
  { id: "orange", name: "Orange", color: "#ff9500" },
  { id: "yellow", name: "Yellow", color: "#ffcc00" },
  { id: "green", name: "Green", color: "#34c759" },
  { id: "blue", name: "Blue", color: "#007aff" },
  { id: "purple", name: "Purple", color: "#af52de" },
  { id: "grey", name: "Grey", color: "#8e8e93" },
];

export const SYSTEM_IDS = {
  ROOT: "vfs-root",
  USERS: "vfs-users",
  HOME: "vfs-home",
  DESKTOP: "vfs-desktop",
  DOCUMENTS: "vfs-documents",
  DOWNLOADS: "vfs-downloads",
  APPLICATIONS: "vfs-applications",
  PROJECTS: "vfs-projects",
  ABOUT: "vfs-about",
  RESUME: "vfs-resume",
  LOCKED: "vfs-locked",
  TRASH: "vfs-trash",
};

export const VIRTUAL_LOCATIONS = {
  AIRDROP: "virtual:airdrop",
  RECENTS: "virtual:recents",
  NETWORK: "virtual:network",
  DEVICES: "virtual:devices",
};

export const DEFAULT_SIDEBAR_FAVORITES = [
  VIRTUAL_LOCATIONS.AIRDROP,
  VIRTUAL_LOCATIONS.RECENTS,
  SYSTEM_IDS.APPLICATIONS,
  SYSTEM_IDS.DESKTOP,
  SYSTEM_IDS.DOCUMENTS,
  SYSTEM_IDS.DOWNLOADS,
  SYSTEM_IDS.PROJECTS,
  SYSTEM_IDS.ABOUT,
  SYSTEM_IDS.RESUME,
  SYSTEM_IDS.LOCKED,
];

export const DEFAULT_FINDER_PREFERENCES = {
  viewMode: "icons",
  iconSize: 64, // 44..96 px
  sortBy: "name",
  sortDir: "asc",
  groupBy: "none",
  showPathBar: true,
  showStatusBar: true,
  showHiddenFiles: false,
  sidebarCollapsedSections: {
    favorites: false,
    locations: false,
    tags: false,
  },
};

export const BLOCKED_UPLOAD_EXTENSIONS = new Set([
  "exe",
  "dll",
  "bat",
  "cmd",
  "sh",
  "bash",
  "zsh",
  "ps1",
  "msi",
  "dmg",
  "pkg",
  "app",
  "deb",
  "rpm",
  "vbs",
  "js",
  "mjs",
  "cjs",
  "ts",
  "tsx",
  "jsx",
  "php",
  "py",
  "rb",
  "pl",
  "jar",
  "class",
  "wasm",
  "html",
  "htm",
  "xhtml",
  "hta",
  "scr",
  "com",
  "pif",
  "reg",
]);

export const SAFE_UPLOAD_EXTENSIONS = new Set([
  "txt",
  "md",
  "markdown",
  "json",
  "csv",
  "log",
  "pdf",
  "png",
  "jpg",
  "jpeg",
  "webp",
  "gif",
  "avif",
  "svg",
  "mp3",
  "wav",
  "m4a",
  "ogg",
  "aac",
  "flac",
  "webm",
  "mp4",
  "mov",
]);

export const SAFE_UPLOAD_MIME_PREFIXES = [
  "text/plain",
  "text/markdown",
  "text/csv",
  "application/json",
  "application/pdf",
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif",
  "image/avif",
  "image/svg+xml",
  "audio/",
  "video/webm",
  "video/mp4",
  "video/quicktime",
];

// System container directories where arbitrary visitor file drops are disallowed
// (Dropping onto TRASH moves visitor items to Trash rather than creating new files directly)
export const NON_VISITOR_SANDBOX_SYSTEM_IDS = new Set([
  SYSTEM_IDS.ROOT,
  SYSTEM_IDS.APPLICATIONS,
  SYSTEM_IDS.USERS,
  SYSTEM_IDS.TRASH,
]);

export const MAX_UPLOAD_FILE_BYTES = 15 * 1024 * 1024; // 15 MB per file in browser sandbox
export const MAX_ADMIN_UPLOAD_FILE_BYTES = 100 * 1024 * 1024; // 100 MB per file for authenticated admin uploads
export const MAX_TOTAL_VISITOR_BYTES = 60 * 1024 * 1024; // 60 MB soft browser quota
