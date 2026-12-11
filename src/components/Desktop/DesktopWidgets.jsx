import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ChevronDown,
  Maximize2,
  Navigation,
  Pause,
  Play,
  Plus,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Terminal as TerminalIcon,
  X,
} from "lucide-react";
import { useDesktopStore } from "../../store/desktopStore";
import { useCmsStore } from "../../store/cmsStore";
import { prefersReducedMotion } from "../../animations/motionPrefs";
import { ArtworkCover } from "../../applications/music/components/ArtworkCover";
import MusicAppIcon from "../../applications/music/components/MusicAppIcon";
import { useAudioPlayback } from "../../applications/music/hooks/useAudioPlayback";
import { formatDuration } from "../../applications/music/types/music.types";
import { WeatherConditionIcon } from "../../applications/weather/components/WeatherIcons";
import { formatTemperature } from "../../applications/weather/services/unitConversions";
import { formatDayName } from "../../applications/weather/services/weatherMapper";
import { useWeatherStore } from "../../applications/weather/store/weatherStore";
import { FALLBACK_LOCATION } from "../../applications/weather/types/weather.types";
import { CommandHistory } from "../../applications/terminal/engine/CommandHistory";
import { line, span } from "../../applications/terminal/engine/OutputFormatter";
import { ShellEngine } from "../../applications/terminal/engine/ShellEngine";
import { VirtualFileSystem } from "../../applications/terminal/engine/VirtualFileSystem";

function measureWidgetLaunchOrigin(el, borderRadius = 20) {
  const rect = el?.getBoundingClientRect();
  if (!rect || rect.width <= 0 || rect.height <= 0) return null;
  return {
    left: rect.left,
    top: rect.top,
    width: rect.width,
    height: rect.height,
    borderRadius,
  };
}

function WidgetRemoveButton({ label, onRemove }) {
  return (
    <button
      type="button"
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => {
        e.stopPropagation();
        onRemove();
      }}
      aria-label={label}
      title={label}
      className="opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity absolute -top-1.5 -left-1.5 z-20 w-5 h-5 rounded-full bg-black/75 hover:bg-[#ff5f57] text-white border border-white/30 shadow-md flex items-center justify-center"
    >
      <X className="w-3 h-3" />
    </button>
  );
}

// ---------------------------------------------------------------------------
// 1. Top-Left Tahoe Liquid Glass Analog Clock Widget
// ---------------------------------------------------------------------------
const CLOCK_TICKS = Array.from({ length: 60 }, (_, idx) => ({
  idx,
  deg: idx * 6,
  isHour: idx % 5 === 0,
}));

const CLOCK_NUMBERS = [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((num, idx) => {
  const angle = (idx * 30 - 90) * (Math.PI / 180);
  const radius = 33;
  return {
    num,
    left: `${50 + radius * Math.cos(angle)}%`,
    top: `${50 + radius * Math.sin(angle)}%`,
  };
});

function getClockHandAngles(date = new Date(), smooth = true) {
  const ms = smooth ? date.getMilliseconds() : 0;
  const seconds = date.getSeconds() + ms / 1000;
  const minutes = date.getMinutes() + seconds / 60;
  const hours = (date.getHours() % 12) + minutes / 60;

  return {
    secDeg: seconds * 6,
    minDeg: minutes * 6,
    hourDeg: hours * 30,
  };
}

export function DesktopAnalogClockWidget({ onContextMenu, onDragStart, wasRecentlyDragged }) {
  const toggleNotificationCenter = useDesktopStore((s) => s.toggleNotificationCenter);
  const removeDesktopWidget = useDesktopStore((s) => s.removeDesktopWidget);

  const [initialAngles] = useState(() => getClockHandAngles(new Date(), !prefersReducedMotion()));
  const hourHandRef = useRef(null);
  const minuteHandRef = useRef(null);
  const secondHandRef = useRef(null);

  useEffect(() => {
    const reduced = prefersReducedMotion();

    const applyAngles = (smooth) => {
      const { hourDeg, minDeg, secDeg } = getClockHandAngles(new Date(), smooth);
      if (hourHandRef.current) {
        hourHandRef.current.style.transform = `rotate(${hourDeg}deg)`;
      }
      if (minuteHandRef.current) {
        minuteHandRef.current.style.transform = `rotate(${minDeg}deg)`;
      }
      if (secondHandRef.current) {
        secondHandRef.current.style.transform = `rotate(${secDeg}deg)`;
      }
    };

    if (reduced) {
      applyAngles(false);
      let intervalId = null;
      const msToNextSecond = 1000 - (Date.now() % 1000);
      const timeoutId = window.setTimeout(() => {
        applyAngles(false);
        intervalId = window.setInterval(() => applyAngles(false), 1000);
      }, msToNextSecond);

      return () => {
        window.clearTimeout(timeoutId);
        if (intervalId !== null) window.clearInterval(intervalId);
      };
    }

    let frameId = 0;
    const tick = () => {
      applyAngles(true);
      frameId = window.requestAnimationFrame(tick);
    };
    frameId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(frameId);
    };
  }, []);

  return (
    <div
      data-desktop-icon
      onContextMenu={onContextMenu}
      onPointerDown={(e) => {
        e.stopPropagation();
        onDragStart?.(e);
      }}
      title="Drag to move · Click to open Notification Center"
      className="relative group shrink-0 cursor-grab active:cursor-grabbing"
    >
      <WidgetRemoveButton
        label="Remove Clock widget"
        onRemove={() => removeDesktopWidget("clock")}
      />
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          if (wasRecentlyDragged?.()) return;
          toggleNotificationCenter();
        }}
        aria-label="Analog Clock — click to open Notification Center"
        style={{
          background:
            "linear-gradient(145deg, rgba(255, 255, 255, 0.20) 0%, rgba(255, 255, 255, 0.07) 52%, rgba(255, 255, 255, 0.14) 100%)",
          backdropFilter: "blur(28px) saturate(185%)",
          WebkitBackdropFilter: "blur(28px) saturate(185%)",
          boxShadow:
            "inset 0 1px 1.5px rgba(255, 255, 255, 0.85), inset 1px 0 1px rgba(255, 255, 255, 0.42), inset 0 -1px 1.5px rgba(255, 255, 255, 0.36), 0 18px 40px rgba(0, 0, 0, 0.24)",
        }}
        className="relative overflow-hidden border border-white/55 w-[116px] h-[116px] sm:w-[136px] sm:h-[136px] lg:w-[148px] lg:h-[148px] rounded-[24px] sm:rounded-[26px] lg:rounded-[28px] p-1.5 sm:p-2 flex items-center justify-center hover:brightness-105 transition-[filter,box-shadow,border-color] cursor-grab active:cursor-grabbing"
      >
        {/* Specular Liquid Glass Edge Sheen */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[inherit] bg-[radial-gradient(circle_at_16%_12%,rgba(255,255,255,0.28)_0%,transparent_48%),radial-gradient(circle_at_86%_88%,rgba(255,255,255,0.16)_0%,transparent_46%)]"
        />

        <div
          aria-hidden="true"
          data-clock-dial
          className="relative aspect-square w-full h-full bg-transparent pointer-events-none select-none"
        >
          {/* 60 Radial Minute & Hour Tick Marks */}
          {CLOCK_TICKS.map(({ idx, deg, isHour }) => (
            <div
              key={idx}
              style={{ transform: `rotate(${deg}deg)` }}
              className="absolute inset-0 pointer-events-none"
            >
              <span
                className={
                  isHour
                    ? "absolute left-1/2 top-[2.8%] -translate-x-1/2 w-[1.7%] min-w-[1.75px] h-[5.5%] rounded-full bg-white/95 shadow-[0_0.5px_1.5px_rgba(0,0,0,0.2)]"
                    : "absolute left-1/2 top-[3.1%] -translate-x-1/2 w-[0.75%] min-w-[1px] h-[3.7%] rounded-full bg-white/55"
                }
              />
            </div>
          ))}

          {/* 12 Hour Numerals */}
          {CLOCK_NUMBERS.map(({ num, left, top }) => (
            <span
              key={num}
              style={{ left, top, fontFamily: "var(--os-font)" }}
              className="absolute -translate-x-1/2 -translate-y-1/2 text-[12px] sm:text-[14px] lg:text-[15.5px] font-medium text-white/95 tabular-nums leading-none drop-shadow-[0_1px_2px_rgba(0,0,0,0.16)]"
            >
              {num}
            </span>
          ))}

          {/* Hour Hand (Slim Neck + Rounded Capsule Blade) */}
          <div
            ref={hourHandRef}
            data-clock-hand="hour"
            style={{
              transform: `rotate(${initialAngles.hourDeg}deg)`,
              transformOrigin: "50% 50%",
              willChange: "transform",
            }}
            className="absolute inset-0 z-[10] pointer-events-none"
          >
            <span className="absolute left-1/2 bottom-[50%] -translate-x-1/2 w-[1.4%] min-w-[1.5px] h-[10%] rounded-full bg-white shadow-[0_1px_3px_rgba(0,0,0,0.18)]" />
            <span className="absolute left-1/2 bottom-[56.5%] -translate-x-1/2 w-[3.8%] min-w-[3.5px] h-[19%] rounded-full bg-white shadow-[0_2px_5px_rgba(0,0,0,0.2)]" />
          </div>

          {/* Minute Hand (Slim Neck + Longer Rounded Capsule Blade) */}
          <div
            ref={minuteHandRef}
            data-clock-hand="minute"
            style={{
              transform: `rotate(${initialAngles.minDeg}deg)`,
              transformOrigin: "50% 50%",
              willChange: "transform",
            }}
            className="absolute inset-0 z-[15] pointer-events-none"
          >
            <span className="absolute left-1/2 bottom-[50%] -translate-x-1/2 w-[1.4%] min-w-[1.5px] h-[10%] rounded-full bg-white shadow-[0_1px_3px_rgba(0,0,0,0.18)]" />
            <span className="absolute left-1/2 bottom-[56.5%] -translate-x-1/2 w-[3.2%] min-w-[3px] h-[31%] rounded-full bg-white shadow-[0_2px_6px_rgba(0,0,0,0.2)]" />
          </div>

          {/* Center Pivot Ring */}
          <div
            data-clock-pivot
            className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-[20] w-[7.2%] h-[7.2%] rounded-full bg-white shadow-[0_1px_4px_rgba(0,0,0,0.24)] flex items-center justify-center pointer-events-none"
          >
            <span className="w-[38%] h-[38%] rounded-full bg-black/25 backdrop-blur-[1px]" />
          </div>

          {/* Second Hand (Fine White Needle + Counterweight Tail) */}
          <div
            ref={secondHandRef}
            data-clock-hand="second"
            style={{
              transform: `rotate(${initialAngles.secDeg}deg)`,
              transformOrigin: "50% 50%",
              willChange: "transform",
            }}
            className="absolute inset-0 z-[25] pointer-events-none"
          >
            <span className="absolute left-1/2 bottom-[40.5%] -translate-x-1/2 w-[0.75%] min-w-[1px] h-[52.5%] rounded-full bg-white/90 shadow-[0_1px_2px_rgba(0,0,0,0.18)]" />
          </div>
        </div>
      </button>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 2. Top-Left Tahoe Liquid Glass Weather Widget (Shared Live Weather Store)
// ---------------------------------------------------------------------------
export function DesktopWeatherWidget({ onContextMenu, onDragStart, wasRecentlyDragged }) {
  const temperatureUnit = useDesktopStore((s) => s.temperatureUnit);
  const openWindow = useDesktopStore((s) => s.openWindow);
  const removeDesktopWidget = useDesktopStore((s) => s.removeDesktopWidget);
  const weatherWidgetHidden = useDesktopStore((s) =>
    Boolean(s.hiddenDesktopWidgets?.weather)
  );
  const widgetRef = useRef(null);

  const preloadWeatherWindow = useCallback(() => {
    import("../../applications/weather/components/WeatherWindow");
  }, []);

  const expandToWeatherWindow = useCallback(() => {
    const launchOrigin = measureWidgetLaunchOrigin(widgetRef.current, 26);
    openWindow("weather", null, launchOrigin ? { launchOrigin } : {});
  }, [openWindow]);

  const selectedLocationId = useWeatherStore((s) => s.selectedLocationId);
  const currentLocation = useWeatherStore((s) => s.currentLocation);
  const savedLocations = useWeatherStore((s) => s.savedLocations);
  const previewLocation = useWeatherStore((s) => s.previewLocation);
  const weatherByLocationId = useWeatherStore((s) => s.weatherByLocationId);
  const refreshWidgetLocation = useWeatherStore((s) => s.refreshWidgetLocation);

  useEffect(() => {
    refreshWidgetLocation();
  }, [selectedLocationId, refreshWidgetLocation]);

  const weatherWidgetCfg = useCmsStore((s) => s.data.desktopConfig?.widgets?.weather);
  const effectiveFallbackLocation = useMemo(
    () =>
      weatherWidgetCfg?.city
        ? {
            ...FALLBACK_LOCATION,
            name: weatherWidgetCfg.city,
            latitude: weatherWidgetCfg.latitude ?? FALLBACK_LOCATION.latitude,
            longitude: weatherWidgetCfg.longitude ?? FALLBACK_LOCATION.longitude,
          }
        : FALLBACK_LOCATION,
    [weatherWidgetCfg]
  );

  const activeLocation =
    [currentLocation, ...savedLocations, previewLocation]
      .filter(Boolean)
      .find((l) => l.id === selectedLocationId) ||
    currentLocation ||
    savedLocations[0] ||
    effectiveFallbackLocation;

  const weather = weatherByLocationId[activeLocation.id] || null;
  const cur = weather?.current;
  const daily = weather?.daily || [];
  const today = daily[0];

  const fmt = (c) => formatTemperature(c, temperatureUnit);

  return (
    <div
      ref={widgetRef}
      data-desktop-icon
      data-widget-id="weather"
      aria-hidden={weatherWidgetHidden || undefined}
      onContextMenu={onContextMenu}
      onPointerEnter={preloadWeatherWindow}
      onPointerDown={(e) => {
        e.stopPropagation();
        onDragStart?.(e);
      }}
      className={`relative group shrink-0 cursor-grab active:cursor-grabbing ${
        weatherWidgetHidden
          ? "opacity-0 pointer-events-none"
          : "opacity-100 transition-opacity duration-200 ease-out"
      }`}
    >
      <WidgetRemoveButton
        label="Remove Weather widget"
        onRemove={() => removeDesktopWidget("weather")}
      />
      <button
        type="button"
        onPointerEnter={preloadWeatherWindow}
        onFocus={preloadWeatherWindow}
        onClick={(e) => {
          e.stopPropagation();
          if (wasRecentlyDragged?.()) return;
          expandToWeatherWindow();
        }}
        title="Drag to move · Click to open Weather app"
        aria-label={`Weather widget for ${activeLocation.name} — click to open Weather`}
        className="tahoe-glass-ultra w-[238px] h-[148px] rounded-[26px] px-4 py-3 text-left text-white flex flex-col justify-between hover:brightness-105 transition-all cursor-grab active:cursor-grabbing"
      >
        <div className="flex items-start justify-between pointer-events-none">
          <div className="min-w-0 pr-2">
            <div className="flex items-center gap-1 text-[12px] font-semibold truncate">
              <span className="truncate">{activeLocation.name}</span>
              {activeLocation.isCurrentLocation && (
                <Navigation className="w-2.5 h-2.5 fill-current opacity-90 shrink-0" />
              )}
            </div>
            <div className="text-[32px] font-light leading-none tracking-tight tabular-nums mt-0.5">
              {cur ? fmt(cur.temperature) : "—"}
              <span className="text-[18px] font-normal ml-0.5 opacity-90">
                {temperatureUnit}
              </span>
            </div>
          </div>

          <div className="flex flex-col items-end gap-1 shrink-0">
            <WeatherConditionIcon
              code={cur?.conditionCode ?? 0}
              isDay={cur?.isDay ?? true}
              className="w-7 h-7 drop-shadow-sm"
            />
            <span className="text-[9.5px] opacity-75">
              {weather ? "Live Weather" : "Loading…"}
            </span>
          </div>
        </div>

        <div className="pointer-events-none">
          <div className="text-[11px] font-medium opacity-90 truncate">
            {cur?.condition || "Fetching forecast…"}
            {today ? ` · H:${fmt(today.maximumTemperature)} L:${fmt(today.minimumTemperature)}` : ""}
          </div>
          <div className="grid grid-cols-3 gap-1.5 mt-1.5 pt-1.5 border-t border-white/20 text-[10.5px]">
            {daily.slice(0, 3).map((d, idx) => (
              <div key={d.date} className="flex items-center justify-between gap-1">
                <span className="opacity-80">{idx === 0 ? "Today" : formatDayName(d.date, idx)}</span>
                <WeatherConditionIcon code={d.conditionCode} isDay className="w-3.5 h-3.5" />
                <span className="font-semibold tabular-nums">{fmt(d.maximumTemperature)}</span>
              </div>
            ))}
          </div>
        </div>
      </button>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 3. Bottom-Left Translucent Liquid Glass Interactive Terminal Widget
// ---------------------------------------------------------------------------
function getWidgetToneClass(tone) {
  switch (tone) {
    case "prompt":
    case "success":
      return "text-[#4ade80]";
    case "dir":
      return "text-[#60a5fa]";
    case "exec":
      return "text-[#a78bfa]";
    case "error":
      return "text-[#ff6b6b]";
    case "warning":
      return "text-[#fbbf24]";
    case "info":
      return "text-[#38bdf8]";
    case "muted":
      return "text-white/55";
    default:
      return "text-white/90";
  }
}

export function DesktopTerminalWidget({ onContextMenu, onDragStart }) {
  const openWindow = useDesktopStore((s) => s.openWindow);
  const terminalWidgetHidden = useDesktopStore((s) =>
    Boolean(s.hiddenDesktopWidgets?.terminal)
  );
  const removeDesktopWidget = useDesktopStore((s) => s.removeDesktopWidget);
  const clearWholeDesktop = useDesktopStore((s) => s.clearWholeDesktop);
  const restoreDefaultDesktop = useDesktopStore((s) => s.restoreDefaultDesktop);
  const clearAllDesktopWidgets = useDesktopStore((s) => s.clearAllDesktopWidgets);
  const clearAllDesktopIcons = useDesktopStore((s) => s.clearAllDesktopIcons);
  const setDesktopWidgetVisible = useDesktopStore((s) => s.setDesktopWidgetVisible);
  const setDesktopIconVisible = useDesktopStore((s) => s.setDesktopIconVisible);

  const [vfs] = useState(() => new VirtualFileSystem());
  const [history] = useState(() => new CommandHistory({ persistent: true }));

  const desktopActions = useMemo(
    () => ({
      openWindow: (id, data = null, opts = {}) => openWindow(id, data, opts),
      openFinder: (location, folderId = null, label = null) =>
        openWindow("finder", null, {
          finderLocation: location,
          finderFolderId: folderId,
          ...(label ? { recentLabel: label } : {}),
        }),
      clearWholeDesktop: () => clearWholeDesktop({ includeHero: true }),
      restoreDefaultDesktop: () => restoreDefaultDesktop(),
      setAllWidgets: (on) => {
        if (on) {
          ["clock", "weather", "terminal", "music"].forEach((id) =>
            setDesktopWidgetVisible(id, true)
          );
        } else {
          clearAllDesktopWidgets();
        }
      },
      setAllIcons: (on) => {
        if (on) {
          ["mac-hd", "about-me", "projects", "resume", "contact"].forEach((id) =>
            setDesktopIconVisible(id, true)
          );
        } else {
          clearAllDesktopIcons();
        }
      },
    }),
    [
      clearAllDesktopIcons,
      clearAllDesktopWidgets,
      clearWholeDesktop,
      openWindow,
      restoreDefaultDesktop,
      setDesktopIconVisible,
      setDesktopWidgetVisible,
    ]
  );

  const [engine] = useState(
    () =>
      new ShellEngine({
        vfs,
        history,
        desktopActions,
      })
  );

  useEffect(() => {
    engine.setDesktopActions(desktopActions);
  }, [desktopActions, engine]);

  useEffect(() => {
    vfs.loadPersisted().then(() => {
      const rc = vfs.readFile("/Users/sourav/.zshrc", "/");
      if (!rc.error && rc.content) engine.env.loadRcContent(rc.content);
    });
  }, [engine, vfs]);

  const terminalWidgetCfg = useCmsStore((s) => s.data.desktopConfig?.terminal);
  const widgetPromptPrefix = `${terminalWidgetCfg?.promptUsername || "sourav"}@${terminalWidgetCfg?.promptHost || "macbook"}`;
  const welcomeOutput = terminalWidgetCfg?.welcomeOutput || "Welcome to my portfolio!";
  const welcomeSubtext = terminalWidgetCfg?.welcomeSubtext || "Explore. Learn. Connect.";

  const [input, setInput] = useState("");
  const [collapsed, setCollapsed] = useState(false);
  const [isRunning, setIsRunning] = useState(false);
  const [displayDir, setDisplayDir] = useState("~");
  const [completions, setCompletions] = useState([]);
  const [lines, setLines] = useState(() => [
    line([span(`${widgetPromptPrefix} ~ % `, "prompt"), span("welcome")]),
    line([span(welcomeOutput, "success")]),
    line([span(welcomeSubtext)]),
  ]);

  const widgetRef = useRef(null);
  const scrollRef = useRef(null);
  const inputRef = useRef(null);
  const abortRef = useRef(null);

  const preloadTerminalWindow = useCallback(() => {
    import("../windows/TerminalWindow");
  }, []);

  const expandToTerminalWindow = useCallback(
    (opts = {}) => {
      const launchOrigin = measureWidgetLaunchOrigin(widgetRef.current, 20);
      openWindow("terminal", null, {
        ...opts,
        ...(launchOrigin ? { launchOrigin } : {}),
      });
    },
    [openWindow]
  );

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [lines, completions, isRunning]);

  const runWidgetCommand = useCallback(
    async (rawInput) => {
      const trimmed = String(rawInput || "").trim();
      const promptEcho = line([
        span(`${widgetPromptPrefix} `, "prompt"),
        span(`${engine.getDisplayDir()} `, "dir"),
        span("% ", "prompt"),
        span(trimmed),
      ]);

      if (!trimmed) {
        setLines((prev) => [...prev.slice(-80), promptEcho]);
        return;
      }

      const controller = new AbortController();
      abortRef.current = controller;
      setIsRunning(true);
      setCompletions([]);
      setLines((prev) => [...prev.slice(-80), promptEcho]);

      const res = await engine.execute(trimmed, {
        signal: controller.signal,
        emitLine: (emitted) => setLines((prev) => [...prev.slice(-80), emitted]),
      });

      abortRef.current = null;
      setIsRunning(false);
      setDisplayDir(engine.getDisplayDir());

      if (res.interactiveApp) {
        expandToTerminalWindow({ terminalCommand: trimmed });
        setLines((prev) => [
          ...prev.slice(-80),
          line([span(`Opened '${trimmed}' in full Terminal window.`, "info")]),
        ]);
        return;
      }

      if (res.clearScreen) {
        setLines([]);
        return;
      }

      if (res.lines?.length) {
        setLines((prev) => [...prev.slice(-80), ...res.lines]);
      }
    },
    [engine, expandToTerminalWindow, widgetPromptPrefix]
  );

  const handleSubmit = (e) => {
    e.preventDefault();
    const cmd = input;
    setInput("");
    history.resetCursor();
    runWidgetCommand(cmd);
  };

  const handleKeyDown = (e) => {
    if (e.key === "Tab") {
      e.preventDefault();
      const { tokenStart, matches } = engine.getCompletions(input);
      if (matches.length === 1) {
        setInput(input.slice(0, tokenStart) + matches[0]);
        setCompletions([]);
      } else if (matches.length > 1) {
        let common = matches[0];
        for (const m of matches.slice(1)) {
          while (!m.startsWith(common) && common.length > 0) common = common.slice(0, -1);
        }
        if (common.length > input.length - tokenStart) {
          setInput(input.slice(0, tokenStart) + common);
        }
        setCompletions(matches);
      }
      return;
    }

    if (e.key === "ArrowUp") {
      e.preventDefault();
      setInput(history.previous(input));
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setInput(history.next());
      return;
    }
    if (e.ctrlKey && e.key.toLowerCase() === "l") {
      e.preventDefault();
      setLines([]);
      setCompletions([]);
      return;
    }
    if (e.ctrlKey && e.key.toLowerCase() === "c") {
      e.preventDefault();
      if (abortRef.current) {
        abortRef.current.abort();
        abortRef.current = null;
        setIsRunning(false);
      } else {
        setInput("");
        setCompletions([]);
      }
    }
  };

  return (
    <div
      ref={widgetRef}
      data-desktop-icon
      data-widget-id="terminal"
      data-terminal-widget="true"
      aria-hidden={terminalWidgetHidden || undefined}
      onContextMenu={onContextMenu}
      onPointerDown={(e) => e.stopPropagation()}
      onPointerEnter={preloadTerminalWindow}
      className={`flex flex-col w-[min(calc(100vw-24px),380px)] rounded-[20px] overflow-hidden border border-white/25 bg-[#121826]/70 backdrop-blur-2xl shadow-[0_24px_60px_rgba(0,0,0,0.42),inset_0_1px_0_rgba(255,255,255,0.22)] text-white ${
        terminalWidgetHidden
          ? "opacity-0 pointer-events-none"
          : "opacity-100 transition-opacity duration-200 ease-out"
      }`}
    >
      {/* Draggable Terminal Header with Working Traffic Lights */}
      <div
        onPointerDown={(e) => {
          if (e.target.closest("button")) return;
          e.stopPropagation();
          onDragStart?.(e);
        }}
        title="Drag header to move widget"
        className="h-9 px-3.5 flex items-center justify-between border-b border-white/12 bg-white/[0.04] shrink-0 cursor-grab active:cursor-grabbing select-none"
      >
        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label="Remove Terminal widget"
            title="Remove Terminal widget"
            onClick={() => removeDesktopWidget("terminal")}
            className="w-3 h-3 rounded-full bg-[#ff5f57] hover:brightness-90 flex items-center justify-center group/dot"
          >
            <span className="text-[8px] font-bold text-black/70 opacity-0 group-hover/dot:opacity-100 leading-none">
              ×
            </span>
          </button>
          <button
            type="button"
            aria-label={collapsed ? "Expand Terminal widget" : "Collapse Terminal widget"}
            title={collapsed ? "Expand" : "Collapse"}
            onClick={() => setCollapsed((c) => !c)}
            className="w-3 h-3 rounded-full bg-[#febc2e] hover:brightness-90 flex items-center justify-center group/dot"
          >
            <span className="text-[8px] font-bold text-black/70 opacity-0 group-hover/dot:opacity-100 leading-none">
              −
            </span>
          </button>
          <button
            type="button"
            aria-label="Open full Terminal window"
            title="Open full Terminal window"
            onPointerEnter={preloadTerminalWindow}
            onFocus={preloadTerminalWindow}
            onClick={() => expandToTerminalWindow()}
            className="w-3 h-3 rounded-full bg-[#28c840] hover:brightness-90 flex items-center justify-center group/dot"
          >
            <span className="text-[8px] font-bold text-black/70 opacity-0 group-hover/dot:opacity-100 leading-none">
              +
            </span>
          </button>
          <span className="ml-2 flex items-center gap-1.5 text-[12px] font-medium text-white/85">
            <TerminalIcon className="w-3.5 h-3.5 opacity-80" />
            <span>Terminal</span>
            {displayDir !== "~" && (
              <span className="text-[10.5px] font-mono text-white/45">{displayDir}</span>
            )}
          </span>
        </div>

        <div className="flex items-center gap-1 text-white/75">
          <button
            type="button"
            onPointerEnter={preloadTerminalWindow}
            onFocus={preloadTerminalWindow}
            onClick={() => expandToTerminalWindow()}
            aria-label="Expand full Terminal window"
            title="Open full Terminal"
            className="p-1 rounded hover:bg-white/12"
          >
            <Maximize2 className="w-3 h-3" />
          </button>
          <button
            type="button"
            onPointerEnter={preloadTerminalWindow}
            onFocus={preloadTerminalWindow}
            onClick={() => expandToTerminalWindow({ terminalTab: "skills" })}
            aria-label="Open Skills in Terminal"
            title="Open Skills in Terminal"
            className="p-1 rounded hover:bg-white/12"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label="Toggle collapse"
            className="p-1 rounded hover:bg-white/12"
          >
            <ChevronDown
              className={`w-3.5 h-3.5 transition-transform ${collapsed ? "rotate-180" : ""}`}
            />
          </button>
        </div>
      </div>

      {/* Scrollable Interactive Shell Body */}
      {!collapsed && (
        <div
          ref={scrollRef}
          onClick={(e) => {
            if (window.getSelection?.().toString()) return;
            if (e.target.closest("button")) return;
            inputRef.current?.focus();
          }}
          className="p-3.5 font-mono text-[12px] leading-[1.55] space-y-0.5 h-[132px] overflow-y-auto os-scroll cursor-text select-text"
        >
          {lines.map((entry) => (
            <div key={entry.id} className="whitespace-pre-wrap break-words">
              {entry.spans?.length === 1 && entry.spans[0].text === "" ? (
                <span>&nbsp;</span>
              ) : (
                entry.spans?.map((sp, i) => (
                  <span key={i} className={getWidgetToneClass(sp.tone)}>
                    {sp.text}
                  </span>
                ))
              )}
            </div>
          ))}

          <form onSubmit={handleSubmit} className="flex items-center gap-1.5 pt-0.5">
            <span className="text-[#4ade80] shrink-0 select-none">
              {widgetPromptPrefix} <span className="text-[#60a5fa]">{displayDir}</span> %
            </span>
            <input
              ref={inputRef}
              type="text"
              value={input}
              disabled={isRunning}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              autoCapitalize="none"
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
              aria-label="Desktop terminal command"
              placeholder="type 'help'..."
              className="w-full bg-transparent outline-none text-white placeholder:text-white/35 caret-white"
            />
          </form>

          {completions.length > 1 && (
            <div className="pt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-[11px] text-sky-300/90">
              {completions.slice(0, 10).map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => {
                    const { tokenStart } = engine.getCompletions(input);
                    setInput(input.slice(0, tokenStart) + item);
                    setCompletions([]);
                    inputRef.current?.focus();
                  }}
                  className="hover:underline"
                >
                  {item}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// 4. Bottom-Right Translucent Liquid Glass Music Widget
// ---------------------------------------------------------------------------
export function DesktopMusicWidget({ onContextMenu, onDragStart, wasRecentlyDragged }) {
  const openWindow = useDesktopStore((s) => s.openWindow);
  const removeDesktopWidget = useDesktopStore((s) => s.removeDesktopWidget);
  const musicWidgetHidden = useDesktopStore((s) =>
    Boolean(s.hiddenDesktopWidgets?.music)
  );
  const widgetRef = useRef(null);

  const preloadMusicWindow = useCallback(() => {
    import("../../applications/music/components/MusicWindow");
  }, []);

  const expandToMusicWindow = useCallback(() => {
    if (wasRecentlyDragged?.()) return;
    const launchOrigin = measureWidgetLaunchOrigin(widgetRef.current, 22);
    openWindow("music", null, launchOrigin ? { launchOrigin } : {});
  }, [openWindow, wasRecentlyDragged]);

  const {
    currentTrack,
    isPlaying,
    currentTime,
    duration,
    progressPercent,
    shuffle,
    repeatMode,
    togglePlayPause,
    nextTrack,
    previousTrack,
    seek,
    toggleShuffle,
    cycleRepeatMode,
  } = useAudioPlayback();

  return (
    <div
      ref={widgetRef}
      data-desktop-icon
      data-widget-id="music"
      aria-hidden={musicWidgetHidden || undefined}
      onContextMenu={onContextMenu}
      onPointerEnter={preloadMusicWindow}
      onClick={(e) => {
        if (e.target.closest("button, [role='slider']")) return;
        e.stopPropagation();
        expandToMusicWindow();
      }}
      onPointerDown={(e) => {
        if (e.target.closest("button, [role='slider']")) return;
        e.stopPropagation();
        onDragStart?.(e);
      }}
      title="Drag to move widget · Click song info to open Music"
      className={`relative group flex flex-col w-[274px] rounded-[22px] p-3.5 border border-white/25 bg-[#1b1622]/58 backdrop-blur-2xl shadow-[0_24px_56px_rgba(0,0,0,0.42),inset_0_1px_0_rgba(255,255,255,0.22)] text-white cursor-grab active:cursor-grabbing ${
        musicWidgetHidden
          ? "opacity-0 pointer-events-none"
          : "opacity-100 transition-opacity duration-200 ease-out"
      }`}
    >
      <WidgetRemoveButton
        label="Remove Music widget"
        onRemove={() => removeDesktopWidget("music")}
      />

      <div className="flex items-center justify-between gap-2.5">
        <button
          type="button"
          onPointerEnter={preloadMusicWindow}
          onFocus={preloadMusicWindow}
          onClick={expandToMusicWindow}
          className="flex items-center gap-2.5 min-w-0 flex-1 text-left group/open cursor-pointer"
          aria-label="Open Music app"
        >
          <ArtworkCover
            src={currentTrack?.cover}
            title={currentTrack?.title || "Music"}
            palette={currentTrack?.palette}
            className="w-11 h-11 rounded-[10px] border border-white/20 shrink-0"
            iconClassName="w-5 h-5"
          />
          <div className="min-w-0">
            <div className="text-[13px] font-semibold truncate group-hover/open:text-[#ff455b] transition-colors">
              {currentTrack ? currentTrack.title : "Apple Music"}
            </div>
            <div className="text-[11px] text-white/70 truncate">
              {currentTrack ? `${currentTrack.artist} · ${currentTrack.album}` : "Tap to browse library"}
            </div>
          </div>
        </button>

        <button
          type="button"
          onPointerEnter={preloadMusicWindow}
          onFocus={preloadMusicWindow}
          onClick={expandToMusicWindow}
          aria-label="Open Music application"
          title="Open Music"
          className="rounded-[7px] hover:scale-105 transition-transform shrink-0 cursor-pointer"
        >
          <MusicAppIcon size="sm" />
        </button>
      </div>

      {/* Interactive Progress Line */}
      <div className="mt-3 flex items-center gap-2 text-[10px] text-white/65 tabular-nums">
        <span>{formatDuration(currentTime)}</span>
        <div
          role="slider"
          tabIndex={0}
          aria-label="Music widget seek bar"
          aria-valuemin={0}
          aria-valuemax={Math.round(duration || 0)}
          aria-valuenow={Math.round(currentTime || 0)}
          onClick={(e) => {
            if (!duration) return;
            const rect = e.currentTarget.getBoundingClientRect();
            const pct = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
            seek(pct * duration);
          }}
          className="relative flex-1 h-2 flex items-center cursor-pointer"
        >
          <div className="w-full h-[3px] rounded-full bg-white/22 overflow-hidden">
            <div
              className="h-full bg-white rounded-full transition-[width] duration-150"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>
        <span>{duration > 0 ? formatDuration(duration) : "--:--"}</span>
      </div>

      {/* Playback Controls */}
      <div className="mt-2 flex items-center justify-between px-2 text-white/85">
        <button
          type="button"
          onClick={toggleShuffle}
          aria-label={shuffle ? "Disable shuffle" : "Enable shuffle"}
          className={`p-1 rounded-full transition-colors ${
            shuffle ? "text-[#ff455b] opacity-100" : "opacity-65 hover:opacity-100"
          }`}
        >
          <Shuffle className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={previousTrack}
          disabled={!currentTrack}
          aria-label="Previous track"
          className="p-1 opacity-80 hover:opacity-100 disabled:opacity-35"
        >
          <SkipBack className="w-4 h-4 fill-current" />
        </button>
        <button
          type="button"
          onClick={togglePlayPause}
          aria-label={isPlaying ? "Pause music" : "Play music"}
          className="w-8 h-8 rounded-full hover:bg-white/15 flex items-center justify-center"
        >
          {isPlaying ? (
            <Pause className="w-4.5 h-4.5 fill-current" />
          ) : (
            <Play className="w-4.5 h-4.5 fill-current ml-0.5" />
          )}
        </button>
        <button
          type="button"
          onClick={() => nextTrack(false)}
          disabled={!currentTrack}
          aria-label="Next track"
          className="p-1 opacity-80 hover:opacity-100 disabled:opacity-35"
        >
          <SkipForward className="w-4 h-4 fill-current" />
        </button>
        <button
          type="button"
          onClick={cycleRepeatMode}
          aria-label={`Repeat mode: ${repeatMode}`}
          className={`p-1 rounded-full transition-colors ${
            repeatMode !== "off" ? "text-[#ff455b] opacity-100" : "opacity-65 hover:opacity-100"
          }`}
        >
          {repeatMode === "one" ? (
            <Repeat1 className="w-3.5 h-3.5" />
          ) : (
            <Repeat className="w-3.5 h-3.5" />
          )}
        </button>
      </div>
    </div>
  );
}
