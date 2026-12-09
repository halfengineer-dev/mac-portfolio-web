export const ACCENT_COLORS = [
  { id: "blue", label: "Blue", light: "#007aff", dark: "#0a84ff", hoverLight: "#0062d6", hoverDark: "#409cff" },
  { id: "purple", label: "Purple", light: "#af52de", dark: "#bf5af2", hoverLight: "#963ec4", hoverDark: "#d17df7" },
  { id: "pink", label: "Pink", light: "#ff2d55", dark: "#ff375f", hoverLight: "#d92246", hoverDark: "#ff5c7c" },
  { id: "red", label: "Red", light: "#ff3b30", dark: "#ff453a", hoverLight: "#d62d23", hoverDark: "#ff6961" },
  { id: "orange", label: "Orange", light: "#ff9500", dark: "#ff9f0a", hoverLight: "#d97d00", hoverDark: "#ffb340" },
  { id: "yellow", label: "Yellow", light: "#d9a400", dark: "#ffd60a", hoverLight: "#b88a00", hoverDark: "#ffe042" },
  { id: "green", label: "Green", light: "#28a745", dark: "#30d158", hoverLight: "#1f8c39", hoverDark: "#53de75" },
  { id: "graphite", label: "Graphite", light: "#636366", dark: "#8e8e93", hoverLight: "#4c4c4f", hoverDark: "#a8a8ad" },
];

export const HIGHLIGHT_COLORS = [
  { id: "accent", label: "Accent Color", swatch: "accent" },
  { id: "blue", label: "Blue", rgbaLight: "rgba(0, 122, 255, 0.25)", rgbaDark: "rgba(10, 132, 255, 0.34)", swatch: "#007aff" },
  { id: "purple", label: "Purple", rgbaLight: "rgba(175, 82, 222, 0.25)", rgbaDark: "rgba(191, 90, 242, 0.34)", swatch: "#af52de" },
  { id: "pink", label: "Pink", rgbaLight: "rgba(255, 45, 85, 0.24)", rgbaDark: "rgba(255, 55, 95, 0.34)", swatch: "#ff2d55" },
  { id: "orange", label: "Orange", rgbaLight: "rgba(255, 149, 0, 0.25)", rgbaDark: "rgba(255, 159, 10, 0.34)", swatch: "#ff9500" },
  { id: "green", label: "Green", rgbaLight: "rgba(52, 199, 89, 0.25)", rgbaDark: "rgba(48, 209, 88, 0.34)", swatch: "#34c759" },
  { id: "graphite", label: "Graphite", rgbaLight: "rgba(142, 142, 147, 0.28)", rgbaDark: "rgba(174, 174, 178, 0.32)", swatch: "#8e8e93" },
];

export const WALLPAPER_CATALOG = [
  {
    id: "golden-sunset",
    name: "Coastal Sunset Bridge",
    category: "Portfolio Signature",
    type: "image",
    src: "/images/Golden Coastal Sunset Bridge.png",
    description: "Default warm coastal golden-hour bridge panorama",
    recommendedAppearance: "light",
  },
  {
    id: "golden-sunset-alt",
    name: "Coastal Bridge Horizon",
    category: "Portfolio Signature",
    type: "image",
    src: "/images/Golden Coastal Sunset Bridge_middle.png",
    description: "Balanced mid-frame sunset bridge composition",
    recommendedAppearance: "light",
  },
  {
    id: "sequoia-classic",
    name: "Sequoia Forest Mist",
    category: "macOS Classics",
    type: "image",
    src: "/images/wallpaper.png",
    description: "Atmospheric redwood canopy silhouette",
    recommendedAppearance: "dark",
  },
  {
    id: "studio-cover",
    name: "Portfolio Studio Cover",
    category: "Portfolio Visuals",
    type: "image",
    src: "/images/cover.png",
    description: "Clean dark studio developer showcase backdrop",
    recommendedAppearance: "dark",
  },
  {
    id: "tahoe-liquid",
    name: "Tahoe Liquid Horizon",
    category: "Dynamic",
    type: "dynamic",
    lightGradient:
      "radial-gradient(circle at 20% 20%, #8be0ff 0%, transparent 45%), radial-gradient(circle at 80% 30%, #4f8cff 0%, transparent 50%), linear-gradient(145deg, #d7efff 0%, #7bb9ff 48%, #2e5cb8 100%)",
    darkGradient:
      "radial-gradient(circle at 22% 22%, rgba(56, 189, 248, 0.42) 0%, transparent 48%), radial-gradient(circle at 78% 72%, rgba(99, 102, 241, 0.45) 0%, transparent 52%), linear-gradient(145deg, #071326 0%, #0d2244 50%, #10152a 100%)",
    description: "Adaptive Liquid Glass gradient responding to Light and Dark mode",
  },
  {
    id: "aurora-dusk",
    name: "Midnight Aurora",
    category: "Dynamic",
    type: "dynamic",
    lightGradient:
      "radial-gradient(circle at 25% 75%, #fda4af 0%, transparent 48%), radial-gradient(circle at 78% 22%, #93c5fd 0%, transparent 50%), linear-gradient(145deg, #fef3c7 0%, #e0e7ff 52%, #a5b4fc 100%)",
    darkGradient:
      "radial-gradient(circle at 25% 25%, rgba(16, 185, 129, 0.34) 0%, transparent 45%), radial-gradient(circle at 80% 65%, rgba(168, 85, 247, 0.38) 0%, transparent 50%), linear-gradient(155deg, #090d16 0%, #111827 52%, #1b112c 100%)",
    description: "Dynamic atmospheric aurora that shifts between day and night",
  },
  {
    id: "obsidian-mesh",
    name: "Obsidian Studio",
    category: "Dynamic",
    type: "dynamic",
    lightGradient:
      "radial-gradient(circle at 70% 25%, rgba(148, 163, 184, 0.45) 0%, transparent 48%), linear-gradient(155deg, #f1f5f9 0%, #dbe4f0 55%, #cbd5e1 100%)",
    darkGradient:
      "radial-gradient(circle at 72% 28%, rgba(59, 130, 246, 0.24) 0%, transparent 45%), linear-gradient(155deg, #090a0f 0%, #141720 55%, #1d202b 100%)",
    description: "Minimalist low-distraction engineering backdrop",
  },
  {
    id: "solid-midnight",
    name: "Midnight Blue",
    category: "Colors",
    type: "solid",
    color: "#0b172a",
    description: "Deep midnight slate solid color",
  },
  {
    id: "solid-charcoal",
    name: "Space Charcoal",
    category: "Colors",
    type: "solid",
    color: "#1b1d24",
    description: "Neutral dark charcoal solid color",
  },
  {
    id: "solid-teal",
    name: "Pacific Teal",
    category: "Colors",
    type: "solid",
    color: "#0f3d4c",
    description: "Calm deep ocean teal",
  },
  {
    id: "solid-plum",
    name: "Deep Plum",
    category: "Colors",
    type: "solid",
    color: "#2b193d",
    description: "Rich twilight violet",
  },
  {
    id: "solid-sage",
    name: "Forest Sage",
    category: "Colors",
    type: "solid",
    color: "#1d352a",
    description: "Subtle botanical green",
  },
];

export const WALLPAPER_BG_COLORS = [
  "#0b1020",
  "#181a20",
  "#0f2d3c",
  "#271936",
  "#1b3328",
  "#dce6f2",
];

export const SIDEBAR_GROUPS = [
  {
    id: "connectivity",
    label: "Account & Connectivity",
    items: [
      { id: "wifi", label: "Wi-Fi", subtitle: "Simulated wireless network preferences" },
      { id: "bluetooth", label: "Bluetooth", subtitle: "Simulated wireless accessories & peripherals" },
      { id: "network", label: "Network", subtitle: "Browser connection status and portfolio interface" },
      { id: "vpn", label: "VPN", subtitle: "Simulated encrypted developer tunnel configuration" },
      { id: "battery", label: "Battery", subtitle: "Simulated power state and Menu Bar indicator" },
    ],
  },
  {
    id: "general",
    label: "General & Personalization",
    items: [
      {
        id: "general",
        label: "General",
        subtitle:
          "Manage your overall setup and preferences for Mac, such as software updates, device language, AirDrop and more.",
      },
      { id: "accessibility", label: "Accessibility", subtitle: "Adjust motion, transparency, contrast, and text readability" },
      { id: "appearance", label: "Appearance", subtitle: "Customize Light or Dark mode, accent color, and window styling" },
      { id: "siri", label: "Apple Intelligence & Siri", subtitle: "Portfolio assistant capabilities and command integration" },
      { id: "desktopDock", label: "Desktop & Dock", subtitle: "Customize Dock sizing, magnification, auto-hide, and desktop items" },
      { id: "displays", label: "Displays", subtitle: "Adjust viewport scaling, brightness, Night Shift, and visual effects" },
      { id: "menuBar", label: "Menu Bar", subtitle: "Choose which clock options and status controls appear in the Menu Bar" },
      { id: "spotlight", label: "Spotlight", subtitle: "Choose which portfolio categories appear in Spotlight search" },
      { id: "wallpaper", label: "Wallpaper", subtitle: "Personalize your desktop background, fit style, and backdrop color" },
    ],
  },
  {
    id: "notifications",
    label: "Notifications & Sound",
    items: [
      { id: "notifications", label: "Notifications", subtitle: "Manage alerts, banners, badges, and per-app notification styles" },
      { id: "sound", label: "Sound", subtitle: "Configure ambient audio synth, volume, and system sound effects" },
      { id: "focus", label: "Focus", subtitle: "Minimize distractions with Do Not Disturb, Work, Personal, and Sleep" },
      { id: "screenTime", label: "Screen Time", subtitle: "View current portfolio session activity and open workspace usage" },
    ],
  },
  {
    id: "privacy",
    label: "Privacy & Users",
    items: [
      { id: "lockScreen", label: "Lock Screen", subtitle: "Configure lock screen display, startup flow, and sleep timeout" },
      { id: "privacy", label: "Privacy & Security", subtitle: "Inspect real browser permissions and manage local portfolio storage" },
      { id: "touchId", label: "Touch ID & Password", subtitle: "Portfolio unlock behavior and local session protection details" },
      { id: "usersGroups", label: "Users & Groups", subtitle: "View portfolio owner profile and customize visitor display preferences" },
    ],
  },
  {
    id: "accounts",
    label: "Accounts & Gaming",
    items: [
      { id: "internetAccounts", label: "Internet Accounts", subtitle: "Connected developer profiles, GitHub, LinkedIn, and web links" },
      { id: "gameCenter", label: "Game Center", subtitle: "Interactive portfolio milestones and explorer achievements" },
    ],
  },
];

export const GENERAL_SUBSCREENS = [
  { id: "about", label: "About", group: 1, desc: "Portfolio identity, stack, and runtime summary" },
  { id: "softwareUpdate", label: "Software Update", group: 1, desc: "Portfolio desktop version and release notes" },
  { id: "storage", label: "Storage", group: 1, desc: "Portfolio assets and local browser storage" },
  { id: "airdrop", label: "AirDrop & Continuity", group: 2, desc: "Portfolio sharing and continuity preferences" },
  { id: "autofill", label: "AutoFill & Passwords", group: 3, desc: "Privacy-first browser storage overview" },
  { id: "dateTime", label: "Date & Time", group: 3, desc: "Menu bar clock, seconds, and 24-hour format" },
  { id: "languageRegion", label: "Language & Region", group: 3, desc: "Locale, temperature unit, and regional formatting" },
  { id: "loginItems", label: "Login Items & Extensions", group: 3, desc: "Startup animation and auto-launch apps" },
  { id: "sharing", label: "Sharing", group: 3, desc: "Share portfolio URL, GitHub, and resume links" },
  { id: "startupDisk", label: "Startup Disk", group: 3, desc: "Simulated portfolio volume selection" },
  { id: "timeMachine", label: "Time Machine", group: 3, desc: "Simulated portfolio snapshots and restore points" },
  { id: "deviceManagement", label: "Device Management", group: 4, desc: "Portfolio runtime and browser capabilities" },
  { id: "transferReset", label: "Transfer or Reset", group: 4, desc: "Reset settings or clear local portfolio data" },
];

export const NOTIFICATION_APP_META = [
  { id: "calendar", name: "Calendar", icon: "/images/clock.png", desc: "Event reminders and schedule banners" },
  { id: "weather", name: "Weather", icon: "/images/weather-night.png", desc: "Severe weather advisories when supported" },
  { id: "music", name: "Music", icon: "/images/gal4.png", desc: "Now Playing and playback alerts" },
  { id: "safari", name: "Safari", icon: "/images/safari.png", desc: "Article updates and reading alerts" },
  { id: "finder", name: "Finder", icon: "/images/finder.png", desc: "Desktop items and workspace actions" },
  { id: "terminal", name: "Terminal", icon: "/images/terminal-dock.png", desc: "Shell command completion alerts" },
  { id: "systemSettings", name: "System Settings", icon: "/images/settings-dock.png", desc: "Preference and update notices" },
  { id: "system", name: "Portfolio System", icon: "/images/appstore-dock.png", desc: "Clipboard, AirDrop, and system toasts" },
];

export const FOCUS_PRESETS = [
  {
    id: "dnd",
    name: "Do Not Disturb",
    desc: "Silences all banner notifications and system toasts",
    color: "#5e5ce6",
    defaultAllowed: [],
  },
  {
    id: "work",
    name: "Deep Work",
    desc: "Allows Calendar and Terminal alerts while muting others",
    color: "#007aff",
    defaultAllowed: ["calendar", "terminal"],
  },
  {
    id: "personal",
    name: "Personal",
    desc: "Allows Safari, Calendar, and System notifications",
    color: "#34c759",
    defaultAllowed: ["safari", "calendar", "system"],
  },
  {
    id: "sleep",
    name: "Sleep",
    desc: "Silences all alerts and prepares low-distraction state",
    color: "#30b0c7",
    defaultAllowed: [],
  },
  {
    id: "coding",
    name: "Coding Flow",
    desc: "Optimized for building — allows Terminal alerts only",
    color: "#af52de",
    defaultAllowed: ["terminal"],
  },
];

export function getCategoryMeta(screenId) {
  if (screenId === "appleAccount") {
    return {
      id: "appleAccount",
      label: "Apple Account",
      subtitle: "Sourav Dubey · Portfolio Identity & Links",
    };
  }
  for (const group of SIDEBAR_GROUPS) {
    const found = group.items.find((i) => i.id === screenId);
    if (found) return found;
  }
  return SIDEBAR_GROUPS[1].items[0];
}

export function getSubScreenMeta(subId) {
  return GENERAL_SUBSCREENS.find((s) => s.id === subId) || null;
}

export const SETTINGS_SEARCH_ITEMS = [
  // Top-level categories
  {
    id: "srch-apple-account",
    title: "Apple Account",
    subtitle: "Sourav Dubey · GitHub, LinkedIn, Contact & Profile",
    screen: "appleAccount",
    keywords: "apple account sourav dubey profile avatar github linkedin email contact links",
  },
  ...SIDEBAR_GROUPS.flatMap((g) =>
    g.items.map((item) => ({
      id: `srch-cat-${item.id}`,
      title: item.label,
      subtitle: item.subtitle,
      screen: item.id,
      keywords: `${item.label} ${item.subtitle}`,
    }))
  ),
  // General subscreens
  ...GENERAL_SUBSCREENS.map((sub) => ({
    id: `srch-sub-${sub.id}`,
    title: sub.label,
    subtitle: `General › ${sub.desc}`,
    screen: "general",
    subScreen: sub.id,
    keywords: `general ${sub.label} ${sub.desc}`,
  })),
  // Specific setting entries for instant deep-linking
  {
    id: "srch-dark-mode",
    title: "Light / Dark / Auto Mode",
    subtitle: "Appearance › Theme mode across desktop & windows",
    screen: "appearance",
    keywords: "dark mode light auto theme appearance color scheme",
  },
  {
    id: "srch-accent",
    title: "Accent & Highlight Color",
    subtitle: "Appearance › Global highlight & tint color",
    screen: "appearance",
    keywords: "accent color highlight tint blue purple pink green orange",
  },
  {
    id: "srch-wallpaper-gallery",
    title: "Change Desktop Wallpaper",
    subtitle: "Wallpaper › Coastal Sunset, Sequoia, Dynamic & Solid Colors",
    screen: "wallpaper",
    keywords: "wallpaper background sunset bridge photo solid color fill fit stretch center",
  },
  {
    id: "srch-dock-size",
    title: "Dock Size, Magnification & Auto-Hide",
    subtitle: "Desktop & Dock › Position (Bottom, Left, Right) & Minimize Effect",
    screen: "desktopDock",
    keywords: "dock size magnification auto hide position left bottom right genie scale recent apps",
  },
  {
    id: "srch-desktop-icons",
    title: "Desktop Icons, Widgets & Hero Title",
    subtitle: "Desktop & Dock › Show or hide desktop folders and widgets",
    screen: "desktopDock",
    keywords: "desktop icons widgets clock weather terminal music hero title double click",
  },
  {
    id: "srch-clock-24h",
    title: "24-Hour Clock & Menu Bar Date",
    subtitle: "Menu Bar / Date & Time › Seconds, weekday, and date format",
    screen: "menuBar",
    keywords: "clock time 24 hour am pm seconds date weekday menu bar battery wifi bluetooth",
  },
  {
    id: "srch-night-shift",
    title: "Night Shift & Brightness",
    subtitle: "Displays › Brightness, warm color filter, True Tone & scaling",
    screen: "displays",
    keywords: "night shift brightness display resolution scaling true tone mirroring",
  },
  {
    id: "srch-reduce-motion",
    title: "Reduce Motion & Reduce Transparency",
    subtitle: "Accessibility › Motion, transparency, contrast, text size & bold text",
    screen: "accessibility",
    keywords: "accessibility reduce motion transparency contrast larger text bold keyboard focus",
  },
  {
    id: "srch-dnd",
    title: "Do Not Disturb & Focus Modes",
    subtitle: "Focus › DND, Work, Personal, Sleep & allowed apps",
    screen: "focus",
    keywords: "focus do not disturb dnd work personal sleep silent notifications",
  },
  {
    id: "srch-notif-apps",
    title: "App Notification Styles & Badges",
    subtitle: "Notifications › Calendar, Safari, Finder, Terminal alerts",
    screen: "notifications",
    keywords: "notifications alerts banners badges sounds previews test",
  },
  {
    id: "srch-ambient-audio",
    title: "Ambient Music Synth & Startup Chime",
    subtitle: "Sound › Volume, mute, startup chime & UI feedback",
    screen: "sound",
    keywords: "sound audio music synth volume mute startup chime",
  },
  {
    id: "srch-reset",
    title: "Reset System Settings or Clear Portfolio Data",
    subtitle: "General › Transfer or Reset",
    screen: "general",
    subScreen: "transferReset",
    keywords: "reset defaults clear localstorage factory restore transfer",
  },
];
