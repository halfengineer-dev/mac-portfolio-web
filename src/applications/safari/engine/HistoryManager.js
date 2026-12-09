import { MAX_HISTORY_ENTRIES, START_PAGE_URL } from "../config/safariConfig.js";
import { createHistoryRecord } from "../types/safariTypes.js";

export function recordHistoryVisit(history, entry, { isPrivate = false } = {}) {
  if (isPrivate) return history;
  if (!entry?.url || entry.url === START_PAGE_URL) return history;

  const record = createHistoryRecord({
    url: entry.url,
    title: entry.title || entry.url,
    favicon: entry.favicon || "/images/safari.png",
  });

  // Avoid duplicate consecutive identical entry within 15 seconds
  const latest = history[0];
  if (
    latest &&
    latest.url === record.url &&
    Math.abs(Date.now() - new Date(latest.visitedAt).getTime()) < 15000
  ) {
    const updated = [{ ...latest, title: record.title, visitedAt: record.visitedAt }, ...history.slice(1)];
    return updated;
  }

  return [record, ...history].slice(0, MAX_HISTORY_ENTRIES);
}

export function filterHistory(history, query = "") {
  const q = query.trim().toLowerCase();
  if (!q) return history;
  return history.filter(
    (item) =>
      item.title.toLowerCase().includes(q) ||
      item.url.toLowerCase().includes(q)
  );
}

export function getFrequentlyVisitedSites(history, limit = 6) {
  const counts = new Map();
  for (const item of history) {
    if (!item.url || item.url === START_PAGE_URL || item.url.startsWith("safari://search")) {
      continue;
    }
    const existing = counts.get(item.url);
    if (existing) {
      existing.count += 1;
    } else {
      counts.set(item.url, {
        url: item.url,
        title: item.title,
        favicon: item.favicon,
        count: 1,
        lastVisited: item.visitedAt,
      });
    }
  }
  return Array.from(counts.values())
    .sort((a, b) => b.count - a.count)
    .slice(0, limit);
}

export function groupHistoryByDay(history) {
  const groups = new Map();
  const todayStr = new Date().toDateString();
  const yesterdayDate = new Date();
  yesterdayDate.setDate(yesterdayDate.getDate() - 1);
  const yesterdayStr = yesterdayDate.toDateString();

  for (const item of history) {
    const d = new Date(item.visitedAt);
    const ds = d.toDateString();
    let label = d.toLocaleDateString(undefined, {
      weekday: "short",
      month: "short",
      day: "numeric",
    });
    if (ds === todayStr) label = "Today";
    else if (ds === yesterdayStr) label = "Yesterday";

    if (!groups.has(label)) groups.set(label, []);
    groups.get(label).push(item);
  }

  return Array.from(groups.entries()).map(([label, items]) => ({ label, items }));
}
