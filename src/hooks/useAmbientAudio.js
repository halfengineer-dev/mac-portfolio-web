import { useEffect } from "react";
import { useMusicStore } from "../applications/music/store/musicStore.js";

/**
 * Hydrates the centralized Music library & audio engine once at OS boot so
 * the desktop Music widget, Notification Center, Control Center, and Mini Player
 * all share the same persistent audio state even before Music window is opened.
 */
export function useAmbientAudio() {
  useEffect(() => {
    useMusicStore.getState().loadLibrary();
  }, []);
}
