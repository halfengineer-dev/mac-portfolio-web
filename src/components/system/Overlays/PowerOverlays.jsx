import { useEffect, useRef } from "react";
import gsap from "gsap";
import { Lock, Power, Unlock } from "lucide-react";
import { useDesktopStore } from "../../../store/desktopStore";
import { useSystemClock } from "../../../hooks/useSystemClock";
import { OWNER_PROFILE } from "../../../constants/systemData";
import { AppleGlyph } from "../../ui/SystemIcons";
import { prefersReducedMotion } from "../../../animations/motionPrefs";
import { resolveDynamicWallpaperState } from "../../../utils/dynamicWallpaper";

export default function PowerOverlays() {
  const powerState = useDesktopStore((s) => s.powerState);
  const setPowerState = useDesktopStore((s) => s.setPowerState);
  const use24Hour = useDesktopStore((s) => s.use24Hour);
  const wallpaperCatalog = useDesktopStore((s) => s.wallpaperCatalog);
  const selectedWallpaper = useDesktopStore((s) => s.selectedWallpaper);
  const wallpaperMode = useDesktopStore((s) => s.wallpaperMode);
  const manualWallpaperSceneId = useDesktopStore((s) => s.manualWallpaperSceneId);
  const resolvedTheme = useDesktopStore((s) => s.resolvedTheme);
  const lockScreenMessage = useDesktopStore((s) => s.lockScreenMessage);
  const lockScreenShowClock = useDesktopStore((s) => s.lockScreenShowClock);
  const now = useSystemClock(1000);
  const progressRef = useRef(null);

  useEffect(() => {
    if (powerState !== "restarting" || !progressRef.current) return undefined;
    if (prefersReducedMotion()) {
      gsap.set(progressRef.current, { width: "100%" });
      return undefined;
    }

    const tween = gsap.fromTo(
      progressRef.current,
      { width: "0%" },
      { width: "100%", duration: 1.65, ease: "power1.inOut" }
    );
    return () => tween.kill();
  }, [powerState]);

  if (powerState === "active") return null;

  if (powerState === "sleep") {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Sleep screen"
        onClick={() => setPowerState("active")}
        className="fixed inset-0 z-[9900] bg-black flex flex-col items-center justify-center text-white/60 cursor-pointer select-none"
      >
        <div className="w-3 h-3 rounded-full bg-white/35 animate-pulse mb-4" />
        <p className="text-[13px] font-medium">Display Asleep</p>
        <p className="text-[11.5px] opacity-60 mt-1">
          Click anywhere or press any key to wake SouravOS
        </p>
      </div>
    );
  }

  if (powerState === "restarting") {
    return (
      <div
        role="status"
        aria-label="Restarting portfolio desktop"
        className="fixed inset-0 z-[9900] bg-black flex flex-col items-center justify-center text-white select-none"
      >
        <AppleGlyph className="w-14 h-16 mb-8" />
        <div className="w-48 h-1.5 rounded-full bg-white/20 overflow-hidden">
          <div ref={progressRef} className="h-full bg-white rounded-full" />
        </div>
        <p className="text-[11.5px] opacity-55 mt-4">Restarting portfolio workspace...</p>
      </div>
    );
  }

  if (powerState === "shutdown") {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Shut down screen"
        className="fixed inset-0 z-[9900] bg-[#07080a] flex flex-col items-center justify-center text-white select-none px-4 text-center"
      >
        <AppleGlyph className="w-12 h-14 opacity-25 mb-5" />
        <h2 className="text-[18px] font-semibold mb-1">MacBook Pro Shut Down</h2>
        <p className="text-[12.5px] text-white/55 mb-6">
          Portfolio session paused cleanly.
        </p>
        <button
          type="button"
          onClick={() => setPowerState("active")}
          className="flex items-center gap-2 px-5 py-2.5 rounded-full bg-white/12 hover:bg-white/20 border border-white/20 text-[13px] font-semibold transition-colors"
        >
          <Power className="w-4 h-4 text-[#34c759]" />
          <span>Power On Desktop</span>
        </button>
      </div>
    );
  }

  // Lock Screen
  const lockTime = new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: !use24Hour,
  }).format(now);
  const lockDate = new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  }).format(now);

  const activeWallpaper =
    wallpaperCatalog.find((w) => w.id === selectedWallpaper) || wallpaperCatalog[0];
  const resolvedWallpaper = resolveDynamicWallpaperState({
    wallpaper: activeWallpaper,
    wallpaperMode,
    manualSceneId: manualWallpaperSceneId,
    resolvedTheme,
    date: now,
  });

  const lockBgStyle =
    activeWallpaper.type === "solid"
      ? { backgroundColor: activeWallpaper.color }
      : activeWallpaper.type === "dynamic"
      ? {
          backgroundImage:
            resolvedTheme === "dark"
              ? activeWallpaper.darkGradient
              : activeWallpaper.lightGradient,
          backgroundSize: "cover",
          backgroundPosition: "center",
        }
      : {
          backgroundImage: `url('${encodeURI(resolvedWallpaper.src || activeWallpaper.src)}')`,
          backgroundSize: "cover",
          backgroundPosition: "center",
        };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Lock Screen"
      className="fixed inset-0 z-[9900] flex flex-col items-center justify-between py-14 px-4 text-white select-none"
      style={lockBgStyle}
    >
      <div className="absolute inset-0 bg-black/40 backdrop-blur-xl" />

      <div className="relative z-10 text-center mt-4">
        <div className="text-[16px] font-medium opacity-85 mb-1">{lockDate}</div>
        {lockScreenShowClock && (
          <div className="text-[64px] sm:text-[82px] font-bold tracking-tight leading-none tabular-nums">
            {lockTime}
          </div>
        )}
        {lockScreenMessage && (
          <p className="mt-2 text-[12px] opacity-80 max-w-md mx-auto">{lockScreenMessage}</p>
        )}
      </div>

      <div className="relative z-10 flex flex-col items-center">
        <div className="w-16 h-16 rounded-full bg-gradient-to-br from-[#007aff] to-[#5856d6] border-2 border-white/40 flex items-center justify-center text-[20px] font-bold shadow-xl mb-3">
          SD
        </div>
        <div className="text-[15px] font-semibold">{OWNER_PROFILE.name}</div>
        <div className="text-[11.5px] opacity-75 mb-4">{OWNER_PROFILE.role}</div>

        <button
          type="button"
          onClick={() => setPowerState("active")}
          className="flex items-center gap-2 px-5 py-2 rounded-full bg-white/22 hover:bg-white/30 backdrop-blur-md border border-white/30 text-[13px] font-semibold transition-colors"
        >
          <Unlock className="w-3.5 h-3.5" />
          <span>Unlock Portfolio</span>
        </button>

        <div className="mt-3 flex items-center gap-1 text-[11px] opacity-65">
          <Lock className="w-3 h-3" />
          <span>Press Esc or click Unlock</span>
        </div>
      </div>
    </div>
  );
}
