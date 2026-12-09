import { useEffect } from "react";
import { useDesktopStore } from "../../../store/desktopStore.js";
import { useSafariStore } from "../store/safariStore.js";

function isEditableElement(target) {
  if (!target) return false;
  const tag = target.tagName;
  return (
    tag === "INPUT" ||
    tag === "TEXTAREA" ||
    tag === "SELECT" ||
    target.isContentEditable
  );
}

/**
 * Scoped macOS Safari keyboard shortcuts.
 * Active only when Safari is the focused desktop window and shortcuts are enabled.
 */
export function useSafariShortcuts() {
  useEffect(() => {
    const onKeyDown = (e) => {
      const desktop = useDesktopStore.getState();
      if (desktop.focusedWindowId !== "safari") return;
      if (
        desktop.isSpotlightOpen ||
        desktop.isNotificationCenterOpen ||
        desktop.isControlCenterOpen ||
        desktop.isForceQuitOpen
      ) {
        return;
      }

      const safari = useSafariStore.getState();

      // Escape closes transient Safari UI (Find bar, Tab Overview, Settings)
      if (e.key === "Escape") {
        if (safari.findOpen) {
          e.preventDefault();
          safari.closeFindBar();
          return;
        }
        if (safari.tabOverviewOpen) {
          e.preventDefault();
          safari.setTabOverviewOpen(false);
          return;
        }
        if (safari.settingsOpen) {
          e.preventDefault();
          safari.setSettingsOpen(false);
          return;
        }
        return;
      }

      if (!safari.settings.enableKeyboardShortcuts) return;

      const mod = e.metaKey || e.ctrlKey;
      if (!mod) return;

      const key = e.key.toLowerCase();

      // Always allow Cmd+L and Cmd+F even from editable elements inside Safari
      if (key === "l" && !e.shiftKey && !e.altKey) {
        e.preventDefault();
        safari.triggerAddressFocus();
        return;
      }

      if (key === "f" && !e.shiftKey && !e.altKey) {
        e.preventDefault();
        safari.openFindBar();
        return;
      }

      // Yield when user is typing inside an input/textarea (other than Cmd+L / Cmd+F)
      if (isEditableElement(e.target)) return;

      if (key === "t" && e.shiftKey && !e.altKey) {
        e.preventDefault();
        safari.reopenClosedTab();
        return;
      }

      if (key === "t" && !e.shiftKey && !e.altKey) {
        e.preventDefault();
        safari.newTab();
        return;
      }

      if (key === "n" && e.shiftKey && !e.altKey) {
        e.preventDefault();
        safari.openNewPrivateTab();
        return;
      }

      if (key === "w" && !e.shiftKey && !e.altKey) {
        e.preventDefault();
        const groupTabs = safari.tabs.filter(
          (t) => t.groupId === safari.activeGroupId
        );
        if (groupTabs.length <= 1 && safari.tabs.length <= 1) {
          desktop.closeWindow("safari");
        } else {
          safari.closeTab();
        }
        return;
      }

      if (key === "r" && !e.shiftKey && !e.altKey) {
        e.preventDefault();
        safari.reloadTab();
        return;
      }

      if (key === "[" && !e.shiftKey && !e.altKey) {
        e.preventDefault();
        safari.goBack();
        return;
      }

      if (key === "]" && !e.shiftKey && !e.altKey) {
        e.preventDefault();
        safari.goForward();
        return;
      }

      if (key === "d" && !e.shiftKey && !e.altKey) {
        e.preventDefault();
        const added = safari.toggleCurrentBookmark();
        desktop.showToast(
          added ? "Bookmarked" : "Bookmark Removed",
          safari.getActiveTab()?.title || ""
        );
        return;
      }

      if ((key === "=" || key === "+") && !e.altKey) {
        e.preventDefault();
        safari.zoomIn();
        return;
      }

      if (key === "-" && !e.shiftKey && !e.altKey) {
        e.preventDefault();
        safari.zoomOut();
        return;
      }

      if (key === "0" && !e.shiftKey && !e.altKey) {
        e.preventDefault();
        safari.resetZoom();
        return;
      }

      if (/^[1-9]$/.test(key) && !e.shiftKey && !e.altKey) {
        e.preventDefault();
        safari.switchTabByIndex(Number(key));
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);
}
