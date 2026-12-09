import { useRef, useState } from "react";
import { Loader2, MapPin, Plus, Search, X } from "lucide-react";
import { useOutsideClick } from "../../../hooks/useOutsideClick.js";
import { useWeatherSearch } from "../hooks/useWeatherSearch.js";
import { useWeatherStore } from "../store/weatherStore.js";

export default function WeatherSearch({ onSelectCity, inputRef: externalRef }) {
  const { query, setQuery, results, isSearching, searchError, clearSearch } = useWeatherSearch(300);
  const openSearchResult = useWeatherStore((s) => s.openSearchResult);
  const addSavedLocation = useWeatherStore((s) => s.addSavedLocation);
  const savedLocations = useWeatherStore((s) => s.savedLocations);
  const currentLocation = useWeatherStore((s) => s.currentLocation);

  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const wrapperRef = useRef(null);
  const localInputRef = useRef(null);
  const inputRef = externalRef || localInputRef;

  useOutsideClick(wrapperRef, () => setIsOpen(false), isOpen);

  const safeActiveIndex = activeIndex >= 0 && activeIndex < results.length ? activeIndex : -1;

  const handleSelect = (loc, { save = false } = {}) => {
    openSearchResult(loc, { addToSaved: save });
    clearSearch();
    setIsOpen(false);
    onSelectCity?.(loc);
  };

  const handleKeyDown = (e) => {
    if (e.key === "Escape") {
      setIsOpen(false);
      clearSearch();
      inputRef.current?.blur();
      return;
    }
    if (!isOpen || results.length === 0) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((i) => (i + 1) % results.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((i) => (i <= 0 ? results.length - 1 : i - 1));
    } else if (e.key === "Enter" && safeActiveIndex >= 0 && results[safeActiveIndex]) {
      e.preventDefault();
      handleSelect(results[safeActiveIndex]);
    }
  };

  const showDropdown = isOpen && query.trim().length >= 2;

  return (
    <div ref={wrapperRef} className="relative z-30">
      <div className="relative flex items-center">
        <Search className="w-3.5 h-3.5 text-white/50 absolute left-3 pointer-events-none" />
        <input
          ref={inputRef}
          type="text"
          value={query}
          onFocus={() => setIsOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            setActiveIndex(-1);
            setIsOpen(true);
          }}
          onKeyDown={handleKeyDown}
          placeholder="Search"
          aria-label="Search cities worldwide"
          className="w-full h-8 pl-8 pr-7 rounded-[10px] bg-white/[0.11] hover:bg-white/[0.15] focus:bg-white/[0.17] border border-white/15 focus:border-white/35 text-[12.5px] text-white placeholder:text-white/45 outline-none transition-colors"
        />
        {query && (
          <button
            type="button"
            onClick={() => {
              clearSearch();
              inputRef.current?.focus();
            }}
            aria-label="Clear search"
            className="absolute right-2 p-0.5 rounded-full text-white/55 hover:text-white hover:bg-white/15"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {showDropdown && (
        <div
          role="listbox"
          aria-label="City search results"
          className="absolute left-0 right-0 mt-1.5 rounded-[14px] bg-[#141d34]/96 backdrop-blur-2xl border border-white/20 shadow-[0_20px_48px_rgba(0,0,0,0.55)] overflow-hidden max-h-[290px] overflow-y-auto os-scroll"
        >
          {isSearching && (
            <div className="px-3.5 py-3 flex items-center gap-2 text-[12px] text-white/75">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-sky-400" />
              <span>Searching cities...</span>
            </div>
          )}

          {!isSearching && searchError && (
            <div className="px-3.5 py-3 text-[12px] text-rose-300 space-y-1.5">
              <div>{searchError}</div>
              <button
                type="button"
                onClick={() => setQuery(`${query} `)}
                className="text-[11px] font-semibold text-sky-300 hover:underline"
              >
                Retry search
              </button>
            </div>
          )}

          {!isSearching && !searchError && results.length === 0 && (
            <div className="px-3.5 py-3 text-[12px] text-white/60">
              No cities found for &ldquo;{query.trim()}&rdquo;.
            </div>
          )}

          {!isSearching &&
            !searchError &&
            results.map((city, idx) => {
              const isSaved =
                currentLocation?.id === city.id || savedLocations.some((l) => l.id === city.id);
              const isHighlighted = idx === safeActiveIndex;
              const subtitle = [city.region, city.country].filter(Boolean).join(", ");

              return (
                <div
                  key={city.id}
                  role="option"
                  aria-selected={isHighlighted}
                  className={`flex items-center justify-between gap-2 px-3 py-2 text-left transition-colors border-b border-white/[0.06] last:border-b-0 ${
                    isHighlighted ? "bg-white/18" : "hover:bg-white/12"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => handleSelect(city, { save: false })}
                    className="flex-1 min-w-0 text-left flex items-start gap-2"
                  >
                    <MapPin className="w-3.5 h-3.5 text-sky-300 mt-0.5 shrink-0" />
                    <div className="min-w-0">
                      <div className="text-[12.5px] font-medium text-white truncate">
                        {city.name}
                      </div>
                      <div className="text-[11px] text-white/60 truncate">
                        {subtitle || `${city.latitude.toFixed(2)}°, ${city.longitude.toFixed(2)}°`}
                      </div>
                    </div>
                  </button>

                  {isSaved ? (
                    <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-white/12 text-white/75 shrink-0">
                      Saved
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        addSavedLocation(city);
                        handleSelect(city, { save: true });
                      }}
                      title={`Add ${city.name} to saved locations`}
                      aria-label={`Add ${city.name} to saved locations`}
                      className="p-1 rounded-full bg-sky-500/25 hover:bg-sky-500/45 text-sky-200 shrink-0 transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              );
            })}
        </div>
      )}
    </div>
  );
}
