/**
 * @typedef {Object} WeatherLocation
 * @property {string} id
 * @property {string} name
 * @property {string} country
 * @property {string} [countryCode]
 * @property {string} [region]
 * @property {number} latitude
 * @property {number} longitude
 * @property {string} [timezone]
 * @property {boolean} [isCurrentLocation]
 * @property {boolean} [isFallback]
 */

/**
 * @typedef {Object} CurrentWeather
 * @property {number} temperature
 * @property {number} [feelsLike]
 * @property {string} condition
 * @property {number} conditionCode
 * @property {boolean} isDay
 * @property {number} [humidity]
 * @property {number} [dewPoint]
 * @property {number} [windSpeed]
 * @property {number} [windDirection]
 * @property {number} [windGusts]
 * @property {number} [pressure]
 * @property {"rising"|"falling"|"steady"} [pressureTrend]
 * @property {number} [visibility]
 * @property {number} [uvIndex]
 * @property {number} [precipitation]
 * @property {number} [cloudCover]
 * @property {string} updatedAt
 */

/**
 * @typedef {Object} HourlyForecast
 * @property {string} time
 * @property {number} temperature
 * @property {number} conditionCode
 * @property {number} [precipitationProbability]
 * @property {number} [precipitation]
 * @property {number} [windSpeed]
 * @property {number} [windGusts]
 * @property {number} [uvIndex]
 * @property {number} [visibility]
 * @property {number} [dewPoint]
 * @property {boolean} [isDay]
 */

/**
 * @typedef {Object} DailyForecast
 * @property {string} date
 * @property {number} conditionCode
 * @property {string} condition
 * @property {number} minimumTemperature
 * @property {number} maximumTemperature
 * @property {number} [apparentMinimum]
 * @property {number} [apparentMaximum]
 * @property {number} [precipitationProbability]
 * @property {number} [precipitationSum]
 * @property {number} [rainSum]
 * @property {number} [snowfallSum]
 * @property {string} [sunrise]
 * @property {string} [sunset]
 * @property {number} [daylightDuration]
 * @property {number} [uvIndexMaximum]
 * @property {number} [windSpeedMax]
 * @property {number} [windGustsMax]
 * @property {number} [windDirectionDominant]
 */

/**
 * @typedef {Object} AirQualityData
 * @property {string} scale
 * @property {number} index
 * @property {number} [europeanAqi]
 * @property {string} category
 * @property {string} color
 * @property {string} description
 * @property {{ pm25?: number, pm10?: number, o3?: number, no2?: number, so2?: number, co?: number }} pollutants
 * @property {string} fetchedAt
 */

/**
 * @typedef {Object} WeatherAlert
 * @property {string} id
 * @property {string} title
 * @property {"Extreme"|"Severe"|"Moderate"|"Minor"|"Unknown"} severity
 * @property {string} description
 * @property {string} [instruction]
 * @property {string} [effective]
 * @property {string} [expires]
 * @property {string} [authority]
 * @property {string} [area]
 */

/**
 * @typedef {Object} WeatherAverages
 * @property {number} averageTemp
 * @property {number} averageHigh
 * @property {number} averageLow
 * @property {number} sampleYears
 * @property {string} periodLabel
 */

/**
 * @typedef {Object} WeatherData
 * @property {WeatherLocation} location
 * @property {string} provider
 * @property {string} timezone
 * @property {number} utcOffsetSeconds
 * @property {CurrentWeather} current
 * @property {HourlyForecast[]} hourly
 * @property {DailyForecast[]} daily
 * @property {AirQualityData|null} airQuality
 * @property {WeatherAverages|null} averages
 * @property {{ supported: boolean, reason?: string, alerts: WeatherAlert[] }} alertsInfo
 * @property {string} fetchedAt
 */

export const DEFAULT_WEATHER_UNITS = {
  temperature: "C", // 'C' | 'F'
  wind: "kmh", // 'kmh' | 'mph' | 'ms'
  pressure: "hpa", // 'hpa' | 'inhg'
  visibility: "km", // 'km' | 'mi'
  precipitation: "mm", // 'mm' | 'in'
};

export const FALLBACK_LOCATION = {
  id: "fallback-ludhiana",
  name: "Ludhiana",
  region: "Punjab",
  country: "India",
  countryCode: "IN",
  latitude: 30.901,
  longitude: 75.8573,
  timezone: "Asia/Kolkata",
  isCurrentLocation: false,
  isFallback: true,
};

export function createLocationId(lat, lon) {
  const rLat = Number(lat).toFixed(3);
  const rLon = Number(lon).toFixed(3);
  return `loc:${rLat},${rLon}`;
}

export function isValidCoordinate(lat, lon) {
  return (
    typeof lat === "number" &&
    typeof lon === "number" &&
    Number.isFinite(lat) &&
    Number.isFinite(lon) &&
    lat >= -90 &&
    lat <= 90 &&
    lon >= -180 &&
    lon <= 180
  );
}
