import { useEffect, useRef, useState } from "react";
import { MapPin, PanelLeft, RefreshCw, SlidersHorizontal, X } from "lucide-react";
import WindowFrame from "../../../components/windows/WindowFrame.jsx";
import { useWindowFrameControls } from "../../../components/windows/windowControlsContext.js";
import { useDesktopStore } from "../../../store/desktopStore.js";
import { useWeather } from "../hooks/useWeather.js";
import { useWeatherLocations } from "../hooks/useWeatherLocations.js";
import { mapWmoCode } from "../services/weatherMapper.js";
import { useWeatherStore } from "../store/weatherStore.js";
import { DayForecastDetailModal } from "./TenDayForecast.jsx";
import { WeatherAlertModal } from "./WeatherAlert.jsx";
import WeatherAppIcon from "./WeatherAppIcon.jsx";
import WeatherDashboard from "./WeatherDashboard.jsx";
import WeatherSettingsModal from "./WeatherSettingsModal.jsx";
import WeatherSidebar from "./WeatherSidebar.jsx";

function WeatherMainToolbar({
  sidebarOpen,
  onToggleSidebar,
  isLoading,
  onRefresh,
  units,
  onToggleTempUnit,
  onOpenSettings,
  isMobile = false,
  onCloseMobileWindow,
  onOpenMobileDrawer,
}) {
  const controls = useWindowFrameControls();

  return (
    <div
      onPointerDown={!isMobile ? controls?.onHeaderPointerDown : undefined}
      onDoubleClick={!isMobile ? controls?.onToggleMaximize : undefined}
      className="h-[42px] px-3.5 flex items-center justify-between gap-2 shrink-0 select-none z-20"
    >
      <div className="flex items-center gap-2">
        {isMobile ? (
          <>
            <button
              type="button"
              onClick={onCloseMobileWindow}
              aria-label="Close Weather"
              className="px-2.5 py-1 rounded-full bg-white/12 hover:bg-white/20 text-white text-[12px] font-medium flex items-center gap-1"
            >
              <X className="w-3.5 h-3.5" />
              <span>Desktop</span>
            </button>
            <button
              type="button"
              onClick={onOpenMobileDrawer}
              aria-label="Open Locations"
              className="px-2.5 py-1 rounded-full bg-white/12 hover:bg-white/20 text-white text-[12px] font-medium flex items-center gap-1"
            >
              <MapPin className="w-3.5 h-3.5" />
              <span>Locations</span>
            </button>
          </>
        ) : (
          !sidebarOpen && (
            <div className="flex items-center gap-2.5">
              <div className="flex items-center gap-2 mr-1">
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
                aria-label="Show sidebar"
                title="Show Sidebar"
                className="p-1.5 rounded-[8px] text-white/80 hover:text-white hover:bg-white/12 transition-colors"
              >
                <PanelLeft className="w-4 h-4" />
              </button>
            </div>
          )
        )}
      </div>

      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={onToggleTempUnit}
          aria-label={`Switch temperature unit to °${units.temperature === "C" ? "F" : "C"}`}
          title="Switch °C / °F"
          className="h-7 px-2.5 rounded-full bg-white/12 hover:bg-white/22 border border-white/15 text-[11.5px] font-semibold text-white transition-colors"
        >
          °{units.temperature}
        </button>

        <button
          type="button"
          onClick={onRefresh}
          disabled={isLoading}
          aria-label="Refresh weather"
          title="Refresh Weather"
          className="w-7 h-7 rounded-full bg-white/12 hover:bg-white/22 border border-white/15 flex items-center justify-center text-white disabled:opacity-50 transition-colors"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? "animate-spin" : ""}`} />
        </button>

        <button
          type="button"
          onClick={onOpenSettings}
          aria-label="Weather Preferences"
          title="Units & Preferences"
          className="w-7 h-7 rounded-full bg-white/12 hover:bg-white/22 border border-white/15 flex items-center justify-center text-white transition-colors"
        >
          <SlidersHorizontal className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}

function WeatherShellContent({ isMobile = false }) {
  useWeatherLocations({ autoDetectOnFirstLaunch: true });
  const {
    activeLocation,
    activeWeather,
    isLoading,
    error,
    isOnline,
    units,
    refreshActive,
  } = useWeather({ autoRefresh: true });

  const sidebarOpen = useWeatherStore((s) => s.sidebarOpen);
  const toggleSidebar = useWeatherStore((s) => s.toggleSidebar);
  const setUnit = useWeatherStore((s) => s.setUnit);
  const isSettingsOpen = useWeatherStore((s) => s.isSettingsOpen);
  const setSettingsOpen = useWeatherStore((s) => s.setSettingsOpen);
  const selectedDayForecast = useWeatherStore((s) => s.selectedDayForecast);
  const setSelectedDayForecast = useWeatherStore((s) => s.setSelectedDayForecast);
  const activeAlertModal = useWeatherStore((s) => s.activeAlertModal);
  const setActiveAlertModal = useWeatherStore((s) => s.setActiveAlertModal);
  const isWeatherStale = useWeatherStore((s) => s.isWeatherStale);

  const closeWindow = useDesktopStore((s) => s.closeWindow);
  const focusedWindowId = useDesktopStore((s) => s.focusedWindowId);

  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const searchInputRef = useRef(null);

  // Scoped Weather keyboard shortcuts (Cmd+F search, Cmd+R refresh)
  useEffect(() => {
    const onKeyDown = (e) => {
      const desktop = useDesktopStore.getState();
      if (desktop.focusedWindowId !== "weather") return;
      if (desktop.isSpotlightOpen || desktop.isNotificationCenterOpen || desktop.isControlCenterOpen) return;

      if (e.key === "Escape") {
        if (selectedDayForecast) {
          e.preventDefault();
          setSelectedDayForecast(null);
          return;
        }
        if (activeAlertModal) {
          e.preventDefault();
          setActiveAlertModal(null);
          return;
        }
        if (isSettingsOpen) {
          e.preventDefault();
          setSettingsOpen(false);
          return;
        }
        if (mobileDrawerOpen) {
          e.preventDefault();
          setMobileDrawerOpen(false);
        }
        return;
      }

      const mod = e.metaKey || e.ctrlKey;
      if (!mod) return;
      const key = e.key.toLowerCase();
      if (key === "f" && !e.shiftKey) {
        e.preventDefault();
        if (!sidebarOpen && !isMobile) toggleSidebar();
        setTimeout(() => searchInputRef.current?.focus(), 40);
      } else if (key === "r" && !e.shiftKey) {
        e.preventDefault();
        refreshActive();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    selectedDayForecast,
    activeAlertModal,
    isSettingsOpen,
    mobileDrawerOpen,
    sidebarOpen,
    isMobile,
    toggleSidebar,
    setSelectedDayForecast,
    setActiveAlertModal,
    setSettingsOpen,
    refreshActive,
  ]);

  const isDay = activeWeather?.current?.isDay ?? false;
  const conditionCategory = activeWeather?.current
    ? mapWmoCode(activeWeather.current.conditionCode).category
    : "clear";

  const isStale = Boolean(activeWeather && isWeatherStale(activeLocation.id));

  const dayOverlayClass =
    conditionCategory === "storm" || conditionCategory === "rain"
      ? "bg-gradient-to-b from-[#0a1b3a]/68 via-[#0e2246]/68 to-[#09142b]/82"
      : conditionCategory === "cloudy" || conditionCategory === "fog"
      ? "bg-gradient-to-b from-[#11284d]/58 via-[#13294d]/60 to-[#0a1730]/78"
      : "bg-gradient-to-b from-[#0b2754]/42 via-[#0d2754]/48 to-[#091a3a]/72";

  return (
    <div
      data-weather-active={focusedWindowId === "weather"}
      className="relative flex-1 min-h-0 flex overflow-hidden bg-[#091328]"
    >
      {/* Atmospheric Day & Night Background Assets */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <img
          src="/images/weather-night.png"
          alt=""
          className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-700 ${
            isDay ? "opacity-0" : "opacity-100"
          }`}
        />
        <img
          src="/images/weather-day.png"
          alt=""
          className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-700 ${
            isDay ? "opacity-100" : "opacity-0"
          }`}
        />
        <div
          className={`absolute inset-0 transition-colors duration-700 ${
            isDay
              ? dayOverlayClass
              : "bg-gradient-to-b from-[#050b18]/25 via-[#091632]/30 to-[#0d1c3d]/55"
          }`}
        />
      </div>

      {/* Desktop / Tablet Persistent Left Sidebar */}
      {!isMobile && sidebarOpen && (
        <div className="relative z-10 flex shrink-0">
          <WeatherSidebar
            searchInputRef={searchInputRef}
            onToggleSidebar={toggleSidebar}
          />
        </div>
      )}

      {/* Main Content Area */}
      <div className="relative z-10 flex-1 min-w-0 min-h-0 flex flex-col overflow-hidden">
        <WeatherMainToolbar
          sidebarOpen={sidebarOpen}
          onToggleSidebar={toggleSidebar}
          isLoading={isLoading}
          onRefresh={refreshActive}
          units={units}
          onToggleTempUnit={() => setUnit("temperature", units.temperature === "C" ? "F" : "C")}
          onOpenSettings={() => setSettingsOpen(true)}
          isMobile={isMobile}
          onCloseMobileWindow={() => closeWindow("weather")}
          onOpenMobileDrawer={() => setMobileDrawerOpen(true)}
        />

        <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden os-scroll">
          <WeatherDashboard
            location={activeLocation}
            weather={activeWeather}
            isLoading={isLoading}
            error={error}
            isOnline={isOnline}
            isStale={isStale}
            units={units}
            onRetry={refreshActive}
          />
        </div>
      </div>

      {/* Mobile Locations Drawer */}
      {isMobile && mobileDrawerOpen && (
        <div
          onClick={() => setMobileDrawerOpen(false)}
          className="absolute inset-0 z-40 bg-black/50 backdrop-blur-xs flex"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-[86%] max-w-[320px] h-full shadow-2xl"
          >
            <WeatherSidebar
              mobile
              searchInputRef={searchInputRef}
              onCloseMobile={() => setMobileDrawerOpen(false)}
            />
          </div>
        </div>
      )}

      {/* Modals Scoped Inside Weather App */}
      <DayForecastDetailModal
        day={selectedDayForecast}
        units={units}
        onClose={() => setSelectedDayForecast(null)}
      />
      <WeatherAlertModal
        alert={activeAlertModal}
        timezone={activeWeather?.timezone}
        onClose={() => setActiveAlertModal(null)}
      />
      <WeatherSettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setSettingsOpen(false)}
      />
    </div>
  );
}

export default function WeatherWindow() {
  const weatherWin = useDesktopStore((s) => s.windows.weather);
  const [isMobile, setIsMobile] = useState(
    typeof window !== "undefined" ? window.innerWidth < 640 : false
  );

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < 640);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  if (isMobile) {
    if (!weatherWin?.isOpen || weatherWin?.isMinimized) return null;
    return (
      <section
        role="dialog"
        aria-label="Weather"
        style={{
          paddingTop: "env(safe-area-inset-top)",
          paddingBottom: "env(safe-area-inset-bottom)",
        }}
        className="os-surface fixed inset-0 z-[8900] flex flex-col overflow-hidden bg-[#091328]"
      >
        <WeatherShellContent isMobile />
      </section>
    );
  }

  return (
    <WindowFrame
      windowId="weather"
      title="Weather"
      icon={<WeatherAppIcon size="sm" />}
      hideTitleBar
      widthClass="w-[min(95vw,1120px)]"
      heightClass="h-[min(88dvh,760px)]"
      initialPosition={{ top: 44, left: 68 }}
    >
      <WeatherShellContent />
    </WindowFrame>
  );
}
