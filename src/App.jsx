import { lazy, Suspense, useEffect, useRef } from "react";
import gsap from "gsap";
import { useDesktopStore } from "./store/desktopStore";
import { useCmsStore } from "./store/cmsStore";
import { useMusicStore } from "./applications/music/store/musicStore";
import { useSafariStore } from "./applications/safari/store/safariStore";
import { useSystemTheme } from "./hooks/useSystemTheme";
import { useDynamicWallpaper } from "./hooks/useDynamicWallpaper";
import { useKeyboardShortcuts } from "./hooks/useKeyboardShortcuts";
import { useAmbientAudio } from "./hooks/useAmbientAudio";
import { useCalendarReminders } from "./applications/calendar/hooks/useCalendarReminders";
import { usePortfolioMomentsScheduler } from "./applications/moments/hooks/usePortfolioMomentsScheduler";
import { playDesktopEntranceAnimation } from "./startup/animations/desktopRevealTimeline";
import DynamicWallpaperLayer from "./components/Desktop/DynamicWallpaperLayer";

import MenuBar from "./components/system/MenuBar/MenuBar";
import NotificationCenter from "./components/system/NotificationCenter/NotificationCenter";
import ControlCenter from "./components/system/ControlCenter/ControlCenter";
import Spotlight from "./components/system/Spotlight/Spotlight";
import LaunchpadOverlay from "./applications/launchpad/LaunchpadOverlay";
import ForceQuitModal from "./components/system/Overlays/ForceQuitModal";
import PowerOverlays from "./components/system/Overlays/PowerOverlays";
import SystemToast from "./components/system/Overlays/SystemToast";
import CalendarNotificationBanner from "./applications/calendar/components/CalendarNotificationBanner";
import PortfolioMomentsHost from "./applications/moments/components/PortfolioMomentsHost";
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
const PdfFileWindow = lazy(() =>
  import("./components/windows/FilePreviewWindows").then((m) => ({
    default: m.PdfFileWindow,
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
const RecruiterMode = lazy(() =>
  import("./components/recruiter/RecruiterMode")
);

export default function App() {
  const { resolvedTheme } = useSystemTheme();
  useKeyboardShortcuts();
  useAmbientAudio();
  useCalendarReminders();
  usePortfolioMomentsScheduler();

  const mainRef = useRef(null);
  const startupPhase = useDesktopStore((s) => s.startupPhase);
  const windows = useDesktopStore((s) => s.windows);
  const wallpaperBrightness = useDesktopStore((s) => s.wallpaperBrightness);
  const nightShift = useDesktopStore((s) => s.nightShift);
  const nightShiftWarmth = useDesktopStore((s) => s.nightShiftWarmth);
  const trueTone = useDesktopStore((s) => s.trueTone);
  const uiScale = useDesktopStore((s) => s.uiScale);
  const reduceMotion = useDesktopStore((s) => s.reduceMotion);
  const wallpaperFit = useDesktopStore((s) => s.wallpaperFit);
  const wallpaperBgColor = useDesktopStore((s) => s.wallpaperBgColor);
  const setIsFullScreen = useDesktopStore((s) => s.setIsFullScreen);
  const applyCmsDefaults = useDesktopStore((s) => s.applyCmsDefaults);
  const recruiterModeOpen = useDesktopStore((s) => s.recruiterModeOpen);
  const enterRecruiterMode = useDesktopStore((s) => s.enterRecruiterMode);
  const exitRecruiterMode = useDesktopStore((s) => s.exitRecruiterMode);
  const loadPortfolioContent = useCmsStore((s) => s.loadPortfolioContent);
  const isPreviewMode = useCmsStore((s) => s.isPreviewMode);

  const { activeWallpaper, scene: activeWallpaperScene, src: activeWallpaperSrc } =
    useDynamicWallpaper();

  // Hydrate portfolio CMS content and subscribe to live publish invalidation events
  useEffect(() => {
    let active = true;
    const hydrate = async (force = false) => {
      const payload = await loadPortfolioContent({ force });
      if (active && payload) {
        applyCmsDefaults(payload);
        useSafariStore.getState().syncCmsLinks(payload.safariLinks, payload.projects);
        if (force) {
          useMusicStore.getState().loadLibrary({ force: true });
        }
      }
    };
    hydrate(false);

    let bc = null;
    if (typeof BroadcastChannel !== "undefined") {
      bc = new BroadcastChannel("sd_cms_publish");
      bc.onmessage = () => {
        hydrate(true);
      };
    }
    const onStorage = (e) => {
      if (e.key === "sd_cms_published_version") {
        hydrate(true);
      }
    };
    window.addEventListener("storage", onStorage);
    return () => {
      active = false;
      bc?.close();
      window.removeEventListener("storage", onStorage);
    };
  }, [loadPortfolioContent, applyCmsDefaults]);

  useEffect(() => {
    const onFullscreenChange = () => {
      setIsFullScreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener("fullscreenchange", onFullscreenChange);
    return () => document.removeEventListener("fullscreenchange", onFullscreenChange);
  }, [setIsFullScreen]);

  // Sync browser Back/Forward navigation between Desktop (/) and Recruiter Mode (/recruiter)
  useEffect(() => {
    const onPopState = () => {
      const path = window.location.pathname;
      const isRecruiter = path === "/recruiter" || path.startsWith("/recruiter/");
      if (isRecruiter) {
        const sec = window.location.hash.replace(/^#/, "") || null;
        enterRecruiterMode({ section: sec, source: "popstate", skipHistory: true });
      } else {
        exitRecruiterMode({ skipHistory: true });
      }
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, [enterRecruiterMode, exitRecruiterMode]);

  // Choreograph desktop entrance when Stage 4 reveal begins
  useEffect(() => {
    if (startupPhase !== "revealing" || !mainRef.current) return undefined;
    const ctx = gsap.context(() => {
      playDesktopEntranceAnimation(mainRef.current);
    }, mainRef);
    return () => ctx.revert();
  }, [startupPhase]);

  const desktopInteractive = startupPhase === "complete" && !recruiterModeOpen;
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
        className={`relative w-dvw h-dvh overflow-hidden select-none transition-all duration-300 ${
          desktopInteractive ? "pointer-events-auto" : "pointer-events-none"
        } ${
          recruiterModeOpen
            ? reduceMotion
              ? "opacity-25"
              : "scale-[0.985] opacity-30 blur-[2px]"
            : "scale-100 opacity-100"
        }`}
      >
        {/* Dynamic Desktop Wallpaper Layer (time-of-day HEIC sequences, custom photos, gradients & solids) */}
        <DynamicWallpaperLayer
          activeWallpaper={activeWallpaper}
          scene={activeWallpaperScene}
          src={activeWallpaperSrc}
          wallpaperFit={wallpaperFit}
          wallpaperBgColor={wallpaperBgColor}
          resolvedTheme={resolvedTheme}
          wallpaperBrightness={wallpaperBrightness}
          trueTone={trueTone}
          reduceMotion={reduceMotion}
        />

        {/* Top macOS System Menu Bar */}
        <MenuBar />

        {/* Desktop Workspace */}
        <DesktopHome />

        {/* Lazy-mounted Windows (loaded on demand when opened) */}
        <Suspense fallback={null}>
          {Object.entries(windows)
            .filter(([id, w]) => (id === "finder" || id.startsWith("finder-win-")) && w?.isOpen)
            .map(([id], idx) => (
              <FinderWindow key={id} windowId={id} isPrimaryOverlayHost={idx === 0} />
            ))}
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
          {windows.pdffile?.isOpen && <PdfFileWindow />}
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
        <LaunchpadOverlay />
        <NotificationCenter />
        <ControlCenter />
        <Spotlight />
        <ForceQuitModal />
        <SystemToast />
        <CalendarNotificationBanner />
        <PortfolioMomentsHost />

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

        {/* Draft Preview Mode Indicator */}
        {isPreviewMode && (
          <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-[9850] px-3.5 py-1.5 rounded-full bg-amber-500/90 text-black text-[11.5px] font-semibold shadow-xl flex items-center gap-2.5 backdrop-blur-md">
            <span>CMS Draft Preview Mode</span>
            <a
              href="/"
              className="px-2 py-0.5 rounded-full bg-black/15 hover:bg-black/25 text-[10.5px] font-bold"
            >
              Exit Preview
            </a>
          </div>
        )}
      </main>

      {/* Four-Stage Cinematic Boot & Multilingual Welcome Screen */}
      <StartupScreen />

      {/* Dedicated Recruiter Mode Workspace (/recruiter) */}
      {recruiterModeOpen && (
        <Suspense
          fallback={
            <div className="fixed inset-0 z-[9100] flex items-center justify-center bg-slate-950/90 text-white text-[13.5px] backdrop-blur-md">
              Loading Recruiter Mode...
            </div>
          }
        >
          <RecruiterMode />
        </Suspense>
      )}
    </>
  );
}
