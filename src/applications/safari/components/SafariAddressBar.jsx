import { useEffect, useMemo, useRef, useState } from "react";
import {
  Bookmark,
  Check,
  Globe,
  History,
  Lock,
  RotateCw,
  Search,
  Shield,
  ShieldAlert,
  Sparkles,
  X,
} from "lucide-react";
import { useOutsideClick } from "../../../hooks/useOutsideClick.js";
import { START_PAGE_URL } from "../config/safariConfig.js";
import { buildAddressSuggestions } from "../engine/SearchManager.js";
import { formatDisplayUrl, getSecurityInfo } from "../engine/URLResolver.js";
import { useSafariStore } from "../store/safariStore.js";

export default function SafariAddressBar({ compact = false, isPrivate = false }) {
  const tabs = useSafariStore((s) => s.tabs);
  const activeTabId = useSafariStore((s) => s.activeTabId);
  const history = useSafariStore((s) => s.history);
  const bookmarks = useSafariStore((s) => s.bookmarks);
  const settings = useSafariStore((s) => s.settings);
  const addressFocusNonce = useSafariStore((s) => s.addressFocusNonce);
  const getFrequentlyVisited = useSafariStore((s) => s.getFrequentlyVisited);

  const navigate = useSafariStore((s) => s.navigate);
  const reloadTab = useSafariStore((s) => s.reloadTab);
  const stopLoading = useSafariStore((s) => s.stopLoading);
  const toggleCurrentBookmark = useSafariStore((s) => s.toggleCurrentBookmark);

  const activeTab = tabs.find((t) => t.id === activeTabId) || tabs[0];
  const currentUrl = activeTab?.url || START_PAGE_URL;
  const isStartPage = currentUrl === START_PAGE_URL;
  const isBookmarked = bookmarks.some((b) => b.url === currentUrl);

  const [focused, setFocused] = useState(false);
  const [draft, setDraft] = useState("");
  const [highlightIdx, setHighlightIdx] = useState(0);
  const [securityPopoverOpen, setSecurityPopoverOpen] = useState(false);
  const [bookmarkFeedback, setBookmarkFeedback] = useState(false);

  const containerRef = useRef(null);
  const inputRef = useRef(null);
  const popoverRef = useRef(null);

  useOutsideClick(
    containerRef,
    () => {
      setFocused(false);
    },
    focused
  );
  useOutsideClick(
    popoverRef,
    () => setSecurityPopoverOpen(false),
    securityPopoverOpen
  );

  // Respond to Cmd+L focus trigger by focusing input (which fires handleFocus)
  useEffect(() => {
    if (addressFocusNonce === 0) return undefined;
    const timer = setTimeout(() => {
      inputRef.current?.focus();
      inputRef.current?.select();
    }, 10);
    return () => clearTimeout(timer);
  }, [addressFocusNonce]);

  const displayValue = useMemo(() => {
    if (focused) return draft;
    if (isStartPage) return "";
    return formatDisplayUrl(currentUrl, settings.showFullAddress);
  }, [focused, draft, isStartPage, currentUrl, settings.showFullAddress]);

  const frequentlyVisited = useMemo(
    () => getFrequentlyVisited(),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [history]
  );

  const suggestions = useMemo(() => {
    if (!focused) return [];
    return buildAddressSuggestions({
      input: draft,
      history: isPrivate ? [] : history,
      bookmarks,
      frequentlyVisited: isPrivate ? [] : frequentlyVisited,
    });
  }, [focused, draft, isPrivate, history, bookmarks, frequentlyVisited]);

  const security = useMemo(() => getSecurityInfo(currentUrl), [currentUrl]);

  const handleFocus = () => {
    setDraft(isStartPage ? "" : currentUrl);
    setFocused(true);
    setHighlightIdx(0);
    setTimeout(() => inputRef.current?.select(), 0);
  };

  const handleSubmitInput = (valueToGo) => {
    const val = (valueToGo ?? draft).trim();
    setFocused(false);
    inputRef.current?.blur();
    if (!val) {
      navigate(START_PAGE_URL);
      return;
    }
    navigate(val);
  };

  const handleKeyDown = (e) => {
    if (e.key === "ArrowDown") {
      if (suggestions.length > 0) {
        e.preventDefault();
        setHighlightIdx((i) => (i + 1) % suggestions.length);
      }
      return;
    }
    if (e.key === "ArrowUp") {
      if (suggestions.length > 0) {
        e.preventDefault();
        setHighlightIdx((i) => (i - 1 + suggestions.length) % suggestions.length);
      }
      return;
    }
    if (e.key === "Escape") {
      e.preventDefault();
      setFocused(false);
      inputRef.current?.blur();
      return;
    }
    if (e.key === "Enter") {
      e.preventDefault();
      if (suggestions.length > 0 && suggestions[highlightIdx] && draft.trim() === "") {
        handleSubmitInput(suggestions[highlightIdx].url);
      } else if (
        suggestions.length > 0 &&
        highlightIdx > 0 &&
        suggestions[highlightIdx]
      ) {
        handleSubmitInput(
          suggestions[highlightIdx].query || suggestions[highlightIdx].url
        );
      } else {
        handleSubmitInput(draft);
      }
    }
  };

  const handleToggleBookmark = () => {
    if (isStartPage) return;
    const added = toggleCurrentBookmark();
    if (added) {
      setBookmarkFeedback(true);
      setTimeout(() => setBookmarkFeedback(false), 1200);
    }
  };

  const SecurityIcon =
    security.level === "insecure"
      ? ShieldAlert
      : isPrivate
      ? Shield
      : security.isSecure
      ? Lock
      : Globe;

  return (
    <div ref={containerRef} className="relative flex-1 min-w-0 max-w-2xl mx-auto">
      <div
        className={`relative flex items-center gap-1.5 rounded-[11px] px-2.5 transition-all duration-150 ${
          compact ? "h-8" : "h-[34px]"
        } ${
          focused
            ? "ring-2 ring-[#0a84ff]/70 bg-white/90 dark:bg-[#1e2130]/95 shadow-sm"
            : isPrivate
            ? "bg-white/10 hover:bg-white/14 border border-white/15 text-white"
            : "bg-black/[0.06] hover:bg-black/[0.09] dark:bg-white/[0.1] dark:hover:bg-white/[0.14] border border-black/[0.06] dark:border-white/[0.1]"
        }`}
      >
        {/* Security / Page Info Button */}
        <button
          type="button"
          onClick={() => setSecurityPopoverOpen((v) => !v)}
          aria-label="Website connection and security information"
          title={security.label}
          className={`p-1 rounded-[6px] shrink-0 transition-colors ${
            security.level === "insecure"
              ? "text-amber-500 hover:bg-amber-500/15"
              : security.level === "portfolio"
              ? "text-[#0a84ff] hover:bg-[#0a84ff]/15"
              : isPrivate
              ? "text-purple-300 hover:bg-white/10"
              : "text-emerald-600 dark:text-emerald-400 hover:bg-black/8 dark:hover:bg-white/10"
          }`}
        >
          <SecurityIcon className="w-3.5 h-3.5" />
        </button>

        {/* Address / Search Input */}
        <input
          ref={inputRef}
          type="text"
          value={displayValue}
          onFocus={handleFocus}
          onChange={(e) => {
            setDraft(e.target.value);
            setHighlightIdx(0);
          }}
          onKeyDown={handleKeyDown}
          aria-label="Search or enter website name"
          placeholder={
            isPrivate
              ? "Private Search or enter website"
              : "Search or enter website name (e.g. github.com, resume, jikeleza)"
          }
          spellCheck={false}
          autoCapitalize="none"
          autoCorrect="off"
          className={`flex-1 min-w-0 bg-transparent text-[12.5px] outline-none placeholder:opacity-55 ${
            focused
              ? "text-left text-[#111319] dark:text-white"
              : "text-center font-medium"
          }`}
        />

        {/* Clear Button when typing */}
        {focused && draft && (
          <button
            type="button"
            aria-label="Clear address bar"
            onMouseDown={(e) => {
              e.preventDefault();
              setDraft("");
              inputRef.current?.focus();
            }}
            className="p-0.5 rounded-full bg-black/15 dark:bg-white/20 hover:bg-black/25 text-white shrink-0"
          >
            <X className="w-3 h-3" />
          </button>
        )}

        {/* Bookmark Button */}
        {!isStartPage && !focused && (
          <button
            type="button"
            onClick={handleToggleBookmark}
            aria-label={isBookmarked ? "Remove bookmark" : "Bookmark this page"}
            title={isBookmarked ? "Bookmarked (⌘D)" : "Add Bookmark (⌘D)"}
            className={`p-1 rounded-[6px] shrink-0 transition-transform ${
              bookmarkFeedback ? "scale-110" : ""
            } ${
              isBookmarked
                ? "text-[#0a84ff]"
                : "opacity-55 hover:opacity-100 hover:bg-black/8 dark:hover:bg-white/10"
            }`}
          >
            {bookmarkFeedback ? (
              <Check className="w-3.5 h-3.5 text-emerald-500" />
            ) : (
              <Bookmark className={`w-3.5 h-3.5 ${isBookmarked ? "fill-current" : ""}`} />
            )}
          </button>
        )}

        {/* Reload / Stop Button */}
        {!focused && !isStartPage && (
          <button
            type="button"
            onClick={() =>
              activeTab?.isLoading ? stopLoading(activeTab.id) : reloadTab(activeTab?.id)
            }
            aria-label={activeTab?.isLoading ? "Stop loading" : "Reload page"}
            title={activeTab?.isLoading ? "Stop Loading" : "Reload Page (⌘R)"}
            className="p-1 rounded-[6px] opacity-65 hover:opacity-100 hover:bg-black/8 dark:hover:bg-white/10 shrink-0"
          >
            {activeTab?.isLoading ? (
              <X className="w-3.5 h-3.5" />
            ) : (
              <RotateCw className="w-3.5 h-3.5" />
            )}
          </button>
        )}

        {/* Loading Progress Bar inside Address Pill */}
        {activeTab?.isLoading && (
          <div
            aria-hidden="true"
            className="absolute bottom-0 left-2 right-2 h-[2px] rounded-full overflow-hidden bg-black/10 dark:bg-white/10"
          >
            <div
              className="h-full bg-[#0a84ff] transition-all duration-300"
              style={{ width: `${Math.max(15, activeTab.loadProgress || 35)}%` }}
            />
          </div>
        )}
      </div>

      {/* Security & Page Details Popover */}
      {securityPopoverOpen && (
        <div
          ref={popoverRef}
          className="tahoe-glass-elevated absolute left-0 top-10 z-50 w-72 rounded-[14px] p-3.5 text-[12px] space-y-2 shadow-xl"
        >
          <div className="flex items-center gap-2">
            <SecurityIcon
              className={`w-4 h-4 shrink-0 ${
                security.isSecure ? "text-emerald-500" : "text-amber-500"
              }`}
            />
            <span className="font-semibold">{security.label}</span>
          </div>
          <p className="text-[11.5px] opacity-75 leading-relaxed">{security.detail}</p>
          {isPrivate && (
            <div className="p-2 rounded-[9px] bg-purple-500/15 border border-purple-400/25 text-[11px] leading-snug">
              <strong>Simulated Private Mode:</strong> Browsing history and tabs in this
              session are kept in memory only and cleared when closed.
            </div>
          )}
          {!isStartPage && (
            <div className="pt-1 border-t border-[var(--os-separator)] text-[11px] opacity-70 break-all">
              URL: {currentUrl}
            </div>
          )}
        </div>
      )}

      {/* Intelligent Autocomplete Suggestions Dropdown */}
      {focused && suggestions.length > 0 && (
        <div
          role="listbox"
          aria-label="Safari suggestions"
          className="tahoe-glass-elevated absolute inset-x-0 top-10 z-50 rounded-[14px] p-1.5 shadow-2xl max-h-80 overflow-y-auto os-scroll"
        >
          {suggestions.map((item, idx) => {
            const active = idx === highlightIdx;
            return (
              <button
                key={item.id}
                type="button"
                role="option"
                aria-selected={active}
                onMouseDown={(e) => {
                  e.preventDefault();
                  handleSubmitInput(item.query || item.url);
                }}
                onMouseEnter={() => setHighlightIdx(idx)}
                className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-[9px] text-left transition-colors ${
                  active
                    ? "bg-[#0a84ff] text-white"
                    : "hover:bg-black/6 dark:hover:bg-white/10"
                }`}
              >
                <span className="w-5 h-5 rounded-[6px] bg-black/6 dark:bg-white/10 flex items-center justify-center shrink-0 overflow-hidden">
                  {item.kind === "search" ? (
                    <Search className="w-3.5 h-3.5" />
                  ) : item.kind === "bookmark" ? (
                    <Bookmark className="w-3.5 h-3.5" />
                  ) : item.kind === "history" ? (
                    <History className="w-3.5 h-3.5" />
                  ) : item.kind === "portfolio" ? (
                    <Sparkles className="w-3.5 h-3.5" />
                  ) : (
                    <Globe className="w-3.5 h-3.5" />
                  )}
                </span>
                <div className="flex-1 min-w-0">
                  <div className="text-[12.5px] font-medium truncate">{item.title}</div>
                  <div
                    className={`text-[10.5px] truncate ${
                      active ? "text-white/80" : "opacity-55"
                    }`}
                  >
                    {item.subtitle}
                  </div>
                </div>
                <span
                  className={`text-[10px] px-1.5 py-0.5 rounded capitalize shrink-0 ${
                    active ? "bg-white/20 text-white" : "bg-black/6 dark:bg-white/10 opacity-65"
                  }`}
                >
                  {item.kind}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
