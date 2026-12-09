import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { useDesktopStore } from "./store/desktopStore";
import { WALLPAPER_CATALOG } from "./applications/settings/config/settingsConfig";
import { useSystemTheme } from "./hooks/useSystemTheme";
import { useKeyboardShortcuts } from "./hooks/useKeyboardShortcuts";
import { useAmbientAudio } from "./hooks/useAmbientAudio";
import { useCalendarReminders } from "./applications/calendar/hooks/useCalendarReminders";
import { playDesktopEntranceAnimation } from "./startup/animations/desktopRevealTimeline";

import MenuBar from "./components/system/MenuBar/MenuBar";
import NotificationCenter from "./components/system/NotificationCenter/NotificationCenter";
import ControlCenter from "./components/system/ControlCenter/ControlCenter";
import Spotlight from "./components/system/Spotlight/Spotlight";
import ForceQuitModal from "./components/system/Overlays/ForceQuitModal";
import PowerOverlays from "./components/system/Overlays/PowerOverlays";
import SystemToast from "./components/system/Overlays/SystemToast";
import CalendarNotificationBanner from "./applications/calendar/components/CalendarNotificationBanner";
import StartupScreen from "./startup/components/StartupScreen";

import DesktopHome from "./components/Desktop/DesktopHome";
import Dock from "./components/Desktop/Dock";
import MiniPlayer from "./applications/music/components/MiniPlayer";

// Lazy-load portfolio windows & secondary system dialogs so initial paint stays minimal
const FinderWindow = lazy(() => import("./components/windows/FinderWindow"));
const TerminalWindow = lazy(() => import("./components/windows/TerminalWindow"));
const CalendarWindow = lazy(() => import("./applications/calendar/components/CalendarWindow"));
const WeatherWindow = lazy(() => import("./applications/weather/components/WeatherWindow"));
const MusicWindow = lazy(() => import("./applications/music/components/MusicWindow"));
const SafariWindow = lazy(() => import("./components/windows/SafariWindow"));
const ResumeWindow = lazy(() => import("./components/windows/ResumeWindow"));
const ContactWindow = lazy(() => import("./components/windows/ContactWindow"));
const PhotosWindow = lazy(() => import("./components/windows/PhotosWindow"));
const TextFileWindow = lazy(() =>
  import("./components/windows/FilePreviewWindows").then((m) => ({
    default: m.TextFileWindow,
  }))
);
const ImageFileWindow = lazy(() =>
  import("./components/windows/FilePreviewWindows").then((m) => ({
    default: m.ImageFileWindow,
  }))
);
const AboutThisMac = lazy(() => import("./components/system/Overlays/AboutThisMac"));
const SystemSettings = lazy(() => import("./components/system/Overlays/SystemSettings"));
const AppStoreWindow = lazy(() => import("./components/system/Overlays/AppStoreWindow"));
const PortfolioHelpWindow = lazy(() =>
  import("./components/system/Overlays/PortfolioHelpWindow")
);
const JikelezaEmulatorWindow = lazy(() =>
  import("./applications/jikeleza/JikelezaEmulatorWindow")
);
const SwairajEmulatorWindow = lazy(() =>
  import("./applications/swairaj/SwairajEmulatorWindow")
);

export default function App() {
  const { resolvedTheme } = useSystemTheme();
  useKeyboardShortcuts();
  useAmbientAudio();
  useCalendarReminders();

  const mainRef = useRef(null);
  const startupPhase = useDesktopStore((s) => s.startupPhase);
  const windows = useDesktopStore((s) => s.windows);
  const wallpaperBrightness = useDesktopStore((s) => s.wallpaperBrightness);
  const nightShift = useDesktopStore((s) => s.nightShift);
  const nightShiftWarmth = useDesktopStore((s) => s.nightShiftWarmth);
  const trueTone = useDesktopStore((s) => s.trueTone);
  const uiScale = useDesktopStore((s) => s.uiScale);
  const selectedWallpaper = useDesktopStore((s) => s.selectedWallpaper);
  const wallpaperFit = useDesktopStore((s) => s.wallpaperFit);
  const wallpaperBgColor = useDesktopStore((s) => s.wallpaperBgColor);
  const setIsFullScreen = useDesktopStore((s) => s.setIsFullScreen);
  const [failedWallpaperSrc, setFailedWallpaperSrc] = useState(null);

  const activeWallpaper = useMemo(
    () => WALLPAPER_CATALOG.find((w) => w.id === selectedWallpaper) || WALLPAPER_CATALOG[0],
    [selectedWallpaper]
  );

  // Preload image wallpaper to cleanly detect load failure and fall back gracefully
  useEffect(() => {
    if (activeWallpaper.type !== "image" || !activeWallpaper.src) return undefined;
    let cancelled = false;
    const img = new Image();
    img.onload = () => {
      if (!cancelled) setFailedWallpaperSrc(null);
    };
    img.onerror = () => {
      if (!cancelled) setFailedWallpaperSrc(activeWallpaper.src);
    };
    img.src = activeWallpaper.src;
    return () => {
      cancelled = true;
    };
  }, [activeWallpaper]);

  useEffect(() => {
    const onFullscreenChange = () => {
      setIsFullScreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener("fullscreenchange", onFullscreenChange);
    return () => document.removeEventListener("fullscreenchange", onFullscreenChange);
  }, [setIsFullScreen]);

  // Choreograph desktop entrance when Stage 4 reveal begins
  useEffect(() => {
    if (startupPhase !== "revealing" || !mainRef.current) return undefined;
    const ctx = gsap.context(() => {
      playDesktopEntranceAnimation(mainRef.current);
    }, mainRef);
    return () => ctx.revert();
  }, [startupPhase]);

  const effectiveBrightness =
    resolvedTheme === "dark"
      ? (wallpaperBrightness / 100) * 0.72
      : wallpaperBrightness / 100;

  const desktopInteractive = startupPhase === "complete";

  const wallpaperStyle = useMemo(() => {
    const baseFilter = [
      `brightness(${effectiveBrightness})`,
      trueTone ? "sepia(0.08) saturate(0.96)" : "",
    ]
      .filter(Boolean)
      .join(" ");

    if (activeWallpaper.type === "solid") {
      return {
        backgroundColor: activeWallpaper.color,
        filter: baseFilter,
      };
    }

    if (activeWallpaper.type === "dynamic") {
      return {
        backgroundColor: wallpaperBgColor || "#0b1020",
        backgroundImage:
          resolvedTheme === "dark"
            ? activeWallpaper.darkGradient
            : activeWallpaper.lightGradient,
        backgroundSize: "cover",
        backgroundPosition: "center",
        filter: baseFilter,
      };
    }

    const imageFailed = failedWallpaperSrc === activeWallpaper.src;
    if (imageFailed) {
      return {
        backgroundColor: wallpaperBgColor || "#0b1020",
        backgroundImage:
          "linear-gradient(145deg, #1b2a4a 0%, #3d2c56 52%, #7c3f4c 100%)",
        filter: baseFilter,
      };
    }

    const encodedSrc = encodeURI(activeWallpaper.src);
    const sizeMap = {
      fill: "cover",
      fit: "contain",
      stretch: "100% 100%",
      center: "auto",
    };

    return {
      backgroundColor: wallpaperBgColor || "#0b1020",
      backgroundImage: `url('${encodedSrc}')`,
      backgroundSize: sizeMap[wallpaperFit] || "cover",
      backgroundPosition: "center",
      backgroundRepeat: "no-repeat",
      filter: baseFilter,
    };
  }, [
    activeWallpaper,
    effectiveBrightness,
    failedWallpaperSrc,
    resolvedTheme,
    trueTone,
    wallpaperBgColor,
    wallpaperFit,
  ]);

  const nightShiftAlpha = Math.max(0.05, Math.min(0.32, (nightShiftWarmth || 45) / 280));

  return (
    <>
      <main
        ref={mainRef}
        aria-hidden={!desktopInteractive || undefined}
        style={
          uiScale === "compact"
            ? { fontSize: "94%" }
            : uiScale === "comfortable"
            ? { fontSize: "106%" }
            : undefined
        }
        className={`relative w-dvw h-dvh overflow-hidden select-none ${
          desktopInteractive ? "pointer-events-auto" : "pointer-events-none"
        }`}
      >
        {/* Simulated Desktop Wallpaper Layer (affected by Wallpaper, Fit, Brightness & Dark Mode) */}
        <div
          data-desktop-wallpaper
          aria-hidden="true"
          className="os-theme-transition absolute inset-0"
          style={wallpaperStyle}
        />

        {/* Subtle Dark Mode Ambient Scrim */}
        <div
          aria-hidden="true"
          className={`os-theme-transition pointer-events-none absolute inset-0 ${
            resolvedTheme === "dark" ? "bg-black/25" : "bg-transparent"
          }`}
        />

        {/* Top macOS System Menu Bar */}
        <MenuBar />

        {/* Desktop Workspace */}
        <DesktopHome />

        {/* Lazy-mounted Windows (loaded on demand when opened) */}
        <Suspense fallback={null}>
          {windows.finder?.isOpen && <FinderWindow />}
          {windows.terminal?.isOpen && <TerminalWindow />}
          {windows.calendar?.isOpen && <CalendarWindow />}
          {windows.weather?.isOpen && <WeatherWindow />}
          {windows.music?.isOpen && <MusicWindow />}
          {windows.safari?.isOpen && <SafariWindow />}
          {windows.resume?.isOpen && <ResumeWindow />}
          {windows.contact?.isOpen && <ContactWindow />}
          {windows.photos?.isOpen && <PhotosWindow />}
          {windows.txtfile?.isOpen && <TextFileWindow />}
          {windows.imgfile?.isOpen && <ImageFileWindow />}
          {windows.aboutThisMac?.isOpen && <AboutThisMac />}
          {windows.systemSettings?.isOpen && <SystemSettings />}
          {windows.appStore?.isOpen && <AppStoreWindow />}
          {windows.portfolioHelp?.isOpen && <PortfolioHelpWindow />}
          {windows.jikeleza?.isOpen && <JikelezaEmulatorWindow />}
          {windows.swairaj?.isOpen && <SwairajEmulatorWindow />}
        </Suspense>

        {/* Dock */}
        <Dock />

        {/* Persistent Floating Music Mini Player (survives window close/minimize) */}
        <MiniPlayer />

        {/* Transient System Panels & Modals */}
        <NotificationCenter />
        <ControlCenter />
        <Spotlight />
        <ForceQuitModal />
        <SystemToast />
        <CalendarNotificationBanner />

        {/* Night Shift Warm Color Temperature Overlay */}
        {nightShift && (
          <div
            aria-hidden="true"
            style={{
              backgroundColor:
                resolvedTheme === "dark"
                  ? `rgba(251, 191, 36, ${nightShiftAlpha * 0.75})`
                  : `rgba(245, 158, 11, ${nightShiftAlpha})`,
            }}
            className="pointer-events-none fixed inset-0 z-[9700] mix-blend-multiply dark:mix-blend-screen transition-opacity duration-300"
          />
        )}

        {/* Sleep / Restart / Shut Down / Lock Screen Overlays */}
        <PowerOverlays />
      </main>

      {/* Four-Stage Cinematic Boot & Multilingual Welcome Screen */}
      <StartupScreen />
    </>
  );
}
