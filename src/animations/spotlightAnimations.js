import gsap from "gsap";
import { prefersReducedMotion } from "./motionPrefs";

export function createSpotlightTimeline({ backdrop, modal }) {
  const tl = gsap.timeline({ paused: true });

  if (prefersReducedMotion()) {
    if (backdrop) tl.set(backdrop, { opacity: 1 }, 0);
    if (modal) tl.set(modal, { opacity: 1, scale: 1, y: 0 }, 0);
    return tl;
  }

  if (backdrop) {
    tl.fromTo(
      backdrop,
      { opacity: 0 },
      { opacity: 1, duration: 0.2, ease: "power2.out" },
      0
    );
  }

  if (modal) {
    tl.fromTo(
      modal,
      { opacity: 0, scale: 0.96, y: -10, transformOrigin: "top center" },
      { opacity: 1, scale: 1, y: 0, duration: 0.22, ease: "power3.out" },
      0
    );
  }

  return tl;
}

export function animateSpotlightResults(items) {
  if (!items?.length || prefersReducedMotion()) return;
  gsap.fromTo(
    items,
    { opacity: 0, y: 4 },
    {
      opacity: 1,
      y: 0,
      duration: 0.16,
      stagger: 0.02,
      ease: "power2.out",
      clearProps: "transform",
    }
  );
}
