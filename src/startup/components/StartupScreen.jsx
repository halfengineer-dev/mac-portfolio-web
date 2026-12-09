import { useCallback, useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { useDesktopStore } from "../../store/desktopStore";
import { createBootTimeline, playBootExitTimeline } from "../animations/bootTimeline";
import {
  playMacOSStartupChime,
  runMacOSStartupInitialization,
} from "../hooks/useStartup";
import { STARTUP_STATES } from "../types/startupTypes";
import BootScreen from "./BootScreen";
import DesktopReveal from "./DesktopReveal";
import WelcomeVideoScreen from "./WelcomeVideoScreen";

function StartupController({ startupMode, startupSoundEnabled }) {
  const setStartupPhase = useDesktopStore((s) => s.setStartupPhase);
  const completeStartup = useDesktopStore((s) => s.completeStartup);

  const isShort = startupMode === "short";

  const [machineState, setMachineState] = useState(STARTUP_STATES.INITIALIZING);
  const [bootProgress, setBootProgress] = useState(4);
  const [bootStatus, setBootStatus] = useState("Loading startup assets");

  const bootContainerRef = useRef(null);
  const appleLogoRef = useRef(null);
  const bootTrackRef = useRef(null);
  const bootFillRef = useRef(null);

  const activeTimelineRef = useRef(null);
  const abortedRef = useRef(false);

  // Stage 1: Boot screen + real initialization runner
  useEffect(() => {
    abortedRef.current = false;
    const aborted = abortedRef;

    const maxBootBudgetMs = isShort ? 6000 : 9000;
    const watchdogId = window.setTimeout(() => {
      if (!aborted.current) {
        setMachineState(STARTUP_STATES.HELLO);
      }
    }, maxBootBudgetMs);

    if (startupSoundEnabled) {
      playMacOSStartupChime();
    }

    const ctx = gsap.context(() => {
      const bootTl = createBootTimeline({
        logoEl: appleLogoRef.current,
        barTrackEl: bootTrackRef.current,
        containerEl: bootContainerRef.current,
      });
      activeTimelineRef.current = bootTl;
      bootTl.play(0);
    }, bootContainerRef);

    const startTime = Date.now();
    const minBootDurationMs = isShort ? 1200 : 2100;

    runMacOSStartupInitialization({
      mode: startupMode,
      abortedRef: aborted,
      onProgress: (pct, label) => {
        if (aborted.current) return;
        setBootProgress((prev) => Math.max(prev, pct));
        if (label) setBootStatus(label);
        if (bootFillRef.current) {
          gsap.to(bootFillRef.current, {
            scaleX: Math.max(0.02, pct / 100),
            duration: 0.26,
            ease: "power2.out",
          });
        }
      },
    }).then(() => {
      if (aborted.current) return;
      const elapsed = Date.now() - startTime;
      const remainingMinMs = Math.max(0, minBootDurationMs - elapsed);

      window.setTimeout(() => {
        if (aborted.current) return;
        window.clearTimeout(watchdogId);
        setMachineState(STARTUP_STATES.BOOT_COMPLETE);
        playBootExitTimeline({
          containerEl: bootContainerRef.current,
          onComplete: () => {
            if (!aborted.current) {
              setMachineState(STARTUP_STATES.HELLO);
            }
          },
        });
      }, remainingMinMs);
    });

    return () => {
      aborted.current = true;
      window.clearTimeout(watchdogId);
      activeTimelineRef.current?.kill();
      ctx.revert();
    };
  }, [startupMode, startupSoundEnabled, isShort, completeStartup]);

  const handleVideoTransitionStart = useCallback(() => {
    if (!abortedRef.current) {
      setMachineState(STARTUP_STATES.TRANSITIONING);
      setStartupPhase("revealing");
    }
  }, [setStartupPhase]);

  const handleVideoComplete = useCallback(() => {
    if (!abortedRef.current) {
      setMachineState(STARTUP_STATES.DESKTOP_READY);
      completeStartup();
    }
  }, [completeStartup]);

  const handleSkip = () => {
    abortedRef.current = true;
    activeTimelineRef.current?.kill();
    completeStartup();
  };

  const showBoot =
    machineState === STARTUP_STATES.BOOTING ||
    machineState === STARTUP_STATES.INITIALIZING ||
    machineState === STARTUP_STATES.BOOT_COMPLETE;

  const isVideoActive =
    machineState === STARTUP_STATES.HELLO ||
    machineState === STARTUP_STATES.TRANSITIONING;

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Starting macOS Tahoe Portfolio"
      className={`fixed inset-0 z-[10000] overflow-hidden select-none pointer-events-auto ${
        machineState === STARTUP_STATES.TRANSITIONING ? "bg-transparent" : "bg-black"
      }`}
    >
      {/* Stage 2: Welcome Video preloaded underneath BootScreen, auto-played after boot */}
      <WelcomeVideoScreen
        active={isVideoActive}
        startupSoundEnabled={startupSoundEnabled}
        onStartTransition={handleVideoTransitionStart}
        onComplete={handleVideoComplete}
      />

      {/* Stage 1: Pure Black macOS Boot Screen */}
      {showBoot && (
        <BootScreen
          containerRef={bootContainerRef}
          logoRef={appleLogoRef}
          trackRef={bootTrackRef}
          fillRef={bootFillRef}
          progress={bootProgress}
          statusLabel={bootStatus}
        />
      )}

      {/* Stage 3: Desktop Reveal coordination */}
      <DesktopReveal active={machineState === STARTUP_STATES.TRANSITIONING} />

      {/* Subtle Skip Control shown during Boot screen (Video screen has its own Continue button) */}
      {showBoot && (
        <button
          type="button"
          onClick={handleSkip}
          aria-label="Skip startup animation"
          className="fixed bottom-4 right-4 z-30 px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/20 text-[11px] font-medium text-white/45 hover:text-white/90 transition-colors focus-visible:outline-2 focus-visible:outline-[#0a84ff]"
        >
          Skip
        </button>
      )}
    </div>
  );
}

export default function StartupScreen() {
  const startupPhase = useDesktopStore((s) => s.startupPhase);
  const startupMode = useDesktopStore((s) => s.startupMode);
  const startupSoundEnabled = useDesktopStore((s) => s.startupSoundEnabled);

  if (startupPhase === "complete") return null;

  return (
    <StartupController
      startupMode={startupMode}
      startupSoundEnabled={startupSoundEnabled}
    />
  );
}
