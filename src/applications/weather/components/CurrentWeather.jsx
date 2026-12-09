import { BookmarkPlus, Check, Navigation } from "lucide-react";
import { useDesktopStore } from "../../../store/desktopStore.js";
import { formatTemperature } from "../services/unitConversions.js";
import { formatTimeInTimezone } from "../services/weatherMapper.js";
import { WeatherConditionIcon } from "./WeatherIcons.jsx";

export default function CurrentWeather({
  location,
  weather,
  tempUnit,
  isSaved,
  onSaveLocation,
}) {
  const use24Hour = useDesktopStore((s) => s.use24Hour);
  const cur = weather?.current;
  const today = weather?.daily?.[0];

  const displayTemp = cur ? formatTemperature(cur.temperature, tempUnit) : "—";
  const highTemp = today ? formatTemperature(today.maximumTemperature, tempUnit) : "—";
  const lowTemp = today ? formatTemperature(today.minimumTemperature, tempUnit) : "—";
  const feelsLike =
    cur?.feelsLike !== undefined ? formatTemperature(cur.feelsLike, tempUnit) : null;

  const updatedLabel = cur?.updatedAt
    ? formatTimeInTimezone(cur.updatedAt, undefined, use24Hour)
    : null;

  const headerTag = location?.isCurrentLocation
    ? "MY LOCATION"
    : location?.isFallback
    ? "DEFAULT LOCATION"
    : [location?.region, location?.country].filter(Boolean).join(", ").toUpperCase() || "LOCATION";

  return (
    <header className="flex flex-col items-center text-center text-white pt-1 pb-4 px-4 select-none">
      <div className="flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.14em] uppercase text-white/85">
        {location?.isCurrentLocation && <Navigation className="w-2.5 h-2.5 fill-current" />}
        <span>{headerTag}</span>
      </div>

      <h1 className="text-[28px] sm:text-[34px] font-normal tracking-tight leading-tight mt-0.5 drop-shadow-[0_2px_10px_rgba(0,0,0,0.3)]">
        {location?.name || "Weather"}
      </h1>

      <div
        data-weather-hero-temp
        className="text-[74px] sm:text-[86px] font-extralight leading-none tracking-[-0.04em] tabular-nums pl-4 my-0.5 drop-shadow-[0_4px_18px_rgba(0,0,0,0.28)]"
      >
        {displayTemp}
      </div>

      <div className="flex items-center justify-center gap-2 text-[17px] font-medium text-white/95">
        {cur && (
          <WeatherConditionIcon
            code={cur.conditionCode}
            isDay={cur.isDay}
            className="w-5 h-5 shrink-0"
          />
        )}
        <span>{cur?.condition || "Loading…"}</span>
      </div>

      <div className="flex items-center gap-3 text-[14px] font-medium text-white/90 tabular-nums mt-0.5">
        <span>H:{highTemp}</span>
        <span>L:{lowTemp}</span>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2.5 mt-2 text-[11px] text-white/65">
        {feelsLike && <span>Feels like {feelsLike}</span>}
        {updatedLabel && (
          <>
            {feelsLike && <span aria-hidden="true">·</span>}
            <span>Updated {updatedLabel}</span>
          </>
        )}
        {!location?.isCurrentLocation && !isSaved && onSaveLocation && (
          <button
            type="button"
            onClick={onSaveLocation}
            className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/18 hover:bg-white/28 text-white font-medium transition-colors"
          >
            <BookmarkPlus className="w-3 h-3" />
            <span>Add to Saved</span>
          </button>
        )}
        {!location?.isCurrentLocation && isSaved && (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/10 text-white/80">
            <Check className="w-3 h-3 text-emerald-300" />
            <span>Saved</span>
          </span>
        )}
      </div>
    </header>
  );
}
