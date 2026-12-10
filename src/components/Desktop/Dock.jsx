import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { dockApps } from "#constants";
import { selectHasFullscreenWindow, useDesktopStore } from "../../store/desktopStore";
import { useOutsideClick } from "../../hooks/useOutsideClick";
import {
  animateDockIconLaunch,
  resetDockMagnification,
  updateDockMagnification,
} from "../../animations/dockAnimations";
import { prefersReducedMotion } from "../../animations/motionPrefs";
import {
  DEFAULT_DOCK_ORDER,
  DOCK_PRIMARY_APPS,
  DOCK_PRIMARY_APPS_BY_ID,
  areDockOrdersEqual,
  reorderDockOrder,
} from "../../constants/dockConfig";
import CalendarAppIcon from "../../applications/calendar/components/CalendarAppIcon";
import WeatherAppIcon from "../../applications/weather/components/WeatherAppIcon";
import MusicAppIcon from "../../applications/music/components/MusicAppIcon";
import AppIconBadge from "../ui/AppIconBadge";
import { useMusicStore } from "../../applications/music/store/musicStore";
import { useSafariStore } from "../../applications/safari/store/safariStore";
import { useCmsStore } from "../../store/cmsStore";

export default function Dock() {
  const windows = useDesktopStore((s) => s.windows);
  const focusedWindowId = useDesktopStore((s) => s.focusedWindowId);
  const isLaunchpadOpen = useDesktopStore((s) => s.isLaunchpadOpen);
  const toggleLaunchpad = useDesktopStore((s) => s.toggleLaunchpad);
  const openWindow = useDesktopStore((s) => s.openWindow);
  const focusWindow = useDesktopStore((s) => s.focusWindow);
  const minimizeWindow = useDesktopStore((s) => s.minimizeWindow);
  const closeWindow = useDesktopStore((s) => s.closeWindow);
  const hasFullscreenWindow = useDesktopStore(selectHasFullscreenWindow);

  const dockSize = useDesktopStore((s) => s.dockSize);
  const dockMagnification = useDesktopStore((s) => s.dockMagnification);
  const dockMagnificationSize = useDesktopStore((s) => s.dockMagnificationSize);
  const dockAutoHide = useDesktopStore((s) => s.dockAutoHide);
  const dockPosition = useDesktopStore((s) => s.dockPosition);
  const dockShowRecents = useDesktopStore((s) => s.dockShowRecents);
  const recentItems = useDesktopStore((s) => s.recentItems);
  const dockOrder = useDesktopStore((s) => s.dockOrder);
  const setDockOrder = useDesktopStore((s) => s.setDockOrder);
  const resetDockOrder = useDesktopStore((s) => s.resetDockOrder);

  const [viewportWidth, setViewportWidth] = useState(
    typeof window !== "undefined" ? window.innerWidth : 1024
  );
  const isMobile = viewportWidth < 640;

  useEffect(() => {
    const onResize = () => setViewportWidth(window.innerWidth);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  const effectivePosition = isMobile ? "bottom" : dockPosition || "bottom";
  const shouldAutoHide = hasFullscreenWindow || dockAutoHide;

  const iconRefs = useRef([]);
  const primaryButtonRefs = useRef({});
  const contextRef = useRef(null);
  const dockPillRef = useRef(null);
  const hideTimerRef = useRef(null);
  const draggingIdRef = useRef(null);
  const dragOrderRef = useRef(null);
  const targetCenterRef = useRef(0);
  const crossOffsetRef = useRef(0);
  const pendingFlipRef = useRef(null);
  const suppressClickRef = useRef(false);
  const dragCleanupRef = useRef(null);

  const [contextMenu, setContextMenu] = useState(null);
  const [dockHoverRevealed, setDockHoverRevealed] = useState(false);
  const [draggingId, setDraggingId] = useState(null);
  const [dragPreviewOrder, setDragPreviewOrder] = useState(null);

  const cmsDock = useCmsStore((s) => s.data.dock);
  const cmsDockById = useMemo(() => {
    const map = new Map();
    if (Array.isArray(cmsDock)) {
      for (const item of cmsDock) map.set(item.id, item);
    }
    return map;
  }, [cmsDock]);

  const activePrimaryOrder = dragPreviewOrder ?? dockOrder;
  const orderedPrimaryApps = useMemo(
    () =>
      activePrimaryOrder
        .map((id) => {
          const base = DOCK_PRIMARY_APPS_BY_ID[id];
          if (!base) return null;
          const cmsCfg = cmsDockById.get(id);
          if (cmsCfg && cmsCfg.visibleInDock === false) return null;
          if (!cmsCfg) return base;
          return {
            ...base,
            name: cmsCfg.name || base.name,
            icon: cmsCfg.customIcon || cmsCfg.icon || base.icon,
            badge: cmsCfg.statusLabel || base.badge,
          };
        })
        .filter(Boolean),
    [activePrimaryOrder, cmsDockById]
  );
  const isDefaultDockOrder = areDockOrdersEqual(dockOrder, DEFAULT_DOCK_ORDER);

  useOutsideClick(contextRef, () => setContextMenu(null), Boolean(contextMenu));

  useEffect(() => {
    if (!shouldAutoHide) {
      const raf = requestAnimationFrame(() => setDockHoverRevealed(false));
      return () => cancelAnimationFrame(raf);
    }

    const cancelHide = () => {
      if (hideTimerRef.current) {
        clearTimeout(hideTimerRef.current);
        hideTimerRef.current = null;
      }
    };

    const scheduleHide = () => {
      cancelHide();
      hideTimerRef.current = setTimeout(() => {
        setDockHoverRevealed(false);
      }, 220);
    };

    const onPointerMove = (e) => {
      if (draggingIdRef.current) {
        cancelHide();
        setDockHoverRevealed(true);
        return;
      }

      const nearEdge =
        effectivePosition === "left"
          ? e.clientX <= 16
          : effectivePosition === "right"
          ? e.clientX >= window.innerWidth - 16
          : e.clientY >= window.innerHeight - 16;

      if (nearEdge) {
        cancelHide();
        setDockHoverRevealed(true);
        return;
      }

      const pillRect = dockPillRef.current?.getBoundingClientRect();
      const insidePill =
        pillRect &&
        e.clientX >= pillRect.left - 14 &&
        e.clientX <= pillRect.right + 14 &&
        e.clientY >= pillRect.top - 16 &&
        e.clientY <= pillRect.bottom + 14;

      if (insidePill) {
        cancelHide();
      } else {
        scheduleHide();
      }
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    return () => {
      cancelHide();
      window.removeEventListener("pointermove", onPointerMove);
    };
  }, [shouldAutoHide, effectivePosition]);

  useEffect(() => {
    if (!contextMenu) return undefined;
    const onEsc = (e) => {
      if (e.key === "Escape") setContextMenu(null);
    };
    window.addEventListener("keydown", onEsc);
    return () => window.removeEventListener("keydown", onEsc);
  }, [contextMenu]);

  const systemApps = useMemo(() => {
    const trashApp = dockApps.find((a) => a.id === "trash");
    const secondaryRecentApps = [];
    if (dockShowRecents) {
      const primaryIds = new Set(DOCK_PRIMARY_APPS.map((a) => a.id));
      primaryIds.add("systemSettings");
      primaryIds.add("trash");
      for (const r of recentItems) {
        if (!primaryIds.has(r.id) && !secondaryRecentApps.some((x) => x.id === r.id)) {
          if (r.id === "aboutThisMac") {
            secondaryRecentApps.push({ id: "aboutThisMac", name: "About This Mac", icon: "/images/finder.png", kind: "window" });
          } else if (r.id === "portfolioHelp") {
            secondaryRecentApps.push({ id: "portfolioHelp", name: "Help", icon: "/images/plain.png", kind: "window" });
          }
        }
        if (secondaryRecentApps.length >= 1) break;
      }
    }

    return [
      ...secondaryRecentApps,
      {
        id: "systemSettings",
        name: "Settings",
        icon: "/images/settings-dock.png",
        kind: "window",
      },
      ...(trashApp
        ? [
            {
              id: "trash",
              name: "Archive",
              icon: `/images/${trashApp.icon}`,
              kind: "trash",
            },
          ]
        : []),
    ];
  }, [dockShowRecents, recentItems]);

  const visiblePrimaryApps = useMemo(() => {
    if (!isMobile) return orderedPrimaryApps;
    const mobileOrder = ["finder", "launchpad", "safari", "jikeleza", "swairaj", "faceonn", "appStore"];
    const byId = new Map(orderedPrimaryApps.map((a) => [a.id, a]));
    return mobileOrder.map((id) => byId.get(id)).filter(Boolean);
  }, [isMobile, orderedPrimaryApps]);

  const visibleSystemApps = useMemo(
    () => (isMobile ? systemApps.filter((a) => a.id === "systemSettings") : systemApps),
    [isMobile, systemApps]
  );

  const handleAppClick = (app, idx) => {
    if (suppressClickRef.current) return;
    setContextMenu(null);
    const el = iconRefs.current[idx];
    animateDockIconLaunch(el);

    if (app.id === "launchpad") {
      toggleLaunchpad();
      return;
    }

    if (app.id === "trash") {
      openWindow("finder", null, { finderLocation: "trash", finderFolderId: null });
      return;
    }

    if (app.id === "faceonn") {
      const safariState = useSafariStore.getState();
      const existingFaceonnTab = safariState.tabs.find(
        (t) =>
          !t.isPrivate &&
          /^https?:\/\/(?:www\.)?faceonn\.com(?:[/?#]|$)/i.test(t.url || "")
      );
      if (existingFaceonnTab) {
        safariState.switchTab(existingFaceonnTab.id);
        openWindow("safari", null, { recentLabel: "Faceonn (faceonn.com)" });
      } else {
        openWindow(
          "safari",
          { url: "https://faceonn.com", newTab: true },
          { recentLabel: "Faceonn (faceonn.com)" }
        );
      }
      return;
    }

    const win = windows[app.id];
    if (app.id === "finder") {
      const openFinders = Object.entries(windows)
        .filter(([id, w]) => (id === "finder" || id.startsWith("finder-win-")) && w?.isOpen)
        .sort((a, b) => (b[1]?.zIndex || 0) - (a[1]?.zIndex || 0));
      if (openFinders.length > 0) {
        const [topId, topWin] = openFinders[0];
        if (topWin.isMinimized || focusedWindowId !== topId) {
          focusWindow(topId);
        } else {
          minimizeWindow(topId);
        }
      } else {
        openWindow("finder");
      }
      return;
    }

    if (win?.isOpen) {
      if (app.focusOnlyOnReclick || win.isMinimized || focusedWindowId !== app.id) {
        focusWindow(app.id);
      } else {
        minimizeWindow(app.id);
      }
    } else {
      openWindow(app.id);
    }
  };

  const handleContextMenu = (e, app) => {
    e.preventDefault();
    const rect = e.currentTarget.getBoundingClientRect();
    setContextMenu({
      app,
      left: Math.max(12, Math.min(window.innerWidth - 190, rect.left + rect.width / 2 - 84)),
      bottom: window.innerHeight - rect.top + 10,
    });
  };

  const handlePointerMove = (e) => {
    if (draggingIdRef.current) return;
    if (window.matchMedia?.("(pointer: coarse)").matches) return;
    if (!dockMagnification) return;
    const pointerPos =
      effectivePosition === "left" || effectivePosition === "right"
        ? e.clientY
        : e.clientX;
    updateDockMagnification(iconRefs.current, pointerPos, {
      enabled: dockMagnification,
      maxScale: dockMagnificationSize,
      position: effectivePosition,
    });
  };

  const handlePointerLeave = () => {
    if (draggingIdRef.current) return;
    resetDockMagnification(iconRefs.current);
  };

  useEffect(() => {
    if (!dockMagnification) {
      resetDockMagnification(iconRefs.current);
    }
  }, [dockMagnification]);

  useEffect(() => () => dragCleanupRef.current?.(), []);

  const totalMobileItems = visiblePrimaryApps.length + visibleSystemApps.length;
  const iconPixelSize = isMobile
    ? Math.min(42, Math.max(30, Math.floor((viewportWidth - 76) / Math.max(1, totalMobileItems))))
    : dockSize;
  const isVertical = effectivePosition === "left" || effectivePosition === "right";

  const getButtonLayoutCenter = (btnEl, vertical) => {
    const pill = dockPillRef.current;
    if (!pill || !btnEl) return 0;
    const pillRect = pill.getBoundingClientRect();
    if (vertical) {
      return (
        pillRect.top +
        pill.clientTop +
        btnEl.offsetTop -
        pill.scrollTop +
        btnEl.offsetHeight / 2
      );
    }
    return (
      pillRect.left +
      pill.clientLeft +
      btnEl.offsetLeft -
      pill.scrollLeft +
      btnEl.offsetWidth / 2
    );
  };

  useLayoutEffect(() => {
    iconRefs.current.length = visiblePrimaryApps.length + visibleSystemApps.length;
    const activeDragId = draggingIdRef.current;
    if (activeDragId) {
      const draggedEl = primaryButtonRefs.current[activeDragId];
      if (draggedEl) {
        const currentCenter = getButtonLayoutCenter(draggedEl, isVertical);
        const deltaAxis = targetCenterRef.current - currentCenter;
        gsap.set(draggedEl, {
          x: isVertical ? crossOffsetRef.current : deltaAxis,
          y: isVertical ? deltaAxis : crossOffsetRef.current,
          scale: 1.12,
          zIndex: 30,
        });
      }
    }

    const prevCenters = pendingFlipRef.current;
    if (!prevCenters) return;
    pendingFlipRef.current = null;

    const reduced = prefersReducedMotion();
    for (const [id, prevCenter] of Object.entries(prevCenters)) {
      if (id === activeDragId) continue;
      const el = primaryButtonRefs.current[id];
      if (!el) continue;
      const nextCenter = getButtonLayoutCenter(el, isVertical);
      const delta = prevCenter - nextCenter;
      if (Math.abs(delta) < 0.5) continue;
      if (reduced) {
        gsap.set(el, isVertical ? { y: 0 } : { x: 0 });
      } else {
        gsap.fromTo(
          el,
          isVertical ? { y: delta } : { x: delta },
          {
            ...(isVertical ? { y: 0 } : { x: 0 }),
            duration: 0.22,
            ease: "power3.out",
            overwrite: "auto",
          }
        );
      }
    }
  }, [visiblePrimaryApps, visibleSystemApps.length, isVertical]);

  const handlePrimaryPointerDown = (e, app) => {
    if (e.button !== undefined && e.button !== 0) return;

    const btnEl = primaryButtonRefs.current[app.id];
    const pillEl = dockPillRef.current;
    if (!btnEl || !pillEl) return;

    dragCleanupRef.current?.();

    const startX = e.clientX;
    const startY = e.clientY;
    const vertical = isVertical;
    const startAxis = vertical ? startY : startX;
    const initialCenter = getButtonLayoutCenter(btnEl, vertical);
    const grabDelta = startAxis - initialCenter;
    const isTouchScrollable =
      e.pointerType === "touch" &&
      (vertical
        ? pillEl.scrollHeight > pillEl.clientHeight + 2
        : pillEl.scrollWidth > pillEl.clientWidth + 2);

    let dragActive = false;
    let holdTimer = null;

    const activateDrag = (curX, curY) => {
      if (dragActive) return;
      dragActive = true;
      suppressClickRef.current = true;
      setContextMenu(null);
      if (typeof document !== "undefined") {
        document.body.style.cursor = "grabbing";
      }

      const currentOrder = [...dockOrder];
      dragOrderRef.current = currentOrder;
      draggingIdRef.current = app.id;
      setDraggingId(app.id);
      setDragPreviewOrder(currentOrder);

      const pointerAxis = vertical ? curY : curX;
      targetCenterRef.current = pointerAxis - grabDelta;
      const rawCross = vertical ? curX - startX : curY - startY;
      crossOffsetRef.current = Math.max(-14, Math.min(14, rawCross * 0.35));

      const allButtons = iconRefs.current.filter(Boolean);
      gsap.killTweensOf(allButtons);
      const otherButtons = allButtons.filter((el) => el !== btnEl);
      if (otherButtons.length) {
        if (prefersReducedMotion()) {
          gsap.set(otherButtons, { scale: 1, x: 0, y: 0 });
        } else {
          gsap.to(otherButtons, {
            scale: 1,
            x: 0,
            y: 0,
            duration: 0.16,
            ease: "power2.out",
            overwrite: "auto",
          });
        }
      }

      const deltaAxis = targetCenterRef.current - getButtonLayoutCenter(btnEl, vertical);
      gsap.set(btnEl, {
        x: vertical ? crossOffsetRef.current : deltaAxis,
        y: vertical ? deltaAxis : crossOffsetRef.current,
        scale: 1.12,
        zIndex: 30,
      });
    };

    if (isTouchScrollable) {
      holdTimer = setTimeout(() => {
        holdTimer = null;
        activateDrag(startX, startY);
      }, 220);
    }

    const onMove = (ev) => {
      const dx = ev.clientX - startX;
      const dy = ev.clientY - startY;

      if (!dragActive) {
        if (isTouchScrollable) {
          if (Math.hypot(dx, dy) > 8 && holdTimer) {
            clearTimeout(holdTimer);
            holdTimer = null;
            cleanup();
          }
          return;
        }
        if (Math.hypot(dx, dy) < 6) return;
        activateDrag(ev.clientX, ev.clientY);
      }

      const pointerAxis = vertical ? ev.clientY : ev.clientX;
      const targetCenter = pointerAxis - grabDelta;
      targetCenterRef.current = targetCenter;

      const rawCross = vertical ? ev.clientX - startX : ev.clientY - startY;
      const crossOffset = Math.max(-14, Math.min(14, rawCross * 0.35));
      crossOffsetRef.current = crossOffset;

      const currentOrder = dragOrderRef.current || dockOrder;
      const curIdx = currentOrder.indexOf(app.id);
      if (curIdx !== -1) {
        const centers = currentOrder.map((id) =>
          getButtonLayoutCenter(primaryButtonRefs.current[id], vertical)
        );
        const HYSTERESIS = 3;
        let nextIdx = curIdx;

        for (let i = curIdx + 1; i < currentOrder.length; i += 1) {
          const boundary = (centers[i - 1] + centers[i]) / 2;
          if (targetCenter > boundary + HYSTERESIS) {
            nextIdx = i;
          } else {
            break;
          }
        }

        if (nextIdx === curIdx) {
          for (let i = curIdx - 1; i >= 0; i -= 1) {
            const boundary = (centers[i + 1] + centers[i]) / 2;
            if (targetCenter < boundary - HYSTERESIS) {
              nextIdx = i;
            } else {
              break;
            }
          }
        }

        if (nextIdx !== curIdx) {
          const prevPositions = {};
          currentOrder.forEach((id, idx) => {
            prevPositions[id] = centers[idx];
          });
          pendingFlipRef.current = prevPositions;

          const nextOrder = reorderDockOrder(currentOrder, curIdx, nextIdx);
          dragOrderRef.current = nextOrder;
          setDragPreviewOrder(nextOrder);
          return;
        }
      }

      const deltaAxis = targetCenter - getButtonLayoutCenter(btnEl, vertical);
      gsap.set(btnEl, {
        x: vertical ? crossOffset : deltaAxis,
        y: vertical ? deltaAxis : crossOffset,
        scale: 1.12,
        zIndex: 30,
      });
    };

    const cleanup = () => {
      if (holdTimer) {
        clearTimeout(holdTimer);
        holdTimer = null;
      }
      if (dragActive && typeof document !== "undefined") {
        document.body.style.cursor = "";
      }
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onFinish);
      window.removeEventListener("pointercancel", onFinish);
      if (dragCleanupRef.current === cleanup) {
        dragCleanupRef.current = null;
      }
    };

    const onFinish = () => {
      cleanup();
      if (!dragActive) return;

      const finalOrder = dragOrderRef.current;
      draggingIdRef.current = null;
      dragOrderRef.current = null;
      setDraggingId(null);
      setDragPreviewOrder(null);

      if (finalOrder && !areDockOrdersEqual(finalOrder, dockOrder)) {
        setDockOrder(finalOrder);
      }

      const settledEl = primaryButtonRefs.current[app.id];
      if (settledEl) {
        if (prefersReducedMotion()) {
          gsap.set(settledEl, { x: 0, y: 0, scale: 1, clearProps: "zIndex" });
        } else {
          gsap.to(settledEl, {
            x: 0,
            y: 0,
            scale: 1,
            duration: 0.22,
            ease: "power3.out",
            overwrite: "auto",
            onComplete: () => {
              gsap.set(settledEl, { clearProps: "zIndex" });
            },
          });
        }
      }

      setTimeout(() => {
        suppressClickRef.current = false;
      }, 60);
    };

    dragCleanupRef.current = cleanup;
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onFinish);
    window.addEventListener("pointercancel", onFinish);
  };

  const handlePrimaryKeyDown = (e, app) => {
    if (!e.altKey) return;
    const prevKey = isVertical ? "ArrowUp" : "ArrowLeft";
    const nextKey = isVertical ? "ArrowDown" : "ArrowRight";
    if (e.key !== prevKey && e.key !== nextKey) return;

    e.preventDefault();
    const curIdx = dockOrder.indexOf(app.id);
    if (curIdx === -1) return;
    const targetIdx = e.key === prevKey ? curIdx - 1 : curIdx + 1;
    const nextOrder = reorderDockOrder(dockOrder, curIdx, targetIdx);
    if (nextOrder !== dockOrder) {
      setDockOrder(nextOrder);
    }
  };

  const renderDockButton = (app, idx, isPrimary = false) => {
    const isLaunchpad = app.id === "launchpad";
    const win = app.kind === "window" ? windows[app.id] : null;
    const isOpen = isLaunchpad ? isLaunchpadOpen : Boolean(win?.isOpen);
    const isMinimized = Boolean(win?.isMinimized);
    const isFocused = isLaunchpad
      ? isLaunchpadOpen
      : app.kind === "window" && focusedWindowId === app.id && !isMinimized;
    const isBeingDragged = draggingId === app.id;

    const tooltipPosClass =
      effectivePosition === "left"
        ? "left-[calc(100%+10px)] top-1/2 -translate-y-1/2"
        : effectivePosition === "right"
        ? "right-[calc(100%+10px)] top-1/2 -translate-y-1/2"
        : "-top-9";

    return (
      <button
        key={app.id}
        ref={(el) => {
          iconRefs.current[idx] = el;
          if (isPrimary) {
            if (el) {
              primaryButtonRefs.current[app.id] = el;
            } else {
              delete primaryButtonRefs.current[app.id];
            }
          }
        }}
        type="button"
        onClick={() => handleAppClick(app, idx)}
        onPointerDown={isPrimary ? (e) => handlePrimaryPointerDown(e, app) : undefined}
        onKeyDown={isPrimary ? (e) => handlePrimaryKeyDown(e, app) : undefined}
        onContextMenu={(e) => handleContextMenu(e, app)}
        aria-label={`Open ${app.name}`}
        className={`group relative flex ${
          effectivePosition === "left"
            ? "flex-row-reverse items-center"
            : effectivePosition === "right"
            ? "flex-row items-center"
            : "flex-col items-center"
        } p-0.5 sm:p-1 rounded-[14px] shrink-0 ${
          effectivePosition === "left"
            ? "origin-left"
            : effectivePosition === "right"
            ? "origin-right"
            : "origin-bottom"
        } ${
          isBeingDragged
            ? "cursor-grabbing drop-shadow-[0_12px_20px_rgba(0,0,0,0.35)]"
            : ""
        } will-change-transform focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)]`}
      >
        {/* Tahoe Elevated Glass Tooltip */}
        <span
          className={`pointer-events-none opacity-0 ${
            draggingId ? "" : "group-hover:opacity-100"
          } transition-opacity duration-150 absolute ${tooltipPosClass} px-2.5 py-1 rounded-[9px] text-[11px] font-medium whitespace-nowrap tahoe-glass-elevated`}
        >
          {app.name}
          {isMinimized ? " (Minimized)" : ""}
        </span>

        {app.customIcon === "calendar" ? (
          <div
            style={{ width: iconPixelSize, height: iconPixelSize }}
            className={`flex items-center justify-center ${isMinimized ? "opacity-80" : ""}`}
          >
            <CalendarAppIcon />
          </div>
        ) : app.customIcon === "weather" ? (
          <div
            style={{ width: iconPixelSize, height: iconPixelSize }}
            className={`flex items-center justify-center ${isMinimized ? "opacity-80" : ""}`}
          >
            <WeatherAppIcon />
          </div>
        ) : app.customIcon === "music" ? (
          <div
            style={{ width: iconPixelSize, height: iconPixelSize }}
            className={`flex items-center justify-center ${isMinimized ? "opacity-80" : ""}`}
          >
            <MusicAppIcon />
          </div>
        ) : (
          <AppIconBadge
            app={app}
            sizePx={iconPixelSize}
            variant="dock"
            dimmed={isMinimized}
          />
        )}

        {/* Running / Active / Minimized Indicator */}
        <span
          className={`${isVertical ? "mx-0.5" : "mt-1"} rounded-full transition-all duration-200 ${
            isFocused
              ? isVertical
                ? "w-1 h-2.5 bg-[var(--accent-primary)] shadow-[0_0_8px_rgba(10,132,255,0.75)]"
                : "w-2.5 h-1 bg-[var(--accent-primary)] shadow-[0_0_8px_rgba(10,132,255,0.75)]"
              : isMinimized
              ? "w-1.5 h-1.5 bg-[#febc2e]"
              : isOpen
              ? "w-1.5 h-1.5 bg-black/70 dark:bg-white/85"
              : "w-1 h-1 opacity-0"
          }`}
        />
      </button>
    );
  };

  const isDockVisible =
    !shouldAutoHide ||
    isLaunchpadOpen ||
    dockHoverRevealed ||
    Boolean(contextMenu) ||
    Boolean(draggingId);

  const wrapperPosClass =
    effectivePosition === "left"
      ? "fixed left-2.5 top-[38px] bottom-2.5 flex items-center py-2"
      : effectivePosition === "right"
      ? "fixed right-2.5 top-[38px] bottom-2.5 flex items-center py-2"
      : "fixed inset-x-0 bottom-2.5 flex justify-center px-2";

  const hiddenTransformClass =
    effectivePosition === "left"
      ? "-translate-x-[calc(100%+28px)] opacity-0"
      : effectivePosition === "right"
      ? "translate-x-[calc(100%+28px)] opacity-0"
      : "translate-y-[calc(100%+28px)] opacity-0";

  return (
    <>
      {/* Edge hot zone to reveal Dock when Auto-Hide or Full Screen is active */}
      {shouldAutoHide && !isDockVisible && (
        <div
          aria-hidden="true"
          onPointerEnter={() => setDockHoverRevealed(true)}
          className={
            effectivePosition === "left"
              ? "fixed inset-y-0 left-0 w-4 z-[9055]"
              : effectivePosition === "right"
              ? "fixed inset-y-0 right-0 w-4 z-[9055]"
              : "fixed inset-x-0 bottom-0 h-4 z-[9055]"
          }
        />
      )}

      <div
        data-desktop-dock
        aria-label="macOS Dock"
        className={`${wrapperPosClass} pointer-events-none select-none transition-all duration-200 ease-out ${
          hasFullscreenWindow ? "z-[9060]" : isLaunchpadOpen ? "z-[9030]" : "z-[8500]"
        } ${
          isDockVisible
            ? "translate-x-0 translate-y-0 opacity-100"
            : hiddenTransformClass
        }`}
      >
        <div
          ref={dockPillRef}
          onPointerMove={handlePointerMove}
          onPointerLeave={handlePointerLeave}
          onPointerEnter={() => {
            if (hideTimerRef.current) {
              clearTimeout(hideTimerRef.current);
              hideTimerRef.current = null;
            }
          }}
          className={`relative ${
            isDockVisible ? "pointer-events-auto" : "pointer-events-none"
          } tahoe-glass-standard rounded-[24px] flex ${
            isVertical
              ? "flex-col items-center max-h-full px-1.5 py-2.5 gap-1 overflow-y-auto sm:overflow-visible"
              : "items-end justify-center max-w-full px-2 sm:px-2.5 py-1.5 gap-0.5 sm:gap-1.5 overflow-hidden sm:overflow-visible"
          }`}
        >
          {visiblePrimaryApps.map((app, i) => renderDockButton(app, i, !isMobile))}

          {/* Tahoe Dock Glass Divider */}
          <div
            aria-hidden="true"
            className={
              isVertical
                ? "h-[1px] w-8 my-1 bg-black/15 dark:bg-white/22 shrink-0"
                : "w-[1px] h-8 sm:h-10 mx-0.5 sm:mx-1 bg-black/15 dark:bg-white/22 self-center shrink-0"
            }
          />

          {visibleSystemApps.map((app, j) =>
            renderDockButton(app, visiblePrimaryApps.length + j, false)
          )}
        </div>
      </div>

      {/* Dock Right-Click Context Menu */}
      {contextMenu && (
        <div
          ref={contextRef}
          role="menu"
          aria-label={`${contextMenu.app.name} options`}
          style={{ left: contextMenu.left, bottom: contextMenu.bottom }}
          className="tahoe-glass-elevated fixed z-[9200] w-44 rounded-[14px] p-1.5 text-[12.5px] select-none"
        >
          <div className="px-2.5 py-1 text-[11px] font-semibold opacity-60 border-b border-[var(--os-separator)] mb-1">
            {contextMenu.app.name}
          </div>

          {contextMenu.app.id === "launchpad" ? (
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                toggleLaunchpad();
                setContextMenu(null);
              }}
              className="w-full text-left px-2.5 py-1.5 rounded-[8px] hover:bg-[var(--accent-primary)] hover:text-white"
            >
              {isLaunchpadOpen ? "Close Launchpad" : "Open Launchpad"}
            </button>
          ) : contextMenu.app.kind !== "window" ? (
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                handleAppClick(contextMenu.app, 0);
              }}
              className="w-full text-left px-2.5 py-1.5 rounded-[8px] hover:bg-[var(--accent-primary)] hover:text-white"
            >
              Open {contextMenu.app.name}
            </button>
          ) : windows[contextMenu.app.id]?.isOpen ? (
            <>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  focusWindow(contextMenu.app.id);
                  setContextMenu(null);
                }}
                className="w-full text-left px-2.5 py-1.5 rounded-[8px] hover:bg-[var(--accent-primary)] hover:text-white"
              >
                {windows[contextMenu.app.id]?.isMinimized ? "Restore Window" : "Bring to Front"}
              </button>
              {!windows[contextMenu.app.id]?.isMinimized && (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    minimizeWindow(contextMenu.app.id);
                    setContextMenu(null);
                  }}
                  className="w-full text-left px-2.5 py-1.5 rounded-[8px] hover:bg-[var(--accent-primary)] hover:text-white"
                >
                  Minimize to Dock
                </button>
              )}
              <div className="my-1 mx-2 h-[1px] bg-[var(--os-separator)]" />
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  closeWindow(contextMenu.app.id);
                  setContextMenu(null);
                }}
                className="w-full text-left px-2.5 py-1.5 rounded-[8px] hover:bg-[#ff3b30] hover:text-white"
              >
                Quit {contextMenu.app.name}
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  openWindow(contextMenu.app.id);
                  setContextMenu(null);
                }}
                className="w-full text-left px-2.5 py-1.5 rounded-[8px] hover:bg-[var(--accent-primary)] hover:text-white"
              >
                Open {contextMenu.app.name}
              </button>
              {contextMenu.app.id === "music" && (
                <>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      useMusicStore.getState().togglePlayPause();
                      setContextMenu(null);
                    }}
                    className="w-full text-left px-2.5 py-1.5 rounded-[8px] hover:bg-[var(--accent-primary)] hover:text-white"
                  >
                    {useMusicStore.getState().isPlaying ? "Pause" : "Play"}
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      useMusicStore.getState().nextTrack(false);
                      setContextMenu(null);
                    }}
                    className="w-full text-left px-2.5 py-1.5 rounded-[8px] hover:bg-[var(--accent-primary)] hover:text-white"
                  >
                    Next Track
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      useMusicStore.getState().toggleMiniPlayer();
                      setContextMenu(null);
                    }}
                    className="w-full text-left px-2.5 py-1.5 rounded-[8px] hover:bg-[var(--accent-primary)] hover:text-white"
                  >
                    {useMusicStore.getState().miniPlayerOpen ? "Hide Mini Player" : "Show Mini Player"}
                  </button>
                </>
              )}
              {contextMenu.app.id === "safari" && (
                <>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      useSafariStore.getState().openNewPrivateTab();
                      openWindow("safari");
                      setContextMenu(null);
                    }}
                    className="w-full text-left px-2.5 py-1.5 rounded-[8px] hover:bg-[var(--accent-primary)] hover:text-white"
                  >
                    New Private Tab
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      openWindow("safari", { url: "portfolio://resume", newTab: true });
                      setContextMenu(null);
                    }}
                    className="w-full text-left px-2.5 py-1.5 rounded-[8px] hover:bg-[var(--accent-primary)] hover:text-white"
                  >
                    Open Resume in Safari
                  </button>
                </>
              )}
            </>
          )}
          {!isDefaultDockOrder && (
            <>
              <div className="my-1 mx-2 h-[1px] bg-[var(--os-separator)]" />
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  resetDockOrder();
                  setContextMenu(null);
                }}
                className="w-full text-left px-2.5 py-1.5 rounded-[8px] hover:bg-[var(--accent-primary)] hover:text-white"
              >
                Reset Dock Order
              </button>
            </>
          )}
        </div>
      )}
    </>
  );
}
