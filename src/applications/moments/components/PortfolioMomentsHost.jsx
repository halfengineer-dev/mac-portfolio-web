import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { prefersReducedMotion } from "../../../animations/motionPrefs";
import { useCmsStore } from "../../../store/cmsStore";
import { useDesktopStore } from "../../../store/desktopStore";
import { useMomentsStore } from "../store/momentsStore";
import PortfolioMomentCard from "./PortfolioMomentCard";

export default function PortfolioMomentsHost() {
  const activeMoment = useMomentsStore((s) => s.activeMoment);
  const dismissActiveMoment = useMomentsStore((s) => s.dismissActiveMoment);
  const executeMomentAction = useMomentsStore((s) => s.executeMomentAction);
  const advanceSequenceStep = useMomentsStore((s) => s.advanceSequenceStep);
  const setSequenceStep = useMomentsStore((s) => s.setSequenceStep);
  const snoozeMoments = useMomentsStore((s) => s.snoozeMoments);

  const reduceMotion = useDesktopStore((s) => s.reduceMotion);
  const openWindow = useDesktopStore((s) => s.openWindow);
  const recruiterModeOpen = useDesktopStore((s) => s.recruiterModeOpen);
  const autoDismissSec = useCmsStore(
    (s) => s.data?.portfolioMoments?.scheduler?.autoDismissSec ?? 14
  );

  const [isMobile, setIsMobile] = useState(
    typeof window !== "undefined" ? window.innerWidth < 640 : false
  );
  const [hovered, setHovered] = useState(false);
  const cardWrapperRef = useRef(null);

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < 640);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  // Gentle macOS slide-in animation (respects reduced motion)
  useEffect(() => {
    const el = cardWrapperRef.current;
    if (!activeMoment || !el) return undefined;
    if (reduceMotion || prefersReducedMotion()) {
      gsap.set(el, { opacity: 1, x: 0, y: 0, scale: 1 });
      return undefined;
    }
    const ctx = gsap.context(() => {
      gsap.fromTo(
        el,
        { opacity: 0, x: isMobile ? 0 : 28, y: isMobile ? -12 : 0, scale: 0.97 },
        { opacity: 1, x: 0, y: 0, scale: 1, duration: 0.34, ease: "power3.out" }
      );
    }, cardWrapperRef);
    return () => ctx.revert();
  }, [activeMoment?.instanceId, reduceMotion, isMobile, activeMoment]);

  // Subtle auto-dismiss timer that pauses while hovered or stepping through a sequence
  useEffect(() => {
    if (!activeMoment || !autoDismissSec || autoDismissSec <= 0 || hovered) {
      return undefined;
    }
    const ms = Math.max(5, autoDismissSec) * 1000;
    const timer = window.setTimeout(() => {
      dismissActiveMoment({ reason: "auto" });
    }, ms);
    return () => window.clearTimeout(timer);
  }, [activeMoment, autoDismissSec, hovered, dismissActiveMoment]);

  // Escape key dismisses active Portfolio Moment if no higher modal is open
  useEffect(() => {
    if (!activeMoment) return undefined;
    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        const d = useDesktopStore.getState();
        if (!d.isSpotlightOpen && !d.isNotificationCenterOpen && !d.isControlCenterOpen && !d.activeMenu) {
          dismissActiveMoment({ reason: "escape" });
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeMoment, dismissActiveMoment]);

  if (!activeMoment || recruiterModeOpen) return null;

  return (
    <div
      ref={cardWrapperRef}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocusCapture={() => setHovered(true)}
      onBlurCapture={() => setHovered(false)}
      aria-live="polite"
      className="fixed top-[42px] inset-x-3 sm:inset-x-auto sm:right-3 z-[9260] sm:w-[356px] max-w-[calc(100vw-24px)] pointer-events-auto"
    >
      <PortfolioMomentCard
        moment={activeMoment.moment}
        stepIndex={activeMoment.stepIndex}
        isMobile={isMobile}
        onPrimaryAction={() => executeMomentAction(activeMoment, "primary")}
        onSecondaryAction={() => executeMomentAction(activeMoment, "secondary")}
        onAdvanceStep={advanceSequenceStep}
        onSelectStep={setSequenceStep}
        onDismiss={() => dismissActiveMoment({ reason: "dismiss" })}
        onSnooze={(duration) => snoozeMoments(duration)}
        onOpenSettings={() => {
          dismissActiveMoment({ reason: "settings" });
          openWindow("systemSettings", null, {
            settingsTab: { screen: "notifications", subScreen: "moments" },
          });
        }}
      />
    </div>
  );
}
