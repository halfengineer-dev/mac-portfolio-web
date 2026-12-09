import { useEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { ArrowUpRight, Clock, Search, Sparkles, X } from "lucide-react";
import { useDesktopStore } from "../../../store/desktopStore";
import { useFocusTrap } from "../../../hooks/useFocusTrap";
import {
  animateSpotlightResults,
  createSpotlightTimeline,
} from "../../../animations/spotlightAnimations";
import { buildSpotlightIndex } from "./spotlightIndex";

const SUGGESTED_QUERIES = ["Jikeleza", "React Native", "Experience", "Resume", "Blockchain"];

export default function Spotlight() {
  const store = useDesktopStore();
  const isOpen = store.isSpotlightOpen;
  const closeSpotlight = store.closeSpotlight;
  const recentSearches = store.recentSearches;
  const addRecentSearch = store.addRecentSearch;

  const [shouldRender, setShouldRender] = useState(isOpen);
  const [prevOpen, setPrevOpen] = useState(isOpen);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);

  if (isOpen !== prevOpen) {
    setPrevOpen(isOpen);
    if (isOpen) {
      setShouldRender(true);
      setActiveIndex(0);
    }
  }

  const backdropRef = useRef(null);
  const modalRef = useRef(null);
  const inputRef = useRef(null);
  const resultsRef = useRef(null);
  const tlRef = useRef(null);

  useFocusTrap(modalRef, isOpen);

  useEffect(() => {
    if (!shouldRender) {
      tlRef.current = null;
      return undefined;
    }

    const ctx = gsap.context(() => {
      if (!tlRef.current) {
        tlRef.current = createSpotlightTimeline({
          backdrop: backdropRef.current,
          modal: modalRef.current,
        });
      }

      if (isOpen) {
        tlRef.current.eventCallback("onReverseComplete", null);
        tlRef.current.play(0);
        window.setTimeout(() => inputRef.current?.focus(), 30);
      } else {
        tlRef.current.eventCallback("onReverseComplete", () => {
          tlRef.current = null;
          setShouldRender(false);
          setQuery("");
        });
        tlRef.current.reverse();
      }
    });

    return () => {
      if (!isOpen) ctx.revert();
    };
  }, [isOpen, shouldRender]);

  const indexItems = useMemo(() => buildSpotlightIndex(store), [store]);

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      // Top curated hits when query is empty
      return indexItems.filter((item) =>
        [
          "project-5",
          "section-about",
          "section-resume",
          "exp-1",
          "skill-Mobile-React Native",
          "section-contact",
        ].includes(item.id)
      );
    }

    return indexItems
      .map((item) => {
        const titleLower = item.title.toLowerCase();
        const subLower = item.subtitle.toLowerCase();
        const kwLower = item.keywords.toLowerCase();
        let score = 0;
        if (titleLower === q) score += 100;
        else if (titleLower.startsWith(q)) score += 60;
        else if (titleLower.includes(q)) score += 40;
        if (subLower.includes(q)) score += 20;
        if (kwLower.includes(q)) score += 10;
        return { item, score };
      })
      .filter((entry) => entry.score > 0)
      .sort((a, b) => b.score - a.score)
      .map((entry) => entry.item)
      .slice(0, 14);
  }, [indexItems, query]);

  const groupedResults = useMemo(() => {
    const groups = [];
    const byCat = new Map();
    filteredItems.forEach((item) => {
      if (!byCat.has(item.category)) {
        const arr = [];
        byCat.set(item.category, arr);
        groups.push({ category: item.category, items: arr });
      }
      byCat.get(item.category).push(item);
    });
    return groups;
  }, [filteredItems]);

  useEffect(() => {
    if (shouldRender && resultsRef.current) {
      const nodes = resultsRef.current.querySelectorAll("[data-sp-item]");
      animateSpotlightResults(nodes);
    }
  }, [query, shouldRender]);

  const executeItem = (item) => {
    if (!item) return;
    if (query.trim()) addRecentSearch(query);
    else addRecentSearch(item.title);
    closeSpotlight();
    item.action();
  };

  const handleKeyDown = (e) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (filteredItems.length === 0) return;
      setActiveIndex((prev) => (prev + 1) % filteredItems.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (filteredItems.length === 0) return;
      setActiveIndex((prev) => (prev - 1 + filteredItems.length) % filteredItems.length);
    } else if (e.key === "Enter") {
      e.preventDefault();
      executeItem(filteredItems[activeIndex]);
    }
  };

  if (!shouldRender) return null;

  const highlighted = filteredItems[activeIndex] || filteredItems[0] || null;

  return (
    <div
      className={`fixed inset-0 z-[9500] flex items-start justify-center pt-[10vh] sm:pt-[14vh] px-3 ${
        isOpen ? "pointer-events-auto" : "pointer-events-none"
      }`}
    >
      {/* Backdrop */}
      <div
        ref={backdropRef}
        onClick={closeSpotlight}
        className="absolute inset-0 bg-black/28 dark:bg-black/50 backdrop-blur-[3px]"
      />

      {/* Tahoe Elevated Liquid Glass Spotlight Search Panel */}
      <div
        ref={modalRef}
        role="dialog"
        aria-modal="true"
        aria-label="Spotlight Search"
        onKeyDown={handleKeyDown}
        className="os-surface tahoe-glass-elevated relative w-full max-w-[680px] rounded-[24px] overflow-hidden"
      >
        {/* Search Input Row */}
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-[var(--os-separator)]">
          <Search className="w-5 h-5 opacity-60 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(0);
            }}
            placeholder="Spotlight Search — Jikeleza, React Native, Experience, Resume..."
            aria-label="Search portfolio"
            className="w-full bg-transparent text-[17px] sm:text-[18px] font-normal outline-none placeholder:opacity-45"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setActiveIndex(0);
                inputRef.current?.focus();
              }}
              aria-label="Clear search"
              className="w-6 h-6 rounded-full bg-black/10 dark:bg-white/15 flex items-center justify-center shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
          <kbd className="hidden sm:inline-block text-[10.5px] font-medium px-1.5 py-0.5 rounded bg-black/8 dark:bg-white/12 opacity-60 shrink-0">
            ESC
          </kbd>
        </div>

        {/* Suggestions & Recent Searches Strip */}
        {!query.trim() && (
          <div className="px-4 py-2 border-b border-[var(--os-separator)] flex flex-wrap items-center gap-1.5 text-[11px]">
            <span className="opacity-55 flex items-center gap-1 mr-1">
              <Sparkles className="w-3 h-3" /> Try:
            </span>
            {SUGGESTED_QUERIES.map((term) => (
              <button
                key={term}
                type="button"
                onClick={() => {
                  setQuery(term);
                  setActiveIndex(0);
                  inputRef.current?.focus();
                }}
                className="px-2 py-0.5 rounded-full bg-black/7 dark:bg-white/10 hover:bg-[#007aff] hover:text-white transition-colors font-medium"
              >
                {term}
              </button>
            ))}

            {recentSearches.length > 0 && (
              <span className="ml-auto hidden sm:flex items-center gap-1 opacity-55">
                <Clock className="w-3 h-3" />
                Recent: {recentSearches[0]}
              </span>
            )}
          </div>
        )}

        {/* Categorized Results + Preview Split */}
        <div className="grid grid-cols-1 md:grid-cols-12 max-h-[56vh] min-h-[260px]">
          {/* Left: Categorized Results */}
          <div
            ref={resultsRef}
            className="md:col-span-7 os-scroll overflow-y-auto p-2 border-b md:border-b-0 md:border-r border-[var(--os-separator)]"
          >
            {filteredItems.length === 0 ? (
              <div className="py-12 text-center opacity-60 text-[13px]">
                No results for “{query}”
              </div>
            ) : (
              groupedResults.map((group) => (
                <div key={group.category} className="mb-2 last:mb-0">
                  <div className="px-2.5 py-1 text-[10.5px] font-semibold uppercase tracking-wider opacity-50">
                    {group.category}
                  </div>
                  <div className="space-y-0.5">
                    {group.items.map((item) => {
                      const flatIdx = filteredItems.indexOf(item);
                      const isActive = flatIdx === activeIndex;

                      return (
                        <button
                          key={item.id}
                          data-sp-item
                          type="button"
                          onMouseEnter={() => setActiveIndex(flatIdx)}
                          onClick={() => executeItem(item)}
                          className={`w-full flex items-center justify-between gap-2.5 px-3 py-2 rounded-[11px] text-left transition-colors ${
                            isActive
                              ? "bg-[var(--accent-primary)] text-white shadow-sm"
                              : "hover:bg-black/6 dark:hover:bg-white/10"
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <img
                              src={item.icon}
                              alt=""
                              className="w-6 h-6 object-contain shrink-0 rounded"
                            />
                            <div className="min-w-0">
                              <div className="text-[13px] font-medium truncate">
                                {item.title}
                              </div>
                              <div
                                className={`text-[11px] truncate ${
                                  isActive ? "text-white/80" : "opacity-60"
                                }`}
                              >
                                {item.subtitle}
                              </div>
                            </div>
                          </div>

                          <span
                            className={`text-[10.5px] shrink-0 ${
                              isActive ? "text-white/90" : "opacity-50"
                            }`}
                          >
                            {item.meta}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Right: Live Preview Pane */}
          <div className="hidden md:flex md:col-span-5 flex-col justify-between p-4 bg-black/[0.025] dark:bg-white/[0.025]">
            {highlighted ? (
              <div>
                <div className="flex items-center gap-3 mb-3">
                  <img
                    src={highlighted.icon}
                    alt=""
                    className="w-11 h-11 object-contain rounded-lg"
                  />
                  <div className="min-w-0">
                    <span className="text-[10px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded bg-[#007aff]/15 text-[#007aff]">
                      {highlighted.preview?.badge || highlighted.category}
                    </span>
                    <h4 className="text-[14px] font-bold mt-1 leading-snug">
                      {highlighted.preview?.heading || highlighted.title}
                    </h4>
                  </div>
                </div>

                <p className="text-[12px] opacity-75 leading-relaxed mb-3">
                  {highlighted.preview?.description}
                </p>

                {highlighted.preview?.tags?.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {highlighted.preview.tags.map((tag) => (
                      <span
                        key={tag}
                        className="text-[10.5px] px-2 py-0.5 rounded-md bg-black/7 dark:bg-white/10"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="text-[12px] opacity-50">Select an item to preview</div>
            )}

            {highlighted && (
              <button
                type="button"
                onClick={() => executeItem(highlighted)}
                className="mt-4 w-full py-1.5 px-3 rounded-[9px] bg-[#007aff] text-white text-[12px] font-semibold flex items-center justify-center gap-1 hover:opacity-95"
              >
                <span>Open in Portfolio</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
