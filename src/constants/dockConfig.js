export const DOCK_PRIMARY_APPS = [
  { id: "finder", name: "Finder", icon: "/images/finder.png", kind: "window" },
  { id: "safari", name: "Safari", icon: "/images/safari.png", kind: "window" },
  { id: "calendar", name: "Calendar", customIcon: "calendar", kind: "window" },
  { id: "weather", name: "Weather", customIcon: "weather", kind: "window" },
  { id: "music", name: "Music", customIcon: "music", kind: "window" },
  { id: "vscode", name: "VS Code", icon: "/images/vscode-dock.png", kind: "custom" },
  { id: "notion", name: "Notion", icon: "/images/notion-dock.png", kind: "custom" },
  { id: "youtube", name: "YouTube", icon: "/images/youtube-dock.png", kind: "custom" },
  { id: "photos", name: "Gallery", icon: "/images/photos.png", kind: "window" },
  { id: "contact", name: "Contact", icon: "/images/contact.png", kind: "window" },
  { id: "terminal", name: "Terminal", icon: "/images/terminal-dock.png", kind: "window" },
  { id: "resume", name: "Resume", icon: "/images/pdf.png", kind: "window" },
  {
    id: "jikeleza",
    name: "Jikeleza",
    icon: "/images/apps/jikeleza/app-icon.png",
    kind: "window",
    roundedSquircle: true,
    focusOnlyOnReclick: true,
  },
  {
    id: "swairaj",
    name: "Swairaj",
    icon: "/images/apps/swairaj/app-icon.png",
    kind: "window",
    roundedSquircle: true,
    focusOnlyOnReclick: true,
  },
  { id: "appStore", name: "App Store", icon: "/images/appstore-dock.png", kind: "window" },
];

export const DEFAULT_DOCK_ORDER = DOCK_PRIMARY_APPS.map((app) => app.id);

export const DOCK_PRIMARY_APPS_BY_ID = Object.fromEntries(
  DOCK_PRIMARY_APPS.map((app) => [app.id, app])
);

/**
 * Ensures a persisted dock order only contains valid, unique primary app IDs
 * and appends any newly added default items at the end.
 */
export function normalizeDockOrder(order, defaults = DEFAULT_DOCK_ORDER) {
  const validSet = new Set(defaults);
  const seen = new Set();
  const next = [];

  if (Array.isArray(order)) {
    for (const id of order) {
      if (typeof id === "string" && validSet.has(id) && !seen.has(id)) {
        seen.add(id);
        next.push(id);
      }
    }
  }

  for (const id of defaults) {
    if (!seen.has(id)) {
      seen.add(id);
      next.push(id);
    }
  }

  return next;
}

/**
 * Moves an item within an order list from `fromIndex` to `toIndex`.
 */
export function reorderDockOrder(order, fromIndex, toIndex) {
  if (!Array.isArray(order) || order.length === 0) return [];
  if (
    fromIndex < 0 ||
    fromIndex >= order.length ||
    toIndex < 0 ||
    toIndex >= order.length ||
    fromIndex === toIndex
  ) {
    return order;
  }

  const next = [...order];
  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved);
  return next;
}

export function areDockOrdersEqual(a, b) {
  if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
  for (let i = 0; i < a.length; i += 1) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}
