import {
  Droplets,
  Eye,
  Gauge,
  Moon,
  Sun,
  Sunrise,
  Thermometer,
  TrendingUp,
  Umbrella,
  Wind,
} from "lucide-react";
import { useDesktopStore } from "../../../store/desktopStore.js";
import { useSystemClock } from "../../../hooks/useSystemClock.js";
import { getMoonPhaseInfo } from "../services/astronomy.js";
import {
  convertWindSpeed,
  degreesToCompass,
  formatPrecipitation,
  formatPressure,
  formatTemperature,
  formatTemperatureDelta,
  formatVisibility,
  formatWindSpeed,
  getWindUnitLabel,
} from "../services/unitConversions.js";
import {
  classifyUvIndex,
  classifyVisibility,
  formatDayName,
  formatTimeInTimezone,
} from "../services/weatherMapper.js";
import { MoonPhaseIllustration } from "./WeatherIcons.jsx";

function GlassCard({ title, icon: Icon, children, className = "" }) {
  return (
    <section
      className={`rounded-[18px] bg-[#0e1a36]/55 backdrop-blur-xl border border-white/14 shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_12px_32px_rgba(0,0,0,0.2)] text-white p-3.5 sm:p-4 flex flex-col justify-between ${className}`}
    >
      <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-white/60 mb-2">
        {Icon && <Icon className="w-3.5 h-3.5 shrink-0" />}
        <span className="truncate">{title}</span>
      </div>
      {children}
    </section>
  );
}

export function AirQualityCard({ airQuality }) {
  if (!airQuality) {
    return (
      <GlassCard title="Air Quality" icon={Wind}>
        <div className="py-2 space-y-1">
          <div className="text-[18px] font-medium text-white/80">Unavailable</div>
          <p className="text-[11.5px] text-white/55">
            Air quality readings could not be retrieved for this location right now.
          </p>
        </div>
      </GlassCard>
    );
  }

  // US EPA AQI scale 0..300+ mapped onto rainbow bar
  const dotPct = Math.max(2, Math.min(98, (airQuality.index / 300) * 100));

  return (
    <GlassCard title={`Air Quality · ${airQuality.scale}`} icon={Wind}>
      <div className="space-y-2.5">
        <div className="flex items-baseline justify-between gap-2">
          <div>
            <div className="text-[28px] font-semibold leading-none tabular-nums">
              {airQuality.index}
            </div>
            <div className="text-[14px] font-semibold mt-1" style={{ color: airQuality.color }}>
              {airQuality.category}
            </div>
          </div>
          {airQuality.europeanAqi !== undefined && (
            <span className="text-[10.5px] px-2 py-0.5 rounded-full bg-white/10 text-white/75 tabular-nums">
              EU AQI: {airQuality.europeanAqi}
            </span>
          )}
        </div>

        {/* Rainbow AQI Bar */}
        <div className="relative h-1.5 rounded-full overflow-visible" style={{
          background: "linear-gradient(90deg, #30d158 0%, #ffd60a 30%, #ff9f0a 52%, #ff453a 74%, #bf5af2 100%)",
        }}>
          <span
            className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-2.5 h-2.5 rounded-full bg-white border-2 border-[#0e1a36] shadow"
            style={{ left: `${dotPct}%` }}
          />
        </div>

        <p className="text-[11.5px] text-white/75 leading-snug">{airQuality.description}</p>

        {/* Real Pollutants */}
        <div className="grid grid-cols-4 gap-1.5 pt-1 text-[10.5px]">
          {[
            { label: "PM2.5", val: airQuality.pollutants?.pm25 },
            { label: "PM10", val: airQuality.pollutants?.pm10 },
            { label: "O₃", val: airQuality.pollutants?.o3 },
            { label: "NO₂", val: airQuality.pollutants?.no2 },
          ].map((p) => (
            <div key={p.label} className="rounded-[8px] bg-white/[0.06] px-2 py-1 text-center">
              <div className="text-white/55 text-[9.5px]">{p.label}</div>
              <div className="font-semibold tabular-nums">
                {p.val !== undefined ? Math.round(p.val) : "—"}
              </div>
            </div>
          ))}
        </div>
      </div>
    </GlassCard>
  );
}

export function WindCard({ current, windUnit }) {
  const speed = current?.windSpeed;
  const gusts = current?.windGusts;
  const dir = current?.windDirection;
  const compass = degreesToCompass(dir);
  const convertedSpeed = convertWindSpeed(speed, windUnit);
  const displayCenterSpeed =
    convertedSpeed !== null
      ? windUnit === "ms"
        ? convertedSpeed.toFixed(1)
        : Math.round(convertedSpeed)
      : "—";

  // Wind direction in meteorology is the direction wind blows FROM; arrow points into direction of flow or bearing
  const rotationDeg = typeof dir === "number" && Number.isFinite(dir) ? dir : 0;

  return (
    <GlassCard title="Wind" icon={Wind}>
      <div className="flex items-center justify-between gap-3">
        <div className="flex-1 min-w-0 divide-y divide-white/10 text-[12px]">
          <div className="py-1.5 flex items-center justify-between gap-2">
            <span className="text-white/70">Wind</span>
            <span className="font-semibold tabular-nums">{formatWindSpeed(speed, windUnit)}</span>
          </div>
          <div className="py-1.5 flex items-center justify-between gap-2">
            <span className="text-white/70">Gusts</span>
            <span className="font-semibold tabular-nums">{formatWindSpeed(gusts, windUnit)}</span>
          </div>
          <div className="py-1.5 flex items-center justify-between gap-2">
            <span className="text-white/70">Direction</span>
            <span className="font-semibold tabular-nums">
              {typeof dir === "number" ? `${Math.round(dir)}° ${compass}` : "—"}
            </span>
          </div>
        </div>

        {/* Circular Wind Compass */}
        <div className="relative w-[104px] h-[104px] shrink-0 flex items-center justify-center">
          <svg viewBox="0 0 110 110" className="w-full h-full" aria-hidden="true">
            <circle cx="55" cy="55" r="46" fill="rgba(255,255,255,0.04)" stroke="rgba(255,255,255,0.18)" strokeWidth="1.2" strokeDasharray="2 4" />
            <circle cx="55" cy="55" r="34" fill="rgba(11,19,40,0.65)" stroke="rgba(255,255,255,0.1)" strokeWidth="1" />
            <text x="55" y="15" textAnchor="middle" fill="rgba(255,255,255,0.75)" fontSize="9" fontWeight="700">N</text>
            <text x="97" y="58" textAnchor="middle" fill="rgba(255,255,255,0.6)" fontSize="9" fontWeight="600">E</text>
            <text x="55" y="102" textAnchor="middle" fill="rgba(255,255,255,0.6)" fontSize="9" fontWeight="600">S</text>
            <text x="13" y="58" textAnchor="middle" fill="rgba(255,255,255,0.6)" fontSize="9" fontWeight="600">W</text>
            {typeof dir === "number" && Number.isFinite(dir) && (
              <g transform={`rotate(${rotationDeg} 55 55)`}>
                {/* Tail dot on outer ring (from direction) */}
                <circle cx="55" cy="11" r="3" fill="rgba(255,255,255,0.85)" />
                {/* Pointer arrow tip */}
                <polygon points="55,101 50.5,91 59.5,91" fill="#ffffff" />
              </g>
            )}
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
            <span className="text-[17px] font-semibold leading-none tabular-nums">
              {displayCenterSpeed}
            </span>
            <span className="text-[9.5px] text-white/65 mt-0.5">{getWindUnitLabel(windUnit)}</span>
          </div>
        </div>
      </div>
    </GlassCard>
  );
}

export function UvIndexCard({ current }) {
  const uv = current?.uvIndex;
  const info = classifyUvIndex(uv);
  const dotPct = uv !== undefined ? Math.max(2, Math.min(98, (uv / 11) * 100)) : 0;

  return (
    <GlassCard title="UV Index" icon={Sun}>
      <div className="space-y-2">
        <div>
          <div className="text-[28px] font-semibold leading-none tabular-nums">
            {uv !== undefined ? Math.round(uv) : "—"}
          </div>
          <div className="text-[14px] font-semibold mt-1" style={{ color: info?.color || "#fff" }}>
            {info?.category || "Unavailable"}
          </div>
        </div>

        <div className="relative h-1.5 rounded-full" style={{
          background: "linear-gradient(90deg, #30d158 0%, #ffd60a 35%, #ff9f0a 60%, #ff453a 82%, #bf5af2 100%)",
        }}>
          {uv !== undefined && (
            <span
              className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-2.5 h-2.5 rounded-full bg-white border-2 border-[#0e1a36]"
              style={{ left: `${dotPct}%` }}
            />
          )}
        </div>

        <p className="text-[11.5px] text-white/75 leading-snug">
          {info?.advice || "UV data unavailable for this location."}
        </p>
      </div>
    </GlassCard>
  );
}

function parseLocalMinutes(iso) {
  if (!iso || typeof iso !== "string") return null;
  const timePart = iso.split("T")[1];
  if (!timePart) return null;
  const [h, m] = timePart.split(":").map(Number);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return null;
  return h * 60 + m;
}

export function SunriseSunsetCard({ daily, utcOffsetSeconds = 0 }) {
  const use24Hour = useDesktopStore((s) => s.use24Hour);
  const now = useSystemClock(60_000);
  const today = daily?.[0];
  const sunriseStr = today?.sunrise;
  const sunsetStr = today?.sunset;

  const sunriseMin = parseLocalMinutes(sunriseStr);
  const sunsetMin = parseLocalMinutes(sunsetStr);

  // Location current local minutes
  const shifted = new Date(now.getTime() + utcOffsetSeconds * 1000);
  const nowMin = shifted.getUTCHours() * 60 + shifted.getUTCMinutes();

  const isDaytimeNow =
    sunriseMin !== null && sunsetMin !== null && nowMin >= sunriseMin && nowMin <= sunsetMin;

  const showSunsetPrimary = isDaytimeNow;
  const primaryTitle = showSunsetPrimary ? "Sunset" : "Sunrise";
  const primaryTime = showSunsetPrimary
    ? formatTimeInTimezone(sunsetStr, undefined, use24Hour)
    : formatTimeInTimezone(sunriseStr, undefined, use24Hour);
  const secondaryLabel = showSunsetPrimary
    ? `Sunrise: ${formatTimeInTimezone(sunriseStr, undefined, use24Hour)}`
    : `Sunset: ${formatTimeInTimezone(sunsetStr, undefined, use24Hour)}`;

  // Calculate sun position along the sine wave (x in 0..160)
  let sunX = 80;
  let sunY = 44;
  if (sunriseMin !== null && sunsetMin !== null && sunsetMin > sunriseMin) {
    const progress = (nowMin - sunriseMin) / (sunsetMin - sunriseMin);
    const clamped = Math.max(0, Math.min(1, progress));
    if (isDaytimeNow) {
      sunX = 24 + clamped * 112;
      sunY = 38 - Math.sin(clamped * Math.PI) * 26;
    } else {
      // Below horizon line
      sunX = nowMin < sunriseMin ? 14 : 146;
      sunY = 46;
    }
  }

  return (
    <GlassCard title={primaryTitle} icon={Sunrise}>
      <div className="space-y-2">
        <div className="text-[24px] font-semibold leading-none tabular-nums">{primaryTime}</div>

        {/* Horizon Sine Curve */}
        <svg viewBox="0 0 160 56" className="w-full h-12" aria-hidden="true">
          <line x1="6" y1="38" x2="154" y2="38" stroke="rgba(255,255,255,0.28)" strokeWidth="1" />
          <path
            d="M 6 48 Q 16 48 24 38 Q 80 -14 136 38 Q 144 48 154 48"
            fill="none"
            stroke="rgba(255,255,255,0.45)"
            strokeWidth="2"
          />
          <circle
            cx={sunX}
            cy={sunY}
            r="4.5"
            fill={isDaytimeNow ? "#ffd60a" : "#94a3b8"}
            stroke="#ffffff"
            strokeWidth="1.5"
          />
        </svg>

        <div className="text-[11.5px] text-white/75">{secondaryLabel}</div>
      </div>
    </GlassCard>
  );
}

export function FeelsLikeCard({ current, tempUnit }) {
  const actual = current?.temperature;
  const feels = current?.feelsLike;
  let note = "Similar to the actual temperature.";
  if (typeof actual === "number" && typeof feels === "number") {
    const diff = feels - actual;
    if (diff <= -2) note = "Wind is making it feel cooler.";
    else if (diff >= 2) note = "Humidity and warmth make it feel warmer.";
  }

  return (
    <GlassCard title="Feels Like" icon={Thermometer}>
      <div className="space-y-2">
        <div className="text-[28px] font-semibold leading-none tabular-nums">
          {formatTemperature(feels, tempUnit)}
        </div>
        <div className="text-[11.5px] text-white/60 tabular-nums">
          Actual: {formatTemperature(actual, tempUnit)}
        </div>
        <p className="text-[11.5px] text-white/75 leading-snug">{note}</p>
      </div>
    </GlassCard>
  );
}

export function PrecipitationCard({ current, daily, precipUnit }) {
  const today = daily?.[0];
  const todayPrecip = today?.precipitationSum ?? current?.precipitation ?? 0;
  const nextRainDayIndex = (daily || []).findIndex(
    (d, i) => i > 0 && d.precipitationSum !== undefined && d.precipitationSum >= 0.5
  );
  const nextRainDay = nextRainDayIndex > 0 ? daily[nextRainDayIndex] : null;

  return (
    <GlassCard title="Precipitation" icon={Umbrella}>
      <div className="space-y-1.5">
        <div>
          <div className="text-[26px] font-semibold leading-none tabular-nums">
            {formatPrecipitation(todayPrecip, precipUnit)}
          </div>
          <div className="text-[12.5px] font-medium text-white/85 mt-1">Today</div>
        </div>
        <p className="text-[11.5px] text-white/75 leading-snug pt-1">
          {nextRainDay
            ? `Next expected is ${formatPrecipitation(nextRainDay.precipitationSum, precipUnit)} on ${formatDayName(
                nextRainDay.date,
                nextRainDayIndex
              )}.`
            : "None expected in the next 10 days."}
        </p>
      </div>
    </GlassCard>
  );
}

export function MoonPhaseCard() {
  const now = useSystemClock(60_000);
  const moon = getMoonPhaseInfo(now);

  return (
    <GlassCard title={moon.phaseName} icon={Moon}>
      <div className="flex items-center justify-between gap-3">
        <div className="flex-1 min-w-0 divide-y divide-white/10 text-[11.5px]">
          <div className="py-1.5 flex items-center justify-between gap-2">
            <span className="text-white/70">Illumination</span>
            <span className="font-semibold tabular-nums">{moon.illumination}%</span>
          </div>
          <div className="py-1.5 flex items-center justify-between gap-2">
            <span className="text-white/70">Lunar Age</span>
            <span className="font-semibold tabular-nums">{moon.ageDays} days</span>
          </div>
          <div className="py-1.5 flex items-center justify-between gap-2">
            <span className="text-white/70">Next Full Moon</span>
            <span className="font-semibold tabular-nums">
              {moon.daysUntilFullMoon === 0 ? "Today" : `${moon.daysUntilFullMoon} DAYS`}
            </span>
          </div>
          <div className="py-1.5 flex items-center justify-between gap-2">
            <span className="text-white/70">Next New Moon</span>
            <span className="font-semibold tabular-nums">
              {moon.daysUntilNewMoon === 0 ? "Today" : `${moon.daysUntilNewMoon} DAYS`}
            </span>
          </div>
        </div>

        <MoonPhaseIllustration
          phaseFraction={moon.phaseFraction}
          className="w-[78px] h-[78px] shrink-0"
        />
      </div>
    </GlassCard>
  );
}

export function HumidityCard({ current, tempUnit }) {
  const hum = current?.humidity;
  const dew = current?.dewPoint;

  return (
    <GlassCard title="Humidity" icon={Droplets}>
      <div className="space-y-2">
        <div className="text-[28px] font-semibold leading-none tabular-nums">
          {hum !== undefined ? `${Math.round(hum)}%` : "—"}
        </div>
        <p className="text-[11.5px] text-white/75 leading-snug pt-2">
          {dew !== undefined
            ? `The dew point is ${formatTemperature(dew, tempUnit)} right now.`
            : "Dew point data unavailable."}
        </p>
      </div>
    </GlassCard>
  );
}

export function VisibilityCard({ current, visUnit }) {
  const vis = current?.visibility;
  const desc = classifyVisibility(vis);

  return (
    <GlassCard title="Visibility" icon={Eye}>
      <div className="space-y-2">
        <div className="text-[26px] font-semibold leading-none tabular-nums">
          {formatVisibility(vis, visUnit)}
        </div>
        <p className="text-[11.5px] text-white/75 leading-snug pt-2">
          {desc || "Visibility reading unavailable."}
        </p>
      </div>
    </GlassCard>
  );
}

export function PressureCard({ current, pressureUnit }) {
  const pressure = current?.pressure;
  const formatted = formatPressure(pressure, pressureUnit);

  // Typical sea-level pressure range 970..1050 hPa mapped to -125deg..+125deg
  const clampedHpa =
    typeof pressure === "number" ? Math.max(970, Math.min(1050, pressure)) : 1013;
  const angleDeg = -120 + ((clampedHpa - 970) / 80) * 240;

  return (
    <GlassCard title="Pressure" icon={Gauge}>
      <div className="flex flex-col items-center justify-between gap-1">
        <div className="relative w-24 h-20 flex items-center justify-center">
          <svg viewBox="0 0 100 84" className="w-full h-full" aria-hidden="true">
            <path
              d="M 16 66 A 38 38 0 1 1 84 66"
              fill="none"
              stroke="rgba(255,255,255,0.2)"
              strokeWidth="6"
              strokeLinecap="round"
              strokeDasharray="3 4"
            />
            {typeof pressure === "number" && (
              <g transform={`rotate(${angleDeg} 50 48)`}>
                <line x1="50" y1="12" x2="50" y2="23" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" />
              </g>
            )}
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center pt-2">
            <span className="text-[16px] font-semibold leading-none tabular-nums">
              {formatted.value}
            </span>
            <span className="text-[10px] text-white/65 mt-0.5">{formatted.unit}</span>
          </div>
        </div>

        <div className="w-full flex items-center justify-between text-[10.5px] text-white/60 px-1">
          <span>Low</span>
          {current?.pressureTrend && (
            <span className="text-white/80 capitalize">{current.pressureTrend}</span>
          )}
          <span>High</span>
        </div>
      </div>
    </GlassCard>
  );
}

export function AveragesCard({ weather, tempUnit }) {
  const avg = weather?.averages;
  const today = weather?.daily?.[0];
  if (!avg || !today) return null;

  const deltaC = today.maximumTemperature - avg.averageHigh;

  return (
    <GlassCard title="Averages" icon={TrendingUp}>
      <div className="space-y-1.5">
        <div className="text-[24px] font-semibold leading-none tabular-nums">
          {formatTemperatureDelta(deltaC, tempUnit)}
        </div>
        <div className="text-[11.5px] text-white/85 leading-snug">
          from average daily high
        </div>
        <div className="text-[10px] text-white/50">{avg.periodLabel}</div>
        <div className="pt-1 border-t border-white/10 text-[11px] space-y-0.5 tabular-nums">
          <div className="flex justify-between">
            <span className="text-white/65">Today</span>
            <span className="font-semibold">
              H:{formatTemperature(today.maximumTemperature, tempUnit)} L:
              {formatTemperature(today.minimumTemperature, tempUnit)}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-white/65">Average</span>
            <span className="font-semibold">
              H:{formatTemperature(avg.averageHigh, tempUnit)} L:
              {formatTemperature(avg.averageLow, tempUnit)}
            </span>
          </div>
        </div>
      </div>
    </GlassCard>
  );
}
