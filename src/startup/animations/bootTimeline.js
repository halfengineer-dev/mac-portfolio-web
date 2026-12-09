import gsap from "gsap";
import { prefersReducedMotion } from "../../animations/motionPrefs";

export function createBootTimeline({ logoEl, barTrackEl, containerEl }) {
  const tl = gsap.timeline({ paused: true });
  const reduced = prefersReducedMotion();

  if (!containerEl) return tl;

  if (reduced) {
    gsap.set([logoEl, barTrackEl].filter(Boolean), { opacity: 1, scale: 1 });
    return tl;
  }

  gsap.set(logoEl, { opacity: 0, scale: 0.94 });
  gsap.set(barTrackEl, { opacity: 0, y: 4 });

  tl.to(logoEl, {
    opacity: 1,
    scale: 1,
    duration: 0.45,
    ease: "power2.out",
  }).to(
    barTrackEl,
    {
      opacity: 1,
      y: 0,
      duration: 0.35,
      ease: "power2.out",
    },
    "-=0.15"
  );

  return tl;
}

export function playBootExitTimeline({ containerEl, onComplete }) {
  if (!containerEl || prefersReducedMotion()) {
    onComplete?.();
    return null;
  }

  return gsap.to(containerEl, {
    opacity: 0,
    duration: 0.42,
    ease: "power2.inOut",
    onComplete,
  });
}
