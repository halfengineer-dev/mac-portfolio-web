/**
 * Official Weather Alerts Provider.
 * Currently queries NOAA/NWS (api.weather.gov) for US coordinates.
 * For non-US regions where Open-Meteo / NWS does not publish CAP alerts,
 * returns an explicit unsupported state rather than fabricating alerts.
 */

const VALID_SEVERITIES = new Set(["Extreme", "Severe", "Moderate", "Minor", "Unknown"]);

export async function fetchOfficialAlerts(location, { signal } = {}) {
  const code = String(location?.countryCode || "").toUpperCase();
  const isLikelyUs =
    code === "US" ||
    (location?.latitude >= 18 &&
      location?.latitude <= 72 &&
      location?.longitude >= -179 &&
      location?.longitude <= -64 &&
      String(location?.country || "").toLowerCase().includes("united states"));

  if (!isLikelyUs) {
    return {
      supported: false,
      reason: "Official government weather alerts are currently only supported for US locations.",
      alerts: [],
    };
  }

  try {
    const lat = Number(location.latitude).toFixed(4);
    const lon = Number(location.longitude).toFixed(4);
    const res = await fetch(`https://api.weather.gov/alerts/active?point=${lat},${lon}`, {
      signal,
      headers: {
        Accept: "application/geo+json",
      },
    });

    if (!res.ok) {
      return {
        supported: false,
        reason: `Official alerts service returned HTTP ${res.status}.`,
        alerts: [],
      };
    }

    const data = await res.json();
    const features = Array.isArray(data?.features) ? data.features : [];
    const alerts = features.map((f, idx) => {
      const p = f?.properties || {};
      const severity = VALID_SEVERITIES.has(p.severity) ? p.severity : "Unknown";
      return {
        id: f?.id || p.id || `nws-${idx}`,
        title: p.headline || p.event || "Weather Advisory",
        event: p.event || "Weather Alert",
        severity,
        description: p.description || "",
        instruction: p.instruction || "",
        effective: p.effective || p.onset || undefined,
        expires: p.expires || p.ends || undefined,
        authority: p.senderName || "National Weather Service",
        area: p.areaDesc || undefined,
      };
    });

    return {
      supported: true,
      alerts,
    };
  } catch (err) {
    if (err?.name === "AbortError") throw err;
    return {
      supported: false,
      reason: "Unable to reach official alerts service.",
      alerts: [],
    };
  }
}
