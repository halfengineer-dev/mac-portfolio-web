import { WALLPAPER_CATALOG } from "../applications/settings/config/settingsConfig.js";

/**
 * Merges built-in WALLPAPER_CATALOG entries with auto-discovered entries from
 * `/wallpapers/wallpapers-library.json`, keeping built-in IDs enriched with
 * manifest scenes when present and appending any custom wallpapers placed in
 * `public/wallpapers/`.
 */
export function mergeWallpaperCatalog(builtInCatalog = WALLPAPER_CATALOG, discovered = []) {
  const byId = new Map();
  const order = [];

  for (const entry of builtInCatalog) {
    if (!entry || !entry.id) continue;
    byId.set(entry.id, entry);
    order.push(entry.id);
  }

  for (const item of discovered) {
    if (!item || !item.id) continue;
    if (byId.has(item.id)) {
      byId.set(item.id, { ...byId.get(item.id), ...item });
    } else {
      byId.set(item.id, item);
      order.push(item.id);
    }
  }

  return order.map((id) => byId.get(id));
}

/**
 * Fetches `/wallpapers/wallpapers-library.json` safely without throwing on offline
 * or missing manifest states.
 */
export async function fetchWallpaperLibrary(manifestUrl = "/wallpapers/wallpapers-library.json") {
  const response = await fetch(manifestUrl, {
    cache: "no-store",
    headers: { Accept: "application/json" },
  });
  if (!response.ok) {
    throw new Error(`Unable to load wallpaper library (HTTP ${response.status}).`);
  }
  const contentType = (response.headers.get("content-type") || "").toLowerCase();
  if (contentType.includes("text/html")) {
    throw new Error("Wallpaper library manifest returned HTML instead of JSON.");
  }
  const data = await response.json();
  const wallpapers = Array.isArray(data?.wallpapers) ? data.wallpapers : [];
  return wallpapers.filter(
    (w) => w && typeof w === "object" && typeof w.id === "string" && (w.src || w.scenes?.length)
  );
}
