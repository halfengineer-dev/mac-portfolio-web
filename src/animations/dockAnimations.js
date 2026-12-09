import gsap from "gsap";
import { prefersReducedMotion } from "./motionPrefs";

export function updateDockMagnification(
  itemRefs,
  pointerPos,
  { enabled = true, maxScale = 1.36, position = "bottom" } = {}
) {
  if (prefersReducedMotion() || !enabled) return;
  const maxDistance = 126;
  const maxLift = 11;
  const isVertical = position === "left" || position === "right";

  itemRefs.forEach((el) => {
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const center = isVertical
      ? rect.top + rect.height / 2
      : rect.left + rect.width / 2;
    const distance = Math.abs(pointerPos - center);

    if (distance < maxDistance) {
      const ratio = Math.cos((distance / maxDistance) * (Math.PI / 2));
      const scale = 1 + (maxScale - 1) * ratio;
      const offset = maxLift * ratio;
      const translateProps =
        position === "left"
          ? { x: offset, y: 0 }
          : position === "right"
          ? { x: -offset, y: 0 }
          : { x: 0, y: -offset };

      gsap.to(el, {
        scale,
        ...translateProps,
        duration: 0.18,
        ease: "power2.out",
        overwrite: "auto",
      });
    } else {
      gsap.to(el, {
        scale: 1,
        x: 0,
        y: 0,
        duration: 0.22,
        ease: "power2.out",
        overwrite: "auto",
      });
    }
  });
}

export function resetDockMagnification(itemRefs) {
  if (prefersReducedMotion()) return;
  const targets = itemRefs.filter(Boolean);
  if (!targets.length) return;
  gsap.to(targets, {
    scale: 1,
    x: 0,
    y: 0,
    duration: 0.26,
    ease: "power3.out",
    overwrite: "auto",
  });
}

export function animateDockIconLaunch(el) {
  if (!el || prefersReducedMotion()) return;
  gsap.fromTo(
    el,
    { y: 0 },
    {
      y: -12,
      duration: 0.18,
      yoyo: true,
      repeat: 1,
      ease: "power2.out",
    }
  );
}
