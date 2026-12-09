import { useMemo } from "react";
import { CalendarDays, Droplets, Sunrise, Sunset, Sun, Wind, X } from "lucide-react";
import { useDesktopStore } from "../../../store/desktopStore.js";
import {
  degreesToCompass,
  formatPrecipitation,
  formatTemperature,
  formatWindSpeed,
} from "../services/unitConversions.js";
import {
  classifyUvIndex,
  formatDayName,
  formatTimeInTimezone,
} from "../services/weatherMapper.js";
import { WeatherConditionIcon } from "./WeatherIcons.jsx";

function formatFullDayTitle(dateStr) {
  if (!dateStr) return "";
  try {
    const [y, m, d] = dateStr.split("-").map(Number);
    const utc = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
    return new Intl.DateTimeFormat("en-US", {
      weekday: "long",
      month: "short",
      day: "numeric",
      timeZone: "UTC",
    }).format(utc);
  } catch {
    return dateStr;
  }
}

export function DayForecastDetailModal({ day, units, onClose }) {
  const use24Hour = useDesktopStore((s) => s.use24Hour);
  if (!day) return null;

  const uvInfo = classifyUvIndex(day.uvIndexMaximum);
  const daylightHours = day.daylightDuration
    ? `${Math.floor(day.daylightDuration / 3600)}h ${Math.round((day.daylightDuration % 3600) / 60)}m`
    : null;

  return (
    <div
      onClick={onClose}
      className="absolute inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Forecast details for ${day.date}`}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[380px] rounded-[20px] bg-[#101c3a]/95 border border-white/22 shadow-2xl p-5 text-white space-y-4"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <WeatherConditionIcon code={day.conditionCode} isDay className="w-10 h-10 shrink-0" />
            <div>
              <h3 className="text-[16px] font-semibold">{formatFullDayTitle(day.date)}</h3>
              <p className="text-[12.5px] text-white/75">{day.condition}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close day details"
            className="p-1.5 rounded-full bg-white/10 hover:bg-white/20"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2.5 text-[12px]">
          <div className="rounded-[12px] bg-white/[0.08] border border-white/10 p-3">
            <div className="text-white/60 text-[10.5px] uppercase font-semibold">Temperature</div>
            <div className="text-[16px] font-semibold tabular-nums mt-0.5">
              H:{formatTemperature(day.maximumTemperature, units.temperature)} · L:
              {formatTemperature(day.minimumTemperature, units.temperature)}
            </div>
            {day.apparentMaximum !== undefined && (
              <div className="text-[11px] text-white/65 mt-0.5 tabular-nums">
                Feels {formatTemperature(day.apparentMinimum, units.temperature)} –{" "}
                {formatTemperature(day.apparentMaximum, units.temperature)}
              </div>
            )}
          </div>

          <div className="rounded-[12px] bg-white/[0.08] border border-white/10 p-3">
            <div className="text-white/60 text-[10.5px] uppercase font-semibold flex items-center gap-1">
              <Droplets className="w-3 h-3 text-sky-300" />
              <span>Precipitation</span>
            </div>
            <div className="text-[16px] font-semibold tabular-nums mt-0.5">
              {day.precipitationSum !== undefined
                ? formatPrecipitation(day.precipitationSum, units.precipitation)
                : "—"}
            </div>
            <div className="text-[11px] text-white/65 mt-0.5">
              {day.precipitationProbability !== undefined
                ? `${Math.round(day.precipitationProbability)}% chance`
                : "Probability unavailable"}
            </div>
          </div>

          <div className="rounded-[12px] bg-white/[0.08] border border-white/10 p-3">
            <div className="text-white/60 text-[10.5px] uppercase font-semibold flex items-center gap-1">
              <Wind className="w-3 h-3 text-sky-200" />
              <span>Wind</span>
            </div>
            <div className="text-[14px] font-semibold tabular-nums mt-0.5">
              {formatWindSpeed(day.windSpeedMax, units.wind)}
            </div>
            <div className="text-[11px] text-white/65 mt-0.5">
              Gusts {formatWindSpeed(day.windGustsMax, units.wind)} ·{" "}
              {degreesToCompass(day.windDirectionDominant)}
            </div>
          </div>

          <div className="rounded-[12px] bg-white/[0.08] border border-white/10 p-3">
            <div className="text-white/60 text-[10.5px] uppercase font-semibold flex items-center gap-1">
              <Sun className="w-3 h-3 text-amber-300" />
              <span>Max UV Index</span>
            </div>
            <div className="text-[14px] font-semibold tabular-nums mt-0.5">
              {day.uvIndexMaximum !== undefined ? Math.round(day.uvIndexMaximum) : "—"}{" "}
              {uvInfo ? `(${uvInfo.category})` : ""}
            </div>
            {daylightHours && (
              <div className="text-[11px] text-white/65 mt-0.5">Daylight: {daylightHours}</div>
            )}
          </div>
        </div>

        {(day.sunrise || day.sunset) && (
          <div className="flex items-center justify-between rounded-[12px] bg-white/[0.06] border border-white/10 px-3.5 py-2.5 text-[12px]">
            <span className="flex items-center gap-1.5">
              <Sunrise className="w-4 h-4 text-amber-300" />
              <span>Sunrise: {formatTimeInTimezone(day.sunrise, undefined, use24Hour)}</span>
            </span>
            <span className="flex items-center gap-1.5">
              <Sunset className="w-4 h-4 text-orange-300" />
              <span>Sunset: {formatTimeInTimezone(day.sunset, undefined, use24Hour)}</span>
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

export default function TenDayForecast({ weather, units, onSelectDay }) {
  const daily = useMemo(() => weather?.daily || [], [weather?.daily]);
  const currentTemp = weather?.current?.temperature;

  const { periodMin, periodMax } = useMemo(() => {
    if (daily.length === 0) return { periodMin: 0, periodMax: 1 };
    let min = Infinity;
    let max = -Infinity;
    for (const d of daily) {
      if (d.minimumTemperature < min) min = d.minimumTemperature;
      if (d.maximumTemperature > max) max = d.maximumTemperature;
    }
    if (!Number.isFinite(min) || !Number.isFinite(max)) return { periodMin: 0, periodMax: 1 };
    return { periodMin: min, periodMax: max };
  }, [daily]);

  if (daily.length === 0) return null;

  const span = Math.max(1, periodMax - periodMin);

  return (
    <section
      aria-label="10-Day Forecast"
      className="rounded-[18px] bg-[#0e1a36]/55 backdrop-blur-xl border border-white/14 shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_12px_32px_rgba(0,0,0,0.2)] text-white p-3.5 sm:p-4 flex flex-col"
    >
      <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-white/60 pb-2 border-b border-white/12">
        <CalendarDays className="w-3.5 h-3.5" />
        <span>{daily.length}-Day Forecast</span>
      </div>

      <div className="divide-y divide-white/[0.08]">
        {daily.map((day, idx) => {
          const leftPct = Math.max(
            0,
            Math.min(94, ((day.minimumTemperature - periodMin) / span) * 100)
          );
          const rawWidthPct = ((day.maximumTemperature - day.minimumTemperature) / span) * 100;
          const widthPct = Math.max(6, Math.min(100 - leftPct, rawWidthPct));

          let currentDotPct = null;
          if (idx === 0 && typeof currentTemp === "number" && Number.isFinite(currentTemp)) {
            const rawDot = ((currentTemp - periodMin) / span) * 100;
            currentDotPct = Math.max(leftPct, Math.min(leftPct + widthPct, rawDot));
          }

          const precipProb =
            day.precipitationProbability !== undefined && day.precipitationProbability >= 15
              ? Math.round(day.precipitationProbability)
              : null;

          return (
            <button
              key={day.date}
              type="button"
              onClick={() => onSelectDay?.(day)}
              className="w-full py-2.5 px-1 flex items-center gap-2.5 sm:gap-3 text-left hover:bg-white/[0.07] rounded-[10px] transition-colors"
            >
              <span className="w-12 text-[13.5px] font-medium shrink-0">
                {formatDayName(day.date, idx)}
              </span>

              <div className="w-9 flex flex-col items-center justify-center shrink-0">
                <WeatherConditionIcon code={day.conditionCode} isDay className="w-5 h-5" />
                {precipProb !== null && (
                  <span className="text-[10px] font-semibold text-sky-300 leading-none mt-0.5 tabular-nums">
                    {precipProb}%
                  </span>
                )}
              </div>

              <span className="w-8 text-right text-[13.5px] font-medium text-white/60 tabular-nums shrink-0">
                {formatTemperature(day.minimumTemperature, units.temperature)}
              </span>

              {/* Global-Scaled Temperature Range Bar */}
              <div className="flex-1 h-1.5 rounded-full bg-white/12 relative overflow-visible min-w-[60px]">
                <div
                  className="absolute top-0 bottom-0 rounded-full"
                  style={{
                    left: `${leftPct}%`,
                    width: `${widthPct}%`,
                    background: "linear-gradient(90deg, #38bdf8 0%, #4ade80 42%, #facc15 76%, #fb923c 100%)",
                  }}
                />
                {currentDotPct !== null && (
                  <span
                    className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-2.5 h-2.5 rounded-full bg-white border-2 border-[#0e1a36] shadow-[0_0_6px_rgba(255,255,255,0.85)]"
                    style={{ left: `${currentDotPct}%` }}
                  />
                )}
              </div>

              <span className="w-8 text-right text-[13.5px] font-semibold tabular-nums shrink-0">
                {formatTemperature(day.maximumTemperature, units.temperature)}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
