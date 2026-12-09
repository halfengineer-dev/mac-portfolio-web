import { createLocationId, isValidCoordinate } from "../types/weather.types.js";

const GEOCODE_CACHE_TTL_MS = 30 * 60 * 1000;
const geocodeCache = new Map();

function getCached(key) {
  const entry = geocodeCache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    geocodeCache.delete(key);
    return null;
  }
  return entry.value;
}

function setCached(key, value) {
  if (geocodeCache.size > 100) {
    const oldest = geocodeCache.keys().next().value;
    if (oldest) geocodeCache.delete(oldest);
  }
  geocodeCache.set(key, { value, expiresAt: Date.now() + GEOCODE_CACHE_TTL_MS });
}

/**
 * Searches worldwide cities using the Open-Meteo Geocoding API.
 */
export async function searchCities(query, { signal, count = 10 } = {}) {
  const trimmed = typeof query === "string" ? query.trim() : "";
  if (trimmed.length < 2) return [];

  const cacheKey = `fwd:${trimmed.toLowerCase()}:${count}`;
  const cached = getCached(cacheKey);
  if (cached) return cached;

  const url = new URL("https://geocoding-api.open-meteo.com/v1/search");
  url.searchParams.set("name", trimmed);
  url.searchParams.set("count", String(count));
  url.searchParams.set("language", "en");
  url.searchParams.set("format", "json");

  const res = await fetch(url.toString(), { signal });
  if (res.status === 429) {
    throw new Error("City search rate limit exceeded. Please wait a moment and try again.");
  }
  if (!res.ok) {
    throw new Error(`City search failed (HTTP ${res.status}).`);
  }

  const data = await res.json();
  const rawResults = Array.isArray(data?.results) ? data.results : [];

  const seen = new Set();
  const normalized = [];
  for (const item of rawResults) {
    if (!isValidCoordinate(item.latitude, item.longitude)) continue;
    const id = createLocationId(item.latitude, item.longitude);
    const dedupeKey = `${item.name}|${item.admin1 || ""}|${item.country_code || ""}`;
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);

    normalized.push({
      id,
      name: item.name,
      region: item.admin1 || item.admin2 || undefined,
      country: item.country || item.country_code || "",
      countryCode: item.country_code || undefined,
      latitude: item.latitude,
      longitude: item.longitude,
      timezone: item.timezone || undefined,
      population: item.population || 0,
      isCurrentLocation: false,
    });
  }

  setCached(cacheKey, normalized);
  return normalized;
}

/**
 * Reverse-geocodes coordinates to a city/region/country using CORS-friendly endpoints.
 */
export async function reverseGeocodeCoordinates(latitude, longitude, { signal } = {}) {
  if (!isValidCoordinate(latitude, longitude)) {
    throw new Error("Invalid coordinates for reverse geocoding.");
  }

  const cacheKey = `rev:${latitude.toFixed(2)},${longitude.toFixed(2)}`;
  const cached = getCached(cacheKey);
  if (cached) return cached;

  const id = createLocationId(latitude, longitude);

  // Primary: BigDataCloud free client-side reverse geocode
  try {
    const url = new URL("https://api.bigdatacloud.net/data/reverse-geocode-client");
    url.searchParams.set("latitude", String(latitude));
    url.searchParams.set("longitude", String(longitude));
    url.searchParams.set("localityLanguage", "en");

    const res = await fetch(url.toString(), { signal });
    if (res.ok) {
      const data = await res.json();
      const city =
        data.city ||
        data.locality ||
        data.principalSubdivision ||
        "Current Location";
      const result = {
        id,
        name: city,
        region: data.principalSubdivision || undefined,
        country: data.countryName || "",
        countryCode: data.countryCode || undefined,
        latitude,
        longitude,
        isCurrentLocation: true,
      };
      setCached(cacheKey, result);
      return result;
    }
  } catch (err) {
    if (err?.name === "AbortError") throw err;
  }

  // Secondary fallback: OpenStreetMap Nominatim
  try {
    const nomUrl = new URL("https://nominatim.openstreetmap.org/reverse");
    nomUrl.searchParams.set("format", "jsonv2");
    nomUrl.searchParams.set("lat", String(latitude));
    nomUrl.searchParams.set("lon", String(longitude));
    nomUrl.searchParams.set("accept-language", "en");

    const res = await fetch(nomUrl.toString(), { signal });
    if (res.ok) {
      const data = await res.json();
      const addr = data.address || {};
      const city =
        addr.city ||
        addr.town ||
        addr.village ||
        addr.suburb ||
        addr.county ||
        addr.state ||
        "Current Location";
      const result = {
        id,
        name: city,
        region: addr.state || undefined,
        country: addr.country || "",
        countryCode: addr.country_code ? String(addr.country_code).toUpperCase() : undefined,
        latitude,
        longitude,
        isCurrentLocation: true,
      };
      setCached(cacheKey, result);
      return result;
    }
  } catch (err) {
    if (err?.name === "AbortError") throw err;
  }

  // Honest fallback if reverse geocoders are unreachable
  return {
    id,
    name: `${latitude.toFixed(2)}°, ${longitude.toFixed(2)}°`,
    country: "Current Coordinates",
    latitude,
    longitude,
    isCurrentLocation: true,
  };
}
