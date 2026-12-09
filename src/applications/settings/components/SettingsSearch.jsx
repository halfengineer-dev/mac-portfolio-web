import { useEffect, useMemo, useRef, useState } from "react";
import { Search, X } from "lucide-react";
import { SETTINGS_SEARCH_ITEMS } from "../config/settingsConfig";
import { CategoryIcon } from "./SettingsPrimitives";

export default function SettingsSearch({ onSelectResult }) {
  const [query, setQuery] = useState("");
  const [focused, setFocused] = useState(false);
  const [highlightedIdx, setHighlightedIdx] = useState(0);
  const containerRef = useRef(null);
  const inputRef = useRef(null);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];

    return SETTINGS_SEARCH_ITEMS.map((item) => {
      const title = item.title.toLowerCase();
      const subtitle = item.subtitle.toLowerCase();
      const kw = item.keywords.toLowerCase();
      let score = 0;
      if (title === q) score += 100;
      else if (title.startsWith(q)) score += 60;
      else if (title.includes(q)) score += 40;
      if (subtitle.includes(q)) score += 20;
      if (kw.includes(q)) score += 12;
      return { item, score };
    })
      .filter((entry) => entry.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 10)
      .map((entry) => entry.item);
  }, [query]);

  useEffect(() => {
    const onDocClick = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setFocused(false);
      }
    };
    document.addEventListener("pointerdown", onDocClick);
    return () => document.removeEventListener("pointerdown", onDocClick);
  }, []);

  const choose = (item) => {
    onSelectResult(item.screen, item.subScreen || null);
    setQuery("");
    setFocused(false);
    inputRef.current?.blur();
  };

  const handleKeyDown = (e) => {
    if (e.key === "Escape") {
      e.stopPropagation();
      setQuery("");
      setFocused(false);
      inputRef.current?.blur();
      return;
    }
    if (!results.length) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setHighlightedIdx((i) => (i + 1) % results.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlightedIdx((i) => (i - 1 + results.length) % results.length);
    } else if (e.key === "Enter") {
      e.preventDefault();
      const target = results[highlightedIdx] || results[0];
      if (target) choose(target);
    }
  };

  const showDropdown = focused && query.trim().length > 0;

  return (
    <div ref={containerRef} className="relative">
      <div className="relative flex items-center">
        <Search
          aria-hidden="true"
          className="w-3.5 h-3.5 text-[var(--text-secondary)] absolute left-3 pointer-events-none"
        />
        <input
          ref={inputRef}
          type="text"
          value={query}
          onFocus={() => setFocused(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            setHighlightedIdx(0);
            setFocused(true);
          }}
          onKeyDown={handleKeyDown}
          placeholder="Search"
          aria-label="Search System Settings"
          className="w-full h-[30px] pl-8 pr-7 rounded-full text-[12.5px] bg-black/[0.06] dark:bg-white/[0.09] border border-[var(--os-separator)] placeholder:text-[var(--text-tertiary)] outline-none focus:ring-2 focus:ring-[var(--accent-primary)] transition-shadow"
        />
        {query && (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => {
              setQuery("");
              inputRef.current?.focus();
            }}
            className="absolute right-2 w-4 h-4 rounded-full bg-black/20 dark:bg-white/20 text-white flex items-center justify-center hover:brightness-110"
          >
            <X className="w-2.5 h-2.5" />
          </button>
        )}
      </div>

      {showDropdown && (
        <div
          role="listbox"
          aria-label="Settings search results"
          className="tahoe-glass-elevated absolute left-0 right-0 top-[calc(100%+6px)] z-50 rounded-[14px] p-1.5 max-h-[300px] overflow-y-auto os-scroll shadow-2xl"
        >
          {results.length > 0 ? (
            results.map((item, idx) => {
              const active = idx === highlightedIdx;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="option"
                  aria-selected={active}
                  onMouseEnter={() => setHighlightedIdx(idx)}
                  onClick={() => choose(item)}
                  className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-[9px] text-left transition-colors ${
                    active
                      ? "bg-[var(--accent-primary)] text-white"
                      : "hover:bg-black/[0.05] dark:hover:bg-white/[0.08]"
                  }`}
                >
                  <CategoryIcon id={item.subScreen || item.screen} size="sm" />
                  <div className="min-w-0 flex-1">
                    <div className="text-[12.5px] font-medium truncate">{item.title}</div>
                    <div
                      className={`text-[10.5px] truncate ${
                        active ? "text-white/80" : "text-[var(--text-secondary)]"
                      }`}
                    >
                      {item.subtitle}
                    </div>
                  </div>
                </button>
              );
            })
          ) : (
            <div className="px-3 py-4 text-center text-[12px] text-[var(--text-secondary)]">
              No settings match &ldquo;{query}&rdquo;
            </div>
          )}
        </div>
      )}
    </div>
  );
}
