import { useState } from "react";
import {
  AlertCircle,
  ExternalLink,
  Globe,
  Loader2,
  Plus,
  RotateCw,
  Search,
  WifiOff,
} from "lucide-react";
import { useSafariStore } from "../store/safariStore.js";

export default function SafariSearchResults({ tab }) {
  const searchState = useSafariStore((s) => s.searchStateByTab[tab.id]);
  const navigate = useSafariStore((s) => s.navigate);
  const runSearchForTab = useSafariStore((s) => s.runSearchForTab);

  const [localQuery, setLocalQuery] = useState(tab.query || "");

  const query = searchState?.query || tab.query || "";
  const status = searchState?.status || (tab.isLoading ? "loading" : "idle");
  const results = searchState?.results || [];

  const handleSearch = (e) => {
    e.preventDefault();
    if (!localQuery.trim()) return;
    navigate(localQuery.trim());
  };

  return (
    <div className="flex-1 overflow-y-auto os-scroll bg-[var(--surface-primary)] px-4 sm:px-8 py-6">
      <div className="max-w-3xl mx-auto space-y-6">
        {/* Search Header */}
        <form onSubmit={handleSearch} className="flex items-center gap-2">
          <div className="flex-1 flex items-center gap-2 px-3.5 h-10 rounded-[12px] border border-[var(--os-separator)] bg-black/[0.03] dark:bg-white/[0.05] focus-within:ring-2 focus-within:ring-[#0a84ff]">
            <Search className="w-4 h-4 opacity-55 shrink-0" />
            <input
              type="text"
              value={localQuery}
              onChange={(e) => setLocalQuery(e.target.value)}
              placeholder="Search the internet..."
              aria-label="Search query"
              className="flex-1 min-w-0 bg-transparent text-[13.5px] outline-none"
            />
          </div>
          <button
            type="submit"
            className="h-10 px-4 rounded-[12px] bg-[#0a84ff] text-white text-[13px] font-semibold hover:brightness-110 shrink-0"
          >
            Search
          </button>
        </form>

        {/* Loading State */}
        {status === "loading" && (
          <div className="py-12 flex flex-col items-center justify-center gap-3 text-center">
            <Loader2 className="w-7 h-7 animate-spin text-[#0a84ff]" />
            <div className="text-[13.5px] font-medium">
              Searching for &ldquo;{query}&rdquo;...
            </div>
            <div className="text-[12px] opacity-60">
              Querying configured search provider securely
            </div>
          </div>
        )}

        {/* Offline State */}
        {status === "offline" && (
          <div className="p-6 rounded-[16px] border border-[var(--os-separator)] bg-black/[0.025] dark:bg-white/[0.04] text-center space-y-3">
            <WifiOff className="w-8 h-8 mx-auto opacity-60" />
            <h3 className="text-[15px] font-bold">You Are Offline</h3>
            <p className="text-[12.5px] opacity-75">
              Connect to the internet to search for &ldquo;{query}&rdquo;.
            </p>
            <button
              type="button"
              onClick={() => runSearchForTab(tab.id, query, 1)}
              className="px-4 py-1.5 rounded-[9px] bg-[#0a84ff] text-white text-[12px] font-medium inline-flex items-center gap-1.5"
            >
              <RotateCw className="w-3.5 h-3.5" /> Try Again
            </button>
          </div>
        )}

        {/* Unconfigured Server Search Fallback (honest, never fabricated) */}
        {status === "unconfigured" && (
          <div className="p-6 rounded-[16px] border border-[var(--os-separator)] bg-black/[0.025] dark:bg-white/[0.04] space-y-4">
            <div className="flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <h3 className="text-[14.5px] font-bold">
                  Search API Credentials Not Configured
                </h3>
                <p className="text-[12.5px] opacity-80 leading-relaxed">
                  {searchState?.message ||
                    "No search API key (Brave, Bing, or Google Programmable Search) is configured on the server."}
                </p>
                <p className="text-[12px] opacity-65">
                  Safari does not display fabricated search results. You can open your
                  query directly in {searchState?.providerLabel || "an external search engine"}:
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <a
                href={searchState?.fallbackUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2 rounded-[10px] bg-[#0a84ff] text-white text-[12.5px] font-semibold inline-flex items-center gap-1.5 hover:brightness-110"
              >
                <span>Search &ldquo;{query}&rdquo; Externally</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
              <button
                type="button"
                onClick={() => runSearchForTab(tab.id, query, 1)}
                className="px-3.5 py-2 rounded-[10px] bg-black/7 dark:bg-white/10 text-[12px] font-medium inline-flex items-center gap-1.5"
              >
                <RotateCw className="w-3.5 h-3.5" /> Retry Backend
              </button>
            </div>
          </div>
        )}

        {/* Error State */}
        {status === "error" && (
          <div className="p-6 rounded-[16px] border border-[#ff3b30]/25 bg-[#ff3b30]/8 space-y-3">
            <div className="flex items-center gap-2 text-[#ff3b30] font-semibold text-[14px]">
              <AlertCircle className="w-4 h-4" />
              <span>Search Error</span>
            </div>
            <p className="text-[12.5px] opacity-80">{searchState?.error}</p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => runSearchForTab(tab.id, query, 1)}
                className="px-3.5 py-1.5 rounded-[9px] bg-[#0a84ff] text-white text-[12px] font-medium inline-flex items-center gap-1.5"
              >
                <RotateCw className="w-3.5 h-3.5" /> Retry
              </button>
              {searchState?.fallbackUrl && (
                <a
                  href={searchState.fallbackUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3.5 py-1.5 rounded-[9px] bg-black/8 dark:bg-white/12 text-[12px] font-medium inline-flex items-center gap-1.5"
                >
                  <span>Open Externally</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          </div>
        )}

        {/* Results List */}
        {(status === "success" || status === "loading_more") && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11.5px] opacity-65 pb-2 border-b border-[var(--os-separator)]">
              <span>
                Results for <strong>{query}</strong>
                {searchState.providerLabel ? ` via ${searchState.providerLabel}` : ""}
                {searchState.cached ? " · Cached" : ""}
              </span>
              {searchState.totalEstimated ? (
                <span>~{searchState.totalEstimated.toLocaleString()} results</span>
              ) : null}
            </div>

            {results.length === 0 ? (
              <div className="py-10 text-center space-y-2">
                <div className="text-[14px] font-semibold">No results found</div>
                <p className="text-[12.5px] opacity-65">
                  Try broader keywords or check spelling for &ldquo;{query}&rdquo;.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {results.map((item, index) => (
                  <article
                    key={`${item.url}-${index}`}
                    className="group p-3.5 rounded-[13px] border border-[var(--os-separator)] bg-black/[0.015] dark:bg-white/[0.025] hover:border-[#0a84ff]/45 transition-colors space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="w-5 h-5 rounded-full bg-black/6 dark:bg-white/10 flex items-center justify-center overflow-hidden shrink-0">
                          {item.favicon ? (
                            <img
                              src={item.favicon}
                              alt=""
                              onError={(e) => {
                                e.currentTarget.style.display = "none";
                              }}
                              className="w-3.5 h-3.5 object-contain"
                            />
                          ) : (
                            <Globe className="w-3 h-3 opacity-60" />
                          )}
                        </span>
                        <div className="min-w-0">
                          <div className="text-[11.5px] font-medium truncate">
                            {item.siteName}
                          </div>
                          <div className="text-[10.5px] opacity-55 truncate">
                            {item.displayUrl}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                        <button
                          type="button"
                          title="Open in new tab"
                          onClick={() => navigate(item.url, { newTab: true })}
                          className="p-1 rounded-[6px] hover:bg-black/8 dark:hover:bg-white/12 text-[11px] flex items-center gap-1"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                        <a
                          href={item.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          title="Open in real browser"
                          className="p-1 rounded-[6px] hover:bg-black/8 dark:hover:bg-white/12"
                        >
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => navigate(item.url)}
                      className="text-left text-[15px] font-semibold text-[#0066cc] dark:text-[#4ea8ff] hover:underline leading-snug block"
                    >
                      {item.title}
                    </button>

                    {item.description && (
                      <p className="text-[12.5px] opacity-75 leading-relaxed">
                        {item.description}
                      </p>
                    )}
                  </article>
                ))}
              </div>
            )}

            {searchState.hasMore && (
              <div className="pt-2 flex justify-center">
                <button
                  type="button"
                  disabled={status === "loading_more"}
                  onClick={() =>
                    runSearchForTab(tab.id, query, (searchState.page || 1) + 1)
                  }
                  className="px-4 py-2 rounded-[10px] bg-black/7 dark:bg-white/12 hover:bg-[#0a84ff] hover:text-white text-[12.5px] font-medium inline-flex items-center gap-2 transition-colors"
                >
                  {status === "loading_more" && (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  )}
                  <span>Load More Results</span>
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
