import { useEffect, useMemo, useState } from "react";
import { useDesktopStore } from "../store/desktopStore";
import { resolveDynamicWallpaperState } from "../utils/dynamicWallpaper";

const MAX_TIMER_SLICE_MS = 3_600_000; // Re-check at least hourly for sleep/DST safety

/**
 * Coordinates the active wallpaper catalog entry, local-time dynamic schedule,
 * single-timer boundary updates, next-scene preloading, and Auto appearance sync.
 */
export function useDynamicWallpaper() {
  const wallpaperCatalog = useDesktopStore((s) => s.wallpaperCatalog);
  const selectedWallpaper = useDesktopStore((s) => s.selectedWallpaper);
  const wallpaperMode = useDesktopStore((s) => s.wallpaperMode);
  const manualWallpaperSceneId = useDesktopStore((s) => s.manualWallpaperSceneId);
  const appearanceMode = useDesktopStore((s) => s.appearanceMode);
  const resolvedTheme = useDesktopStore((s) => s.resolvedTheme);
  const loadWallpaperLibrary = useDesktopStore((s) => s.loadWallpaperLibrary);
  const syncAutoThemeFromScene = useDesktopStore((s) => s.syncAutoThemeFromScene);

  const [clockTick, setClockTick] = useState(0);

  // Discover custom & manifest wallpapers from public/wallpapers/ once on mount
  useEffect(() => {
    loadWallpaperLibrary();
  }, [loadWallpaperLibrary]);

  const activeWallpaper = useMemo(
    () => wallpaperCatalog.find((w) => w.id === selectedWallpaper) || wallpaperCatalog[0],
    [wallpaperCatalog, selectedWallpaper]
  );

  const resolvedState = useMemo(() => {
    void clockTick;
    return resolveDynamicWallpaperState({
      wallpaper: activeWallpaper,
      wallpaperMode,
      manualSceneId: manualWallpaperSceneId,
      resolvedTheme,
      date: new Date(),
    });
  }, [activeWallpaper, wallpaperMode, manualWallpaperSceneId, resolvedTheme, clockTick]);

  // Coordinate Auto Appearance with dynamic time-of-day scene (never override explicit Light/Dark,
  // and never force Dark Mode for static or manually selected dark scenes).
  useEffect(() => {
    if (
      appearanceMode === "auto" &&
      resolvedState.isDynamicSequence &&
      resolvedState.effectiveMode === "dynamic" &&
      resolvedState.scene?.appearance
    ) {
      syncAutoThemeFromScene(resolvedState.scene.appearance);
    }
  }, [
    appearanceMode,
    resolvedState.isDynamicSequence,
    resolvedState.effectiveMode,
    resolvedState.scene?.id,
    resolvedState.scene?.appearance,
    syncAutoThemeFromScene,
  ]);

  // Schedule a single timer for the next time-of-day boundary (no polling intervals)
  useEffect(() => {
    if (
      !resolvedState.isDynamicSequence ||
      resolvedState.effectiveMode !== "dynamic" ||
      !resolvedState.msUntilNextTransition
    ) {
      return undefined;
    }

    const waitMs = Math.min(resolvedState.msUntilNextTransition, MAX_TIMER_SLICE_MS);
    const timerId = window.setTimeout(() => {
      setClockTick((n) => n + 1);
    }, waitMs);

    const handleResume = () => {
      if (document.visibilityState !== "hidden") {
        setClockTick((n) => n + 1);
      }
    };
    window.addEventListener("focus", handleResume);
    document.addEventListener("visibilitychange", handleResume);

    return () => {
      window.clearTimeout(timerId);
      window.removeEventListener("focus", handleResume);
      document.removeEventListener("visibilitychange", handleResume);
    };
  }, [
    resolvedState.isDynamicSequence,
    resolvedState.effectiveMode,
    resolvedState.msUntilNextTransition,
    resolvedState.scene?.id,
  ]);

  // Quietly preload ONLY the next upcoming scheduled scene (never unused scenes or HEIC files)
  useEffect(() => {
    const nextSrc = resolvedState.nextScene?.src;
    if (!nextSrc || nextSrc === resolvedState.src || typeof Image === "undefined") {
      return undefined;
    }
    const img = new Image();
    img.decoding = "async";
    img.src = encodeURI(nextSrc);
    return () => {
      img.src = "";
    };
  }, [resolvedState.nextScene?.src, resolvedState.src]);

  return {
    activeWallpaper,
    ...resolvedState,
  };
}
