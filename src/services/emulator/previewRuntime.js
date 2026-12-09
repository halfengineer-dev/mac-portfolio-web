import { getPreviewConfig } from "./previewConfig.js";
import { createPreviewStorageAdapter } from "./nativeAdapters.js";

const activeRuntimes = new Map();
const activeControllers = new Map();

export function registerPreviewControls(appId, controls) {
  activeControllers.set(appId, controls);
}

export function getPreviewControls(appId) {
  return activeControllers.get(appId) || null;
}

export function initializePreviewRuntime(appId) {
  const config = getPreviewConfig(appId);
  if (!config) {
    throw new Error(`Unknown mobile preview app: ${appId}`);
  }

  const existing = activeRuntimes.get(appId);
  if (existing && existing.status === "ready") {
    return existing;
  }

  const runtime = {
    appId,
    config,
    storage: createPreviewStorageAdapter(appId),
    startedAt: Date.now(),
    status: "ready",
  };
  activeRuntimes.set(appId, runtime);
  return runtime;
}

export function disposePreviewRuntime(appId) {
  const runtime = activeRuntimes.get(appId);
  if (runtime) {
    runtime.status = "disposed";
    activeRuntimes.delete(appId);
  }
  activeControllers.delete(appId);
}

export function resetPreviewRuntimeSession(appId) {
  const storage = createPreviewStorageAdapter(appId);
  storage.clearAll();
  disposePreviewRuntime(appId);
  return initializePreviewRuntime(appId);
}

export function getActiveRuntimeSnapshot(appId) {
  return activeRuntimes.get(appId) || null;
}
