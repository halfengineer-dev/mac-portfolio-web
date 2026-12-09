import { useEffect } from "react";
import { useWeatherStore } from "../store/weatherStore.js";

/**
 * Manages geolocation detection on first launch plus saved/current location operations.
 */
export function useWeatherLocations({ autoDetectOnFirstLaunch = true } = {}) {
  const currentLocation = useWeatherStore((s) => s.currentLocation);
  const savedLocations = useWeatherStore((s) => s.savedLocations);
  const previewLocation = useWeatherStore((s) => s.previewLocation);
  const selectedLocationId = useWeatherStore((s) => s.selectedLocationId);
  const hasPromptedGeolocation = useWeatherStore((s) => s.hasPromptedGeolocation);
  const geolocationStatus = useWeatherStore((s) => s.geolocationStatus);
  const geolocationError = useWeatherStore((s) => s.geolocationError);
  const weatherByLocationId = useWeatherStore((s) => s.weatherByLocationId);

  const selectLocation = useWeatherStore((s) => s.selectLocation);
  const openSearchResult = useWeatherStore((s) => s.openSearchResult);
  const addSavedLocation = useWeatherStore((s) => s.addSavedLocation);
  const removeSavedLocation = useWeatherStore((s) => s.removeSavedLocation);
  const detectCurrentLocation = useWeatherStore((s) => s.detectCurrentLocation);

  useEffect(() => {
    if (autoDetectOnFirstLaunch && !hasPromptedGeolocation) {
      detectCurrentLocation({ force: false });
    }
  }, [autoDetectOnFirstLaunch, hasPromptedGeolocation, detectCurrentLocation]);

  return {
    currentLocation,
    savedLocations,
    previewLocation,
    selectedLocationId,
    geolocationStatus,
    geolocationError,
    weatherByLocationId,
    selectLocation,
    openSearchResult,
    addSavedLocation,
    removeSavedLocation,
    retryGeolocation: () => detectCurrentLocation({ force: true }),
  };
}
