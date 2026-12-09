import dns from "node:dns/promises";
import net from "node:net";

const MAX_QUERY_LENGTH = 256;
const SEARCH_TIMEOUT_MS = 6500;
const PAGE_CHECK_TIMEOUT_MS = 4500;
const CACHE_MAX_ENTRIES = 200;
const SEARCH_CACHE_TTL_MS = 5 * 60 * 1000;
const PAGE_CHECK_CACHE_TTL_MS = 10 * 60 * 1000;
const RATE_LIMIT_WINDOW_MS = 60 * 1000;
const RATE_LIMIT_MAX_REQUESTS = 35;

const searchCache = new Map();
const pageCheckCache = new Map();
const rateLimitBuckets = new Map();

const FALLBACK_SEARCH_URLS = {
  brave: (q) => `https://search.brave.com/search?q=${encodeURIComponent(q)}`,
  bing: (q) => `https://www.bing.com/search?q=${encodeURIComponent(q)}`,
  google: (q) => `https://www.google.com/search?q=${encodeURIComponent(q)}`,
  duckduckgo: (q) => `https://duckduckgo.com/?q=${encodeURIComponent(q)}`,
};

export function sanitizeSearchQuery(raw) {
  if (typeof raw !== "string") return "";
  // eslint-disable-next-line no-control-regex
  const stripped = raw.replace(/[\u0000-\u001F\u007F]/g, " ");
  return stripped.replace(/\s+/g, " ").trim().slice(0, MAX_QUERY_LENGTH);
}

function getCache(cache, key) {
  const entry = cache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    cache.delete(key);
    return null;
  }
  // Refresh insertion order
  cache.delete(key);
  cache.set(key, entry);
  return entry.value;
}

function setCache(cache, key, value, ttlMs) {
  if (cache.has(key)) cache.delete(key);
  while (cache.size >= CACHE_MAX_ENTRIES) {
    const oldestKey = cache.keys().next().value;
    if (oldestKey === undefined) break;
    cache.delete(oldestKey);
  }
  cache.set(key, { value, expiresAt: Date.now() + ttlMs });
}

export function checkRateLimit(ip = "unknown") {
  const now = Date.now();
  const key = String(ip || "unknown");

  // Periodic cleanup when map grows
  if (rateLimitBuckets.size > 500) {
    for (const [k, timestamps] of rateLimitBuckets.entries()) {
      const fresh = timestamps.filter((t) => now - t < RATE_LIMIT_WINDOW_MS);
      if (fresh.length === 0) rateLimitBuckets.delete(k);
      else rateLimitBuckets.set(k, fresh);
    }
  }

  const prev = rateLimitBuckets.get(key) || [];
  const active = prev.filter((t) => now - t < RATE_LIMIT_WINDOW_MS);
  if (active.length >= RATE_LIMIT_MAX_REQUESTS) {
    const retryAfterSec = Math.max(1, Math.ceil((RATE_LIMIT_WINDOW_MS - (now - active[0])) / 1000));
    return { allowed: false, retryAfterSec };
  }
  active.push(now);
  rateLimitBuckets.set(key, active);
  return { allowed: true, retryAfterSec: 0 };
}

function getClientIp(req) {
  const fwd = req?.headers?.["x-forwarded-for"];
  if (typeof fwd === "string" && fwd.trim()) {
    return fwd.split(",")[0].trim();
  }
  return req?.socket?.remoteAddress || "local";
}

function getConfiguredProviders(env = process.env) {
  return {
    brave: Boolean(env.BRAVE_SEARCH_API_KEY),
    bing: Boolean(env.BING_SEARCH_API_KEY),
    google: Boolean(env.GOOGLE_SEARCH_API_KEY && env.GOOGLE_SEARCH_CX),
  };
}

function selectProvider(requestedEngine, env = process.env) {
  const available = getConfiguredProviders(env);
  const envPreferred = (env.SEARCH_PROVIDER || "").toLowerCase();
  const requested = (requestedEngine || "").toLowerCase();

  if (requested && requested !== "auto" && available[requested]) {
    return requested;
  }
  if (envPreferred && envPreferred !== "auto" && available[envPreferred]) {
    return envPreferred;
  }
  if (available.brave) return "brave";
  if (available.bing) return "bing";
  if (available.google) return "google";
  return null;
}

function normalizeDisplayUrl(rawUrl) {
  try {
    const u = new URL(rawUrl);
    const path = u.pathname === "/" ? "" : u.pathname;
    return `${u.hostname.replace(/^www\./, "")}${path}`;
  } catch {
    return rawUrl;
  }
}

function extractFavicon(rawUrl) {
  try {
    const u = new URL(rawUrl);
    return `${u.origin}/favicon.ico`;
  } catch {
    return null;
  }
}

async function fetchWithTimeout(url, options, timeoutMs) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function queryBrave(query, page, count, env) {
  const offset = Math.max(0, page - 1);
  const endpoint = new URL("https://api.search.brave.com/res/v1/web/search");
  endpoint.searchParams.set("q", query);
  endpoint.searchParams.set("count", String(count));
  endpoint.searchParams.set("offset", String(offset));
  endpoint.searchParams.set("safesearch", "moderate");

  const res = await fetchWithTimeout(
    endpoint.toString(),
    {
      headers: {
        Accept: "application/json",
        "Accept-Encoding": "gzip",
        "X-Subscription-Token": env.BRAVE_SEARCH_API_KEY,
      },
    },
    SEARCH_TIMEOUT_MS
  );

  if (res.status === 429) {
    const err = new Error("Search provider rate limit reached. Please try again shortly.");
    err.statusCode = 429;
    throw err;
  }
  if (!res.ok) {
    const err = new Error(`Search provider returned status ${res.status}.`);
    err.statusCode = 502;
    throw err;
  }

  const data = await res.json();
  const items = data?.web?.results || [];
  return {
    provider: "brave",
    providerLabel: "Brave Search",
    totalEstimated: data?.web?.totalEstimatedMatches ?? null,
    results: items.map((item) => ({
      title: item.title || item.url,
      url: item.url,
      displayUrl: normalizeDisplayUrl(item.url),
      siteName: item.profile?.name || new URL(item.url).hostname.replace(/^www\./, ""),
      description: item.description || "",
      favicon: item.profile?.img || item.meta_url?.favicon || extractFavicon(item.url),
    })),
  };
}

async function queryBing(query, page, count, env) {
  const offset = Math.max(0, (page - 1) * count);
  const endpoint = new URL("https://api.bing.microsoft.com/v7.0/search");
  endpoint.searchParams.set("q", query);
  endpoint.searchParams.set("count", String(count));
  endpoint.searchParams.set("offset", String(offset));
  endpoint.searchParams.set("safeSearch", "Moderate");

  const res = await fetchWithTimeout(
    endpoint.toString(),
    {
      headers: {
        "Ocp-Apim-Subscription-Key": env.BING_SEARCH_API_KEY,
      },
    },
    SEARCH_TIMEOUT_MS
  );

  if (res.status === 429) {
    const err = new Error("Search provider rate limit reached. Please try again shortly.");
    err.statusCode = 429;
    throw err;
  }
  if (!res.ok) {
    const err = new Error(`Search provider returned status ${res.status}.`);
    err.statusCode = 502;
    throw err;
  }

  const data = await res.json();
  const items = data?.webPages?.value || [];
  return {
    provider: "bing",
    providerLabel: "Bing Web Search",
    totalEstimated: data?.webPages?.totalEstimatedMatches ?? null,
    results: items.map((item) => ({
      title: item.name || item.url,
      url: item.url,
      displayUrl: item.displayUrl || normalizeDisplayUrl(item.url),
      siteName: item.siteName || new URL(item.url).hostname.replace(/^www\./, ""),
      description: item.snippet || "",
      favicon: extractFavicon(item.url),
    })),
  };
}

async function queryGoogle(query, page, count, env) {
  const start = Math.max(1, (page - 1) * count + 1);
  const endpoint = new URL("https://www.googleapis.com/customsearch/v1");
  endpoint.searchParams.set("key", env.GOOGLE_SEARCH_API_KEY);
  endpoint.searchParams.set("cx", env.GOOGLE_SEARCH_CX);
  endpoint.searchParams.set("q", query);
  endpoint.searchParams.set("num", String(Math.min(10, count)));
  endpoint.searchParams.set("start", String(start));

  const res = await fetchWithTimeout(endpoint.toString(), {}, SEARCH_TIMEOUT_MS);

  if (res.status === 429) {
    const err = new Error("Search provider rate limit reached. Please try again shortly.");
    err.statusCode = 429;
    throw err;
  }
  if (!res.ok) {
    const err = new Error(`Search provider returned status ${res.status}.`);
    err.statusCode = 502;
    throw err;
  }

  const data = await res.json();
  const items = data?.items || [];
  return {
    provider: "google",
    providerLabel: "Google Programmable Search",
    totalEstimated: data?.searchInformation?.totalResults
      ? Number(data.searchInformation.totalResults)
      : null,
    results: items.map((item) => ({
      title: item.title || item.link,
      url: item.link,
      displayUrl: item.formattedUrl || normalizeDisplayUrl(item.link),
      siteName: item.displayLink || new URL(item.link).hostname.replace(/^www\./, ""),
      description: item.snippet || "",
      favicon: extractFavicon(item.link),
    })),
  };
}

export async function executeWebSearch({
  query: rawQuery,
  page = 1,
  count = 10,
  engine = "auto",
  clientIp = "local",
  env = process.env,
}) {
  const query = sanitizeSearchQuery(rawQuery);
  if (!query) {
    return {
      status: 400,
      body: { error: "Search query cannot be empty." },
    };
  }

  const safePage = Math.max(1, Math.min(10, Number(page) || 1));
  const safeCount = Math.max(1, Math.min(10, Number(count) || 10));
  const requestedEngine = (engine || "auto").toLowerCase();

  const provider = selectProvider(requestedEngine, env);
  if (!provider) {
    const fallbackKey = FALLBACK_SEARCH_URLS[requestedEngine] ? requestedEngine : "duckduckgo";
    return {
      status: 200,
      body: {
        configured: false,
        provider: fallbackKey,
        providerLabel:
          fallbackKey === "brave"
            ? "Brave Search"
            : fallbackKey === "bing"
            ? "Bing"
            : fallbackKey === "google"
            ? "Google"
            : "DuckDuckGo",
        query,
        page: safePage,
        results: [],
        fallbackUrl: FALLBACK_SEARCH_URLS[fallbackKey](query),
        message:
          "Live web search API credentials are not configured on this server. Configure BRAVE_SEARCH_API_KEY, BING_SEARCH_API_KEY, or GOOGLE_SEARCH_API_KEY + GOOGLE_SEARCH_CX in server environment variables.",
      },
    };
  }

  const rate = checkRateLimit(clientIp);
  if (!rate.allowed) {
    return {
      status: 429,
      headers: { "Retry-After": String(rate.retryAfterSec) },
      body: {
        configured: true,
        provider,
        query,
        error: "Too many search requests. Please wait a moment before searching again.",
        retryAfterSec: rate.retryAfterSec,
      },
    };
  }

  const cacheKey = `${provider}:${safePage}:${safeCount}:${query.toLowerCase()}`;
  const cached = getCache(searchCache, cacheKey);
  if (cached) {
    return {
      status: 200,
      body: { ...cached, cached: true },
    };
  }

  try {
    let payload;
    if (provider === "brave") {
      payload = await queryBrave(query, safePage, safeCount, env);
    } else if (provider === "bing") {
      payload = await queryBing(query, safePage, safeCount, env);
    } else {
      payload = await queryGoogle(query, safePage, safeCount, env);
    }

    const responseBody = {
      configured: true,
      query,
      page: safePage,
      hasMore: payload.results.length >= safeCount && safePage < 10,
      cached: false,
      ...payload,
    };

    setCache(searchCache, cacheKey, responseBody, SEARCH_CACHE_TTL_MS);
    return { status: 200, body: responseBody };
  } catch (err) {
    const isTimeout = err?.name === "AbortError";
    return {
      status: err?.statusCode || (isTimeout ? 504 : 502),
      body: {
        configured: true,
        provider,
        query,
        error: isTimeout
          ? "Search request timed out. Please retry."
          : err?.message || "Unable to reach search provider.",
        fallbackUrl: (FALLBACK_SEARCH_URLS[provider] || FALLBACK_SEARCH_URLS.duckduckgo)(query),
      },
    };
  }
}

// ============================================================================
// SSRF-Safe External Page Header Check (for X-Frame-Options / CSP detection)
// ============================================================================

function isPrivateIpv4(ip) {
  const parts = ip.split(".").map(Number);
  if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) return true;
  const [a, b] = parts;
  if (a === 0) return true; // 0.0.0.0/8
  if (a === 10) return true; // 10.0.0.0/8
  if (a === 127) return true; // 127.0.0.0/8
  if (a === 169 && b === 254) return true; // 169.254.0.0/16 link-local & metadata
  if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12
  if (a === 192 && b === 168) return true; // 192.168.0.0/16
  if (a === 100 && b >= 64 && b <= 127) return true; // 100.64.0.0/10 CGNAT
  if (a >= 224) return true; // multicast & reserved
  return false;
}

function isPrivateIp(ip) {
  const version = net.isIP(ip);
  if (version === 4) return isPrivateIpv4(ip);
  if (version === 6) {
    const lower = ip.toLowerCase();
    if (lower === "::" || lower === "::1") return true;
    if (lower.startsWith("fc") || lower.startsWith("fd")) return true; // ULA
    if (lower.startsWith("fe80:") || lower.startsWith("fe9") || lower.startsWith("fea") || lower.startsWith("feb")) return true; // link-local
    if (lower.startsWith("::ffff:")) {
      return isPrivateIpv4(lower.slice(7));
    }
    return false;
  }
  return true;
}

async function assertPublicHttpUrl(rawUrl) {
  let parsed;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error("Invalid URL format.");
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error("Only HTTP and HTTPS protocols are permitted.");
  }
  if (parsed.username || parsed.password) {
    throw new Error("Embedded URL credentials are not permitted.");
  }

  const host = parsed.hostname.toLowerCase();
  if (
    host === "localhost" ||
    host.endsWith(".localhost") ||
    host.endsWith(".local") ||
    host.endsWith(".internal")
  ) {
    throw new Error("Local or internal hostnames cannot be inspected.");
  }

  if (net.isIP(host)) {
    if (isPrivateIp(host)) {
      throw new Error("Private or reserved IP addresses cannot be inspected.");
    }
    return parsed;
  }

  const records = await dns.lookup(host, { all: true });
  if (!records || records.length === 0) {
    throw new Error("Domain name could not be resolved.");
  }
  for (const rec of records) {
    if (isPrivateIp(rec.address)) {
      throw new Error("Domain resolved to a restricted network address.");
    }
  }
  return parsed;
}

export function evaluateEmbedHeaders(headers) {
  const xfo = (headers.get("x-frame-options") || "").trim().toLowerCase();
  if (xfo) {
    if (xfo.includes("deny")) {
      return { embeddable: false, reason: "The website sets X-Frame-Options: DENY." };
    }
    if (xfo.includes("sameorigin")) {
      return { embeddable: false, reason: "The website sets X-Frame-Options: SAMEORIGIN." };
    }
    if (xfo.includes("allow-from")) {
      return { embeddable: false, reason: "The website restricts framing via X-Frame-Options." };
    }
  }

  const csp = headers.get("content-security-policy") || "";
  if (csp) {
    const directives = csp.split(";").map((d) => d.trim());
    const frameAncestors = directives.find((d) => d.toLowerCase().startsWith("frame-ancestors"));
    if (frameAncestors) {
      const value = frameAncestors.slice("frame-ancestors".length).trim().toLowerCase();
      const tokens = value.split(/\s+/).filter(Boolean);
      const allowsAll = tokens.includes("*") || tokens.includes("https:") || tokens.includes("http:");
      if (!allowsAll) {
        return {
          embeddable: false,
          reason: `The website sets Content-Security-Policy: frame-ancestors ${value || "'none'"}.`,
        };
      }
    }
  }

  return { embeddable: true, reason: null };
}

function decodeBasicEntities(str) {
  return str
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .trim();
}

export async function checkExternalPage(rawUrl, clientIp = "local") {
  const rate = checkRateLimit(clientIp);
  if (!rate.allowed) {
    return {
      status: 429,
      body: { error: "Rate limit exceeded.", retryAfterSec: rate.retryAfterSec },
    };
  }

  let currentUrl;
  try {
    currentUrl = (await assertPublicHttpUrl(rawUrl)).toString();
  } catch (err) {
    return {
      status: 400,
      body: { error: err.message || "Invalid URL." },
    };
  }

  const cached = getCache(pageCheckCache, currentUrl);
  if (cached) {
    return { status: 200, body: { ...cached, cached: true } };
  }

  try {
    let hops = 0;
    let response = null;
    while (hops < 4) {
      await assertPublicHttpUrl(currentUrl);
      response = await fetchWithTimeout(
        currentUrl,
        {
          method: "GET",
          redirect: "manual",
          headers: {
            "User-Agent": "SouravOS-Safari/26.5 (Compatibility Check)",
            Accept: "text/html,application/xhtml+xml,application/pdf,*/*;q=0.8",
          },
        },
        PAGE_CHECK_TIMEOUT_MS
      );

      if (response.status >= 300 && response.status < 400) {
        const location = response.headers.get("location");
        if (!location) break;
        currentUrl = new URL(location, currentUrl).toString();
        hops += 1;
        continue;
      }
      break;
    }

    if (!response) {
      throw new Error("No response received from destination.");
    }

    const embedCheck = evaluateEmbedHeaders(response.headers);
    const contentType = (response.headers.get("content-type") || "").toLowerCase();
    let title = null;

    if (embedCheck.embeddable && contentType.includes("text/html") && response.body) {
      // Read up to 24 KB to extract <title> without downloading full page
      const reader = response.body.getReader();
      let text = "";
      let bytes = 0;
      const decoder = new TextDecoder();
      while (bytes < 24576) {
        const { value, done } = await reader.read();
        if (done) break;
        bytes += value.byteLength;
        text += decoder.decode(value, { stream: true });
        if (/<\/title>/i.test(text)) break;
      }
      await reader.cancel().catch(() => {});
      const match = text.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
      if (match?.[1]) {
        title = decodeBasicEntities(match[1].replace(/\s+/g, " ")).slice(0, 140);
      }
    } else if (response.body) {
      await response.body.cancel().catch(() => {});
    }

    const parsedFinal = new URL(currentUrl);
    const result = {
      url: rawUrl,
      finalUrl: currentUrl,
      reachable: response.status < 500,
      httpStatus: response.status,
      contentType: contentType.split(";")[0] || null,
      embeddable: embedCheck.embeddable,
      blockReason: embedCheck.reason,
      title: title || parsedFinal.hostname.replace(/^www\./, ""),
      favicon: `${parsedFinal.origin}/favicon.ico`,
      cached: false,
    };

    setCache(pageCheckCache, currentUrl, result, PAGE_CHECK_CACHE_TTL_MS);
    return { status: 200, body: result };
  } catch (err) {
    const isTimeout = err?.name === "AbortError";
    return {
      status: 200,
      body: {
        url: rawUrl,
        finalUrl: currentUrl,
        reachable: false,
        httpStatus: null,
        embeddable: false,
        blockReason: isTimeout
          ? "The server took too long to respond."
          : err?.message || "Could not connect to the server.",
        title: null,
        favicon: null,
        cached: false,
      },
    };
  }
}

export function attachSafariApiMiddleware(middlewares) {
  middlewares.use("/api/search", async (req, res, next) => {
    if (req.method !== "GET") {
      if (req.method === "OPTIONS") {
        res.statusCode = 204;
        res.end();
        return;
      }
      next();
      return;
    }

    const reqUrl = new URL(req.url || "/", "http://localhost");
    const result = await executeWebSearch({
      query: reqUrl.searchParams.get("q") || "",
      page: reqUrl.searchParams.get("page") || "1",
      count: reqUrl.searchParams.get("count") || "10",
      engine: reqUrl.searchParams.get("engine") || "auto",
      clientIp: getClientIp(req),
    });

    res.statusCode = result.status;
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.setHeader("Cache-Control", "no-store");
    if (result.headers) {
      for (const [k, v] of Object.entries(result.headers)) {
        res.setHeader(k, v);
      }
    }
    res.end(JSON.stringify(result.body));
  });

  middlewares.use("/api/page-check", async (req, res, next) => {
    if (req.method !== "GET") {
      next();
      return;
    }

    const reqUrl = new URL(req.url || "/", "http://localhost");
    const targetUrl = reqUrl.searchParams.get("url") || "";
    const result = await checkExternalPage(targetUrl, getClientIp(req));

    res.statusCode = result.status;
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.setHeader("Cache-Control", "no-store");
    res.end(JSON.stringify(result.body));
  });
}
