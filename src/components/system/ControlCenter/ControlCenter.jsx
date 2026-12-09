import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { Settings } from "lucide-react";
import { useDesktopStore } from "../../../store/desktopStore";
import { useFocusTrap } from "../../../hooks/useFocusTrap";
import { createControlCenterTimeline } from "../../../animations/controlCenterAnimations";
import ConnectivityControls from "./ConnectivityControls";
import DisplayControls from "./DisplayControls";
import FocusControls from "./FocusControls";

export default function ControlCenter() {
  const isOpen = useDesktopStore((s) => s.isControlCenterOpen);
  const closeControlCenter = useDesktopStore((s) => s.closeControlCenter);
  const openWindow = useDesktopStore((s) => s.openWindow);

  const [shouldRender, setShouldRender] = useState(isOpen);
  const [prevOpen, setPrevOpen] = useState(isOpen);
  if (isOpen !== prevOpen) {
    setPrevOpen(isOpen);
    if (isOpen) setShouldRender(true);
  }

  const panelRef = useRef(null);
  const tlRef = useRef(null);

  useFocusTrap(panelRef, isOpen);

  useEffect(() => {
    if (!shouldRender) {
      tlRef.current = null;
      return undefined;
    }

    const ctx = gsap.context(() => {
      if (!tlRef.current) {
        const tiles = panelRef.current?.querySelectorAll("[data-cc-tile]") || [];
        tlRef.current = createControlCenterTimeline({
          panel: panelRef.current,
          tiles,
        });
      }

      if (isOpen) {
        tlRef.current.eventCallback("onReverseComplete", null);
        tlRef.current.play(0);
      } else {
        tlRef.current.eventCallback("onReverseComplete", () => {
          tlRef.current = null;
          setShouldRender(false);
        });
        tlRef.current.reverse();
      }
    });

    return () => {
      if (!isOpen) ctx.revert();
    };
  }, [isOpen, shouldRender]);

  if (!shouldRender) return null;

  return (
    <div
      className={`fixed inset-0 z-[9070] ${
        isOpen ? "pointer-events-auto" : "pointer-events-none"
      }`}
      aria-hidden={!isOpen}
    >
      {/* Outside Click Catcher with Subtle Depth Dimming */}
      <div
        onClick={closeControlCenter}
        className="absolute inset-0 bg-black/10 dark:bg-black/22 backdrop-blur-[2px]"
      />

      {/* Tahoe Liquid Glass Control Center Popover */}
      <section
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label="Control Center"
        className="os-surface tahoe-glass-standard fixed top-[38px] sm:top-[38px] right-2.5 left-2.5 sm:left-auto sm:w-[344px] max-h-[calc(100dvh-52px)] overflow-y-auto os-scroll rounded-[24px] p-3.5 space-y-2.5"
      >
        <ConnectivityControls />
        <DisplayControls />
        <FocusControls />

        {/* Footer quick link to System Settings */}
        <div className="pt-1 flex items-center justify-between px-1.5">
          <span className="text-[10.5px] font-medium opacity-55">
            Tahoe System Controls
          </span>
          <button
            type="button"
            onClick={() => {
              closeControlCenter();
              openWindow("systemSettings", null, { settingsTab: "general" });
            }}
            className="text-[11px] font-medium px-2.5 py-1 rounded-full tahoe-glass-tinted hover:brightness-105 flex items-center gap-1"
          >
            <Settings className="w-3 h-3" />
            <span>Settings</span>
          </button>
        </div>
      </section>
    </div>
  );
}
