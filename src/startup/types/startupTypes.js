export const STARTUP_STATES = {
  BOOTING: "booting",
  INITIALIZING: "initializing",
  BOOT_COMPLETE: "bootComplete",
  HELLO: "hello",
  TRANSITIONING: "transitioning",
  DESKTOP_READY: "desktopReady",
  ERROR: "error",
};

export const INITIALIZATION_STEPS = [
  { id: "assets", pct: 15, label: "Loading startup assets" },
  { id: "desktop", pct: 30, label: "Initializing the desktop environment" },
  { id: "registry", pct: 46, label: "Initializing application registry" },
  { id: "wallpaper", pct: 64, label: "Preparing desktop wallpaper" },
  { id: "windows", pct: 78, label: "Initializing window manager" },
  { id: "widgets", pct: 90, label: "Preparing desktop widgets" },
  { id: "finalize", pct: 100, label: "Finalizing startup" },
];
