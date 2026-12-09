import { getAllSearchablePortfolioEntries } from "../config/portfolioResources.js";
import { SEARCH_ENGINES } from "../config/safariConfig.js";
import { resolveAddressInput, sanitizeRawInput } from "./URLResolver.js";

const inFlightControllers = new Map();

export function cancelSearchForTab(tabId) {
  const existing = inFlightControllers.get(tabId);
  if (existing) {
    existing.abort();
    inFlightControllers.delete(tabId);
  }
}

export function getExternalSearchFallbackUrl(query, engineId = "auto") {
  const engine =
    SEARCH_ENGINES.find((e) => e.id === engineId) || SEARCH_ENGINES[0];
  return `${engine.fallbackUrl}${encodeURIComponent(query)}`;
}

/**
 * Executes a real web search via the backend `/api/search` endpoint.
 * Never fabricates results. Returns explicit unconfigured/offline/error states.
 */
export async function executeTabSearch({
  tabId,
  query,
  page = 1,
  engine = "auto",
  fetchImpl = typeof fetch !== "undefined" ? fetch : null,
}) {
  const clean = sanitizeRawInput(query);
  if (!clean) {
    return { status: "empty", query: "", results: [] };
  }

  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    return {
      status: "offline",
      query: clean,
      results: [],
      error: "You are not connected to the internet.",
      fallbackUrl: getExternalSearchFallbackUrl(clean, engine),
    };
  }

  if (!fetchImpl) {
    return {
      status: "unconfigured",
      query: clean,
      results: [],
      message: "Search network client is unavailable in this environment.",
      fallbackUrl: getExternalSearchFallbackUrl(clean, engine),
    };
  }

  cancelSearchForTab(tabId);
  const controller = new AbortController();
  inFlightControllers.set(tabId, controller);

  try {
    const params = new URLSearchParams({
      q: clean,
      page: String(page),
      engine,
      count: "10",
    });

    const res = await fetchImpl(`/api/search?${params.toString()}`, {
      signal: controller.signal,
      headers: { Accept: "application/json" },
    });

    const contentType = res.headers?.get?.("content-type") || "";
    if (!contentType.includes("application/json")) {
      return {
        status: "unconfigured",
        query: clean,
        results: [],
        provider: engine,
        fallbackUrl: getExternalSearchFallbackUrl(clean, engine),
        message:
          "Search backend endpoint (/api/search) is not running on this static host.",
      };
    }

    const data = await res.json();

    if (res.status === 429) {
      return {
        status: "error",
        query: clean,
        results: [],
        error: data.error || "Rate limit reached. Please wait a moment.",
        fallbackUrl: getExternalSearchFallbackUrl(clean, engine),
      };
    }

    if (!res.ok) {
      return {
        status: "error",
        query: clean,
        results: [],
        error: data.error || `Search request failed (${res.status}).`,
        fallbackUrl: data.fallbackUrl || getExternalSearchFallbackUrl(clean, engine),
      };
    }

    if (data.configured === false) {
      return {
        status: "unconfigured",
        query: clean,
        provider: data.provider || engine,
        providerLabel: data.providerLabel || "Search Engine",
        results: [],
        fallbackUrl: data.fallbackUrl || getExternalSearchFallbackUrl(clean, engine),
        message:
          data.message ||
          "Search API credentials are not configured on the server.",
      };
    }

    return {
      status: "success",
      query: clean,
      page: data.page || page,
      hasMore: Boolean(data.hasMore),
      provider: data.provider,
      providerLabel: data.providerLabel,
      totalEstimated: data.totalEstimated ?? null,
      cached: Boolean(data.cached),
      results: Array.isArray(data.results) ? data.results : [],
    };
  } catch (err) {
    if (err?.name === "AbortError") {
      return { status: "aborted", query: clean, results: [] };
    }
    return {
      status: "unconfigured",
      query: clean,
      results: [],
      fallbackUrl: getExternalSearchFallbackUrl(clean, engine),
      message:
        "Unable to reach the search API endpoint. You can open this search externally.",
    };
  } finally {
    if (inFlightControllers.get(tabId) === controller) {
      inFlightControllers.delete(tabId);
    }
  }
}

/**
 * Builds ranked local autocomplete suggestions from Portfolio Resources,
 * Bookmarks, History, and intelligent URL/search classification.
 */
export function buildAddressSuggestions({
  input,
  history = [],
  bookmarks = [],
  frequentlyVisited = [],
}) {
  const raw = sanitizeRawInput(input);
  const q = raw.toLowerCase();

  const suggestions = [];
  const seenUrls = new Set();

  const pushUnique = (item) => {
    if (!item || !item.url) return;
    const key = `${item.kind}:${item.url}`;
    if (seenUrls.has(key)) return;
    seenUrls.add(key);
    suggestions.push(item);
  };

  if (!q) {
    // Show top bookmarks & recent history when focused with empty input
    bookmarks.slice(0, 4).forEach((bm) =>
      pushUnique({
        id: `sug-bm-${bm.id}`,
        kind: "bookmark",
        title: bm.title,
        subtitle: bm.url,
        url: bm.url,
        favicon: bm.favicon,
      })
    );
    frequentlyVisited.slice(0, 4).forEach((fv) =>
      pushUnique({
        id: `sug-fv-${fv.url}`,
        kind: "frequent",
        title: fv.title,
        subtitle: fv.url,
        url: fv.url,
        favicon: fv.favicon,
      })
    );
    history.slice(0, 4).forEach((h) =>
      pushUnique({
        id: `sug-hist-${h.id}`,
        kind: "history",
        title: h.title,
        subtitle: h.url,
        url: h.url,
        favicon: h.favicon,
      })
    );
    return suggestions.slice(0, 8);
  }

  // Primary direct action based on URLResolver
  const resolved = resolveAddressInput(raw);
  if (resolved.kind === "external" || resolved.kind === "portfolio") {
    pushUnique({
      id: "sug-direct-nav",
      kind: "navigate",
      title: `Go to ${resolved.url}`,
      subtitle: resolved.title,
      url: resolved.url,
      favicon: resolved.favicon || "/images/safari.png",
    });
  } else if (resolved.kind === "search") {
    pushUnique({
      id: "sug-direct-search",
      kind: "search",
      title: `Search Web for "${resolved.query}"`,
      subtitle: "Safari Search",
      url: resolved.url,
      query: resolved.query,
      favicon: "/images/safari.png",
    });
  }

  // Matching Portfolio Resources
  for (const entry of getAllSearchablePortfolioEntries()) {
    if (
      entry.title.toLowerCase().includes(q) ||
      entry.url.toLowerCase().includes(q) ||
      entry.subtitle.toLowerCase().includes(q)
    ) {
      pushUnique({
        id: entry.id,
        kind: "portfolio",
        title: entry.title,
        subtitle: entry.url,
        url: entry.url,
        favicon: entry.favicon,
      });
    }
  }

  // Matching Bookmarks
  for (const bm of bookmarks) {
    if (
      bm.title.toLowerCase().includes(q) ||
      bm.url.toLowerCase().includes(q)
    ) {
      pushUnique({
        id: `sug-bm-${bm.id}`,
        kind: "bookmark",
        title: bm.title,
        subtitle: bm.url,
        url: bm.url,
        favicon: bm.favicon,
      });
    }
  }

  // Matching History
  for (const h of history) {
    if (
      h.title.toLowerCase().includes(q) ||
      h.url.toLowerCase().includes(q)
    ) {
      pushUnique({
        id: `sug-hist-${h.id}`,
        kind: "history",
        title: h.title,
        subtitle: h.url,
        url: h.url,
        favicon: h.favicon,
      });
    }
  }

  // Also offer web search even when input looked like a domain
  if (resolved.kind === "external") {
    pushUnique({
      id: "sug-fallback-search",
      kind: "search",
      title: `Search Web for "${raw}"`,
      subtitle: "Safari Search",
      url: `safari://search?q=${encodeURIComponent(raw)}`,
      query: raw,
      favicon: "/images/safari.png",
    });
  }

  return suggestions.slice(0, 9);
}
