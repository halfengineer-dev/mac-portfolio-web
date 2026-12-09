/**
 * Pure unit conversion utilities.
 * Canonical stored values are metric:
 * - temperature: °C
 * - wind speed: km/h
 * - pressure: hPa
 * - visibility: km
 * - precipitation: mm
 */

export function convertTemperature(celsius, unit = "C") {
  if (celsius === null || celsius === undefined || !Number.isFinite(celsius)) return null;
  if (unit === "F") return (celsius * 9) / 5 + 32;
  return celsius;
}

export function formatTemperature(celsius, unit = "C", { withUnit = false } = {}) {
  const val = convertTemperature(celsius, unit);
  if (val === null) return "—";
  const rounded = Math.round(val);
  const safeZero = rounded === 0 ? 0 : rounded;
  return withUnit ? `${safeZero}°${unit}` : `${safeZero}°`;
}

export function formatTemperatureDelta(deltaCelsius, unit = "C") {
  if (deltaCelsius === null || deltaCelsius === undefined || !Number.isFinite(deltaCelsius)) return "—";
  const scaled = unit === "F" ? (deltaCelsius * 9) / 5 : deltaCelsius;
  const rounded = Math.round(scaled);
  if (rounded === 0) return "0°";
  return rounded > 0 ? `+${rounded}°` : `${rounded}°`;
}

export function convertWindSpeed(kmh, unit = "kmh") {
  if (kmh === null || kmh === undefined || !Number.isFinite(kmh)) return null;
  if (unit === "mph") return kmh * 0.621371;
  if (unit === "ms") return kmh / 3.6;
  return kmh;
}

export function getWindUnitLabel(unit = "kmh") {
  if (unit === "mph") return "mph";
  if (unit === "ms") return "m/s";
  return "km/h";
}

export function formatWindSpeed(kmh, unit = "kmh") {
  const val = convertWindSpeed(kmh, unit);
  if (val === null) return "—";
  const rounded = unit === "ms" ? Number(val.toFixed(1)) : Math.round(val);
  return `${rounded} ${getWindUnitLabel(unit)}`;
}

export function convertPressure(hpa, unit = "hpa") {
  if (hpa === null || hpa === undefined || !Number.isFinite(hpa)) return null;
  if (unit === "inhg") return hpa * 0.029529983;
  return hpa;
}

export function formatPressure(hpa, unit = "hpa") {
  const val = convertPressure(hpa, unit);
  if (val === null) return { value: "—", unit: unit === "inhg" ? "inHg" : "hPa" };
  if (unit === "inhg") {
    return { value: val.toFixed(2), unit: "inHg" };
  }
  return {
    value: new Intl.NumberFormat("en-US").format(Math.round(val)),
    unit: "hPa",
  };
}

export function convertVisibility(km, unit = "km") {
  if (km === null || km === undefined || !Number.isFinite(km)) return null;
  if (unit === "mi") return km * 0.621371;
  return km;
}

export function formatVisibility(km, unit = "km") {
  const val = convertVisibility(km, unit);
  if (val === null) return "—";
  const formatted = val >= 10 ? Math.round(val) : Number(val.toFixed(1));
  return `${formatted} ${unit === "mi" ? "mi" : "km"}`;
}

export function convertPrecipitation(mm, unit = "mm") {
  if (mm === null || mm === undefined || !Number.isFinite(mm)) return null;
  if (unit === "in") return mm / 25.4;
  return mm;
}

export function formatPrecipitation(mm, unit = "mm") {
  const val = convertPrecipitation(mm, unit);
  if (val === null) return "—";
  if (unit === "in") {
    if (val === 0) return '0"';
    return val < 0.1 ? `${val.toFixed(2)}"` : `${val.toFixed(1)}"`;
  }
  if (val === 0) return "0 mm";
  return val < 1 ? `${val.toFixed(1)} mm` : `${Math.round(val)} mm`;
}

export function degreesToCompass(deg) {
  if (deg === null || deg === undefined || !Number.isFinite(deg)) return "—";
  const dirs = [
    "N", "NNE", "NE", "ENE",
    "E", "ESE", "SE", "SSE",
    "S", "SSW", "SW", "WSW",
    "W", "WNW", "NW", "NNW",
  ];
  const normalized = ((deg % 360) + 360) % 360;
  return dirs[Math.round(normalized / 22.5) % 16];
}
