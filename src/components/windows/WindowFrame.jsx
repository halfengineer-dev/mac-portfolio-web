import { useEffect, useLayoutEffect, useRef, useState } from "react";
import gsap from "gsap";
import { useDesktopStore } from "../../store/desktopStore";
import { prefersReducedMotion } from "../../animations/motionPrefs";
import { WindowControlsContext } from "./windowControlsContext";

const DEFAULT_WIDTH_PX = 740;
const DEFAULT_HEIGHT_PX = 480;

export default function WindowFrame({
  windowId,
  title,
  icon = null,
  initialPosition = { top: 68, left: 100 },
  widthClass = "w-[min(94vw,760px)]",
  heightClass = "max-h-[calc(100dvh-118px)]",
  hideTitleBar = false,
  children,
}) {
  const winState = useDesktopStore((s) => s.windows[windowId]);
  const focusedWindowId = useDesktopStore((s) => s.focusedWindowId);
  const dockMinimizeEffect = useDesktopStore((s) => s.dockMinimizeEffect);
  const focusWindow = useDesktopStore((s) => s.focusWindow);
  const closeWindow = useDesktopStore((s) => s.closeWindow);
  const minimizeWindow = useDesktopStore((s) => s.minimizeWindow);
  const toggleMaximizeWindow = useDesktopStore((s) => s.toggleMaximizeWindow);
  const widgetExpandTrigger = useDesktopStore(
    (s) => s.widgetExpandTriggers?.[windowId] || 0
  );
  const setDesktopWidgetHidden = useDesktopStore((s) => s.setDesktopWidgetHidden);
  const clearWidgetLaunchOrigin = useDesktopStore((s) => s.clearWidgetLaunchOrigin);

  const frameRef = useRef(null);
  const contentRef = useRef(null);
  const [pos, setPos] = useState(() => {
    if (typeof window === "undefined") return initialPosition;
    if (window.innerWidth < 640) {
      return { top: 38, left: 6 };
    }
    const safeLeft = Math.min(initialPosition.left, Math.max(12, window.innerWidth - 360));
    const safeTop = Math.max(40, Math.min(initialPosition.top, window.innerHeight - 240));
    return { top: safeTop, left: safeLeft };
  });

  // Custom resized dimensions (null until user resizes, preserving responsive widthClass)
  const [size, setSize] = useState(null);
  const sizeRef = useRef(null);
  useEffect(() => {
    sizeRef.current = size;
  }, [size]);
  const dragRef = useRef({ dragging: false, startX: 0, startY: 0, origX: 0, origY: 0 });
  const isVisible = Boolean(winState?.isOpen && !winState?.isMinimized);

  useLayoutEffect(() => {
    if (!isVisible || !frameRef.current) return undefined;

    const launchOrigin =
      useDesktopStore.getState().widgetLaunchOrigins?.[windowId] || null;

    if (prefersReducedMotion()) {
      if (launchOrigin) {
        setDesktopWidgetHidden(windowId, true);
        clearWidgetLaunchOrigin(windowId, launchOrigin.trigger);
      }
      return undefined;
    }

    const ctx = gsap.context(() => {
      if (launchOrigin) {
        setDesktopWidgetHidden(windowId, true);
        gsap.killTweensOf([frameRef.current, contentRef.current]);
        gsap.set(frameRef.current, {
          clearProps: sizeRef.current
            ? "right,bottom,borderRadius,opacity,transform"
            : "right,bottom,width,height,borderRadius,opacity,transform",
        });

        const targetRect = frameRef.current.getBoundingClientRect();
        const targetMax = Boolean(useDesktopStore.getState().windows[windowId]?.isMaximized);

        gsap.fromTo(
          frameRef.current,
          {
            left: launchOrigin.left,
            top: launchOrigin.top,
            right: "auto",
            bottom: "auto",
            width: launchOrigin.width,
            height: launchOrigin.height,
            borderRadius: launchOrigin.borderRadius ?? 22,
            opacity: 0.92,
          },
          {
            left: targetRect.left,
            top: targetRect.top,
            width: targetRect.width,
            height: targetRect.height,
            borderRadius: targetMax ? 0 : 20,
            opacity: 1,
            duration: 0.38,
            ease: "power3.out",
            onComplete: () => {
              if (frameRef.current) {
                gsap.set(frameRef.current, {
                  clearProps: sizeRef.current
                    ? "right,bottom,borderRadius,opacity,transform"
                    : "right,bottom,width,height,borderRadius,opacity,transform",
                });
              }
              clearWidgetLaunchOrigin(windowId, launchOrigin.trigger);
            },
          }
        );

        if (contentRef.current) {
          gsap.fromTo(
            contentRef.current,
            { opacity: 0 },
            {
              opacity: 1,
              duration: 0.22,
              delay: 0.06,
              ease: "power2.out",
              clearProps: "opacity",
            }
          );
        }
        return;
      }

      gsap.fromTo(
        frameRef.current,
        { opacity: 0, scale: 0.94, y: 14 },
        {
          opacity: 1,
          scale: 1,
          y: 0,
          duration: 0.24,
          ease: "power3.out",
          clearProps: "transform",
        }
      );
    });
    return () => ctx.revert();
  }, [
    isVisible,
    windowId,
    widgetExpandTrigger,
    setDesktopWidgetHidden,
    clearWidgetLaunchOrigin,
  ]);

  if (!winState?.isOpen || winState?.isMinimized) return null;

  const isFocused = focusedWindowId === windowId;
  const isMax = winState.isMaximized;

  const handleAnimatedMinimize = () => {
    if (!frameRef.current || prefersReducedMotion()) {
      minimizeWindow(windowId);
      return;
    }
    const isScale = dockMinimizeEffect === "scale";
    gsap.to(frameRef.current, {
      opacity: 0,
      scale: isScale ? 0.82 : 0.65,
      scaleX: isScale ? 0.82 : 0.45,
      y: isScale ? 32 : 90,
      duration: 0.2,
      ease: "power2.in",
      onComplete: () => minimizeWindow(windowId),
    });
  };

  const handleAnimatedClose = () => {
    if (!frameRef.current || prefersReducedMotion()) {
      closeWindow(windowId);
      return;
    }

    if (useDesktopStore.getState().expandedFromWidget?.[windowId]) {
      const widgetRect = document
        .querySelector(`[data-widget-id="${windowId}"]`)
        ?.getBoundingClientRect();
      if (widgetRect && widgetRect.width > 0 && widgetRect.height > 0) {
        const currentRect = frameRef.current.getBoundingClientRect();
        const targetRadius = windowId === "weather" ? 26 : windowId === "music" ? 22 : 20;
        gsap.killTweensOf([frameRef.current, contentRef.current]);
        frameRef.current.style.pointerEvents = "none";

        if (contentRef.current) {
          gsap.to(contentRef.current, {
            opacity: 0,
            duration: 0.12,
            ease: "power2.in",
          });
        }

        const tl = gsap.timeline({
          onComplete: () => closeWindow(windowId),
        });
        tl.fromTo(
          frameRef.current,
          {
            left: currentRect.left,
            top: currentRect.top,
            right: "auto",
            bottom: "auto",
            width: currentRect.width,
            height: currentRect.height,
            borderRadius: isMax ? 0 : 20,
            opacity: 1,
          },
          {
            left: widgetRect.left,
            top: widgetRect.top,
            width: widgetRect.width,
            height: widgetRect.height,
            borderRadius: targetRadius,
            duration: 0.3,
            ease: "power3.inOut",
          },
          0
        );
        tl.call(() => setDesktopWidgetHidden(windowId, false), [], 0.15);
        tl.to(
          frameRef.current,
          {
            opacity: 0,
            duration: 0.15,
            ease: "power2.out",
          },
          0.15
        );
        return;
      }
    }

    gsap.to(frameRef.current, {
      opacity: 0,
      scale: 0.94,
      duration: 0.16,
      ease: "power2.in",
      onComplete: () => closeWindow(windowId),
    });
  };

  const handleHeaderPointerDown = (e) => {
    if (e.target.closest("button") || isMax) return;
    if (frameRef.current) {
      gsap.killTweensOf(frameRef.current);
      gsap.set(frameRef.current, {
        clearProps: size
          ? "borderRadius,opacity,transform"
          : "width,height,borderRadius,opacity,transform",
      });
    }
    if (contentRef.current) {
      gsap.killTweensOf(contentRef.current);
      gsap.set(contentRef.current, { clearProps: "opacity" });
    }
    focusWindow(windowId);
    dragRef.current = {
      dragging: true,
      startX: e.clientX,
      startY: e.clientY,
      origX: pos.left,
      origY: pos.top,
    };

    const handleMove = (moveEvent) => {
      if (!dragRef.current.dragging) return;
      const dx = moveEvent.clientX - dragRef.current.startX;
      const dy = moveEvent.clientY - dragRef.current.startY;
      const maxX = Math.max(20, window.innerWidth - 180);
      const maxY = Math.max(44, window.innerHeight - 90);
      setPos({
        left: Math.max(-120, Math.min(maxX, dragRef.current.origX + dx)),
        top: Math.max(36, Math.min(maxY, dragRef.current.origY + dy)),
      });
    };

    const handleUp = () => {
      dragRef.current.dragging = false;
      window.removeEventListener("pointermove", handleMove);
      window.removeEventListener("pointerup", handleUp);
    };

    window.addEventListener("pointermove", handleMove);
    window.addEventListener("pointerup", handleUp);
  };

  const handleResizePointerDown = (e, axis) => {
    if (isMax) return;
    e.preventDefault();
    e.stopPropagation();
    focusWindow(windowId);

    const rect = frameRef.current?.getBoundingClientRect();
    const startW = rect?.width || DEFAULT_WIDTH_PX;
    const startH = rect?.height || DEFAULT_HEIGHT_PX;
    const startX = e.clientX;
    const startY = e.clientY;

    const onMove = (ev) => {
      const nextW =
        axis === "right" || axis === "corner"
          ? Math.max(340, Math.min(window.innerWidth - 20, startW + (ev.clientX - startX)))
          : startW;
      const nextH =
        axis === "bottom" || axis === "corner"
          ? Math.max(240, Math.min(window.innerHeight - 96, startH + (ev.clientY - startY)))
          : startH;
      setSize({ width: nextW, height: nextH });
    };

    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  const customStyle = isMax
    ? { top: 0, left: 0, right: 0, bottom: 0, zIndex: winState.zIndex }
    : {
        top: pos.top,
        left: pos.left,
        zIndex: winState.zIndex,
        ...(size ? { width: size.width, height: size.height } : {}),
      };

  return (
    <section
      ref={frameRef}
      role="dialog"
      aria-label={title}
      data-maximized={isMax ? "true" : "false"}
      onPointerDown={() => {
        if (!isFocused) focusWindow(windowId);
      }}
      style={customStyle}
      className={`group/win os-surface tahoe-window-shell fixed overflow-hidden flex flex-col ${
        isMax
          ? "w-screen h-dvh rounded-none border-0"
          : size
          ? "rounded-[20px]"
          : `rounded-[20px] ${widthClass} ${heightClass}`
      } ${isFocused ? (isMax ? "" : "ring-1 ring-white/35 dark:ring-white/25") : "opacity-96"}`}
    >
      {/* Tahoe Translucent Title Bar (optional for apps with custom integrated sidebar chrome) */}
      {!hideTitleBar && (
        <div
          onPointerDown={handleHeaderPointerDown}
          onDoubleClick={() => toggleMaximizeWindow(windowId)}
          className="tahoe-window-titlebar h-[42px] px-4 flex items-center justify-between select-none shrink-0 cursor-default"
        >
          <div className="flex items-center gap-2 z-10">
            <button
              type="button"
              aria-label={`Close ${title}`}
              onClick={handleAnimatedClose}
              className="w-3 h-3 rounded-full bg-[#ff5f57] hover:brightness-90 border border-black/12 shadow-inner flex items-center justify-center group"
            >
              <span className="text-[9px] font-bold text-black/65 opacity-0 group-hover:opacity-100 leading-none">
                ×
              </span>
            </button>
            <button
              type="button"
              aria-label={`Minimize ${title}`}
              onClick={handleAnimatedMinimize}
              className="w-3 h-3 rounded-full bg-[#febc2e] hover:brightness-90 border border-black/12 shadow-inner flex items-center justify-center group"
            >
              <span className="text-[9px] font-bold text-black/65 opacity-0 group-hover:opacity-100 leading-none">
                −
              </span>
            </button>
            <button
              type="button"
              aria-label={isMax ? `Exit Full Screen ${title}` : `Enter Full Screen ${title}`}
              title={isMax ? "Exit Full Screen" : "Enter Full Screen"}
              onClick={() => toggleMaximizeWindow(windowId)}
              className="w-3 h-3 rounded-full bg-[#28c840] hover:brightness-90 border border-black/12 shadow-inner flex items-center justify-center group"
            >
              <span className="text-[8px] font-bold text-black/65 opacity-0 group-hover:opacity-100 leading-none">
                +
              </span>
            </button>
          </div>

          <h2 className="absolute inset-x-0 flex items-center justify-center gap-1.5 text-center text-[13px] font-semibold tracking-[-0.01em] opacity-85 pointer-events-none truncate px-20">
            {icon}
            <span className="truncate">{title}</span>
          </h2>

          <div className="w-12" />
        </div>
      )}

      {/* Window Content */}
      <WindowControlsContext.Provider
        value={{
          onHeaderPointerDown: handleHeaderPointerDown,
          onClose: handleAnimatedClose,
          onMinimize: handleAnimatedMinimize,
          onToggleMaximize: () => toggleMaximizeWindow(windowId),
          isMaximized: isMax,
          isFocused,
        }}
      >
        <div ref={contentRef} className="flex-1 min-h-0 flex flex-col overflow-hidden">
          {children}
        </div>
      </WindowControlsContext.Provider>

      {/* Resize Handles (Right, Bottom, Corner inside rounded-[20px] bounds) */}
      {!isMax && (
        <>
          <div
            onPointerDown={(e) => handleResizePointerDown(e, "right")}
            aria-hidden="true"
            className="hidden sm:block absolute top-11 right-0 bottom-5 w-2 cursor-ew-resize z-20"
          />
          <div
            onPointerDown={(e) => handleResizePointerDown(e, "bottom")}
            aria-hidden="true"
            className="hidden sm:block absolute left-5 right-5 bottom-0 h-2 cursor-ns-resize z-20"
          />
          <div
            onPointerDown={(e) => handleResizePointerDown(e, "corner")}
            aria-hidden="true"
            className="hidden sm:block absolute right-1 bottom-1 w-5 h-5 cursor-nwse-resize z-30"
          />
        </>
      )}
    </section>
  );
}
