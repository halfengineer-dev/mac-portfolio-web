import gsap from "gsap";
import { prefersReducedMotion } from "../../animations/motionPrefs";

/**
 * GSAP entrance & exit timeline for full-screen macOS Tahoe Launchpad.
 */
export function createLaunchpadTimeline({ backdrop, content, searchBar, items }) {
  const tl = gsap.timeline({ paused: true });

  if (prefersReducedMotion()) {
    if (backdrop) tl.set(backdrop, { opacity: 1 }, 0);
    if (content) tl.set(content, { opacity: 1, scale: 1 }, 0);
    if (searchBar) tl.set(searchBar, { opacity: 1, y: 0 }, 0);
    if (items?.length) tl.set(items, { opacity: 1, scale: 1, y: 0 }, 0);
    return tl;
  }

  if (backdrop) {
    tl.fromTo(
      backdrop,
      { opacity: 0 },
      { opacity: 1, duration: 0.24, ease: "power2.out" },
      0
    );
  }

  if (content) {
    tl.fromTo(
      content,
      { opacity: 0, scale: 1.045 },
      { opacity: 1, scale: 1, duration: 0.28, ease: "power3.out" },
      0
    );
  }

  if (searchBar) {
    tl.fromTo(
      searchBar,
      { opacity: 0, y: -10 },
      { opacity: 1, y: 0, duration: 0.24, ease: "power2.out" },
      0.04
    );
  }

  if (items?.length) {
    tl.fromTo(
      items,
      { opacity: 0, scale: 0.9, y: 8 },
      {
        opacity: 1,
        scale: 1,
        y: 0,
        duration: 0.22,
        stagger: { amount: 0.14, from: "start" },
        ease: "power2.out",
        clearProps: "transform",
      },
      0.05
    );
  }

  return tl;
}

export function animateLaunchpadFolderOpen(panelEl, itemEls) {
  if (!panelEl || prefersReducedMotion()) return;
  gsap.fromTo(
    panelEl,
    { opacity: 0, scale: 0.88 },
    { opacity: 1, scale: 1, duration: 0.22, ease: "power3.out", clearProps: "transform" }
  );
  if (itemEls?.length) {
    gsap.fromTo(
      itemEls,
      { opacity: 0, scale: 0.92, y: 6 },
      {
        opacity: 1,
        scale: 1,
        y: 0,
        duration: 0.18,
        stagger: 0.025,
        ease: "power2.out",
        clearProps: "transform",
      }
    );
  }
}
