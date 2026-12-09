import { create } from "zustand";
import { resetPreviewRuntimeSession } from "../services/emulator/previewRuntime.js";

const DEFAULT_APP_STATE = {
  deviceProfile: "iphone", // 'iphone' | 'android'
  bootPhase: "preview", // 'preview' | 'loading' | 'ready' | 'error'
  loadProgress: 0,
  error: null,
  debugPanelOpen: false,
  resetNonce: 0,
  canGoBack: false,
  currentRouteLabel: "Launch",
};

export const useEmulatorStore = create((set, get) => ({
  apps: {
    jikeleza: { ...DEFAULT_APP_STATE },
    swairaj: { ...DEFAULT_APP_STATE },
  },

  setDeviceProfile: (appId, deviceProfile) =>
    set((s) => ({
      apps: {
        ...s.apps,
        [appId]: { ...(s.apps[appId] || DEFAULT_APP_STATE), deviceProfile },
      },
    })),

  toggleDeviceProfile: (appId) => {
    const current = get().apps[appId]?.deviceProfile || "iphone";
    get().setDeviceProfile(appId, current === "iphone" ? "android" : "iphone");
  },

  setBootPhase: (appId, bootPhase, extra = {}) =>
    set((s) => ({
      apps: {
        ...s.apps,
        [appId]: {
          ...(s.apps[appId] || DEFAULT_APP_STATE),
          bootPhase,
          ...extra,
        },
      },
    })),

  setDebugPanelOpen: (appId, open) =>
    set((s) => ({
      apps: {
        ...s.apps,
        [appId]: {
          ...(s.apps[appId] || DEFAULT_APP_STATE),
          debugPanelOpen: Boolean(open),
        },
      },
    })),

  toggleDebugPanel: (appId) => {
    const current = Boolean(get().apps[appId]?.debugPanelOpen);
    get().setDebugPanelOpen(appId, !current);
  },

  setNavigationMeta: (appId, meta) =>
    set((s) => ({
      apps: {
        ...s.apps,
        [appId]: {
          ...(s.apps[appId] || DEFAULT_APP_STATE),
          ...meta,
        },
      },
    })),

  restartApp: (appId) =>
    set((s) => ({
      apps: {
        ...s.apps,
        [appId]: {
          ...(s.apps[appId] || DEFAULT_APP_STATE),
          bootPhase: "loading",
          loadProgress: 25,
          error: null,
          resetNonce: (s.apps[appId]?.resetNonce || 0) + 1,
        },
      },
    })),

  resetDemoSession: (appId) => {
    resetPreviewRuntimeSession(appId);
    set((s) => ({
      apps: {
        ...s.apps,
        [appId]: {
          ...(s.apps[appId] || DEFAULT_APP_STATE),
          bootPhase: "preview",
          loadProgress: 0,
          error: null,
          resetNonce: (s.apps[appId]?.resetNonce || 0) + 1,
        },
      },
    }));
  },
}));
