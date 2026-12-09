/**
 * Real Google Maps JavaScript SDK + Places + Directions loader for Jikeleza preview.
 * Uses the Google API key from Jikeleza (VITE_GOOGLE_MAPS_API_KEY or Jikeleza's configured key).
 */

const JIKELEZA_GOOGLE_API_KEY =
  (typeof import.meta !== "undefined" && import.meta.env?.VITE_GOOGLE_MAPS_API_KEY) ||
  "AIzaSyAQdCEKV2SHAQsfqD2z2UeoC0_ZxqxWVFE";

let sdkPromise = null;
let sdkFailed = false;

export function getGoogleMapsApiKey() {
  return JIKELEZA_GOOGLE_API_KEY;
}

export function hasGoogleMapsFailed() {
  return sdkFailed;
}

/**
 * Loads Google Maps JavaScript API (with places & geometry libraries) once per session.
 */
export function loadGoogleMapsSdk() {
  if (typeof window === "undefined") return Promise.resolve(null);
  if (window.google?.maps?.places) {
    return Promise.resolve(window.google.maps);
  }
  if (sdkFailed) return Promise.resolve(null);
  if (sdkPromise) return sdkPromise;

  sdkPromise = new Promise((resolve) => {
    const prevAuthFailure = window.gm_authFailure;
    window.gm_authFailure = () => {
      sdkFailed = true;
      if (typeof prevAuthFailure === "function") prevAuthFailure();
      resolve(null);
    };

    const callbackName = "__jikelezaInitGoogleMaps";
    window[callbackName] = () => {
      if (window.google?.maps) {
        resolve(window.google.maps);
      } else {
        sdkFailed = true;
        resolve(null);
      }
      try {
        delete window[callbackName];
      } catch {
        window[callbackName] = undefined;
      }
    };

    const existing = document.querySelector('script[data-jikeleza-gmaps="true"]');
    if (existing) {
      existing.addEventListener("error", () => {
        sdkFailed = true;
        resolve(null);
      });
      return;
    }

    const script = document.createElement("script");
    script.dataset.jikelezaGmaps = "true";
    script.async = true;
    script.defer = true;
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(
      JIKELEZA_GOOGLE_API_KEY
    )}&libraries=places,geometry&v=weekly&callback=${callbackName}`;
    script.onerror = () => {
      sdkFailed = true;
      resolve(null);
    };
    document.head.appendChild(script);
  });

  return sdkPromise;
}

export function createSessionToken() {
  if (typeof window !== "undefined" && window.google?.maps?.places?.AutocompleteSessionToken) {
    return new window.google.maps.places.AutocompleteSessionToken();
  }
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

/**
 * Fetch real Google Place Autocomplete predictions via Google Maps JS SDK.
 */
export async function fetchGooglePlaceSuggestions(input, origin = null, sessionToken = null) {
  const query = input?.trim();
  if (!query || query.length < 2) return [];

  const maps = await loadGoogleMapsSdk();
  if (!maps?.places?.AutocompleteService) {
    return [];
  }

  const service = new maps.places.AutocompleteService();
  const originLatLng =
    origin && typeof origin.lat === "number" && typeof origin.lng === "number"
      ? new maps.LatLng(origin.lat, origin.lng)
      : new maps.LatLng(-26.1076, 28.0567);

  const request = {
    input: query,
    origin: originLatLng,
    locationBias: {
      center: originLatLng,
      radius: 50000,
    },
    ...(sessionToken && typeof sessionToken !== "string" ? { sessionToken } : {}),
  };

  return new Promise((resolve) => {
    service.getPlacePredictions(request, (predictions, status) => {
      if (status === maps.places.PlacesServiceStatus.OK && Array.isArray(predictions)) {
        resolve(
          predictions.map((p) => ({
            place_id: p.place_id,
            description: p.description,
            structured_formatting: {
              main_text: p.structured_formatting?.main_text || p.description,
              secondary_text: p.structured_formatting?.secondary_text || "",
            },
            distance_meters: p.distance_meters,
          }))
        );
      } else {
        resolve([]);
      }
    });
  });
}

/**
 * Fetch real coordinates & formatted address for a selected Google Place ID.
 */
export async function fetchGooglePlaceDetails(placeId, sessionToken = null) {
  if (!placeId) return null;
  const maps = await loadGoogleMapsSdk();
  if (!maps?.places?.PlacesService) return null;

  const container = document.createElement("div");
  const service = new maps.places.PlacesService(container);

  return new Promise((resolve) => {
    service.getDetails(
      {
        placeId,
        fields: ["geometry", "formatted_address", "name"],
        ...(sessionToken && typeof sessionToken !== "string" ? { sessionToken } : {}),
      },
      (place, status) => {
        if (status === maps.places.PlacesServiceStatus.OK && place?.geometry?.location) {
          resolve({
            id: placeId,
            name: place.name || place.formatted_address?.split(",")[0] || "Selected Place",
            suburb: place.formatted_address || "",
            lat: place.geometry.location.lat(),
            lng: place.geometry.location.lng(),
            tag: "Google Place",
          });
        } else {
          resolve(null);
        }
      }
    );
  });
}

/**
 * Fetch real driving route & distance/duration using Google DirectionsService.
 */
export async function fetchGoogleDirections(origin, destination) {
  if (!origin?.lat || !origin?.lng || !destination?.lat || !destination?.lng) {
    return null;
  }
  const maps = await loadGoogleMapsSdk();
  if (!maps?.DirectionsService) return null;

  const service = new maps.DirectionsService();
  return new Promise((resolve) => {
    service.route(
      {
        origin: { lat: origin.lat, lng: origin.lng },
        destination: { lat: destination.lat, lng: destination.lng },
        travelMode: maps.TravelMode.DRIVING,
      },
      (result, status) => {
        if (status === maps.DirectionsStatus.OK && result?.routes?.[0]) {
          const route = result.routes[0];
          const leg = route.legs?.[0];
          const path = (route.overview_path || []).map((pt) => ({
            lat: pt.lat(),
            lng: pt.lng(),
          }));
          resolve({
            distanceKm: leg?.distance?.value
              ? Math.max(0.5, Number((leg.distance.value / 1000).toFixed(1)))
              : null,
            durationMin: leg?.duration?.value
              ? Math.max(1, Math.round(leg.duration.value / 60))
              : null,
            distanceText: leg?.distance?.text || null,
            durationText: leg?.duration?.text || null,
            path,
          });
        } else {
          resolve(null);
        }
      }
    );
  });
}

/**
 * Reverse geocode coordinates into a human-readable street address using Google Geocoder.
 */
export async function reverseGeocodeLatLng(lat, lng) {
  if (typeof lat !== "number" || typeof lng !== "number") return null;
  const maps = await loadGoogleMapsSdk();
  if (!maps?.Geocoder) return null;

  const geocoder = new maps.Geocoder();
  return new Promise((resolve) => {
    geocoder.geocode({ location: { lat, lng } }, (results, status) => {
      if (status === "OK" && Array.isArray(results) && results[0]) {
        const full = results[0].formatted_address || "Current Location";
        const parts = full.split(",").map((p) => p.trim());
        resolve({
          name: parts.slice(0, 2).join(", ") || full,
          suburb: full,
          lat,
          lng,
          tag: "GPS",
        });
      } else {
        resolve(null);
      }
    });
  });
}
