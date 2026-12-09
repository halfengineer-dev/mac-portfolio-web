import { useEffect } from "react";
import { useDesktopStore } from "../store/desktopStore";
import { ACCENT_COLORS, HIGHLIGHT_COLORS } from "../applications/settings/config/settingsConfig";

export function useSystemTheme() {
  const appearanceMode = useDesktopStore((s) => s.appearanceMode);
  const resolvedTheme = useDesktopStore((s) => s.resolvedTheme);
  const accentColor = useDesktopStore((s) => s.accentColor);
  const highlightColor = useDesktopStore((s) => s.highlightColor);
  const wallpaperTinting = useDesktopStore((s) => s.wallpaperTinting);
  const reduceMotion = useDesktopStore((s) => s.reduceMotion);
  const reduceTransparency = useDesktopStore((s) => s.reduceTransparency);
  const increaseContrast = useDesktopStore((s) => s.increaseContrast);
  const textSize = useDesktopStore((s) => s.textSize);
  const boldText = useDesktopStore((s) => s.boldText);
  const differentiateWithoutColor = useDesktopStore((s) => s.differentiateWithoutColor);
  const focusIndicators = useDesktopStore((s) => s.focusIndicators);
  const uiScale = useDesktopStore((s) => s.uiScale);
  const syncSystemTheme = useDesktopStore((s) => s.syncSystemTheme);

  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const handleChange = () => syncSystemTheme();
    media.addEventListener("change", handleChange);
    return () => media.removeEventListener("change", handleChange);
  }, [syncSystemTheme]);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = resolvedTheme;
    root.dataset.appearance = appearanceMode;
    root.dataset.accent = accentColor || "blue";
    root.dataset.reduceMotion = String(Boolean(reduceMotion));
    root.dataset.reduceTransparency = String(Boolean(reduceTransparency));
    root.dataset.increaseContrast = String(Boolean(increaseContrast));
    root.dataset.textSize = textSize || "default";
    root.dataset.boldText = String(Boolean(boldText));
    root.dataset.differentiateColor = String(Boolean(differentiateWithoutColor));
    root.dataset.focusIndicators = focusIndicators ? "enhanced" : "default";
    root.dataset.wallpaperTinting = String(Boolean(wallpaperTinting));
    root.dataset.uiScale = uiScale || "default";

    if (resolvedTheme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }

    const accentDef = ACCENT_COLORS.find((c) => c.id === accentColor) || ACCENT_COLORS[0];
    const primary = resolvedTheme === "dark" ? accentDef.dark : accentDef.light;
    const hover = resolvedTheme === "dark" ? accentDef.hoverDark : accentDef.hoverLight;

    root.style.setProperty("--accent-primary", primary);
    root.style.setProperty("--accent-primary-hover", hover);
    root.style.setProperty("--os-accent", primary);
    root.style.setProperty("--os-menu-highlight", primary);

    const hlDef = HIGHLIGHT_COLORS.find((h) => h.id === highlightColor);
    if (hlDef && hlDef.id !== "accent") {
      root.style.setProperty(
        "--os-selection-bg",
        resolvedTheme === "dark" ? hlDef.rgbaDark : hlDef.rgbaLight
      );
    } else {
      root.style.setProperty(
        "--os-selection-bg",
        resolvedTheme === "dark" ? `${primary}55` : `${primary}3a`
      );
    }
  }, [
    resolvedTheme,
    appearanceMode,
    accentColor,
    highlightColor,
    wallpaperTinting,
    reduceMotion,
    reduceTransparency,
    increaseContrast,
    textSize,
    boldText,
    differentiateWithoutColor,
    focusIndicators,
    uiScale,
  ]);

  return { appearanceMode, resolvedTheme };
}
