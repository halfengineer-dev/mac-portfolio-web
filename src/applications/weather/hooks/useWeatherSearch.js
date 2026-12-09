import { useCallback, useEffect, useRef, useState } from "react";
import { useWeatherStore } from "../store/weatherStore.js";

/**
 * Debounced worldwide city search with request cancellation, loading, and error states.
 */
export function useWeatherSearch(debounceMs = 300) {
  const searchLocations = useWeatherStore((s) => s.searchLocations);
  const [query, setQueryState] = useState("");
  const [results, setResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState(null);
  const abortRef = useRef(null);

  const setQuery = useCallback((nextQuery) => {
    setQueryState(nextQuery);
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
    const trimmed = nextQuery.trim();
    if (trimmed.length < 2) {
      setResults([]);
      setIsSearching(false);
      setSearchError(null);
    } else {
      setIsSearching(true);
      setSearchError(null);
    }
  }, []);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) return undefined;

    const timer = setTimeout(async () => {
      const controller = new AbortController();
      abortRef.current = controller;
      try {
        const list = await searchLocations(trimmed, { signal: controller.signal, count: 10 });
        if (!controller.signal.aborted) {
          setResults(list);
          setIsSearching(false);
        }
      } catch (err) {
        if (err?.name === "AbortError") return;
        setResults([]);
        setSearchError(err?.message || "Failed to search cities.");
        setIsSearching(false);
      }
    }, debounceMs);

    return () => {
      clearTimeout(timer);
      if (abortRef.current) {
        abortRef.current.abort();
        abortRef.current = null;
      }
    };
  }, [query, debounceMs, searchLocations]);

  const clearSearch = useCallback(() => {
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
    setQueryState("");
    setResults([]);
    setIsSearching(false);
    setSearchError(null);
  }, []);

  return {
    query,
    setQuery,
    results,
    isSearching,
    searchError,
    clearSearch,
  };
}
