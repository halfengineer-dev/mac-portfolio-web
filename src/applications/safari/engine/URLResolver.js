import {
  portfolioResources,
  resolvePortfolioShortcut,
} from "../config/portfolioResources.js";
import { SEARCH_URL_PREFIX, START_PAGE_URL } from "../config/safariConfig.js";

const BLOCKED_PROTOCOLS = new Set([
  "javascript:",
  "vbscript:",
  "data:",
  "file:",
  "blob:",
  "ftp:",
  "mailto:",
  "tel:",
]);

const ALLOWED_PROTOCOLS = new Set(["http:", "https:", "safari:", "portfolio:"]);

// Matches domains like "github.com", "react.dev/learn", "sub.domain.co.uk:8080/path", "localhost:5173"
const DOMAIN_LIKE_REGEX =
  /^(?:localhost(?::\d{1,5})?(?:\/[^\s]*)?|(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}(?::\d{1,5})?(?:[/?#][^\s]*)?)$/i;

export function sanitizeRawInput(raw) {
  if (typeof raw !== "string") return "";
  // eslint-disable-next-line no-control-regex
  return raw.replace(/[\u0000-\u001F\u007F]/g, "").trim();
}

export function isUnsafeProtocol(rawInput) {
  const cleaned = sanitizeRawInput(rawInput).toLowerCase();
  if (!cleaned) return false;
  const schemeMatch = cleaned.match(/^([a-z][a-z0-9+.-]*):/i);
  if (!schemeMatch) return false;
  const proto = `${schemeMatch[1].toLowerCase()}:`;
  if (BLOCKED_PROTOCOLS.has(proto)) return true;
  if (!ALLOWED_PROTOCOLS.has(proto)) return true;
  return false;
}

export function extractScheme(rawInput) {
  const cleaned = sanitizeRawInput(rawInput);
  const match = cleaned.match(/^([a-z][a-z0-9+.-]*):/i);
  return match ? `${match[1].toLowerCase()}:` : null;
}

export function isExternalHttpUrl(url) {
  return typeof url === "string" && (url.startsWith("https://") || url.startsWith("http://"));
}

export function isSameOriginUrl(rawUrl) {
  if (typeof rawUrl !== "string") return false;
  if (rawUrl.startsWith("/")) return true;
  if (typeof window === "undefined" || !window.location) return false;
  try {
    const parsed = new URL(rawUrl, window.location.origin);
    return parsed.origin === window.location.origin;
  } catch {
    return false;
  }
}

export function formatDisplayUrl(rawUrl, showFullAddress = false) {
  if (!rawUrl || rawUrl === START_PAGE_URL) return "";
  if (rawUrl.startsWith(SEARCH_URL_PREFIX)) {
    try {
      const q = new URL(rawUrl).searchParams.get("q") || "";
      return q;
    } catch {
      return rawUrl;
    }
  }
  if (rawUrl.startsWith("portfolio://")) {
    return rawUrl;
  }
  if (showFullAddress) return rawUrl;
  try {
    const parsed = new URL(rawUrl);
    const host = parsed.hostname.replace(/^www\./, "");
    const path = parsed.pathname === "/" ? "" : parsed.pathname;
    const suffix = `${path}${parsed.search}${parsed.hash}`;
    return suffix ? `${host}${suffix}` : host;
  } catch {
    return rawUrl;
  }
}

export function getSecurityInfo(url) {
  if (!url || url === START_PAGE_URL || url.startsWith("safari://")) {
    return {
      level: "internal",
      isSecure: true,
      label: "Safari",
      detail: "Built-in Safari view running locally inside SouravOS.",
    };
  }
  if (url.startsWith("portfolio://") || isSameOriginUrl(url)) {
    return {
      level: "portfolio",
      isSecure: true,
      label: "Verified Portfolio Resource",
      detail: "Served directly from Sourav Dubey's portfolio application.",
    };
  }
  if (url.startsWith("https://")) {
    let host;
    try {
      host = new URL(url).hostname;
    } catch {
      host = url;
    }
    return {
      level: "https",
      isSecure: true,
      label: "Encrypted HTTPS Connection",
      detail: `Connecting to ${host} over HTTPS. Note: third-party sites control their own embedding policies.`,
    };
  }
  if (url.startsWith("http://")) {
    return {
      level: "insecure",
      isSecure: false,
      label: "Not Secure (HTTP)",
      detail: "This connection is not encrypted with HTTPS.",
    };
  }
  return {
    level: "unknown",
    isSecure: false,
    label: "Restricted Destination",
    detail: "Unverified protocol or malformed address.",
  };
}

/**
 * Classifies and normalizes address bar input into a deterministic navigation target.
 */
export function resolveAddressInput(rawInput, { preferHttps = true } = {}) {
  const cleaned = sanitizeRawInput(rawInput);

  if (!cleaned || cleaned === START_PAGE_URL) {
    return {
      kind: "start",
      url: START_PAGE_URL,
      title: "Start Page",
      favicon: "/images/safari.png",
      pageType: "start",
    };
  }

  // 1. Check blocked or unsupported protocols first (prevents javascript:, data:, vbscript:, etc.)
  const explicitScheme = extractScheme(cleaned);
  if (explicitScheme && !ALLOWED_PROTOCOLS.has(explicitScheme)) {
    return {
      kind: "invalid",
      url: cleaned,
      title: "Blocked Address",
      pageType: "invalid",
      error: {
        code: "UNSUPPORTED_PROTOCOL",
        title: "Safari Cannot Open This Address",
        message: `The protocol "${explicitScheme}" is blocked for security reasons. Only https://, http://, portfolio://, and safari:// addresses are permitted.`,
        suggestions: [
          "Enter a website domain like github.com or react.dev",
          "Enter a search query like React Native architecture",
          "Try portfolio://resume or portfolio://projects",
        ],
      },
    };
  }

  // 2. Internal safari:// routes
  if (cleaned.toLowerCase().startsWith("safari://")) {
    const lower = cleaned.toLowerCase();
    if (lower.startsWith(`${SEARCH_URL_PREFIX}?`)) {
      try {
        const parsed = new URL(cleaned);
        const query = sanitizeRawInput(parsed.searchParams.get("q") || "");
        if (!query) {
          return {
            kind: "start",
            url: START_PAGE_URL,
            title: "Start Page",
            favicon: "/images/safari.png",
            pageType: "start",
          };
        }
        return {
          kind: "search",
          query,
          url: `${SEARCH_URL_PREFIX}?q=${encodeURIComponent(query)}`,
          title: `${query} — Safari Search`,
          favicon: "/images/safari.png",
          pageType: "search",
        };
      } catch {
        // fall through
      }
    }
    if (lower === START_PAGE_URL) {
      return {
        kind: "start",
        url: START_PAGE_URL,
        title: "Start Page",
        favicon: "/images/safari.png",
        pageType: "start",
      };
    }
    return {
      kind: "invalid",
      url: cleaned,
      title: "Invalid Safari Page",
      pageType: "invalid",
      error: {
        code: "UNKNOWN_SAFARI_ROUTE",
        title: "Safari Page Not Found",
        message: `"${cleaned}" is not a recognized internal Safari page.`,
        suggestions: ["Go to Start Page (safari://start)", "Browse portfolio://projects"],
      },
    };
  }

  // 3. Portfolio internal shortcuts & aliases (resume, jikeleza, portfolio://...)
  const portfolioMatch = resolvePortfolioShortcut(cleaned);
  if (portfolioMatch) {
    return {
      kind: portfolioMatch.pageType === "external" ? "external" : "portfolio",
      url: portfolioMatch.url,
      title: portfolioMatch.title,
      favicon: portfolioMatch.favicon,
      pageType: portfolioMatch.pageType,
      resource: portfolioMatch.resource,
    };
  }

  // Unrecognized portfolio:// route
  if (cleaned.toLowerCase().startsWith("portfolio://")) {
    return {
      kind: "invalid",
      url: cleaned,
      title: "Portfolio Page Not Found",
      pageType: "invalid",
      error: {
        code: "UNKNOWN_PORTFOLIO_ROUTE",
        title: "Portfolio Resource Not Found",
        message: `"${cleaned}" does not match a configured portfolio page or project.`,
        suggestions: [
          "portfolio://resume",
          "portfolio://projects",
          "portfolio://about",
          "portfolio://contact",
        ],
      },
    };
  }

  // 4. Same-origin file path (e.g. /files/resume.pdf)
  if (cleaned.startsWith("/")) {
    if (cleaned === portfolioResources.resume.url) {
      return {
        kind: "portfolio",
        url: "portfolio://resume",
        title: portfolioResources.resume.title,
        favicon: portfolioResources.resume.favicon,
        pageType: "pdf",
        resource: portfolioResources.resume,
      };
    }
    return {
      kind: "external",
      url: cleaned,
      title: cleaned.split("/").pop() || "Local Document",
      favicon: "/images/safari.png",
      pageType: cleaned.toLowerCase().endsWith(".pdf") ? "pdf" : "external",
    };
  }

  // 5. Explicit http:// or https:// URL
  if (explicitScheme === "http:" || explicitScheme === "https:") {
    try {
      const parsed = new URL(cleaned);
      if (parsed.username || parsed.password) {
        return {
          kind: "invalid",
          url: cleaned,
          title: "Unsafe URL",
          pageType: "invalid",
          error: {
            code: "UNSAFE_CREDENTIALS",
            title: "Blocked Unsafe URL",
            message: "URLs containing embedded username or password credentials are blocked.",
            suggestions: [`https://${parsed.hostname}${parsed.pathname}`],
          },
        };
      }
      if (!parsed.hostname || parsed.hostname.startsWith(".") || parsed.hostname.includes("..")) {
        throw new Error("Malformed host");
      }
      const isLocalHost = parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1";
      if (preferHttps && parsed.protocol === "http:" && !isLocalHost) {
        parsed.protocol = "https:";
      }
      const finalUrl = parsed.toString();
      const isPdf = parsed.pathname.toLowerCase().endsWith(".pdf");
      return {
        kind: "external",
        url: finalUrl,
        title: parsed.hostname.replace(/^www\./, ""),
        favicon: `${parsed.origin}/favicon.ico`,
        pageType: isPdf ? "pdf" : "external",
      };
    } catch {
      return {
        kind: "invalid",
        url: cleaned,
        title: "Invalid Website Address",
        pageType: "invalid",
        error: {
          code: "MALFORMED_URL",
          title: "Safari Can't Open the Page",
          message: `The address "${cleaned}" is not a valid website URL.`,
          suggestions: ["Check for typos in the domain name", "Search the web instead"],
        },
      };
    }
  }

  // 6. Bare domain recognition (e.g. github.com, react.dev/learn, localhost:5173)
  if (!/\s/.test(cleaned) && DOMAIN_LIKE_REGEX.test(cleaned)) {
    const isLocal = cleaned.toLowerCase().startsWith("localhost");
    const prefixed = `${isLocal ? "http" : "https"}://${cleaned}`;
    try {
      const parsed = new URL(prefixed);
      if (!parsed.hostname || parsed.hostname.includes("..")) {
        throw new Error("Invalid domain");
      }
      const finalUrl = parsed.toString();
      const isPdf = parsed.pathname.toLowerCase().endsWith(".pdf");
      return {
        kind: "external",
        url: finalUrl,
        title: parsed.hostname.replace(/^www\./, ""),
        favicon: `${parsed.origin}/favicon.ico`,
        pageType: isPdf ? "pdf" : "external",
      };
    } catch {
      // fall through to search
    }
  }

  // 7. Treat everything else as a web search query
  return {
    kind: "search",
    query: cleaned,
    url: `${SEARCH_URL_PREFIX}?q=${encodeURIComponent(cleaned)}`,
    title: `${cleaned} — Safari Search`,
    favicon: "/images/safari.png",
    pageType: "search",
  };
}
