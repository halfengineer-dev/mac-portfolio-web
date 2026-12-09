import assert from "node:assert/strict";
import test from "node:test";
import { getMoonPhaseInfo } from "../services/astronomy.js";
import {
  convertPrecipitation,
  convertPressure,
  convertTemperature,
  convertVisibility,
  convertWindSpeed,
  degreesToCompass,
  formatPrecipitation,
  formatPressure,
  formatTemperature,
  formatVisibility,
  formatWindSpeed,
} from "../services/unitConversions.js";
import {
  buildHourlySummary,
  classifyUsAqi,
  classifyUvIndex,
  classifyVisibility,
  formatHourLabel,
  formatTimeInTimezone,
  getLocationLocalHourKey,
  mapWmoCode,
  normalizeOpenMeteoWeather,
} from "../services/weatherMapper.js";
import { fetchOfficialAlerts } from "../services/alertsService.js";
import { reverseGeocodeCoordinates, searchCities } from "../services/geocodingService.js";
import { createLocationId, isValidCoordinate } from "../types/weather.types.js";

test("Unit conversions handle positive, zero, and negative values accurately", () => {
  assert.equal(convertTemperature(0, "F"), 32);
  assert.equal(convertTemperature(-40, "F"), -40);
  assert.equal(formatTemperature(13.4, "C"), "13°");
  assert.equal(formatTemperature(0, "F", { withUnit: true }), "32°F");
  assert.equal(formatTemperature(-5, "C"), "-5°");

  assert.ok(Math.abs(convertWindSpeed(100, "mph") - 62.1371) < 0.01);
  assert.ok(Math.abs(convertWindSpeed(36, "ms") - 10) < 0.01);
  assert.equal(formatWindSpeed(18, "kmh"), "18 km/h");

  assert.equal(formatPressure(1016, "hpa").value, "1,016");
  assert.equal(formatPressure(1016, "inhg").unit, "inHg");
  assert.ok(Math.abs(convertPressure(1013.25, "inhg") - 29.92) < 0.05);

  assert.ok(Math.abs(convertVisibility(16, "mi") - 9.94) < 0.05);
  assert.equal(formatVisibility(16, "km"), "16 km");

  assert.ok(Math.abs(convertPrecipitation(25.4, "in") - 1) < 0.001);
  assert.equal(formatPrecipitation(0, "mm"), "0 mm");
  assert.equal(formatPrecipitation(2, "mm"), "2 mm");

  assert.equal(degreesToCompass(0), "N");
  assert.equal(degreesToCompass(338), "NNW");
  assert.equal(degreesToCompass(180), "S");
  assert.equal(degreesToCompass(270), "W");
});

test("WMO weather codes, AQI, UV, and visibility classifiers map deterministically", () => {
  assert.equal(mapWmoCode(0).label, "Clear");
  assert.equal(mapWmoCode(2).icon, "partly-cloudy");
  assert.equal(mapWmoCode(65).icon, "heavy-rain");
  assert.equal(mapWmoCode(96).icon, "hail");
  assert.equal(mapWmoCode(0, 42).isWindy, true);

  const aqi = classifyUsAqi(55);
  assert.equal(aqi.category, "Moderate");
  assert.ok(aqi.description.includes("US EPA scale"));

  assert.equal(classifyUvIndex(0).category, "Low");
  assert.equal(classifyUvIndex(6).category, "High");
  assert.equal(classifyUvIndex(11).category, "Extreme");

  assert.equal(classifyVisibility(18), "Perfectly clear view.");
  assert.equal(classifyVisibility(1.5), "Low visibility due to fog or precipitation.");
});

test("Deterministic lunar calculation matches known New and Full Moon epochs", () => {
  // Known New Moon epoch: Jan 6, 2000 18:14 UTC
  const newMoon = getMoonPhaseInfo(new Date(Date.UTC(2000, 0, 6, 18, 14, 0)));
  assert.equal(newMoon.phaseName, "New Moon");
  assert.equal(newMoon.illumination, 0);

  // Half a synodic month later (~14.765 days) -> Full Moon
  const fullMoon = getMoonPhaseInfo(
    new Date(Date.UTC(2000, 0, 6, 18, 14, 0) + 14.765 * 86_400_000)
  );
  assert.equal(fullMoon.phaseName, "Full Moon");
  assert.equal(fullMoon.illumination, 100);
});

test("Time formatting and hourly summary handle midnight and local ISO timestamps", () => {
  assert.equal(formatHourLabel("2026-12-08T00:00", false), "12AM");
  assert.equal(formatHourLabel("2026-12-08T12:00", false), "12PM");
  assert.equal(formatHourLabel("2026-12-08T21:00", false), "9PM");
  assert.equal(formatHourLabel("2026-12-08T21:00", true), "21:00");
  assert.equal(formatTimeInTimezone("2026-12-08T07:08", undefined, false), "7:08 AM");
  assert.equal(formatTimeInTimezone("2026-12-08T17:22", undefined, false), "5:22 PM");

  const summary = buildHourlySummary(
    [
      { time: "2026-12-08T20:00", conditionCode: 0, windGusts: 12 },
      { time: "2026-12-09T05:00", conditionCode: 2, windGusts: 18 },
    ],
    { conditionCode: 0, windGusts: 10 }
  );
  assert.ok(summary.includes("Partly Cloudy"));
  assert.ok(summary.includes("5AM"));
  assert.ok(summary.includes("18 km/h"));
});

test("Open-Meteo normalizer validates responses and computes forecast + pressure trend", () => {
  assert.throws(() => normalizeOpenMeteoWeather({ location: {}, forecastJson: null }), /Invalid/);

  const nowOffsetSec = 19800; // Asia/Kolkata +05:30
  const currentKey = getLocationLocalHourKey(nowOffsetSec);
  const currentDate = currentKey.slice(0, 10);

  // Build 30 hourly timestamps starting 4 hours before currentKey
  const baseMs = Date.UTC(
    Number(currentDate.slice(0, 4)),
    Number(currentDate.slice(5, 7)) - 1,
    Number(currentDate.slice(8, 10)),
    Number(currentKey.slice(11, 13))
  );

  const hourlyTimes = [];
  const hourlyTemps = [];
  const hourlyCodes = [];
  const hourlyPressure = [];
  const hourlyIsDay = [];
  const hourlyVis = [];
  const hourlyDew = [];
  const hourlyUv = [];

  for (let i = -4; i < 28; i += 1) {
    const d = new Date(baseMs + i * 3600_000);
    const iso = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-${String(
      d.getUTCDate()
    ).padStart(2, "0")}T${String(d.getUTCHours()).padStart(2, "0")}:00`;
    hourlyTimes.push(iso);
    hourlyTemps.push(13 - Math.max(0, i) * 0.2);
    hourlyCodes.push(i === 5 ? 2 : 0);
    hourlyPressure.push(i < 0 ? 1013 : 1016); // +3 hPa rise -> rising
    hourlyIsDay.push(d.getUTCHours() >= 7 && d.getUTCHours() <= 17 ? 1 : 0);
    hourlyVis.push(16000);
    hourlyDew.push(6);
    hourlyUv.push(0);
  }

  const dailyTimes = [];
  const dailyMax = [];
  const dailyMin = [];
  const dailyCodes = [];
  const dailySunrise = [];
  const dailySunset = [];
  for (let dIdx = 0; dIdx < 10; dIdx += 1) {
    const dt = new Date(baseMs + dIdx * 86_400_000);
    const ds = `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, "0")}-${String(
      dt.getUTCDate()
    ).padStart(2, "0")}`;
    dailyTimes.push(ds);
    dailyMax.push(21 - dIdx * 0.5);
    dailyMin.push(8);
    dailyCodes.push(0);
    dailySunrise.push(`${ds}T07:08`);
    dailySunset.push(`${ds}T17:22`);
  }

  const normalized = normalizeOpenMeteoWeather({
    location: {
      id: "loc:30.901,75.857",
      name: "SAS Nagar",
      country: "India",
      latitude: 30.901,
      longitude: 75.857,
    },
    forecastJson: {
      timezone: "Asia/Kolkata",
      utc_offset_seconds: nowOffsetSec,
      current: {
        temperature_2m: 13,
        relative_humidity_2m: 62,
        apparent_temperature: 11,
        is_day: 0,
        precipitation: 0,
        weather_code: 0,
        pressure_msl: 1016,
        wind_speed_10m: 9,
        wind_direction_10m: 338,
        wind_gusts_10m: 18,
      },
      hourly: {
        time: hourlyTimes,
        temperature_2m: hourlyTemps,
        weather_code: hourlyCodes,
        pressure_msl: hourlyPressure,
        is_day: hourlyIsDay,
        visibility: hourlyVis,
        dew_point_2m: hourlyDew,
        uv_index: hourlyUv,
      },
      daily: {
        time: dailyTimes,
        weather_code: dailyCodes,
        temperature_2m_max: dailyMax,
        temperature_2m_min: dailyMin,
        sunrise: dailySunrise,
        sunset: dailySunset,
      },
    },
    airQualityJson: {
      current: {
        us_aqi: 55,
        european_aqi: 42,
        pm2_5: 14.2,
        pm10: 28.5,
      },
    },
  });

  assert.equal(normalized.current.temperature, 13);
  assert.equal(normalized.current.pressureTrend, "rising");
  assert.equal(normalized.current.visibility, 16);
  assert.equal(normalized.daily.length, 10);
  assert.equal(normalized.hourly[0].time, currentKey);
  assert.equal(normalized.airQuality.scale, "US EPA AQI");
  assert.equal(normalized.airQuality.index, 55);
});

test("Location helpers, geocoding search, and alerts service handle valid and unsupported inputs", async () => {
  assert.equal(isValidCoordinate(30.901, 75.8573), true);
  assert.equal(isValidCoordinate(120, 75.8573), false);
  assert.equal(createLocationId(30.901, 75.8573), "loc:30.901,75.857");

  // Non-US location alerts should return honest unsupported state without fabricating alerts
  const inAlerts = await fetchOfficialAlerts({
    name: "Ludhiana",
    country: "India",
    countryCode: "IN",
    latitude: 30.901,
    longitude: 75.8573,
  });
  assert.equal(inAlerts.supported, false);
  assert.equal(inAlerts.alerts.length, 0);

  // Mock fetch for city search and reverse geocoding
  const origFetch = globalThis.fetch;
  try {
    globalThis.fetch = async (url) => {
      const s = String(url);
      if (s.includes("geocoding-api.open-meteo.com")) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            results: [
              {
                name: "Tokyo",
                admin1: "Tokyo",
                country: "Japan",
                country_code: "JP",
                latitude: 35.6895,
                longitude: 139.6917,
                timezone: "Asia/Tokyo",
              },
            ],
          }),
        };
      }
      if (s.includes("bigdatacloud.net")) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            city: "SAS Nagar",
            principalSubdivision: "Punjab",
            countryName: "India",
            countryCode: "IN",
          }),
        };
      }
      throw new Error("Unexpected fetch in test");
    };

    const cities = await searchCities("Tokyo");
    assert.equal(cities.length, 1);
    assert.equal(cities[0].name, "Tokyo");
    assert.equal(cities[0].country, "Japan");

    const rev = await reverseGeocodeCoordinates(30.7046, 76.7179);
    assert.equal(rev.name, "SAS Nagar");
    assert.equal(rev.isCurrentLocation, true);
  } finally {
    globalThis.fetch = origFetch;
  }
});
