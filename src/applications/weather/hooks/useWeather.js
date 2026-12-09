import { useEffect } from "react";
import { useWeatherStore } from "../store/weatherStore.js";

const AUTO_REFRESH_INTERVAL_MS = 10 * 60 * 1000;

/**
 * Manages active weather fetching, periodic refresh, visibility wakeup refresh,
 * and online/offline detection for the Weather application.
 */
export function useWeather({ autoRefresh = true } = {}) {
  const selectedLocationId = useWeatherStore((s) => s.selectedLocationId);
  const currentLocation = useWeatherStore((s) => s.currentLocation);
  const savedLocations = useWeatherStore((s) => s.savedLocations);
  const previewLocation = useWeatherStore((s) => s.previewLocation);
  const weatherByLocationId = useWeatherStore((s) => s.weatherByLocationId);
  const loadingByLocationId = useWeatherStore((s) => s.loadingByLocationId);
  const errorsByLocationId = useWeatherStore((s) => s.errorsByLocationId);
  const units = useWeatherStore((s) => s.units);
  const isOnline = useWeatherStore((s) => s.isOnline);
  const setOnlineStatus = useWeatherStore((s) => s.setOnlineStatus);
  const ensureWeatherForLocation = useWeatherStore((s) => s.ensureWeatherForLocation);
  const refreshAllVisibleLocations = useWeatherStore((s) => s.refreshAllVisibleLocations);
  const getActiveLocation = useWeatherStore((s) => s.getActiveLocation);

  const activeLocation = getActiveLocation();
  const activeWeather = weatherByLocationId[activeLocation.id] || null;
  const isLoading = Boolean(loadingByLocationId[activeLocation.id]);
  const error = errorsByLocationId[activeLocation.id] || null;

  // Fetch active location + sidebar locations when mounted or selection changes
  useEffect(() => {
    ensureWeatherForLocation(activeLocation);
    if (currentLocation) ensureWeatherForLocation(currentLocation);
    savedLocations.forEach((loc) => ensureWeatherForLocation(loc));
    if (previewLocation) ensureWeatherForLocation(previewLocation);
  }, [
    activeLocation,
    currentLocation,
    savedLocations,
    previewLocation,
    ensureWeatherForLocation,
  ]);

  // Listen to browser online/offline & visibility changes
  useEffect(() => {
    if (typeof window === "undefined") return undefined;

    const handleOnline = () => {
      setOnlineStatus(true);
      refreshAllVisibleLocations({ force: false });
    };
    const handleOffline = () => setOnlineStatus(false);
    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        const active = useWeatherStore.getState().getActiveLocation();
        if (useWeatherStore.getState().isWeatherStale(active.id)) {
          useWeatherStore.getState().ensureWeatherForLocation(active, { force: true });
        }
      }
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [setOnlineStatus, refreshAllVisibleLocations]);

  // Periodic background refresh while Weather app is open
  useEffect(() => {
    if (!autoRefresh || typeof window === "undefined") return undefined;
    const id = window.setInterval(() => {
      refreshAllVisibleLocations({ force: true });
    }, AUTO_REFRESH_INTERVAL_MS);
    return () => window.clearInterval(id);
  }, [autoRefresh, refreshAllVisibleLocations]);

  return {
    activeLocation,
    selectedLocationId,
    activeWeather,
    isLoading,
    error,
    isOnline,
    units,
    refreshActive: () => ensureWeatherForLocation(activeLocation, { force: true }),
    refreshAll: () => refreshAllVisibleLocations({ force: true }),
  };
}
