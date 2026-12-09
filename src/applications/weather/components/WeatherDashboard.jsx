import { useEffect, useRef } from "react";
import gsap from "gsap";
import { prefersReducedMotion } from "../../../animations/motionPrefs.js";
import { useWeatherStore } from "../store/weatherStore.js";
import CurrentWeather from "./CurrentWeather.jsx";
import HourlyForecast from "./HourlyForecast.jsx";
import TenDayForecast from "./TenDayForecast.jsx";
import { WeatherAlertBanner } from "./WeatherAlert.jsx";
import {
  AirQualityCard,
  AveragesCard,
  FeelsLikeCard,
  HumidityCard,
  MoonPhaseCard,
  PrecipitationCard,
  PressureCard,
  SunriseSunsetCard,
  UvIndexCard,
  VisibilityCard,
  WindCard,
} from "./WeatherDetailsGrid.jsx";
import WeatherMap from "./WeatherMap.jsx";
import { WeatherDashboardSkeleton, WeatherStatusBanner } from "./WeatherSkeleton.jsx";

export default function WeatherDashboard({
  location,
  weather,
  isLoading,
  error,
  isOnline,
  isStale,
  units,
  onRetry,
}) {
  const containerRef = useRef(null);
  const savedLocations = useWeatherStore((s) => s.savedLocations);
  const currentLocation = useWeatherStore((s) => s.currentLocation);
  const addSavedLocation = useWeatherStore((s) => s.addSavedLocation);
  const setSelectedDayForecast = useWeatherStore((s) => s.setSelectedDayForecast);
  const setActiveAlertModal = useWeatherStore((s) => s.setActiveAlertModal);

  const isSaved =
    currentLocation?.id === location?.id ||
    savedLocations.some((l) => l.id === location?.id);

  const hasWeather = Boolean(weather);

  // Subtle location switch animation respecting reduced-motion preference
  useEffect(() => {
    if (!containerRef.current || prefersReducedMotion() || !hasWeather) return undefined;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        containerRef.current,
        { opacity: 0.72, y: 6 },
        { opacity: 1, y: 0, duration: 0.24, ease: "power2.out", clearProps: "transform" }
      );
    });
    return () => ctx.revert();
  }, [location?.id, hasWeather]);

  if (isLoading && !weather) {
    return <WeatherDashboardSkeleton />;
  }

  if (!weather && error) {
    return (
      <div className="p-6 flex flex-col items-center justify-center text-center text-white min-h-[340px] space-y-3">
        <div className="text-[18px] font-semibold">Unable to Load Weather</div>
        <p className="text-[13px] text-white/75 max-w-md">{error}</p>
        <button
          type="button"
          onClick={onRetry}
          className="px-4 py-1.5 rounded-full bg-[#0a84ff] hover:bg-[#409cff] text-white text-[12.5px] font-semibold transition-colors"
        >
          Try Again
        </button>
      </div>
    );
  }

  if (!weather) {
    return <WeatherDashboardSkeleton />;
  }

  const hasAverages = Boolean(weather.averages);

  return (
    <div ref={containerRef} className="pb-6">
      <WeatherStatusBanner
        isOnline={isOnline}
        error={error}
        isStale={isStale}
        onRetry={onRetry}
      />

      <CurrentWeather
        location={location}
        weather={weather}
        tempUnit={units.temperature}
        isSaved={isSaved}
        onSaveLocation={() => addSavedLocation(location)}
      />

      <div className="px-3.5 sm:px-6 space-y-3.5 max-w-[1160px] mx-auto">
        {/* Official Weather Alerts (shown only when real provider data exists or region notice) */}
        {weather.alertsInfo?.alerts?.length > 0 && (
          <WeatherAlertBanner
            alertsInfo={weather.alertsInfo}
            onOpenAlert={(alert) => setActiveAlertModal(alert)}
          />
        )}

        {/* Hourly Forecast Strip */}
        <HourlyForecast weather={weather} units={units} />

        {/* Primary Bento Grid matching macOS Tahoe Reference */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-start">
          {/* Left Column: 10-Day Forecast + Moon Phase */}
          <div className="lg:col-span-5 space-y-3.5">
            <TenDayForecast
              weather={weather}
              units={units}
              onSelectDay={(day) => setSelectedDayForecast(day)}
            />
            <MoonPhaseCard />
          </div>

          {/* Right Columns: Air Quality, Wind, Interactive Map, and Detail Tiles */}
          <div className="lg:col-span-7 space-y-3.5">
            {/* Upper Right: Air Quality + Wind (Left) & Map (Right) */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5">
              <div className="md:col-span-6 space-y-3.5">
                <AirQualityCard airQuality={weather.airQuality} />
                <WindCard current={weather.current} windUnit={units.wind} />
              </div>

              <div className="md:col-span-6 flex flex-col">
                <WeatherMap
                  key={location?.id}
                  location={location}
                  weather={weather}
                  tempUnit={units.temperature}
                  isOnline={isOnline}
                />
              </div>
            </div>

            {/* Middle/Lower Right Grid: UV, Sunrise, Feels Like, Precipitation, Humidity, Visibility, Pressure, Averages */}
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-4 gap-3.5">
              <UvIndexCard current={weather.current} />
              <SunriseSunsetCard
                daily={weather.daily}
                utcOffsetSeconds={weather.utcOffsetSeconds}
              />
              <FeelsLikeCard current={weather.current} tempUnit={units.temperature} />
              <PrecipitationCard
                current={weather.current}
                daily={weather.daily}
                precipUnit={units.precipitation}
              />
              <HumidityCard current={weather.current} tempUnit={units.temperature} />
              <VisibilityCard current={weather.current} visUnit={units.visibility} />
              <PressureCard current={weather.current} pressureUnit={units.pressure} />
              {hasAverages && (
                <AveragesCard weather={weather} tempUnit={units.temperature} />
              )}
            </div>

            {/* Honest limitation notice when regional official alerts are unsupported */}
            {weather.alertsInfo && weather.alertsInfo.alerts?.length === 0 && !weather.alertsInfo.supported && (
              <WeatherAlertBanner alertsInfo={weather.alertsInfo} />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
