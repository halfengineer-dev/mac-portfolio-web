import { APP_REGISTRY } from "./appRegistry.js";

export const DOCK_PRIMARY_APPS = APP_REGISTRY.filter((app) => app.visibleInDock).map((app) => ({
  id: app.id,
  name: app.name,
  ...(app.icon ? { icon: app.icon } : {}),
  ...(app.customIcon ? { customIcon: app.customIcon } : {}),
  kind: app.kind,
  ...(app.roundedSquircle ? { roundedSquircle: true } : {}),
  ...(app.focusOnlyOnReclick ? { focusOnlyOnReclick: true } : {}),
}));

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
