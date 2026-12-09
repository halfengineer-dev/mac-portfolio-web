import { useMemo, useRef } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useDesktopStore } from "../../../store/desktopStore.js";
import { formatTemperature, formatWindSpeed } from "../services/unitConversions.js";
import {
  buildHourlySummary,
  formatHourLabel,
  formatTimeInTimezone,
} from "../services/weatherMapper.js";
import { WeatherConditionIcon } from "./WeatherIcons.jsx";

function buildTimelineWithSunEvents(hourly = [], daily = [], use24Hour = false) {
  const next24 = hourly.slice(0, 24);
  if (next24.length === 0) return [];

  const firstTime = next24[0].time;
  const lastTime = next24[next24.length - 1].time;

  // Collect real sunrise/sunset events from today & tomorrow that fall inside [firstTime, lastTime]
  const sunEvents = [];
  for (const day of daily.slice(0, 2)) {
    if (day?.sunrise && day.sunrise >= firstTime && day.sunrise <= lastTime) {
      sunEvents.push({
        kind: "sun",
        eventType: "sunrise",
        time: day.sunrise,
        label: formatTimeInTimezone(day.sunrise, undefined, use24Hour),
        caption: "Sunrise",
      });
    }
    if (day?.sunset && day.sunset >= firstTime && day.sunset <= lastTime) {
      sunEvents.push({
        kind: "sun",
        eventType: "sunset",
        time: day.sunset,
        label: formatTimeInTimezone(day.sunset, undefined, use24Hour),
        caption: "Sunset",
      });
    }
  }

  const timeline = next24.map((slot, idx) => ({
    kind: "hour",
    key: `hr-${slot.time}`,
    time: slot.time,
    isNow: idx === 0,
    label: idx === 0 ? "Now" : formatHourLabel(slot.time, use24Hour),
    slot,
  }));

  for (const evt of sunEvents) {
    timeline.push({
      ...evt,
      key: `sun-${evt.eventType}-${evt.time}`,
    });
  }

  timeline.sort((a, b) => a.time.localeCompare(b.time));
  return timeline;
}

export default function HourlyForecast({ weather, units }) {
  const use24Hour = useDesktopStore((s) => s.use24Hour);
  const scrollRef = useRef(null);

  const hourly = weather?.hourly;
  const current = weather?.current;
  const daily = weather?.daily;

  const summary = useMemo(
    () =>
      buildHourlySummary(hourly, current, (kmh) =>
        formatWindSpeed(kmh, units.wind)
      ),
    [hourly, current, units.wind]
  );

  const timeline = useMemo(
    () => buildTimelineWithSunEvents(hourly, daily, use24Hour),
    [hourly, daily, use24Hour]
  );

  const scrollBy = (delta) => {
    scrollRef.current?.scrollBy({ left: delta, behavior: "smooth" });
  };

  if (timeline.length === 0) return null;

  return (
    <section
      aria-label="Hourly Forecast"
      className="group/hourly relative rounded-[18px] bg-[#0e1a36]/55 backdrop-blur-xl border border-white/14 shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_12px_32px_rgba(0,0,0,0.2)] text-white overflow-hidden"
    >
      <div className="px-4 py-2.5 text-[12px] text-white/90 border-b border-white/12 leading-snug">
        {summary}
      </div>

      <div className="relative">
        <button
          type="button"
          onClick={() => scrollBy(-240)}
          aria-label="Scroll hourly forecast left"
          className="hidden sm:flex opacity-0 group-hover/hourly:opacity-100 transition-opacity absolute left-1.5 top-1/2 -translate-y-1/2 z-10 w-6 h-6 rounded-full bg-slate-900/75 border border-white/20 items-center justify-center text-white/85 hover:text-white"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
        </button>

        <div
          ref={scrollRef}
          className="flex items-stretch gap-1 sm:gap-2 px-3 py-3 overflow-x-auto os-scroll snap-x"
        >
          {timeline.map((item) => {
            if (item.kind === "sun") {
              return (
                <div
                  key={item.key}
                  className="flex flex-col items-center justify-between min-w-[62px] py-1 px-1.5 rounded-[12px] shrink-0 snap-start"
                >
                  <span className="text-[11.5px] font-semibold text-white/95 whitespace-nowrap">
                    {item.label}
                  </span>
                  <div className="my-1.5 flex items-center justify-center h-7">
                    <WeatherConditionIcon iconKey={item.eventType} className="w-6 h-6" />
                  </div>
                  <span className="text-[12px] font-medium text-white/95 whitespace-nowrap">
                    {item.caption}
                  </span>
                </div>
              );
            }

            const { slot, isNow, label } = item;
            const precipProb =
              slot.precipitationProbability !== undefined && slot.precipitationProbability >= 15
                ? Math.round(slot.precipitationProbability)
                : null;

            return (
              <div
                key={item.key}
                className={`flex flex-col items-center justify-between min-w-[52px] py-1 px-1.5 rounded-[12px] shrink-0 snap-start ${
                  isNow ? "bg-white/[0.12] ring-1 ring-white/20" : ""
                }`}
              >
                <span className={`text-[12px] ${isNow ? "font-bold" : "font-medium text-white/85"}`}>
                  {label}
                </span>

                <div className="my-1 flex flex-col items-center justify-center min-h-[32px]">
                  <WeatherConditionIcon
                    code={slot.conditionCode}
                    isDay={slot.isDay}
                    className="w-6 h-6"
                  />
                  {precipProb !== null && (
                    <span className="text-[10px] font-semibold text-sky-300 leading-none mt-0.5 tabular-nums">
                      {precipProb}%
                    </span>
                  )}
                </div>

                <span className="text-[14px] font-semibold tabular-nums">
                  {formatTemperature(slot.temperature, units.temperature)}
                </span>
              </div>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => scrollBy(240)}
          aria-label="Scroll hourly forecast right"
          className="hidden sm:flex opacity-0 group-hover/hourly:opacity-100 transition-opacity absolute right-1.5 top-1/2 -translate-y-1/2 z-10 w-6 h-6 rounded-full bg-slate-900/75 border border-white/20 items-center justify-center text-white/85 hover:text-white"
        >
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </section>
  );
}
