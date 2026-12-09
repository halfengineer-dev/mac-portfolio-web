/**
 * Web-compatible native module adapters for mobile application previews.
 * Preserves the conceptual public interfaces of React Native modules
 * (MMKV/AsyncStorage, Geolocation, Haptics, Notifications, ImagePicker, DeviceInfo)
 * while running safely inside a browser sandbox.
 */

const memoryFallback = new Map();

export function createPreviewStorageAdapter(appId) {
  const prefix = `sd_mobile_preview_${appId}_`;

  return {
    getItem(key) {
      const fullKey = `${prefix}${key}`;
      try {
        if (typeof window !== "undefined" && window.sessionStorage) {
          return window.sessionStorage.getItem(fullKey);
        }
      } catch {
        // Fallback to in-memory store
      }
      return memoryFallback.get(fullKey) ?? null;
    },
    setItem(key, value) {
      const fullKey = `${prefix}${key}`;
      const serialized = typeof value === "string" ? value : JSON.stringify(value);
      try {
        if (typeof window !== "undefined" && window.sessionStorage) {
          window.sessionStorage.setItem(fullKey, serialized);
          return;
        }
      } catch {
        // Fallback to in-memory store
      }
      memoryFallback.set(fullKey, serialized);
    },
    removeItem(key) {
      const fullKey = `${prefix}${key}`;
      try {
        if (typeof window !== "undefined" && window.sessionStorage) {
          window.sessionStorage.removeItem(fullKey);
        }
      } catch {
        // Ignore
      }
      memoryFallback.delete(fullKey);
    },
    clearAll() {
      try {
        if (typeof window !== "undefined" && window.sessionStorage) {
          const keysToRemove = [];
          for (let i = 0; i < window.sessionStorage.length; i += 1) {
            const k = window.sessionStorage.key(i);
            if (k && k.startsWith(prefix)) keysToRemove.push(k);
          }
          keysToRemove.forEach((k) => window.sessionStorage.removeItem(k));
        }
      } catch {
        // Ignore
      }
      for (const k of memoryFallback.keys()) {
        if (k.startsWith(prefix)) memoryFallback.delete(k);
      }
    },
  };
}

export const hapticsAdapter = {
  trigger(style = "light") {
    try {
      if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
        const ms = style === "heavy" ? 18 : style === "medium" ? 12 : 6;
        navigator.vibrate(ms);
      }
    } catch {
      // No-op on desktop browsers
    }
  },
};

export const deviceInfoAdapter = {
  getProfile(deviceProfile = "iphone") {
    if (deviceProfile === "android") {
      return {
        platform: "android",
        model: "Pixel 9 Pro (Preview)",
        osVersion: "Android 15",
        viewport: { width: 360, height: 760 },
        hasDynamicIsland: false,
        hasPunchHole: true,
      };
    }
    return {
      platform: "ios",
      model: "iPhone 16 Pro (Preview)",
      osVersion: "iOS 18.4",
      viewport: { width: 360, height: 760 },
      hasDynamicIsland: true,
      hasPunchHole: false,
    };
  },
};

export const geolocationAdapter = {
  getDemoLocation(appId) {
    if (appId === "jikeleza") {
      return {
        latitude: -26.2041,
        longitude: 28.0473,
        label: "Sandton & Johannesburg CBD, ZA",
        source: "demo-preset",
      };
    }
    return {
      latitude: 28.6139,
      longitude: 77.209,
      label: "New Delhi Central Constituency, IN",
      source: "demo-preset",
    };
  },
};

export const mediaPickerAdapter = {
  getDemoSampleAttachments(appId) {
    if (appId === "swairaj") {
      return [
        {
          id: "sample-road",
          label: "Road Repair Evidence (Demo)",
          previewUrl: "/images/apps/swairaj/onboarding1.webp",
        },
        {
          id: "sample-civic",
          label: "Community Townhall (Demo)",
          previewUrl: "/images/apps/swairaj/onboarding2.webp",
        },
      ];
    }
    return [
      {
        id: "sample-vehicle",
        label: "Vehicle Inspection Photo (Demo)",
        previewUrl: "/images/apps/jikeleza/cab.webp",
      },
    ];
  },
};
