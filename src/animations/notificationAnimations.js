import gsap from "gsap";
import { prefersReducedMotion } from "./motionPrefs";

export function createNotificationTimeline({ backdrop, panel, widgets }) {
  const tl = gsap.timeline({ paused: true });

  if (prefersReducedMotion()) {
    if (backdrop) tl.set(backdrop, { opacity: 1 }, 0);
    if (panel) tl.set(panel, { x: "0%", opacity: 1 }, 0);
    if (widgets?.length) tl.set(widgets, { opacity: 1, x: 0 }, 0);
    return tl;
  }

  if (backdrop) {
    tl.fromTo(
      backdrop,
      { opacity: 0 },
      { opacity: 1, duration: 0.3, ease: "power2.out" },
      0
    );
  }

  if (panel) {
    tl.fromTo(
      panel,
      { x: "104%", opacity: 0.75 },
      { x: "0%", opacity: 1, duration: 0.42, ease: "power3.out" },
      0
    );
  }

  if (widgets?.length) {
    tl.fromTo(
      widgets,
      { opacity: 0, x: 20, scale: 0.985 },
      {
        opacity: 1,
        x: 0,
        scale: 1,
        duration: 0.32,
        stagger: 0.045,
        ease: "power3.out",
        clearProps: "transform",
      },
      0.1
    );
  }

  return tl;
}
