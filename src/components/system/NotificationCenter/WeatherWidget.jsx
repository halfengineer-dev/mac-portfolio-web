import { useEffect } from "react";
import { Droplets, MapPin, Navigation, RefreshCw, Wind } from "lucide-react";
import { WeatherConditionIcon } from "../../../applications/weather/components/WeatherIcons";
import {
  formatTemperature,
  formatWindSpeed,
} from "../../../applications/weather/services/unitConversions";
import { formatDayName } from "../../../applications/weather/services/weatherMapper";
import { useWeatherStore } from "../../../applications/weather/store/weatherStore";
import { FALLBACK_LOCATION } from "../../../applications/weather/types/weather.types";
import { useDesktopStore } from "../../../store/desktopStore";

export default function WeatherWidget() {
  const temperatureUnit = useDesktopStore((s) => s.temperatureUnit);
  const toggleTemperatureUnit = useDesktopStore((s) => s.toggleTemperatureUnit);
  const openWindow = useDesktopStore((s) => s.openWindow);
  const closeNotificationCenter = useDesktopStore((s) => s.closeNotificationCenter);

  const selectedLocationId = useWeatherStore((s) => s.selectedLocationId);
  const currentLocation = useWeatherStore((s) => s.currentLocation);
  const savedLocations = useWeatherStore((s) => s.savedLocations);
  const previewLocation = useWeatherStore((s) => s.previewLocation);
  const weatherByLocationId = useWeatherStore((s) => s.weatherByLocationId);
  const loadingByLocationId = useWeatherStore((s) => s.loadingByLocationId);
  const units = useWeatherStore((s) => s.units);
  const isOnline = useWeatherStore((s) => s.isOnline);
  const refreshWidgetLocation = useWeatherStore((s) => s.refreshWidgetLocation);
  const ensureWeatherForLocation = useWeatherStore((s) => s.ensureWeatherForLocation);

  useEffect(() => {
    refreshWidgetLocation();
  }, [selectedLocationId, refreshWidgetLocation]);

  const activeLocation =
    [currentLocation, ...savedLocations, previewLocation]
      .filter(Boolean)
      .find((l) => l.id === selectedLocationId) ||
    currentLocation ||
    savedLocations[0] ||
    FALLBACK_LOCATION;

  const weather = weatherByLocationId[activeLocation.id] || null;
  const isLoading = Boolean(loadingByLocationId[activeLocation.id]);
  const cur = weather?.current;
  const daily = weather?.daily || [];
  const today = daily[0];

  const handleOpenWeather = () => {
    closeNotificationCenter();
    openWindow("weather");
  };

  return (
    <section
      aria-label="Weather widget"
      onClick={handleOpenWeather}
      className="cursor-pointer rounded-[18px] p-4 text-white border border-white/35 shadow-[inset_0_1px_0_rgba(255,255,255,0.45),0_12px_28px_rgba(20,70,150,0.28)] bg-gradient-to-br from-[#277be6]/90 via-[#3b91f0]/85 to-[#67b5ff]/85 dark:from-[#17335c]/90 dark:via-[#1d4476]/88 dark:to-[#275a94]/88 backdrop-blur-md hover:brightness-105 transition-all"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1 text-[12px] font-semibold">
            {activeLocation.isCurrentLocation ? (
              <Navigation className="w-3 h-3 fill-current shrink-0" />
            ) : (
              <MapPin className="w-3 h-3 shrink-0" />
            )}
            <span className="truncate">{activeLocation.name}</span>
          </div>
          <div className="text-[30px] font-light leading-tight tracking-tight tabular-nums mt-0.5">
            {cur ? formatTemperature(cur.temperature, temperatureUnit) : "—"}
          </div>
        </div>

        <div className="flex flex-col items-end gap-1 shrink-0">
          <div className="flex items-center gap-1.5">
            <span className="text-[10px] font-medium px-1.5 py-0.5 rounded-full bg-white/18">
              {!isOnline ? "Cached" : weather ? "Live" : "Loading"}
            </span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                ensureWeatherForLocation(activeLocation, { force: true });
              }}
              aria-label="Refresh weather"
              className="p-1 rounded-full bg-white/18 hover:bg-white/30"
            >
              <RefreshCw className={`w-2.5 h-2.5 ${isLoading ? "animate-spin" : ""}`} />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                toggleTemperatureUnit();
              }}
              aria-label="Toggle Celsius or Fahrenheit"
              className="text-[10.5px] font-semibold px-1.5 py-0.5 rounded-full bg-white/22 hover:bg-white/32"
            >
              °{temperatureUnit}
            </button>
          </div>
          <div className="flex items-center gap-1.5 mt-1">
            <WeatherConditionIcon
              code={cur?.conditionCode ?? 0}
              isDay={cur?.isDay ?? true}
              className="w-5 h-5"
            />
            <span className="text-[12px] font-medium">{cur?.condition || "Loading…"}</span>
          </div>
          {today && (
            <div className="text-[11px] opacity-85 tabular-nums">
              H:{formatTemperature(today.maximumTemperature, temperatureUnit)} L:
              {formatTemperature(today.minimumTemperature, temperatureUnit)}
            </div>
          )}
        </div>
      </div>

      {/* Metrics + 4-day Forecast */}
      <div className="mt-3 pt-2.5 border-t border-white/20 flex items-center justify-between gap-2">
        <div className="flex items-center gap-3 text-[11px] opacity-90">
          <span className="flex items-center gap-1">
            <Droplets className="w-3 h-3" />
            {cur?.humidity !== undefined ? `${Math.round(cur.humidity)}%` : "—"}
          </span>
          <span className="flex items-center gap-1">
            <Wind className="w-3 h-3" />
            {formatWindSpeed(cur?.windSpeed, units.wind)}
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          {daily.slice(0, 4).map((day, idx) => (
            <div key={day.date} className="flex flex-col items-center text-[10.5px]">
              <span className="opacity-80">
                {idx === 0 ? "Now" : formatDayName(day.date, idx)}
              </span>
              <WeatherConditionIcon code={day.conditionCode} isDay className="w-3.5 h-3.5 my-0.5" />
              <span className="font-medium tabular-nums">
                {formatTemperature(day.maximumTemperature, temperatureUnit)}
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
