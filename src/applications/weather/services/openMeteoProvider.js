import { fetchOfficialAlerts } from "./alertsService.js";
import { normalizeOpenMeteoWeather } from "./weatherMapper.js";

const DEFAULT_TIMEOUT_MS = 10_000;
const averagesCache = new Map();

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchJsonWithRetry(url, { signal, timeoutMs = DEFAULT_TIMEOUT_MS, retries = 2 } = {}) {
  let lastError;
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

    const onParentAbort = () => controller.abort();
    if (signal) {
      if (signal.aborted) {
        clearTimeout(timeoutId);
        throw new DOMException("Aborted", "AbortError");
      }
      signal.addEventListener("abort", onParentAbort, { once: true });
    }

    try {
      const res = await fetch(url, { signal: controller.signal });
      clearTimeout(timeoutId);
      if (signal) signal.removeEventListener("abort", onParentAbort);

      if (res.status === 429) {
        const retryAfter = Number(res.headers.get("Retry-After")) || 2;
        if (attempt < retries) {
          await sleep(Math.min(4000, retryAfter * 1000));
          continue;
        }
        throw new Error("Weather API rate limit exceeded. Please try again shortly.");
      }

      if (res.status >= 500 && attempt < retries) {
        await sleep(450 * (attempt + 1));
        continue;
      }

      if (!res.ok) {
        throw new Error(`Weather API error (HTTP ${res.status}).`);
      }

      return await res.json();
    } catch (err) {
      clearTimeout(timeoutId);
      if (signal) signal.removeEventListener("abort", onParentAbort);

      if (signal?.aborted) {
        throw err;
      }
      lastError = err;
      if (attempt < retries) {
        await sleep(450 * (attempt + 1));
      }
    }
  }
  throw lastError || new Error("Failed to fetch weather data.");
}

async function fetchForecastPayload(location, { signal }) {
  const url = new URL("https://api.open-meteo.com/v1/forecast");
  url.searchParams.set("latitude", String(location.latitude));
  url.searchParams.set("longitude", String(location.longitude));
  url.searchParams.set("timezone", "auto");
  url.searchParams.set("forecast_days", "10");
  url.searchParams.set("past_days", "1");
  url.searchParams.set("temperature_unit", "celsius");
  url.searchParams.set("wind_speed_unit", "kmh");
  url.searchParams.set("precipitation_unit", "mm");
  url.searchParams.set(
    "current",
    [
      "temperature_2m",
      "relative_humidity_2m",
      "apparent_temperature",
      "is_day",
      "precipitation",
      "rain",
      "showers",
      "snowfall",
      "weather_code",
      "cloud_cover",
      "pressure_msl",
      "wind_speed_10m",
      "wind_direction_10m",
      "wind_gusts_10m",
    ].join(",")
  );
  url.searchParams.set(
    "hourly",
    [
      "temperature_2m",
      "relative_humidity_2m",
      "dew_point_2m",
      "apparent_temperature",
      "precipitation_probability",
      "precipitation",
      "weather_code",
      "pressure_msl",
      "visibility",
      "wind_speed_10m",
      "wind_direction_10m",
      "wind_gusts_10m",
      "uv_index",
      "is_day",
    ].join(",")
  );
  url.searchParams.set(
    "daily",
    [
      "weather_code",
      "temperature_2m_max",
      "temperature_2m_min",
      "apparent_temperature_max",
      "apparent_temperature_min",
      "sunrise",
      "sunset",
      "daylight_duration",
      "uv_index_max",
      "precipitation_sum",
      "rain_sum",
      "snowfall_sum",
      "precipitation_probability_max",
      "wind_speed_10m_max",
      "wind_gusts_10m_max",
      "wind_direction_10m_dominant",
    ].join(",")
  );

  return fetchJsonWithRetry(url.toString(), { signal });
}

async function fetchAirQualityPayload(location, { signal }) {
  try {
    const url = new URL("https://air-quality-api.open-meteo.com/v1/air-quality");
    url.searchParams.set("latitude", String(location.latitude));
    url.searchParams.set("longitude", String(location.longitude));
    url.searchParams.set("timezone", "auto");
    url.searchParams.set(
      "current",
      "us_aqi,european_aqi,pm10,pm2_5,carbon_monoxide,nitrogen_dioxide,sulphur_dioxide,ozone"
    );
    return await fetchJsonWithRetry(url.toString(), { signal, retries: 1, timeoutMs: 8000 });
  } catch (err) {
    if (err?.name === "AbortError" && signal?.aborted) throw err;
    // Air quality failure should never crash the dashboard
    return null;
  }
}

/**
 * Fetches real 5-year climatological averages for the current calendar window (±3 days)
 * from Open-Meteo Archive API. Cached per location+date; returns null if unavailable.
 */
export async function fetchHistoricalAverages(location, referenceDateStr, { signal } = {}) {
  if (!referenceDateStr || !/^\d{4}-\d{2}-\d{2}$/.test(referenceDateStr)) return null;
  const [, monthStr, dayStr] = referenceDateStr.split("-");
  const cacheKey = `${location.latitude.toFixed(2)},${location.longitude.toFixed(2)}:${monthStr}-${dayStr}`;
  if (averagesCache.has(cacheKey)) {
    return averagesCache.get(cacheKey);
  }

  try {
    const currentRealYear = Math.min(new Date().getUTCFullYear(), Number(referenceDateStr.slice(0, 4)));
    const endYear = currentRealYear - 1;
    const startYear = endYear - 4;
    if (endYear < 2015) return null;

    const url = new URL("https://archive-api.open-meteo.com/v1/archive");
    url.searchParams.set("latitude", String(location.latitude));
    url.searchParams.set("longitude", String(location.longitude));
    url.searchParams.set("start_date", `${startYear}-01-01`);
    url.searchParams.set("end_date", `${endYear}-12-31`);
    url.searchParams.set("daily", "temperature_2m_max,temperature_2m_min,temperature_2m_mean");
    url.searchParams.set("timezone", "auto");

    const json = await fetchJsonWithRetry(url.toString(), { signal, retries: 0, timeoutMs: 7000 });
    const dates = json?.daily?.time;
    const highs = json?.daily?.temperature_2m_max;
    const lows = json?.daily?.temperature_2m_min;
    const means = json?.daily?.temperature_2m_mean;

    if (!Array.isArray(dates) || !Array.isArray(highs) || !Array.isArray(lows)) {
      return null;
    }

    const targetMonth = Number(monthStr);
    const targetDay = Number(dayStr);
    const targetDoy = Date.UTC(2024, targetMonth - 1, targetDay);

    const matchedHighs = [];
    const matchedLows = [];
    const matchedMeans = [];

    for (let i = 0; i < dates.length; i += 1) {
      const [, m, d] = dates[i].split("-").map(Number);
      const doy = Date.UTC(2024, m - 1, d);
      const diffDays = Math.abs(doy - targetDoy) / 86_400_000;
      if (diffDays <= 3 || diffDays >= 362) {
        if (typeof highs[i] === "number" && Number.isFinite(highs[i])) matchedHighs.push(highs[i]);
        if (typeof lows[i] === "number" && Number.isFinite(lows[i])) matchedLows.push(lows[i]);
        if (typeof means?.[i] === "number" && Number.isFinite(means[i])) matchedMeans.push(means[i]);
      }
    }

    if (matchedHighs.length === 0 || matchedLows.length === 0) return null;

    const avg = (arr) => arr.reduce((sum, n) => sum + n, 0) / arr.length;
    const averageHigh = avg(matchedHighs);
    const averageLow = avg(matchedLows);
    const averageTemp = matchedMeans.length > 0 ? avg(matchedMeans) : (averageHigh + averageLow) / 2;

    const result = {
      averageTemp,
      averageHigh,
      averageLow,
      sampleYears: 5,
      periodLabel: `${startYear}–${endYear} Climate Average`,
    };
    averagesCache.set(cacheKey, result);
    return result;
  } catch (err) {
    if (err?.name === "AbortError" && signal?.aborted) throw err;
    return null;
  }
}

export const openMeteoProvider = {
  id: "open-meteo",
  name: "Open-Meteo",
  async fetchWeather(location, { signal, includeAverages = false } = {}) {
    const [forecastJson, airQualityJson, alertsInfo] = await Promise.all([
      fetchForecastPayload(location, { signal }),
      fetchAirQualityPayload(location, { signal }),
      fetchOfficialAlerts(location, { signal }),
    ]);

    const normalized = normalizeOpenMeteoWeather({
      location,
      forecastJson,
      airQualityJson,
      alertsInfo,
    });

    if (includeAverages && normalized.daily[0]?.date) {
      const averages = await fetchHistoricalAverages(location, normalized.daily[0].date, { signal });
      if (averages) {
        normalized.averages = averages;
      }
    }

    return normalized;
  },
};
