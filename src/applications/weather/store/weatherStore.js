import { create } from "zustand";
import { shouldDeliverNotification, useDesktopStore } from "../../../store/desktopStore.js";
import { reverseGeocodeCoordinates, searchCities } from "../services/geocodingService.js";
import { fetchHistoricalAverages } from "../services/openMeteoProvider.js";
import { fetchWeatherForLocation } from "../services/weatherProvider.js";
import {
  DEFAULT_WEATHER_UNITS,
  FALLBACK_LOCATION,
  isValidCoordinate,
} from "../types/weather.types.js";

const WEATHER_STORAGE_KEY = "sd_os_weather_v1";
const WEATHER_STALE_MS = 10 * 60 * 1000; // 10 minutes
const WIDGET_STALE_MS = 15 * 60 * 1000; // 15 minutes

const inFlightRequests = new Map();
const activeAbortControllers = new Map();
const notifiedAlertIds = new Set();

function safeReadWeatherStorage() {
  if (typeof window === "undefined" || !window.localStorage) return null;
  try {
    const raw = window.localStorage.getItem(WEATHER_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : null;
  } catch {
    return null;
  }
}

function safeWriteWeatherStorage(state) {
  if (typeof window === "undefined" || !window.localStorage) return;
  try {
    // Keep cached weather payloads compact (up to 12 most recent locations)
    const entries = Object.entries(state.weatherByLocationId || {}).slice(-12);
    const payload = {
      currentLocation: state.currentLocation,
      savedLocations: state.savedLocations,
      selectedLocationId: state.selectedLocationId,
      previewLocation: state.previewLocation,
      units: state.units,
      sidebarOpen: state.sidebarOpen,
      hasPromptedGeolocation: state.hasPromptedGeolocation,
      geolocationStatus: state.geolocationStatus,
      weatherByLocationId: Object.fromEntries(entries),
    };
    window.localStorage.setItem(WEATHER_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore quota or private mode storage errors
  }
}

function getInitialTemperatureUnit() {
  try {
    return useDesktopStore.getState().temperatureUnit === "F" ? "F" : "C";
  } catch {
    return "C";
  }
}

const persisted = safeReadWeatherStorage();
const initialUnits = {
  ...DEFAULT_WEATHER_UNITS,
  ...(persisted?.units || {}),
  temperature: getInitialTemperatureUnit(),
};

const initialSavedLocations = Array.isArray(persisted?.savedLocations)
  ? persisted.savedLocations
  : [FALLBACK_LOCATION];

const initialCurrentLocation = persisted?.currentLocation || null;
const initialSelectedId =
  persisted?.selectedLocationId ||
  initialCurrentLocation?.id ||
  initialSavedLocations[0]?.id ||
  FALLBACK_LOCATION.id;

export const useWeatherStore = create((set, get) => ({
  // Locations & Selection
  currentLocation: initialCurrentLocation,
  savedLocations: initialSavedLocations,
  previewLocation: persisted?.previewLocation || null,
  selectedLocationId: initialSelectedId,

  // Cached Weather Data keyed by location.id
  weatherByLocationId: persisted?.weatherByLocationId || {},
  loadingByLocationId: {},
  errorsByLocationId: {},

  // UI & Layout Preferences
  sidebarOpen: typeof persisted?.sidebarOpen === "boolean" ? persisted.sidebarOpen : true,
  units: initialUnits,
  selectedDayForecast: null,
  isSettingsOpen: false,
  activeAlertModal: null,

  // Geolocation State
  hasPromptedGeolocation: Boolean(persisted?.hasPromptedGeolocation),
  geolocationStatus: persisted?.geolocationStatus || "idle", // 'idle' | 'prompting' | 'granted' | 'denied' | 'unavailable' | 'error'
  geolocationError: null,

  // Network Status
  isOnline: typeof navigator !== "undefined" ? navigator.onLine : true,

  setOnlineStatus: (isOnline) => set({ isOnline: Boolean(isOnline) }),

  toggleSidebar: () =>
    set((s) => {
      const next = { sidebarOpen: !s.sidebarOpen };
      safeWriteWeatherStorage({ ...s, ...next });
      return next;
    }),

  setSidebarOpen: (open) =>
    set((s) => {
      const next = { sidebarOpen: Boolean(open) };
      safeWriteWeatherStorage({ ...s, ...next });
      return next;
    }),

  setSettingsOpen: (open) => set({ isSettingsOpen: Boolean(open) }),
  setSelectedDayForecast: (day) => set({ selectedDayForecast: day || null }),
  setActiveAlertModal: (alert) => set({ activeAlertModal: alert || null }),

  setUnit: (key, value) => {
    const state = get();
    const nextUnits = { ...state.units, [key]: value };
    set({ units: nextUnits });
    safeWriteWeatherStorage({ ...get(), units: nextUnits });

    if (key === "temperature" && (value === "C" || value === "F")) {
      try {
        const desktop = useDesktopStore.getState();
        if (desktop.temperatureUnit !== value) {
          desktop.setTemperatureUnit(value);
        }
      } catch {
        // Ignore cross-store sync failure
      }
    }
  },

  syncTemperatureUnitFromDesktop: (unit) => {
    if (unit !== "C" && unit !== "F") return;
    const state = get();
    if (state.units.temperature === unit) return;
    const nextUnits = { ...state.units, temperature: unit };
    set({ units: nextUnits });
    safeWriteWeatherStorage({ ...get(), units: nextUnits });
  },

  getActiveLocation: () => {
    const state = get();
    const all = [
      ...(state.currentLocation ? [state.currentLocation] : []),
      ...state.savedLocations,
      ...(state.previewLocation ? [state.previewLocation] : []),
    ];
    return (
      all.find((l) => l.id === state.selectedLocationId) ||
      state.currentLocation ||
      state.savedLocations[0] ||
      FALLBACK_LOCATION
    );
  },

  selectLocation: (locationId) => {
    const state = get();
    set({ selectedLocationId: locationId, selectedDayForecast: null });
    safeWriteWeatherStorage({ ...state, selectedLocationId: locationId });
    const loc = get().getActiveLocation();
    if (loc) {
      get().ensureWeatherForLocation(loc);
    }
  },

  openSearchResult: (location, { addToSaved = false } = {}) => {
    if (!location || !isValidCoordinate(location.latitude, location.longitude)) return;
    const state = get();
    const existsInCurrent = state.currentLocation?.id === location.id;
    const existsInSaved = state.savedLocations.some((l) => l.id === location.id);

    let nextSaved = state.savedLocations;
    let nextPreview;

    if (addToSaved && !existsInCurrent && !existsInSaved) {
      nextSaved = [...state.savedLocations, { ...location, isCurrentLocation: false }];
      nextPreview = null;
    } else if (!existsInCurrent && !existsInSaved) {
      nextPreview = { ...location, isCurrentLocation: false };
    } else {
      nextPreview = null;
    }

    set({
      savedLocations: nextSaved,
      previewLocation: nextPreview,
      selectedLocationId: location.id,
      selectedDayForecast: null,
    });
    safeWriteWeatherStorage(get());
    get().ensureWeatherForLocation(location, { force: true });
  },

  addSavedLocation: (location) => {
    if (!location) return;
    const state = get();
    if (state.currentLocation?.id === location.id) return;
    if (state.savedLocations.some((l) => l.id === location.id)) return;
    const cleanLoc = { ...location, isCurrentLocation: false, isFallback: false };
    const nextSaved = [...state.savedLocations, cleanLoc];
    const nextPreview = state.previewLocation?.id === location.id ? null : state.previewLocation;
    set({
      savedLocations: nextSaved,
      previewLocation: nextPreview,
    });
    safeWriteWeatherStorage(get());
  },

  removeSavedLocation: (locationId) => {
    const state = get();
    const nextSaved = state.savedLocations.filter((l) => l.id !== locationId);
    const wasSelected = state.selectedLocationId === locationId;
    let nextSelected = state.selectedLocationId;
    if (wasSelected) {
      nextSelected = state.currentLocation?.id || nextSaved[0]?.id || FALLBACK_LOCATION.id;
    }
    set({
      savedLocations: nextSaved,
      selectedLocationId: nextSelected,
      selectedDayForecast: null,
    });
    safeWriteWeatherStorage(get());
    const nextLoc = get().getActiveLocation();
    if (nextLoc) {
      get().ensureWeatherForLocation(nextLoc);
    }
  },

  isWeatherStale: (locationId, maxAgeMs = WEATHER_STALE_MS) => {
    const data = get().weatherByLocationId[locationId];
    if (!data?.fetchedAt) return true;
    const age = Date.now() - new Date(data.fetchedAt).getTime();
    return !Number.isFinite(age) || age > maxAgeMs;
  },

  ensureWeatherForLocation: async (location, { force = false, maxAgeMs = WEATHER_STALE_MS } = {}) => {
    if (!location || !isValidCoordinate(location.latitude, location.longitude)) return null;

    const state = get();
    const cached = state.weatherByLocationId[location.id];
    if (!force && cached && !state.isWeatherStale(location.id, maxAgeMs)) {
      // Lazily enrich averages if missing
      if (!cached.averages && cached.daily?.[0]?.date) {
        fetchHistoricalAverages(location, cached.daily[0].date).then((avg) => {
          if (avg) {
            set((s) => {
              const existing = s.weatherByLocationId[location.id];
              if (!existing) return s;
              const updated = {
                ...s.weatherByLocationId,
                [location.id]: { ...existing, averages: avg },
              };
              safeWriteWeatherStorage({ ...s, weatherByLocationId: updated });
              return { weatherByLocationId: updated };
            });
          }
        });
      }
      return cached;
    }

    if (typeof navigator !== "undefined" && navigator.onLine === false) {
      set((s) => ({
        isOnline: false,
        errorsByLocationId: {
          ...s.errorsByLocationId,
          [location.id]: cached
            ? "Offline — displaying last saved weather data."
            : "You appear to be offline. Connect to the internet to load live weather.",
        },
      }));
      return cached || null;
    }

    if (inFlightRequests.has(location.id)) {
      return inFlightRequests.get(location.id);
    }

    const prevController = activeAbortControllers.get(location.id);
    if (prevController) prevController.abort();
    const controller = new AbortController();
    activeAbortControllers.set(location.id, controller);

    set((s) => ({
      loadingByLocationId: { ...s.loadingByLocationId, [location.id]: true },
      errorsByLocationId: { ...s.errorsByLocationId, [location.id]: null },
    }));

    const promise = fetchWeatherForLocation(location, {
      signal: controller.signal,
      includeAverages: false,
    })
      .then((data) => {
        set((s) => {
          const nextMap = {
            ...s.weatherByLocationId,
            [location.id]: data,
          };
          const nextLoading = { ...s.loadingByLocationId, [location.id]: false };
          const nextErrors = { ...s.errorsByLocationId, [location.id]: null };
          safeWriteWeatherStorage({ ...s, weatherByLocationId: nextMap });
          return {
            weatherByLocationId: nextMap,
            loadingByLocationId: nextLoading,
            errorsByLocationId: nextErrors,
          };
        });

        // Notify user via macOS toast for genuine official severe/extreme weather alerts
        const alerts = data?.alertsInfo?.alerts || [];
        const criticalAlert = alerts.find(
          (a) => (a.severity === "Extreme" || a.severity === "Severe") && !notifiedAlertIds.has(a.id)
        );
        if (criticalAlert) {
          notifiedAlertIds.add(criticalAlert.id);
          try {
            const desktop = useDesktopStore.getState();
            if (shouldDeliverNotification(desktop, "weather")) {
              desktop.showToast(
                `${location.name}: ${criticalAlert.event || "Weather Alert"}`,
                criticalAlert.title
              );
            }
          } catch {
            // Ignore notification errors
          }
        }

        // Non-blocking enrichment for historical averages
        if (data?.daily?.[0]?.date) {
          fetchHistoricalAverages(location, data.daily[0].date).then((avg) => {
            if (!avg) return;
            set((s) => {
              const existing = s.weatherByLocationId[location.id];
              if (!existing) return s;
              const nextMap = {
                ...s.weatherByLocationId,
                [location.id]: { ...existing, averages: avg },
              };
              safeWriteWeatherStorage({ ...s, weatherByLocationId: nextMap });
              return { weatherByLocationId: nextMap };
            });
          });
        }

        return data;
      })
      .catch((err) => {
        if (err?.name === "AbortError") return null;
        const message = err?.message || "Unable to load weather data.";
        set((s) => ({
          loadingByLocationId: { ...s.loadingByLocationId, [location.id]: false },
          errorsByLocationId: { ...s.errorsByLocationId, [location.id]: message },
        }));
        return null;
      })
      .finally(() => {
        inFlightRequests.delete(location.id);
        activeAbortControllers.delete(location.id);
      });

    inFlightRequests.set(location.id, promise);
    return promise;
  },

  refreshAllVisibleLocations: async ({ force = true } = {}) => {
    const state = get();
    const targets = [
      ...(state.currentLocation ? [state.currentLocation] : []),
      ...state.savedLocations,
      ...(state.previewLocation ? [state.previewLocation] : []),
    ];
    const unique = [];
    const seen = new Set();
    for (const loc of targets) {
      if (loc && !seen.has(loc.id)) {
        seen.add(loc.id);
        unique.push(loc);
      }
    }
    if (unique.length === 0) {
      unique.push(FALLBACK_LOCATION);
    }
    await Promise.allSettled(
      unique.map((loc) => get().ensureWeatherForLocation(loc, { force }))
    );
  },

  refreshWidgetLocation: () => {
    const loc = get().getActiveLocation();
    return get().ensureWeatherForLocation(loc, { maxAgeMs: WIDGET_STALE_MS });
  },

  detectCurrentLocation: async ({ force = false } = {}) => {
    const state = get();
    if (!force && state.hasPromptedGeolocation) {
      return null;
    }

    if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
      set({
        hasPromptedGeolocation: true,
        geolocationStatus: "unavailable",
        geolocationError: "Geolocation is not supported by this browser. You can search for any city manually.",
      });
      safeWriteWeatherStorage(get());
      return null;
    }

    set({
      hasPromptedGeolocation: true,
      geolocationStatus: "prompting",
      geolocationError: null,
    });
    safeWriteWeatherStorage(get());

    return new Promise((resolve) => {
      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          const { latitude, longitude } = pos.coords;
          try {
            const loc = await reverseGeocodeCoordinates(latitude, longitude);
            const detected = { ...loc, isCurrentLocation: true };

            set((s) => {
              // Remove duplicate of detected location from savedLocations if present
              const filteredSaved = s.savedLocations.filter((l) => l.id !== detected.id);
              return {
                currentLocation: detected,
                savedLocations: filteredSaved,
                selectedLocationId: detected.id,
                geolocationStatus: "granted",
                geolocationError: null,
              };
            });
            safeWriteWeatherStorage(get());
            await get().ensureWeatherForLocation(detected, { force: true });
            resolve(detected);
          } catch {
            const fallbackCoords = {
              id: `loc:${latitude.toFixed(3)},${longitude.toFixed(3)}`,
              name: "My Location",
              country: `${latitude.toFixed(2)}°, ${longitude.toFixed(2)}°`,
              latitude,
              longitude,
              isCurrentLocation: true,
            };
            set({
              currentLocation: fallbackCoords,
              selectedLocationId: fallbackCoords.id,
              geolocationStatus: "granted",
              geolocationError: null,
            });
            safeWriteWeatherStorage(get());
            await get().ensureWeatherForLocation(fallbackCoords, { force: true });
            resolve(fallbackCoords);
          }
        },
        (err) => {
          let message = "Location permission was denied. Showing default city — search anytime to switch locations.";
          let status = "denied";
          if (err?.code === 2) {
            status = "unavailable";
            message = "Your current location could not be determined. Showing default city.";
          } else if (err?.code === 3) {
            status = "error";
            message = "Location request timed out. Showing default city — you can retry or search manually.";
          }
          set({
            geolocationStatus: status,
            geolocationError: message,
          });
          safeWriteWeatherStorage(get());
          const active = get().getActiveLocation();
          if (active) {
            get().ensureWeatherForLocation(active);
          }
          resolve(null);
        },
        {
          enableHighAccuracy: false,
          timeout: 9000,
          maximumAge: 5 * 60 * 1000,
        }
      );
    });
  },

  searchLocations: (query, options) => searchCities(query, options),
}));

// Keep temperature unit synchronized whenever System Settings / Desktop updates it
try {
  useDesktopStore.subscribe((state, prevState) => {
    if (state.temperatureUnit !== prevState?.temperatureUnit) {
      useWeatherStore.getState().syncTemperatureUnitFromDesktop(state.temperatureUnit);
    }
  });
} catch {
  // Ignore subscription init edge case in test environments
}
