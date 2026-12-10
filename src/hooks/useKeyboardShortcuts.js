import { useEffect } from "react";
import { useDesktopStore } from "../store/desktopStore";

function isEditableTarget(target) {
  if (!target) return false;
  const tag = target.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
  if (target.isContentEditable) return true;
  return false;
}

export function useKeyboardShortcuts() {
  useEffect(() => {
    const handleKeyDown = (e) => {
      const state = useDesktopStore.getState();

      // Do not intercept global desktop shortcuts while startup screen is active
      if (state.startupPhase !== "complete") return;

      // Wake from sleep on any key press
      if (state.powerState === "sleep") {
        e.preventDefault();
        state.setPowerState("active");
        return;
      }

      if (state.powerState !== "active") {
        if (e.key === "Escape" && state.powerState === "locked") {
          state.setPowerState("active");
        }
        return;
      }

      // Safe conflict-free shortcut: Option/Alt + Shift + R toggles Recruiter Mode
      // (Avoids Cmd/Ctrl+Shift+R browser hard-reload and Cmd+R app refresh conflicts)
      if (e.altKey && e.shiftKey && !e.metaKey && !e.ctrlKey && e.code === "KeyR") {
        if (isEditableTarget(e.target)) return;
        e.preventDefault();
        if (state.recruiterModeOpen) {
          state.exitRecruiterMode();
        } else {
          state.enterRecruiterMode({ source: "shortcut" });
        }
        return;
      }

      if (state.recruiterModeOpen) {
        return;
      }

      // Always handle Escape to dismiss topmost overlay
      if (e.key === "Escape") {
        const closed = state.closeTopmostOverlay();
        if (closed) {
          e.preventDefault();
          return;
        }
      }

      const mod = e.metaKey || e.ctrlKey;
      if (!mod) return;

      const key = e.key.toLowerCase();

      // Ctrl+Cmd+F toggles macOS window full-screen mode for the focused app
      if (key === "f" && e.metaKey && e.ctrlKey && !e.shiftKey && !e.altKey) {
        if (state.focusedWindowId && state.windows[state.focusedWindowId]?.isOpen) {
          e.preventDefault();
          state.toggleMaximizeWindow(state.focusedWindowId);
          return;
        }
      }

      // Allow Cmd/Ctrl+K even from inside Spotlight input to toggle Spotlight
      if (key === "k" && !e.shiftKey && !e.altKey) {
        if (isEditableTarget(e.target) && !state.isSpotlightOpen && !state.isLaunchpadOpen) return;
        e.preventDefault();
        state.toggleSpotlight();
        return;
      }

      // While Launchpad is open, Launchpad's own keyboard handler manages navigation, search & Escape
      if (state.isLaunchpadOpen) return;

      if (isEditableTarget(e.target)) return;

      // Let Calendar handle its own Cmd+1..4 / Cmd+N / Cmd+F / Cmd+T shortcuts when focused
      if (state.focusedWindowId === "calendar" && !e.shiftKey && !e.altKey) {
        if (["1", "2", "3", "4", "n", "f", "t"].includes(key)) {
          return;
        }
      }

      // Let Weather handle its own Cmd+F / Cmd+R shortcuts when focused
      if (state.focusedWindowId === "weather" && !e.shiftKey && !e.altKey) {
        if (["f", "r"].includes(key)) {
          return;
        }
      }

      // Let Music handle its own shortcuts (Cmd+F, Cmd+L, Cmd+Shift+N, Cmd+Arrows) when focused
      if (state.focusedWindowId === "music") {
        if (["f", "l", "arrowleft", "arrowright", "arrowup", "arrowdown"].includes(key) && !e.altKey) {
          return;
        }
        if (key === "n" && e.shiftKey && !e.altKey) {
          return;
        }
      }

      // Let Safari handle its own browser shortcuts when focused
      if (state.focusedWindowId === "safari") {
        const safariKeys = ["t", "w", "l", "r", "f", "[", "]", "d", "=", "+", "-", "0", "1", "2", "3", "4", "5", "6", "7", "8", "9"];
        if (safariKeys.includes(key) && !e.altKey) {
          return;
        }
        if (key === "n" && e.shiftKey && !e.altKey) {
          return;
        }
      }

      // Let Finder handle its own window shortcuts when focused
      if (state.focusedWindowId === "finder" || state.focusedWindowId?.startsWith("finder-win-")) {
        const finderKeys = ["1", "2", "3", "4", "n", "t", "w", "f", "g", "i", "c", "x", "v", "d", "a", "o", "/", "p", "[", "]"];
        if (finderKeys.includes(key) || e.key === "." || e.key === "Backspace" || e.key === "Delete") {
          return;
        }
      }

      if (key === "," && !e.shiftKey) {
        e.preventDefault();
        state.openWindow("systemSettings", null, { settingsTab: "general" });
        return;
      }

      if (key === "n" && e.shiftKey) {
        e.preventDefault();
        state.openWindow("finder", null, { finderLocation: "work", finderFolderId: null });
        return;
      }

      if (key === "w" && !e.shiftKey) {
        if (state.focusedWindowId) {
          e.preventDefault();
          state.closeWindow(state.focusedWindowId);
        }
        return;
      }

      if (key === "m" && !e.shiftKey) {
        if (state.focusedWindowId) {
          e.preventDefault();
          state.minimizeWindow(state.focusedWindowId);
        }
        return;
      }

      if (key === "1") {
        e.preventDefault();
        state.closeTopmostOverlay();
        state.openWindow("finder", null, { finderLocation: "work", finderFolderId: null });
        return;
      }

      if (key === "2") {
        e.preventDefault();
        state.openWindow("finder", null, {
          finderLocation: "about",
          finderFolderId: null,
          recentLabel: "About Me",
        });
        return;
      }

      if (key === "3") {
        e.preventDefault();
        state.openWindow("finder", null, {
          finderLocation: "work",
          finderFolderId: null,
          recentLabel: "Projects",
        });
        return;
      }

      if (key === "4") {
        e.preventDefault();
        state.openWindow("terminal", null, { terminalTab: "skills" });
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);
}
