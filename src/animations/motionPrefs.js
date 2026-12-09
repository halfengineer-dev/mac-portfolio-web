export function prefersReducedMotion() {
  if (
    typeof document !== "undefined" &&
    document.documentElement?.dataset?.reduceMotion === "true"
  ) {
    return true;
  }
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
