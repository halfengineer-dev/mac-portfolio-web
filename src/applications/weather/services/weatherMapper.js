/**
 * Centralized WMO weather code mapping, API response validation, and normalization.
 */

export const WMO_CODE_MAP = {
  0: { label: "Clear", icon: "clear", category: "clear" },
  1: { label: "Mostly Clear", icon: "mostly-clear", category: "clear" },
  2: { label: "Partly Cloudy", icon: "partly-cloudy", category: "cloudy" },
  3: { label: "Overcast", icon: "overcast", category: "cloudy" },
  45: { label: "Fog", icon: "fog", category: "fog" },
  48: { label: "Freezing Fog", icon: "fog", category: "fog" },
  51: { label: "Light Drizzle", icon: "drizzle", category: "rain" },
  53: { label: "Drizzle", icon: "drizzle", category: "rain" },
  55: { label: "Dense Drizzle", icon: "drizzle", category: "rain" },
  56: { label: "Light Freezing Drizzle", icon: "sleet", category: "snow" },
  57: { label: "Freezing Drizzle", icon: "sleet", category: "snow" },
  61: { label: "Light Rain", icon: "rain", category: "rain" },
  63: { label: "Rain", icon: "rain", category: "rain" },
  65: { label: "Heavy Rain", icon: "heavy-rain", category: "rain" },
  66: { label: "Light Freezing Rain", icon: "sleet", category: "snow" },
  67: { label: "Freezing Rain", icon: "sleet", category: "snow" },
  71: { label: "Light Snow", icon: "snow", category: "snow" },
  73: { label: "Snow", icon: "snow", category: "snow" },
  75: { label: "Heavy Snow", icon: "heavy-snow", category: "snow" },
  77: { label: "Snow Grains", icon: "snow", category: "snow" },
  80: { label: "Light Showers", icon: "rain", category: "rain" },
  81: { label: "Showers", icon: "rain", category: "rain" },
  82: { label: "Heavy Showers", icon: "heavy-rain", category: "rain" },
  85: { label: "Light Snow Showers", icon: "snow-showers", category: "snow" },
  86: { label: "Snow Showers", icon: "snow-showers", category: "snow" },
  95: { label: "Thunderstorm", icon: "thunderstorm", category: "storm" },
  96: { label: "Thunderstorm & Hail", icon: "hail", category: "storm" },
  99: { label: "Severe Thunderstorm", icon: "hail", category: "storm" },
};

export function mapWmoCode(code, windSpeedKmh = 0) {
  const numeric = Number(code);
  const entry = WMO_CODE_MAP[numeric] || { label: "Cloudy", icon: "cloudy", category: "cloudy" };
  // If clear/partly cloudy and genuinely windy (>= 38 km/h), expose windy badge/variant
  const isWindy = Number.isFinite(windSpeedKmh) && windSpeedKmh >= 38;
  return {
    code: Number.isFinite(numeric) ? numeric : 3,
    label: entry.label,
    icon: entry.icon,
    category: entry.category,
    isWindy,
  };
}

export function classifyUsAqi(aqi) {
  if (aqi === null || aqi === undefined || !Number.isFinite(aqi)) return null;
  const val = Math.round(aqi);
  if (val <= 50) {
    return {
      category: "Good",
      color: "#30d158",
      description: `Air quality index is ${val} (US EPA scale). Air quality is satisfactory with little or no risk.`,
    };
  }
  if (val <= 100) {
    return {
      category: "Moderate",
      color: "#ffd60a",
      description: `Air quality index is ${val} (US EPA scale). Acceptable air quality; unusually sensitive individuals may experience mild symptoms.`,
    };
  }
  if (val <= 150) {
    return {
      category: "Sensitive Groups",
      color: "#ff9f0a",
      description: `Air quality index is ${val} (US EPA scale). Sensitive groups should reduce prolonged outdoor exertion.`,
    };
  }
  if (val <= 200) {
    return {
      category: "Unhealthy",
      color: "#ff453a",
      description: `Air quality index is ${val} (US EPA scale). Everyone may begin to experience health effects.`,
    };
  }
  if (val <= 300) {
    return {
      category: "Very Unhealthy",
      color: "#bf5af2",
      description: `Air quality index is ${val} (US EPA scale). Health alert: risk of health effects is increased for everyone.`,
    };
  }
  return {
    category: "Hazardous",
    color: "#ac3953",
    description: `Air quality index is ${val} (US EPA scale). Health warning of emergency conditions.`,
  };
}

export function classifyUvIndex(uv) {
  if (uv === null || uv === undefined || !Number.isFinite(uv)) return null;
  const val = Math.round(uv);
  if (val <= 2) {
    return { category: "Low", color: "#30d158", advice: "Minimal sun protection required." };
  }
  if (val <= 5) {
    return { category: "Moderate", color: "#ffd60a", advice: "Use sunscreen and sunglasses in midday sun." };
  }
  if (val <= 7) {
    return { category: "High", color: "#ff9f0a", advice: "Protection needed. Seek shade during midday hours." };
  }
  if (val <= 10) {
    return { category: "Very High", color: "#ff453a", advice: "Extra protection required. Avoid direct sun." };
  }
  return { category: "Extreme", color: "#bf5af2", advice: "Take all precautions; unprotected skin burns quickly." };
}

export function classifyVisibility(km) {
  if (km === null || km === undefined || !Number.isFinite(km)) return "";
  if (km >= 16) return "Perfectly clear view.";
  if (km >= 10) return "Clear visibility.";
  if (km >= 5) return "Moderate visibility.";
  if (km >= 2) return "Light haze or mist reducing visibility.";
  return "Low visibility due to fog or precipitation.";
}

export function formatTimeInTimezone(isoOrDate, timezone, use24Hour = false) {
  if (!isoOrDate) return "—";
  try {
    // Open-Meteo local ISO strings like "2026-12-08T07:08" have no offset; parse components safely
    if (typeof isoOrDate === "string" && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(isoOrDate) && !isoOrDate.endsWith("Z") && !/[+-]\d{2}:\d{2}$/.test(isoOrDate)) {
      const [, timePart] = isoOrDate.split("T");
      const [hh, mm] = timePart.split(":").map(Number);
      if (use24Hour) {
        return `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
      }
      const period = hh >= 12 ? "PM" : "AM";
      const h12 = hh % 12 === 0 ? 12 : hh % 12;
      return `${h12}:${String(mm).padStart(2, "0")} ${period}`;
    }
    const date = isoOrDate instanceof Date ? isoOrDate : new Date(isoOrDate);
    if (Number.isNaN(date.getTime())) return "—";
    return new Intl.DateTimeFormat("en-US", {
      hour: "numeric",
      minute: "2-digit",
      hour12: !use24Hour,
      ...(timezone ? { timeZone: timezone } : {}),
    }).format(date);
  } catch {
    return "—";
  }
}

export function formatHourLabel(localIso, use24Hour = false) {
  if (!localIso || typeof localIso !== "string") return "";
  const timePart = localIso.split("T")[1] || "00:00";
  const hh = Number(timePart.split(":")[0]);
  if (!Number.isFinite(hh)) return "";
  if (use24Hour) return `${String(hh).padStart(2, "0")}:00`;
  if (hh === 0) return "12AM";
  if (hh === 12) return "12PM";
  return hh > 12 ? `${hh - 12}PM` : `${hh}AM`;
}

export function formatDayName(dateStr, index = 0) {
  if (index === 0) return "Today";
  if (!dateStr) return "";
  try {
    const [y, m, d] = dateStr.split("-").map(Number);
    const utcDate = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
    return new Intl.DateTimeFormat("en-US", { weekday: "short", timeZone: "UTC" }).format(utcDate);
  } catch {
    return dateStr;
  }
}

/**
 * Generates an honest summary sentence strictly from actual hourly forecast values.
 */
export function buildHourlySummary(hourly = [], current = null, formatWindFn = null) {
  if (!Array.isArray(hourly) || hourly.length === 0) {
    return "Hourly forecast conditions for the next 24 hours.";
  }

  const next24 = hourly.slice(0, 24);
  const currentCode = current?.conditionCode ?? next24[0]?.conditionCode;
  const firstChange = next24.find((h, idx) => idx > 0 && h.conditionCode !== currentCode);
  const maxGusts = next24.reduce(
    (max, h) => (Number.isFinite(h.windGusts) && h.windGusts > max ? h.windGusts : max),
    Number.isFinite(current?.windGusts) ? current.windGusts : 0
  );

  const parts = [];
  if (firstChange) {
    const cond = mapWmoCode(firstChange.conditionCode).label;
    const hr = formatHourLabel(firstChange.time, false);
    parts.push(`${cond} conditions expected around ${hr}.`);
  } else {
    const cond = mapWmoCode(currentCode).label;
    parts.push(`${cond} conditions expected for the next 24 hours.`);
  }

  if (maxGusts >= 15) {
    const gustStr = formatWindFn ? formatWindFn(maxGusts) : `${Math.round(maxGusts)} km/h`;
    parts.push(`Wind gusts are up to ${gustStr}.`);
  }

  return parts.join(" ");
}

function toNum(v) {
  return typeof v === "number" && Number.isFinite(v) ? v : undefined;
}

/**
 * Computes the location's current local ISO string prefix "YYYY-MM-DDTHH:00" using utcOffsetSeconds.
 */
export function getLocationLocalHourKey(utcOffsetSeconds = 0, nowMs = Date.now()) {
  const shifted = new Date(nowMs + utcOffsetSeconds * 1000);
  const y = shifted.getUTCFullYear();
  const m = String(shifted.getUTCMonth() + 1).padStart(2, "0");
  const d = String(shifted.getUTCDate()).padStart(2, "0");
  const h = String(shifted.getUTCHours()).padStart(2, "0");
  return `${y}-${m}-${d}T${h}:00`;
}

export function getLocationLocalClockLabel(utcOffsetSeconds = 0, use24Hour = false, nowMs = Date.now()) {
  const shifted = new Date(nowMs + utcOffsetSeconds * 1000);
  const hh = shifted.getUTCHours();
  const mm = String(shifted.getUTCMinutes()).padStart(2, "0");
  if (use24Hour) {
    return `${String(hh).padStart(2, "0")}:${mm}`;
  }
  const period = hh >= 12 ? "PM" : "AM";
  const h12 = hh % 12 === 0 ? 12 : hh % 12;
  return `${h12}:${mm} ${period}`;
}

/**
 * Normalizes and validates Open-Meteo Forecast + Air Quality payloads into WeatherData.
 */
export function normalizeOpenMeteoWeather({
  location,
  forecastJson,
  airQualityJson = null,
  averages = null,
  alertsInfo = { supported: false, reason: "Official alerts unavailable for this region.", alerts: [] },
}) {
  if (!forecastJson || typeof forecastJson !== "object" || !forecastJson.current) {
    throw new Error("Invalid weather response: missing current conditions.");
  }

  const cur = forecastJson.current;
  if (typeof cur.temperature_2m !== "number" || !Number.isFinite(cur.temperature_2m)) {
    throw new Error("Invalid weather response: missing current temperature.");
  }

  const utcOffsetSeconds = toNum(forecastJson.utc_offset_seconds) ?? 0;
  const timezone = forecastJson.timezone || location.timezone || "UTC";

  // Build hourly list starting from location's current local hour
  const hRaw = forecastJson.hourly || {};
  const hTimes = Array.isArray(hRaw.time) ? hRaw.time : [];
  const currentHourKey = getLocationLocalHourKey(utcOffsetSeconds);

  const allHourly = hTimes.map((time, idx) => ({
    time,
    temperature: toNum(hRaw.temperature_2m?.[idx]),
    conditionCode: toNum(hRaw.weather_code?.[idx]) ?? 0,
    precipitationProbability: toNum(hRaw.precipitation_probability?.[idx]),
    precipitation: toNum(hRaw.precipitation?.[idx]),
    windSpeed: toNum(hRaw.wind_speed_10m?.[idx]),
    windGusts: toNum(hRaw.wind_gusts_10m?.[idx]),
    uvIndex: toNum(hRaw.uv_index?.[idx]),
    visibilityMeters: toNum(hRaw.visibility?.[idx]),
    dewPoint: toNum(hRaw.dew_point_2m?.[idx]),
    pressure: toNum(hRaw.pressure_msl?.[idx]),
    isDay: hRaw.is_day?.[idx] === 1,
  })).filter((item) => item.temperature !== undefined);

  let startIdx = allHourly.findIndex((h) => h.time >= currentHourKey);
  if (startIdx < 0) startIdx = 0;

  const hourly = allHourly.slice(startIdx, startIdx + 26).map((h) => ({
    time: h.time,
    temperature: h.temperature,
    conditionCode: h.conditionCode,
    precipitationProbability: h.precipitationProbability,
    precipitation: h.precipitation,
    windSpeed: h.windSpeed,
    windGusts: h.windGusts,
    uvIndex: h.uvIndex,
    visibility: h.visibilityMeters !== undefined ? h.visibilityMeters / 1000 : undefined,
    dewPoint: h.dewPoint,
    isDay: h.isDay,
  }));

  const currentHourEntry = allHourly[startIdx] || allHourly[0];
  // Check real pressure trend from 3 hours prior if available in past_days=1 hourly data
  let pressureTrend;
  const prev3hEntry = startIdx >= 3 ? allHourly[startIdx - 3] : null;
  if (
    prev3hEntry?.pressure !== undefined &&
    toNum(cur.pressure_msl) !== undefined
  ) {
    const delta = cur.pressure_msl - prev3hEntry.pressure;
    if (delta >= 1.2) pressureTrend = "rising";
    else if (delta <= -1.2) pressureTrend = "falling";
    else pressureTrend = "steady";
  }

  const dRaw = forecastJson.daily || {};
  const dDates = Array.isArray(dRaw.time) ? dRaw.time : [];
  const todayLocalStr = currentHourKey.slice(0, 10);
  let dailyStartIdx = dDates.findIndex((d) => d >= todayLocalStr);
  if (dailyStartIdx < 0) dailyStartIdx = 0;

  const daily = dDates.slice(dailyStartIdx, dailyStartIdx + 10).map((date, i) => {
    const idx = dailyStartIdx + i;
    const code = toNum(dRaw.weather_code?.[idx]) ?? 0;
    return {
      date,
      conditionCode: code,
      condition: mapWmoCode(code).label,
      minimumTemperature: toNum(dRaw.temperature_2m_min?.[idx]) ?? cur.temperature_2m,
      maximumTemperature: toNum(dRaw.temperature_2m_max?.[idx]) ?? cur.temperature_2m,
      apparentMinimum: toNum(dRaw.apparent_temperature_min?.[idx]),
      apparentMaximum: toNum(dRaw.apparent_temperature_max?.[idx]),
      precipitationProbability: toNum(dRaw.precipitation_probability_max?.[idx]),
      precipitationSum: toNum(dRaw.precipitation_sum?.[idx]),
      rainSum: toNum(dRaw.rain_sum?.[idx]),
      snowfallSum: toNum(dRaw.snowfall_sum?.[idx]),
      sunrise: typeof dRaw.sunrise?.[idx] === "string" ? dRaw.sunrise[idx] : undefined,
      sunset: typeof dRaw.sunset?.[idx] === "string" ? dRaw.sunset[idx] : undefined,
      daylightDuration: toNum(dRaw.daylight_duration?.[idx]),
      uvIndexMaximum: toNum(dRaw.uv_index_max?.[idx]),
      windSpeedMax: toNum(dRaw.wind_speed_10m_max?.[idx]),
      windGustsMax: toNum(dRaw.wind_gusts_10m_max?.[idx]),
      windDirectionDominant: toNum(dRaw.wind_direction_10m_dominant?.[idx]),
    };
  });

  const windSpeed = toNum(cur.wind_speed_10m);
  const conditionMapped = mapWmoCode(cur.weather_code, windSpeed);

  const current = {
    temperature: cur.temperature_2m,
    feelsLike: toNum(cur.apparent_temperature),
    condition: conditionMapped.label,
    conditionCode: conditionMapped.code,
    isDay: cur.is_day === 1,
    humidity: toNum(cur.relative_humidity_2m),
    dewPoint: currentHourEntry?.dewPoint,
    windSpeed,
    windDirection: toNum(cur.wind_direction_10m),
    windGusts: toNum(cur.wind_gusts_10m),
    pressure: toNum(cur.pressure_msl),
    pressureTrend,
    visibility:
      currentHourEntry?.visibilityMeters !== undefined
        ? currentHourEntry.visibilityMeters / 1000
        : undefined,
    uvIndex: currentHourEntry?.uvIndex,
    precipitation: toNum(cur.precipitation),
    cloudCover: toNum(cur.cloud_cover),
    updatedAt: new Date().toISOString(),
  };

  let airQuality = null;
  const aqCur = airQualityJson?.current;
  if (aqCur && toNum(aqCur.us_aqi) !== undefined) {
    const classified = classifyUsAqi(aqCur.us_aqi);
    airQuality = {
      scale: "US EPA AQI",
      index: Math.round(aqCur.us_aqi),
      europeanAqi: toNum(aqCur.european_aqi) !== undefined ? Math.round(aqCur.european_aqi) : undefined,
      category: classified.category,
      color: classified.color,
      description: classified.description,
      pollutants: {
        pm25: toNum(aqCur.pm2_5),
        pm10: toNum(aqCur.pm10),
        o3: toNum(aqCur.ozone),
        no2: toNum(aqCur.nitrogen_dioxide),
        so2: toNum(aqCur.sulphur_dioxide),
        co: toNum(aqCur.carbon_monoxide),
      },
      fetchedAt: new Date().toISOString(),
    };
  }

  return {
    location: {
      ...location,
      timezone,
    },
    provider: "Open-Meteo",
    timezone,
    utcOffsetSeconds,
    current,
    hourly,
    daily,
    airQuality,
    averages: averages || null,
    alertsInfo,
    fetchedAt: new Date().toISOString(),
  };
}
