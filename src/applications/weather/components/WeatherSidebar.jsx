import { LocateFixed, Navigation, PanelLeft, Plus, Trash2, X } from "lucide-react";
import { useWindowFrameControls } from "../../../components/windows/windowControlsContext.js";
import { useDesktopStore } from "../../../store/desktopStore.js";
import { formatTemperature } from "../services/unitConversions.js";
import { getLocationLocalClockLabel } from "../services/weatherMapper.js";
import { useWeatherStore } from "../store/weatherStore.js";
import { FALLBACK_LOCATION } from "../types/weather.types.js";
import WeatherSearch from "./WeatherSearch.jsx";

function LocationCard({
  location,
  weather,
  isSelected,
  isCurrent,
  isPreview,
  tempUnit,
  use24Hour,
  onSelect,
  onRemove,
  onSavePreview,
}) {
  const temp = weather?.current ? formatTemperature(weather.current.temperature, tempUnit) : "—";
  const condition = weather?.current?.condition || (weather ? "—" : "Loading…");
  const today = weather?.daily?.[0];
  const high = today ? formatTemperature(today.maximumTemperature, tempUnit) : "—";
  const low = today ? formatTemperature(today.minimumTemperature, tempUnit) : "—";

  const localTime =
    weather?.utcOffsetSeconds !== undefined
      ? getLocationLocalClockLabel(weather.utcOffsetSeconds, use24Hour)
      : null;

  const subtitle = isCurrent
    ? "My Location"
    : location.isFallback
    ? `${localTime ? `${localTime} · ` : ""}Default City`
    : [localTime, location.region || location.country].filter(Boolean).join(" · ");

  return (
    <div
      className={`group relative rounded-[14px] transition-all border ${
        isSelected
          ? "bg-white/[0.17] border-white/30 shadow-[0_6px_18px_rgba(0,0,0,0.22)]"
          : "bg-white/[0.06] hover:bg-white/[0.11] border-white/10"
      }`}
    >
      <button
        type="button"
        onClick={onSelect}
        className="w-full p-3 text-left flex flex-col justify-between gap-2.5"
      >
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-1 text-[13.5px] font-semibold text-white truncate">
              <span className="truncate">{location.name}</span>
              {isCurrent && <Navigation className="w-2.5 h-2.5 fill-current shrink-0 opacity-90" />}
            </div>
            <div className="text-[11px] text-white/65 truncate mt-0.5">{subtitle}</div>
          </div>

          <div className="text-[28px] font-light leading-none tracking-tight text-white tabular-nums shrink-0">
            {temp}
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 text-[11px]">
          <span className="text-white/80 truncate">{condition}</span>
          <span className="text-white/75 tabular-nums shrink-0">
            H:{high} L:{low}
          </span>
        </div>
      </button>

      {isPreview && onSavePreview && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onSavePreview();
          }}
          title="Save location"
          className="absolute top-2 right-2 px-1.5 py-0.5 rounded-full bg-sky-500/80 hover:bg-sky-500 text-white text-[10px] font-semibold flex items-center gap-0.5 shadow-sm"
        >
          <Plus className="w-2.5 h-2.5" />
          <span>Add</span>
        </button>
      )}

      {!isCurrent && !isPreview && onRemove && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onRemove();
          }}
          aria-label={`Remove ${location.name}`}
          title={`Remove ${location.name}`}
          className="opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-slate-900/90 border border-white/25 text-white/80 hover:text-rose-300 flex items-center justify-center shadow-md"
        >
          <Trash2 className="w-2.5 h-2.5" />
        </button>
      )}
    </div>
  );
}

export default function WeatherSidebar({
  mobile = false,
  onCloseMobile,
  searchInputRef,
  onToggleSidebar,
}) {
  const controls = useWindowFrameControls();
  const use24Hour = useDesktopStore((s) => s.use24Hour);

  const currentLocation = useWeatherStore((s) => s.currentLocation);
  const savedLocations = useWeatherStore((s) => s.savedLocations);
  const previewLocation = useWeatherStore((s) => s.previewLocation);
  const selectedLocationId = useWeatherStore((s) => s.selectedLocationId);
  const weatherByLocationId = useWeatherStore((s) => s.weatherByLocationId);
  const units = useWeatherStore((s) => s.units);
  const geolocationStatus = useWeatherStore((s) => s.geolocationStatus);
  const geolocationError = useWeatherStore((s) => s.geolocationError);

  const selectLocation = useWeatherStore((s) => s.selectLocation);
  const addSavedLocation = useWeatherStore((s) => s.addSavedLocation);
  const removeSavedLocation = useWeatherStore((s) => s.removeSavedLocation);
  const detectCurrentLocation = useWeatherStore((s) => s.detectCurrentLocation);

  const handleSelect = (id) => {
    selectLocation(id);
    if (mobile) onCloseMobile?.();
  };

  const hasSavedOrCurrent =
    Boolean(currentLocation) || savedLocations.length > 0 || Boolean(previewLocation);

  return (
    <aside
      aria-label="Weather Locations Sidebar"
      className={`${
        mobile
          ? "w-full h-full bg-[#0d172e]/96 backdrop-blur-2xl"
          : "w-[228px] lg:w-[252px] shrink-0 bg-[#0b1328]/58 backdrop-blur-2xl border-r border-white/12"
      } flex flex-col overflow-hidden text-white select-none`}
    >
      {/* Unified macOS Window Chrome Header (Traffic Lights + Sidebar Toggle) */}
      {!mobile ? (
        <div
          onPointerDown={controls?.onHeaderPointerDown}
          onDoubleClick={controls?.onToggleMaximize}
          className="h-[42px] px-3.5 flex items-center justify-between shrink-0 cursor-default"
        >
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label="Close Weather"
              onClick={controls?.onClose}
              className="w-3 h-3 rounded-full bg-[#ff5f57] hover:brightness-90 border border-black/15 flex items-center justify-center group"
            >
              <span className="text-[9px] font-bold text-black/65 opacity-0 group-hover:opacity-100 leading-none">
                ×
              </span>
            </button>
            <button
              type="button"
              aria-label="Minimize Weather"
              onClick={controls?.onMinimize}
              className="w-3 h-3 rounded-full bg-[#febc2e] hover:brightness-90 border border-black/15 flex items-center justify-center group"
            >
              <span className="text-[9px] font-bold text-black/65 opacity-0 group-hover:opacity-100 leading-none">
                −
              </span>
            </button>
            <button
              type="button"
              aria-label={controls?.isMaximized ? "Exit Full Screen" : "Enter Full Screen"}
              onClick={controls?.onToggleMaximize}
              className="w-3 h-3 rounded-full bg-[#28c840] hover:brightness-90 border border-black/15 flex items-center justify-center group"
            >
              <span className="text-[8px] font-bold text-black/65 opacity-0 group-hover:opacity-100 leading-none">
                +
              </span>
            </button>
          </div>

          <button
            type="button"
            onClick={onToggleSidebar}
            aria-label="Hide sidebar"
            title="Hide Sidebar"
            className="p-1.5 rounded-[8px] text-white/75 hover:text-white hover:bg-white/12 transition-colors"
          >
            <PanelLeft className="w-4 h-4" />
          </button>
        </div>
      ) : (
        <div className="px-4 py-3 border-b border-white/12 flex items-center justify-between shrink-0">
          <span className="text-[15px] font-semibold">Locations</span>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close locations drawer"
            className="p-1.5 rounded-full bg-white/10 hover:bg-white/20"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Search Bar */}
      <div className="px-3 pb-2.5 pt-1 shrink-0">
        <WeatherSearch
          inputRef={searchInputRef}
          onSelectCity={() => {
            if (mobile) onCloseMobile?.();
          }}
        />
      </div>

      {/* Geolocation Prompt / Status Banner when not granted */}
      {!currentLocation && (
        <div className="px-3 pb-2 shrink-0">
          <div className="rounded-[12px] bg-white/[0.07] border border-white/12 px-2.5 py-2 text-[11px] text-white/80 space-y-1.5">
            <div className="leading-snug">
              {geolocationStatus === "prompting"
                ? "Detecting your current location…"
                : geolocationError ||
                  "Enable location access for local weather, or search any city above."}
            </div>
            {geolocationStatus !== "prompting" && (
              <button
                type="button"
                onClick={() => detectCurrentLocation({ force: true })}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-sky-300 hover:text-sky-200"
              >
                <LocateFixed className="w-3 h-3" />
                <span>Use My Location</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Independently Scrollable Locations List */}
      <div className="flex-1 min-h-0 overflow-y-auto os-scroll px-3 pb-3 space-y-2">
        {currentLocation && (
          <LocationCard
            location={currentLocation}
            weather={weatherByLocationId[currentLocation.id]}
            isSelected={selectedLocationId === currentLocation.id}
            isCurrent
            tempUnit={units.temperature}
            use24Hour={use24Hour}
            onSelect={() => handleSelect(currentLocation.id)}
          />
        )}

        {previewLocation &&
          previewLocation.id !== currentLocation?.id &&
          !savedLocations.some((l) => l.id === previewLocation.id) && (
            <LocationCard
              location={previewLocation}
              weather={weatherByLocationId[previewLocation.id]}
              isSelected={selectedLocationId === previewLocation.id}
              isPreview
              tempUnit={units.temperature}
              use24Hour={use24Hour}
              onSelect={() => handleSelect(previewLocation.id)}
              onSavePreview={() => addSavedLocation(previewLocation)}
            />
          )}

        {savedLocations.map((loc) => (
          <LocationCard
            key={loc.id}
            location={loc}
            weather={weatherByLocationId[loc.id]}
            isSelected={selectedLocationId === loc.id}
            tempUnit={units.temperature}
            use24Hour={use24Hour}
            onSelect={() => handleSelect(loc.id)}
            onRemove={() => removeSavedLocation(loc.id)}
          />
        ))}

        {!hasSavedOrCurrent && (
          <div className="rounded-[14px] bg-white/[0.06] border border-white/10 p-3 text-center space-y-2">
            <div className="text-[12px] text-white/70">No saved locations yet.</div>
            <button
              type="button"
              onClick={() => handleSelect(FALLBACK_LOCATION.id)}
              className="text-[11px] font-semibold text-sky-300 hover:underline"
            >
              Load {FALLBACK_LOCATION.name}
            </button>
          </div>
        )}
      </div>
    </aside>
  );
}
