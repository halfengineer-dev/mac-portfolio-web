import gsap from "gsap";
import { prefersReducedMotion } from "./motionPrefs";

export function createControlCenterTimeline({ panel, tiles }) {
  const tl = gsap.timeline({ paused: true });

  if (prefersReducedMotion()) {
    if (panel) tl.set(panel, { opacity: 1, scale: 1, y: 0 }, 0);
    if (tiles?.length) tl.set(tiles, { opacity: 1, y: 0 }, 0);
    return tl;
  }

  if (panel) {
    tl.fromTo(
      panel,
      {
        opacity: 0,
        scale: 0.93,
        y: -8,
        transformOrigin: "top right",
      },
      {
        opacity: 1,
        scale: 1,
        y: 0,
        duration: 0.24,
        ease: "power3.out",
      },
      0
    );
  }

  if (tiles?.length) {
    tl.fromTo(
      tiles,
      { opacity: 0, y: 6, scale: 0.97 },
      {
        opacity: 1,
        y: 0,
        scale: 1,
        duration: 0.22,
        stagger: 0.03,
        ease: "power2.out",
        clearProps: "transform",
      },
      0.06
    );
  }

  return tl;
}
