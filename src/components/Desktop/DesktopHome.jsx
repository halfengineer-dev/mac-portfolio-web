import { useCallback, useEffect, useRef, useState } from "react";
import { Check, HardDrive, X } from "lucide-react";
import { useOutsideClick } from "../../hooks/useOutsideClick";
import { useDesktopStore } from "../../store/desktopStore";
import {
  DesktopAnalogClockWidget,
  DesktopMusicWidget,
  DesktopTerminalWidget,
  DesktopWeatherWidget,
} from "./DesktopWidgets";

import { useCmsStore } from "#store/cmsStore";

const DESKTOP_ITEMS = [
  { id: "mac-hd", label: "Macintosh HD", type: "drive", action: "finder-home" },
  { id: "about-me", label: "About Me", icon: "/images/folder.png", action: "about" },
  { id: "projects", label: "Projects", icon: "/images/folder.png", action: "projects" },
  { id: "resume", label: "Resume", icon: "/images/pdf.png", action: "resume" },
  { id: "contact", label: "Contact", icon: "/images/contact.png", action: "contact" },
];

const WIDGET_LABELS = [
  { id: "clock", label: "Clock Widget" },
  { id: "weather", label: "Weather Widget" },
  { id: "terminal", label: "Terminal Widget" },
  { id: "music", label: "Music Widget" },
];

const WIDGET_OFFSETS_KEY = "sd_os_widget_offsets_v2";
const ICON_OFFSETS_KEY = "sd_os_icon_offsets_v2";

function loadOffsets(key) {
  if (typeof window === "undefined" || !window.localStorage) return {};
  try {
    const raw = window.localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function saveOffsets(key, val) {
  if (typeof window === "undefined" || !window.localStorage) return;
  try {
    window.localStorage.setItem(key, JSON.stringify(val));
  } catch {
    // ignore storage errors
  }
}

function MacintoshDriveIcon() {
  return (
    <div className="w-12 h-11 rounded-[10px] bg-gradient-to-b from-slate-100 via-slate-200 to-slate-400 border border-white/70 shadow-[0_8px_16px_rgba(0,0,0,0.45)] flex flex-col items-center justify-between p-1.5">
      <div className="w-full flex items-center justify-between px-0.5">
        <span className="w-1 h-1 rounded-full bg-slate-500/70" />
        <span className="w-1 h-1 rounded-full bg-slate-500/70" />
      </div>
      <HardDrive className="w-4 h-4 text-slate-600/80" />
      <div className="w-full h-1.5 rounded-full bg-slate-500/35 flex items-center px-1">
        <span className="w-1 h-1 rounded-full bg-emerald-400" />
      </div>
    </div>
  );
}

export default function DesktopHome() {
  const openWindow = useDesktopStore((s) => s.openWindow);
  const desktopWidgets = useDesktopStore((s) => s.desktopWidgets);
  const desktopIcons = useDesktopStore((s) => s.desktopIcons);
  const desktopHeroVisible = useDesktopStore((s) => s.desktopHeroVisible);
  const desktopIconSize = useDesktopStore((s) => s.desktopIconSize);
  const doubleClickWallpaper = useDesktopStore((s) => s.doubleClickWallpaper);
  const openSpotlight = useDesktopStore((s) => s.openSpotlight);
  const windows = useDesktopStore((s) => s.windows);
  const minimizeWindow = useDesktopStore((s) => s.minimizeWindow);
  const setDesktopWidgetVisible = useDesktopStore((s) => s.setDesktopWidgetVisible);
  const removeDesktopWidget = useDesktopStore((s) => s.removeDesktopWidget);
  const setDesktopIconVisible = useDesktopStore((s) => s.setDesktopIconVisible);
  const removeDesktopIcon = useDesktopStore((s) => s.removeDesktopIcon);
  const setDesktopHeroVisible = useDesktopStore((s) => s.setDesktopHeroVisible);
  const clearAllDesktopWidgets = useDesktopStore((s) => s.clearAllDesktopWidgets);
  const clearAllDesktopIcons = useDesktopStore((s) => s.clearAllDesktopIcons);
  const clearWholeDesktop = useDesktopStore((s) => s.clearWholeDesktop);
  const restoreDefaultDesktop = useDesktopStore((s) => s.restoreDefaultDesktop);

  const [selectedId, setSelectedId] = useState(null);
  const [offsets, setOffsets] = useState(() => loadOffsets(ICON_OFFSETS_KEY));
  const [widgetOffsets, setWidgetOffsets] = useState(() => loadOffsets(WIDGET_OFFSETS_KEY));
  const [activeWidgetZ, setActiveWidgetZ] = useState({
    clock: 11,
    weather: 12,
    terminal: 13,
    music: 14,
  });
  const [contextMenu, setContextMenu] = useState(null);
  const dragStateRef = useRef(null);
  const widgetDraggedRef = useRef({});
  const zCounterRef = useRef(20);
  const menuRef = useRef(null);

  useOutsideClick(menuRef, () => setContextMenu(null), Boolean(contextMenu));

  useEffect(() => {
    if (!contextMenu) return undefined;
    const onEsc = (e) => {
      if (e.key === "Escape") setContextMenu(null);
    };
    window.addEventListener("keydown", onEsc);
    return () => window.removeEventListener("keydown", onEsc);
  }, [contextMenu]);

  useEffect(() => {
    saveOffsets(ICON_OFFSETS_KEY, offsets);
  }, [offsets]);

  useEffect(() => {
    saveOffsets(WIDGET_OFFSETS_KEY, widgetOffsets);
  }, [widgetOffsets]);

  const cmsData = useCmsStore((s) => s.data);
  const cmsIcons = cmsData?.desktopConfig?.desktopIcons;
  const heroCfg = cmsData?.profile?.hero;
  const desktopWelcome = cmsData?.desktopConfig?.welcome;
  const baseItemMap = new Map(DESKTOP_ITEMS.map((item) => [item.id, item]));
  const effectiveDesktopItems =
    Array.isArray(cmsIcons) && cmsIcons.length > 0
      ? [...cmsIcons]
          .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
          .filter((cfg) => cfg.visible !== false && baseItemMap.has(cfg.id))
          .map((cfg) => {
            const base = baseItemMap.get(cfg.id);
            return {
              ...base,
              label: cfg.label || base.label,
              icon: cfg.icon || base.icon,
            };
          })
      : DESKTOP_ITEMS;
  const visibleItems = effectiveDesktopItems.filter((item) => desktopIcons[item.id] !== false);

  const triggerItemAction = (action) => {
    if (action === "finder-home") {
      openWindow("finder", null, {
        finderLocation: "work",
        finderFolderId: null,
        recentLabel: "Macintosh HD",
      });
    } else if (action === "about") {
      openWindow("finder", null, {
        finderLocation: "about",
        finderFolderId: null,
        recentLabel: "About Me",
      });
    } else if (action === "projects") {
      openWindow("finder", null, {
        finderLocation: "work",
        finderFolderId: null,
        recentLabel: "Projects",
      });
    } else if (action === "resume") {
      openWindow("resume");
    } else if (action === "contact") {
      openWindow("contact");
    }
  };

  const handleIconPointerDown = (e, item) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    setContextMenu(null);
    setSelectedId(item.id);

    const startX = e.clientX;
    const startY = e.clientY;
    const base = offsets[item.id] || { x: 0, y: 0 };
    let moved = false;

    dragStateRef.current = { id: item.id };

    const onMove = (ev) => {
      const dx = ev.clientX - startX;
      const dy = ev.clientY - startY;
      if (Math.abs(dx) > 6 || Math.abs(dy) > 6) moved = true;
      if (!moved) return;

      setOffsets((prev) => ({
        ...prev,
        [item.id]: {
          x: Math.max(-window.innerWidth + 140, Math.min(24, base.x + dx)),
          y: Math.max(-24, Math.min(window.innerHeight - 220, base.y + dy)),
        },
      }));
    };

    const cleanup = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onCancel);
      dragStateRef.current = null;
    };

    const onUp = () => {
      cleanup();
      if (!moved) {
        triggerItemAction(item.action);
      }
    };

    const onCancel = () => {
      cleanup();
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onCancel);
  };

  const startWidgetDrag = useCallback(
    (widgetId, e) => {
      if (e.button !== 0) return;
      setContextMenu(null);
      zCounterRef.current += 1;
      const nextZ = zCounterRef.current;
      setActiveWidgetZ((prev) => ({ ...prev, [widgetId]: nextZ }));

      widgetDraggedRef.current[widgetId] = false;

      const startX = e.clientX;
      const startY = e.clientY;
      const base = widgetOffsets[widgetId] || { x: 0, y: 0 };
      const el = e.currentTarget.closest("[data-widget-wrapper]");
      const rect = el?.getBoundingClientRect();

      const onMove = (ev) => {
        const dx = ev.clientX - startX;
        const dy = ev.clientY - startY;
        if (Math.abs(dx) > 5 || Math.abs(dy) > 5) {
          widgetDraggedRef.current[widgetId] = true;
        }
        if (!widgetDraggedRef.current[widgetId]) return;

        // Clamp within desktop safe boundaries (below menubar 34px, above dock ~84px)
        const minDx = rect ? -(rect.left - base.x) + 8 : -window.innerWidth + 120;
        const maxDx = rect
          ? window.innerWidth - (rect.right - base.x) - 8
          : window.innerWidth - 120;
        const minDy = rect ? 36 - (rect.top - base.y) : -window.innerHeight + 120;
        const maxDy = rect
          ? window.innerHeight - 86 - (rect.bottom - base.y)
          : window.innerHeight - 120;

        setWidgetOffsets((prev) => ({
          ...prev,
          [widgetId]: {
            x: Math.max(minDx, Math.min(maxDx, base.x + dx)),
            y: Math.max(minDy, Math.min(maxDy, base.y + dy)),
          },
        }));
      };

      const onUp = () => {
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onUp);
        setTimeout(() => {
          widgetDraggedRef.current[widgetId] = false;
        }, 0);
      };

      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onUp);
    },
    [widgetOffsets]
  );

  const isWidgetRecentlyDragged = (widgetId) => Boolean(widgetDraggedRef.current[widgetId]);

  const openContextMenu = (e, target) => {
    e.preventDefault();
    e.stopPropagation();
    const x = Math.max(12, Math.min(window.innerWidth - 240, e.clientX));
    const y = Math.max(40, Math.min(window.innerHeight - 380, e.clientY));
    setContextMenu({ x, y, ...target });
  };

  const hasAnyWidget = Object.values(desktopWidgets).some(Boolean);
  const hasAnyIcon = visibleItems.length > 0;
  const isDesktopEmpty = !hasAnyWidget && !hasAnyIcon && !desktopHeroVisible;

  const iconSizePx =
    desktopIconSize === "small" ? 40 : desktopIconSize === "large" ? 58 : 48;
  const iconBoxWidth =
    desktopIconSize === "small" ? "w-[76px]" : desktopIconSize === "large" ? "w-[98px]" : "w-[86px]";

  const handleWallpaperDoubleClick = () => {
    if (doubleClickWallpaper === "spotlight") {
      openSpotlight();
    } else if (doubleClickWallpaper === "reveal-desktop") {
      Object.entries(windows).forEach(([id, win]) => {
        if (win?.isOpen && !win?.isMinimized) {
          minimizeWindow(id);
        }
      });
    }
  };

  return (
    <div
      onPointerDown={() => {
        setSelectedId(null);
        setContextMenu(null);
      }}
      onDoubleClick={handleWallpaperDoubleClick}
      onContextMenu={(e) => openContextMenu(e, { kind: "desktop" })}
      className="relative z-10 w-full h-full select-none overflow-hidden"
    >
      {/* Centered Editorial Hero Typography */}
      {desktopHeroVisible && (heroCfg?.visible ?? desktopWelcome?.visible ?? true) && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center px-4 pb-10">
          <div
            data-desktop-hero
            className={`max-w-3xl ${
              heroCfg?.alignment === "left"
                ? "text-left"
                : heroCfg?.alignment === "right"
                  ? "text-right"
                  : "text-center"
            }`}
          >
            {(heroCfg?.welcomeMessage || desktopWelcome?.introText) && (
              <p className="mb-1.5 text-[11px] sm:text-[12px] tracking-[0.22em] uppercase text-white/75 drop-shadow-[0_2px_8px_rgba(0,0,0,0.45)]">
                {heroCfg?.welcomeMessage || desktopWelcome?.introText}
              </p>
            )}
            <h1 className="hero-title text-[28px] sm:text-[42px] md:text-[48px] text-white drop-shadow-[0_4px_22px_rgba(0,0,0,0.42)] leading-tight">
              {heroCfg?.mainNameText || desktopWelcome?.name || cmsData?.profile?.fullName?.toUpperCase() || "SOURAV DUBEY"}
            </h1>
            <p className="hero-subtitle mt-2.5 text-[10.5px] sm:text-[13px] text-white/90 drop-shadow-[0_2px_10px_rgba(0,0,0,0.5)]">
              {heroCfg?.subtitle || desktopWelcome?.subtitle || "FULL STACK · MOBILE · BLOCKCHAIN"}
            </p>
            {heroCfg?.supportingDescription && (
              <p className="mt-2 text-[11px] sm:text-[12.5px] text-white/80 max-w-xl mx-auto drop-shadow-[0_2px_8px_rgba(0,0,0,0.45)]">
                {heroCfg.supportingDescription}
              </p>
            )}
            <div
              aria-hidden="true"
              className="mx-auto mt-4 w-16 sm:w-20 h-[1.5px] rounded-full bg-white/55 shadow-[0_0_12px_rgba(255,255,255,0.45)]"
            />
          </div>
        </div>
      )}

      {/* Draggable Top-Left Clock Widget */}
      {desktopWidgets.clock !== false && (
        <div
          data-widget-wrapper
          style={{
            transform: `translate3d(${widgetOffsets.clock?.x || 0}px, ${widgetOffsets.clock?.y || 0}px, 0)`,
            zIndex: activeWidgetZ.clock,
          }}
          className="block absolute top-[44px] sm:top-[46px] left-3 sm:left-5 lg:left-7"
        >
          <DesktopAnalogClockWidget
            wasRecentlyDragged={() => isWidgetRecentlyDragged("clock")}
            onDragStart={(e) => startWidgetDrag("clock", e)}
            onContextMenu={(e) =>
              openContextMenu(e, { kind: "widget", widgetId: "clock", label: "Clock Widget" })
            }
          />
        </div>
      )}

      {/* Draggable Top-Left Weather Widget */}
      {desktopWidgets.weather !== false && (
        <div
          data-widget-wrapper
          style={{
            transform: `translate3d(${widgetOffsets.weather?.x || 0}px, ${widgetOffsets.weather?.y || 0}px, 0)`,
            zIndex: activeWidgetZ.weather,
          }}
          className="hidden lg:block absolute top-[46px] left-[192px]"
        >
          <DesktopWeatherWidget
            wasRecentlyDragged={() => isWidgetRecentlyDragged("weather")}
            onDragStart={(e) => startWidgetDrag("weather", e)}
            onContextMenu={(e) =>
              openContextMenu(e, { kind: "widget", widgetId: "weather", label: "Weather Widget" })
            }
          />
        </div>
      )}

      {/* Draggable Bottom-Left Interactive Terminal Widget (exact original resting spot) */}
      {desktopWidgets.terminal !== false && (
        <div
          data-widget-wrapper
          style={{
            transform: `translate3d(${widgetOffsets.terminal?.x || 0}px, ${widgetOffsets.terminal?.y || 0}px, 0)`,
            zIndex: activeWidgetZ.terminal,
          }}
          className="hidden sm:block absolute bottom-[92px] left-4 sm:left-7"
        >
          <DesktopTerminalWidget
            onDragStart={(e) => startWidgetDrag("terminal", e)}
            onContextMenu={(e) =>
              openContextMenu(e, {
                kind: "widget",
                widgetId: "terminal",
                label: "Terminal Widget",
              })
            }
          />
        </div>
      )}

      {/* Draggable Bottom-Right Music Widget */}
      {desktopWidgets.music !== false && (
        <div
          data-widget-wrapper
          style={{
            transform: `translate3d(${widgetOffsets.music?.x || 0}px, ${widgetOffsets.music?.y || 0}px, 0)`,
            zIndex: activeWidgetZ.music,
          }}
          className="hidden md:block absolute bottom-[92px] right-4 sm:right-7"
        >
          <DesktopMusicWidget
            onDragStart={(e) => startWidgetDrag("music", e)}
            onContextMenu={(e) =>
              openContextMenu(e, { kind: "widget", widgetId: "music", label: "Music Widget" })
            }
          />
        </div>
      )}

      {/* Right-Edge Draggable Desktop Icons */}
      {visibleItems.length > 0 && (
        <div className="absolute top-[46px] right-4 sm:right-7 grid grid-cols-2 sm:grid-cols-1 gap-2 z-[15]">
          {visibleItems.map((item) => {
            const isSelected = selectedId === item.id;
            const offset = offsets[item.id] || { x: 0, y: 0 };

            return (
              <div
                key={item.id}
                style={{
                  transform: `translate3d(${offset.x}px, ${offset.y}px, 0)`,
                }}
                className="relative group"
              >
                <button
                  type="button"
                  aria-label={`Remove ${item.label} from desktop`}
                  title={`Remove ${item.label} from desktop`}
                  onClick={(e) => {
                    e.stopPropagation();
                    removeDesktopIcon(item.id);
                  }}
                  className="opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity absolute -top-1 -right-1 z-20 w-5 h-5 rounded-full bg-black/75 hover:bg-[#ff5f57] text-white border border-white/30 shadow flex items-center justify-center"
                >
                  <X className="w-3 h-3" />
                </button>

                <button
                  data-desktop-icon
                  type="button"
                  onPointerDown={(e) => handleIconPointerDown(e, item)}
                  onDoubleClick={(e) => e.stopPropagation()}
                  onContextMenu={(e) => openContextMenu(e, { kind: "icon", item })}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      triggerItemAction(item.action);
                    } else if (e.key === "Delete" || e.key === "Backspace") {
                      e.preventDefault();
                      removeDesktopIcon(item.id);
                    }
                  }}
                  aria-selected={isSelected}
                  title="Click to open · Drag to arrange · Right-click for options"
                  className={`${iconBoxWidth} flex flex-col items-center gap-1.5 p-1.5 rounded-[14px] transition-colors focus-visible:outline-2 focus-visible:outline-[#0a84ff] ${isSelected
                    ? "bg-white/24 backdrop-blur-md ring-1 ring-white/45 shadow-lg"
                    : "hover:bg-white/12"
                    }`}
                >
                  {item.type === "drive" ? (
                    <div
                      style={{
                        transform:
                          desktopIconSize === "small"
                            ? "scale(0.84)"
                            : desktopIconSize === "large"
                              ? "scale(1.16)"
                              : undefined,
                      }}
                      className="group-hover:scale-105 transition-transform"
                    >
                      <MacintoshDriveIcon />
                    </div>
                  ) : (
                    <img
                      src={item.icon}
                      alt=""
                      draggable={false}
                      style={{ width: iconSizePx, height: iconSizePx }}
                      className="object-contain drop-shadow-[0_8px_14px_rgba(0,0,0,0.42)] group-hover:scale-105 transition-transform"
                    />
                  )}
                  <span
                    className={`text-[11.5px] font-medium text-white px-2 py-0.5 rounded-[6px] leading-tight text-center drop-shadow-[0_1px_3px_rgba(0,0,0,0.85)] ${isSelected
                      ? "bg-[var(--accent-primary)]"
                      : "group-hover:bg-black/25"
                      }`}
                  >
                    {item.label}
                  </span>
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Desktop / Widget / Folder Right-Click Context Menu */}
      {contextMenu && (
        <div
          ref={menuRef}
          role="menu"
          aria-label="Desktop options"
          onPointerDown={(e) => e.stopPropagation()}
          style={{ left: contextMenu.x, top: contextMenu.y }}
          className="tahoe-glass-elevated fixed z-[9200] w-56 rounded-[14px] p-1.5 text-[12.5px] select-none"
        >
          {contextMenu.kind === "icon" && (
            <>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  triggerItemAction(contextMenu.item.action);
                  setContextMenu(null);
                }}
                className="w-full text-left px-2.5 py-1.5 rounded-[8px] hover:bg-[var(--accent-primary)] hover:text-white font-medium"
              >
                Open {contextMenu.item.label}
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  removeDesktopIcon(contextMenu.item.id);
                  setContextMenu(null);
                }}
                className="w-full text-left px-2.5 py-1.5 rounded-[8px] hover:bg-[#ff3b30] hover:text-white"
              >
                Remove from Desktop
              </button>
              <div className="my-1 mx-2 h-[1px] bg-[var(--os-separator)]" />
            </>
          )}

          {contextMenu.kind === "widget" && (
            <>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  removeDesktopWidget(contextMenu.widgetId);
                  setContextMenu(null);
                }}
                className="w-full text-left px-2.5 py-1.5 rounded-[8px] hover:bg-[#ff3b30] hover:text-white"
              >
                Remove {contextMenu.label}
              </button>
              <div className="my-1 mx-2 h-[1px] bg-[var(--os-separator)]" />
            </>
          )}

          <div className="px-2.5 py-1 text-[10.5px] font-semibold uppercase tracking-wider opacity-55">
            Desktop Widgets
          </div>
          {WIDGET_LABELS.map((w) => {
            const visible = desktopWidgets[w.id] !== false;
            return (
              <button
                key={w.id}
                type="button"
                role="menuitemcheckbox"
                aria-checked={visible}
                onClick={() => setDesktopWidgetVisible(w.id, !visible)}
                className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-[8px] hover:bg-[var(--accent-primary)] hover:text-white"
              >
                <span>{w.label}</span>
                {visible && <Check className="w-3.5 h-3.5" />}
              </button>
            );
          })}

          <div className="my-1 mx-2 h-[1px] bg-[var(--os-separator)]" />

          <button
            type="button"
            role="menuitemcheckbox"
            aria-checked={desktopHeroVisible}
            onClick={() => setDesktopHeroVisible(!desktopHeroVisible)}
            className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-[8px] hover:bg-[var(--accent-primary)] hover:text-white"
          >
            <span>Show Desktop Title</span>
            {desktopHeroVisible && <Check className="w-3.5 h-3.5" />}
          </button>

          {hasAnyWidget && (
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                clearAllDesktopWidgets();
                setContextMenu(null);
              }}
              className="w-full text-left px-2.5 py-1.5 rounded-[8px] hover:bg-[var(--accent-primary)] hover:text-white"
            >
              Remove All Widgets
            </button>
          )}

          {hasAnyIcon ? (
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                clearAllDesktopIcons();
                setContextMenu(null);
              }}
              className="w-full text-left px-2.5 py-1.5 rounded-[8px] hover:bg-[var(--accent-primary)] hover:text-white"
            >
              Hide All Folders & Icons
            </button>
          ) : (
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                DESKTOP_ITEMS.forEach((item) => setDesktopIconVisible(item.id, true));
                setContextMenu(null);
              }}
              className="w-full text-left px-2.5 py-1.5 rounded-[8px] hover:bg-[var(--accent-primary)] hover:text-white"
            >
              Show Folders & Icons
            </button>
          )}

          <div className="my-1 mx-2 h-[1px] bg-[var(--os-separator)]" />

          {!isDesktopEmpty && (
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                clearWholeDesktop({ includeHero: true });
                setContextMenu(null);
              }}
              className="w-full text-left px-2.5 py-1.5 rounded-[8px] hover:bg-[#ff3b30] hover:text-white font-medium"
            >
              Clear Whole Desktop
            </button>
          )}

          <button
            type="button"
            role="menuitem"
            onClick={() => {
              restoreDefaultDesktop();
              setOffsets({});
              setWidgetOffsets({});
              setContextMenu(null);
            }}
            className="w-full text-left px-2.5 py-1.5 rounded-[8px] hover:bg-[var(--accent-primary)] hover:text-white"
          >
            Restore Default Desktop
          </button>
        </div>
      )}
    </div>
  );
}
