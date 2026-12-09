import gsap from "gsap";
import { prefersReducedMotion } from "./motionPrefs";

export function animateMenuOpen(element) {
  if (!element) return null;
  if (prefersReducedMotion()) {
    gsap.set(element, { opacity: 1, scale: 1, y: 0 });
    return null;
  }

  return gsap.fromTo(
    element,
    {
      opacity: 0,
      scale: 0.96,
      y: -4,
      transformOrigin: "top left",
    },
    {
      opacity: 1,
      scale: 1,
      y: 0,
      duration: 0.18,
      ease: "power3.out",
      clearProps: "transform",
    }
  );
}

export function animateMenuClose(element, onComplete) {
  if (!element) {
    onComplete?.();
    return null;
  }
  if (prefersReducedMotion()) {
    gsap.set(element, { opacity: 0 });
    onComplete?.();
    return null;
  }

  return gsap.to(element, {
    opacity: 0,
    scale: 0.97,
    y: -3,
    duration: 0.13,
    ease: "power2.in",
    onComplete,
  });
}
