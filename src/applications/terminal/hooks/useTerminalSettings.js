import { useCallback, useEffect, useState } from "react";
import {
  DEFAULT_TERMINAL_SETTINGS,
  TERMINAL_STORAGE_KEYS,
  TERMINAL_THEMES,
} from "../config/terminal.config.js";

function readSettings() {
  if (typeof window === "undefined" || !window.localStorage) {
    return DEFAULT_TERMINAL_SETTINGS;
  }
  try {
    const raw = window.localStorage.getItem(TERMINAL_STORAGE_KEYS.SETTINGS);
    if (!raw) return DEFAULT_TERMINAL_SETTINGS;
    return { ...DEFAULT_TERMINAL_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_TERMINAL_SETTINGS;
  }
}

export function useTerminalSettings(osResolvedTheme = "dark") {
  const [settings, setSettings] = useState(readSettings);

  useEffect(() => {
    if (typeof window === "undefined" || !window.localStorage) return;
    try {
      window.localStorage.setItem(TERMINAL_STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
    } catch {
      // Ignore quota errors
    }
  }, [settings]);

  const updateSetting = useCallback((key, value) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
  }, []);

  const resetSettings = useCallback(() => {
    setSettings(DEFAULT_TERMINAL_SETTINGS);
  }, []);

  // Resolve active palette
  const baseTheme =
    TERMINAL_THEMES[settings.themeId] ||
    (osResolvedTheme === "light"
      ? TERMINAL_THEMES["solarized-light"]
      : TERMINAL_THEMES["macos-default"]);

  const resolvedPalette = {
    ...baseTheme,
    background: settings.customBackground || baseTheme.background,
    foreground: settings.customForeground || baseTheme.foreground,
    selection: settings.customSelection || baseTheme.selection,
  };

  return {
    settings,
    resolvedPalette,
    updateSetting,
    resetSettings,
  };
}
