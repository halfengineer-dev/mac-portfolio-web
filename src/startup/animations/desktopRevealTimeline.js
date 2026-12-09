import gsap from "gsap";
import { prefersReducedMotion } from "../../animations/motionPrefs";

export function playDesktopEntranceAnimation(desktopContainer) {
  if (!desktopContainer) return null;

  const wallpaper = desktopContainer.querySelector("[data-desktop-wallpaper]");
  const menubar = desktopContainer.querySelector("header[role='menubar']");
  const hero = desktopContainer.querySelector("[data-desktop-hero]");
  const icons = desktopContainer.querySelectorAll("[data-desktop-icon]");
  const widgets = desktopContainer.querySelectorAll("[data-widget-wrapper]");
  const dock = desktopContainer.querySelector("[data-desktop-dock]");

  if (prefersReducedMotion()) {
    gsap.set(
      [wallpaper, menubar, hero, icons, widgets, dock].filter(Boolean),
      { clearProps: "all" }
    );
    return null;
  }

  const tl = gsap.timeline();

  if (wallpaper) {
    tl.fromTo(
      wallpaper,
      { scale: 1.04, opacity: 0.72 },
      {
        scale: 1,
        opacity: 1,
        duration: 0.7,
        ease: "power3.out",
        clearProps: "transform",
      },
      0
    );
  }

  if (menubar) {
    tl.fromTo(
      menubar,
      { y: -16, opacity: 0 },
      {
        y: 0,
        opacity: 1,
        duration: 0.42,
        ease: "power3.out",
        clearProps: "transform",
      },
      0.12
    );
  }

  if (hero) {
    tl.fromTo(
      hero,
      { y: 14, opacity: 0 },
      {
        y: 0,
        opacity: 1,
        duration: 0.45,
        ease: "power3.out",
        clearProps: "transform",
      },
      0.2
    );
  }

  if (icons?.length) {
    tl.fromTo(
      icons,
      { y: 10, opacity: 0, scale: 0.95 },
      {
        y: 0,
        opacity: 1,
        scale: 1,
        duration: 0.36,
        stagger: 0.05,
        ease: "power3.out",
        clearProps: "transform",
      },
      0.24
    );
  }

  if (widgets?.length) {
    tl.fromTo(
      widgets,
      { y: 12, opacity: 0, scale: 0.97 },
      {
        y: 0,
        opacity: 1,
        scale: 1,
        duration: 0.42,
        stagger: 0.06,
        ease: "power3.out",
        clearProps: "transform",
      },
      0.28
    );
  }

  if (dock) {
    tl.fromTo(
      dock,
      { y: 34, opacity: 0 },
      {
        y: 0,
        opacity: 1,
        duration: 0.48,
        ease: "power3.out",
        clearProps: "transform",
      },
      0.34
    );
  }

  return tl;
}
