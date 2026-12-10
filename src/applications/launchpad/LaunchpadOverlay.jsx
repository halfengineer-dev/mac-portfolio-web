import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { ChevronLeft, ChevronRight, RotateCcw, Search, Sparkles, X } from "lucide-react";
import { launchRegisteredApp } from "../../constants/appRegistry";
import { useDynamicWallpaper } from "../../hooks/useDynamicWallpaper";
import { useCmsStore } from "../../store/cmsStore";
import { useDesktopStore } from "../../store/desktopStore";
import { useSafariStore } from "../safari/store/safariStore";
import { prefersReducedMotion } from "../../animations/motionPrefs";
import AppIconBadge from "../../components/ui/AppIconBadge";
import LaunchpadFolderModal from "./LaunchpadFolderModal";
import LaunchpadTile from "./LaunchpadTile";
import { createLaunchpadTimeline } from "./launchpadAnimations";
import {
  addAppToExistingFolder,
  buildEffectiveLaunchpadPages,
  computeResponsiveGridMetrics,
  createFolderFromTwoApps,
  moveTokenToPage,
  removeAppFromLaunchpadFolder,
  renameFolderInLayout,
  reorderLaunchpadToken,
  resolveLaunchpadAppsMap,
  searchLaunchpadApps,
} from "./launchpadConfig";

export default function LaunchpadOverlay() {
  const isOpen = useDesktopStore((s) => s.isLaunchpadOpen);
  const closeLaunchpad = useDesktopStore((s) => s.closeLaunchpad);
  const dockPosition = useDesktopStore((s) => s.dockPosition);
  const reduceMotion = useDesktopStore((s) => s.reduceMotion);
  const wallpaperFit = useDesktopStore((s) => s.wallpaperFit);
  const wallpaperBgColor = useDesktopStore((s) => s.wallpaperBgColor);
  const resolvedTheme = useDesktopStore((s) => s.resolvedTheme);
  const wallpaperBrightness = useDesktopStore((s) => s.wallpaperBrightness);
  const visitorLayout = useDesktopStore((s) => s.launchpadVisitorLayout);
  const setVisitorLayout = useDesktopStore((s) => s.setLaunchpadVisitorLayout);
  const resetVisitorLayout = useDesktopStore((s) => s.resetLaunchpadVisitorLayout);

  const cmsData = useCmsStore((s) => s.data);
  const { activeWallpaper, src: wallpaperSrc } = useDynamicWallpaper();

  const [shouldRender, setShouldRender] = useState(isOpen);
  const [prevOpen, setPrevOpen] = useState(isOpen);
  const [query, setQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(0);
  const [openFolderId, setOpenFolderId] = useState(null);
  const [selectedSearchIdx, setSelectedSearchIdx] = useState(0);
  const [viewport, setViewport] = useState(() => ({
    width: typeof window !== "undefined" ? window.innerWidth : 1440,
    height: typeof window !== "undefined" ? window.innerHeight : 900,
  }));

  // Drag-and-drop state
  const [dragState, setDragState] = useState(null); // { item, x, y, targetToken, dropMode }
  const dragInfoRef = useRef(null);
  const suppressNextClickRef = useRef(false);
  const tileRefsMap = useRef(new Map());
  const edgeFlipTimerRef = useRef(null);

  // Touch / swipe tracking
  const swipeStartRef = useRef(null);
  const wheelLockRef = useRef(0);

  // Refs for GSAP entrance/exit + focus restoration
  const rootRef = useRef(null);
  const backdropRef = useRef(null);
  const contentRef = useRef(null);
  const searchBarRef = useRef(null);
  const searchInputRef = useRef(null);
  const tlRef = useRef(null);
  const previousFocusRef = useRef(null);

  if (isOpen !== prevOpen) {
    setPrevOpen(isOpen);
    if (isOpen) {
      setShouldRender(true);
      setQuery("");
      setCurrentPage(0);
      setOpenFolderId(null);
      setSelectedSearchIdx(0);
    }
  }

  // Track viewport size for responsive grid columns & icon sizing
  useEffect(() => {
    const onResize = () => {
      setViewport({ width: window.innerWidth, height: window.innerHeight });
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  // Focus management: remember previous focus, restore on close
  useEffect(() => {
    if (isOpen) {
      previousFocusRef.current = document.activeElement;
    } else if (previousFocusRef.current && typeof previousFocusRef.current.focus === "function") {
      try {
        previousFocusRef.current.focus({ preventScroll: true });
      } catch {
        // Ignore if previous node unmounted
      }
      previousFocusRef.current = null;
    }
  }, [isOpen]);

  // GSAP open/close choreography
  useEffect(() => {
    if (!shouldRender) {
      tlRef.current = null;
      return undefined;
    }

    const ctx = gsap.context(() => {
      const items = contentRef.current?.querySelectorAll("[data-launchpad-tile]") || [];
      if (!tlRef.current) {
        tlRef.current = createLaunchpadTimeline({
          backdrop: backdropRef.current,
          content: contentRef.current,
          searchBar: searchBarRef.current,
          items,
        });
      }

      if (isOpen) {
        tlRef.current.eventCallback("onReverseComplete", null);
        tlRef.current.play(0);
      } else {
        tlRef.current.eventCallback("onReverseComplete", () => {
          tlRef.current = null;
          setShouldRender(false);
          setQuery("");
          setOpenFolderId(null);
        });
        tlRef.current.reverse();
      }
    }, rootRef);

    return () => {
      if (!isOpen) ctx.revert();
    };
  }, [isOpen, shouldRender]);

  // Resolve apps, CMS configuration, responsive grid capacity, and paginated pages
  const { normalizedConfig, appsById } = useMemo(
    () =>
      resolveLaunchpadAppsMap({
        launchpadConfig: cmsData?.launchpad,
        dockCmsList: cmsData?.dock,
      }),
    [cmsData?.launchpad, cmsData?.dock]
  );

  const isMobile = viewport.width < 640;

  const gridMetrics = useMemo(
    () =>
      computeResponsiveGridMetrics({
        viewportWidth: viewport.width,
        viewportHeight: viewport.height,
        desktopColumns: normalizedConfig.desktopColumns,
        iconSize: normalizedConfig.iconSize,
      }),
    [viewport.width, viewport.height, normalizedConfig.desktopColumns, normalizedConfig.iconSize]
  );

  const effectiveLayout = useMemo(
    () =>
      buildEffectiveLaunchpadPages({
        normalizedConfig,
        appsById,
        visitorLayout,
        perPage: gridMetrics.perPage,
        isMobile,
      }),
    [normalizedConfig, appsById, visitorLayout, gridMetrics.perPage, isMobile]
  );

  const pages = effectiveLayout.pages;
  const totalPages = Math.max(1, pages.length);
  const safePage = Math.max(0, Math.min(currentPage, totalPages - 1));

  const activeFolder = useMemo(() => {
    if (!openFolderId) return null;
    const f = effectiveLayout.folders.find((item) => item.id === openFolderId);
    if (!f) return null;
    const apps = f.appIds
      .map((id) => appsById[id])
      .filter((a) => a && a.visibleInLaunchpad && (!isMobile || a.mobileCompatible !== false));
    if (apps.length === 0) return null;
    return { ...f, apps };
  }, [openFolderId, effectiveLayout.folders, appsById, isMobile]);

  const isSearching = query.trim().length > 0;

  const searchResults = useMemo(() => {
    if (!isSearching) return [];
    return searchLaunchpadApps(query, appsById, { isMobile });
  }, [isSearching, query, appsById, isMobile]);

  const safeSearchIdx =
    searchResults.length > 0
      ? Math.max(0, Math.min(selectedSearchIdx, searchResults.length - 1))
      : 0;

  const handleLaunchApp = useCallback((appId) => {
    if (!appId) return;
    setOpenFolderId(null);
    const store = useDesktopStore.getState();
    const safariStore = useSafariStore.getState();
    launchRegisteredApp(appId, store, { safariStore });
  }, []);

  const goToPage = useCallback(
    (nextIdx) => {
      const clamped = Math.max(0, Math.min(totalPages - 1, nextIdx));
      setCurrentPage(clamped);
    },
    [totalPages]
  );

  // Keyboard shortcuts while Launchpad is open
  useEffect(() => {
    if (!isOpen) return undefined;

    const onKeyDown = (e) => {
      const target = e.target;
      const inInput =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable);
      const inSearchInput = target === searchInputRef.current;

      // Escape: close folder modal first, else close Launchpad
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        if (openFolderId) {
          setOpenFolderId(null);
        } else {
          closeLaunchpad();
        }
        return;
      }

      // Cmd/Ctrl + F focuses Launchpad search
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "f" && !e.shiftKey && !e.altKey) {
        e.preventDefault();
        e.stopPropagation();
        searchInputRef.current?.focus();
        searchInputRef.current?.select();
        return;
      }

      // When editing a folder name input, let native editing keys work
      if (inInput && !inSearchInput) return;

      if (isSearching) {
        if (e.key === "ArrowRight" || e.key === "ArrowDown") {
          if (searchResults.length > 0) {
            e.preventDefault();
            setSelectedSearchIdx((i) => (i + 1) % searchResults.length);
          }
          return;
        }
        if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
          if (searchResults.length > 0) {
            e.preventDefault();
            setSelectedSearchIdx((i) => (i - 1 + searchResults.length) % searchResults.length);
          }
          return;
        }
        if (e.key === "Enter" && searchResults[safeSearchIdx]) {
          e.preventDefault();
          handleLaunchApp(searchResults[safeSearchIdx].id);
          return;
        }
        if (e.key === "Backspace" && !inSearchInput) {
          e.preventDefault();
          setQuery((prev) => prev.slice(0, -1));
          searchInputRef.current?.focus();
          return;
        }
      } else if (!openFolderId) {
        if (e.key === "ArrowLeft" && !inInput) {
          e.preventDefault();
          goToPage(safePage - 1);
          return;
        }
        if (e.key === "ArrowRight" && !inInput) {
          e.preventDefault();
          goToPage(safePage + 1);
          return;
        }
      }

      // Type-to-search from anywhere inside Launchpad
      if (
        !inInput &&
        !openFolderId &&
        !e.metaKey &&
        !e.ctrlKey &&
        !e.altKey &&
        e.key.length === 1 &&
        /\S/.test(e.key)
      ) {
        e.preventDefault();
        setQuery((prev) => prev + e.key);
        setSelectedSearchIdx(0);
        searchInputRef.current?.focus();
      }
    };

    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [
    isOpen,
    openFolderId,
    isSearching,
    searchResults,
    safeSearchIdx,
    safePage,
    goToPage,
    handleLaunchApp,
    closeLaunchpad,
  ]);

  // Drag-and-drop hit testing & commit
  const findDropTarget = useCallback((clientX, clientY, draggingToken) => {
    for (const [token, el] of tileRefsMap.current.entries()) {
      if (!el || token === draggingToken) continue;
      const rect = el.getBoundingClientRect();
      if (
        clientX >= rect.left &&
        clientX <= rect.right &&
        clientY >= rect.top &&
        clientY <= rect.bottom
      ) {
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        const dist = Math.hypot(clientX - cx, clientY - cy);
        const isCenterHit = dist < Math.min(rect.width, rect.height) * 0.28;
        const canCreateFolder =
          !draggingToken.startsWith("folder:") &&
          (token.startsWith("folder:") || isCenterHit);
        return {
          token,
          mode: canCreateFolder ? "folder" : "reorder",
        };
      }
    }
    return null;
  }, []);

  const handleTilePointerDown = (e, item) => {
    if (e.button !== undefined && e.button !== 0) return;
    if (isSearching || openFolderId || isMobile) return;
    if (e.pointerType === "touch") return;

    const startX = e.clientX;
    const startY = e.clientY;
    let active = false;

    const clearEdgeTimer = () => {
      if (edgeFlipTimerRef.current) {
        clearTimeout(edgeFlipTimerRef.current);
        edgeFlipTimerRef.current = null;
      }
    };

    const onMove = (ev) => {
      const dx = ev.clientX - startX;
      const dy = ev.clientY - startY;
      if (!active) {
        if (Math.hypot(dx, dy) < 8) return;
        active = true;
        suppressNextClickRef.current = true;
        dragInfoRef.current = { item };
      }

      const hit = findDropTarget(ev.clientX, ev.clientY, item.token);
      setDragState({
        item,
        x: ev.clientX,
        y: ev.clientY,
        targetToken: hit?.token || null,
        dropMode: hit?.mode || null,
      });

      // Edge-of-screen page flipping while dragging
      clearEdgeTimer();
      if (ev.clientX < 56 && safePage > 0) {
        edgeFlipTimerRef.current = setTimeout(() => {
          goToPage(safePage - 1);
        }, 420);
      } else if (ev.clientX > window.innerWidth - 56 && safePage < totalPages - 1) {
        edgeFlipTimerRef.current = setTimeout(() => {
          goToPage(safePage + 1);
        }, 420);
      }
    };

    const cleanup = () => {
      clearEdgeTimer();
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };

    const onUp = (ev) => {
      cleanup();
      if (!active) return;

      const hit = findDropTarget(ev.clientX, ev.clientY, item.token);
      const currentLayout = {
        pages: effectiveLayout.rawPages,
        folders: effectiveLayout.folders,
      };

      let updated = null;
      if (hit) {
        if (hit.mode === "folder") {
          if (hit.token.startsWith("folder:")) {
            const targetFolderId = hit.token.slice("folder:".length);
            updated = addAppToExistingFolder(currentLayout, item.token, targetFolderId);
          } else {
            updated = createFolderFromTwoApps(currentLayout, item.token, hit.token, "New Folder");
          }
        } else {
          updated = reorderLaunchpadToken(currentLayout, item.token, hit.token);
        }
      } else if (ev.clientX > window.innerWidth - 64 && totalPages > 1) {
        updated = moveTokenToPage(currentLayout, item.token, Math.min(totalPages - 1, safePage + 1));
      } else if (ev.clientX < 64 && safePage > 0) {
        updated = moveTokenToPage(currentLayout, item.token, Math.max(0, safePage - 1));
      }

      if (updated) {
        setVisitorLayout(updated);
      }

      dragInfoRef.current = null;
      setDragState(null);
      window.setTimeout(() => {
        suppressNextClickRef.current = false;
      }, 60);
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
  };

  // Horizontal swipe & trackpad wheel pagination
  const handleContainerTouchStart = (e) => {
    if (isSearching || openFolderId || totalPages <= 1) return;
    const touch = e.touches?.[0];
    if (!touch) return;
    swipeStartRef.current = { x: touch.clientX, y: touch.clientY, time: Date.now() };
  };

  const handleContainerTouchEnd = (e) => {
    if (!swipeStartRef.current || isSearching || openFolderId || totalPages <= 1) return;
    const touch = e.changedTouches?.[0];
    if (!touch) return;
    const dx = touch.clientX - swipeStartRef.current.x;
    const dy = touch.clientY - swipeStartRef.current.y;
    swipeStartRef.current = null;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.25) {
      if (dx < 0 && safePage < totalPages - 1) goToPage(safePage + 1);
      else if (dx > 0 && safePage > 0) goToPage(safePage - 1);
    }
  };

  const handleWheel = (e) => {
    if (isSearching || openFolderId || totalPages <= 1) return;
    if (Math.abs(e.deltaX) > 28 && Math.abs(e.deltaX) > Math.abs(e.deltaY)) {
      const now = Date.now();
      if (now - wheelLockRef.current < 360) return;
      wheelLockRef.current = now;
      if (e.deltaX > 0 && safePage < totalPages - 1) goToPage(safePage + 1);
      else if (e.deltaX < 0 && safePage > 0) goToPage(safePage - 1);
    }
  };

  if (!shouldRender) return null;

  // Build active wallpaper backdrop style so Launchpad always reflects the user's live wallpaper
  const isImageWallpaper =
    activeWallpaper?.type === "image" || activeWallpaper?.type === "dynamic-heic";
  const resolvedBgStyle =
    activeWallpaper?.type === "solid"
      ? { backgroundColor: activeWallpaper.color || "#1e293b" }
      : activeWallpaper?.type === "dynamic"
      ? {
          backgroundImage:
            resolvedTheme === "dark"
              ? activeWallpaper.darkGradient
              : activeWallpaper.lightGradient,
          backgroundSize: "cover",
          backgroundPosition: "center",
        }
      : isImageWallpaper && (wallpaperSrc || activeWallpaper?.src)
      ? {
          backgroundColor: wallpaperBgColor || "#0b1020",
          backgroundImage: `url('${encodeURI(wallpaperSrc || activeWallpaper.src)}')`,
          backgroundSize:
            wallpaperFit === "fit"
              ? "contain"
              : wallpaperFit === "stretch"
              ? "100% 100%"
              : "cover",
          backgroundPosition: "center",
        }
      : {
          backgroundImage: "linear-gradient(145deg, #1b2a4a 0%, #3d2c56 52%, #7c3f4c 100%)",
        };

  const dockSafePadding =
    !isMobile && dockPosition === "left"
      ? "pl-24 pr-6 pb-8"
      : !isMobile && dockPosition === "right"
      ? "pl-6 pr-24 pb-8"
      : "px-3 sm:px-8 pb-[96px] sm:pb-[112px]";

  const effectiveBright =
    resolvedTheme === "dark"
      ? (wallpaperBrightness / 100) * 0.68
      : (wallpaperBrightness / 100) * 0.78;

  const currentLayoutState = {
    pages: effectiveLayout.rawPages,
    folders: effectiveLayout.folders,
  };

  return (
    <div
      ref={rootRef}
      role="dialog"
      aria-modal="true"
      aria-label="Launchpad"
      className={`fixed inset-0 z-[8950] overflow-hidden select-none ${
        isOpen ? "pointer-events-auto" : "pointer-events-none"
      }`}
    >
      {/* Blurred & Dimmed Active Wallpaper Backdrop */}
      <div
        ref={backdropRef}
        onClick={() => {
          if (!openFolderId && !dragState) closeLaunchpad();
        }}
        className="absolute inset-0 overflow-hidden"
      >
        <div
          aria-hidden="true"
          style={{
            ...resolvedBgStyle,
            filter: `blur(34px) saturate(1.25) brightness(${effectiveBright})`,
            transform: "scale(1.08)",
          }}
          className="absolute inset-0 pointer-events-none"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-slate-950/38 dark:bg-slate-950/54 pointer-events-none"
        />
      </div>

      {/* Screen Reader Live Announcements */}
      <div className="sr-only" aria-live="polite">
        {isSearching
          ? `${searchResults.length} ${searchResults.length === 1 ? "application" : "applications"} found for ${query}`
          : totalPages > 1
          ? `Launchpad page ${safePage + 1} of ${totalPages}`
          : "Launchpad"}
      </div>

      {/* Main Content Shell */}
      <div
        ref={contentRef}
        onClick={(e) => {
          if (e.target === e.currentTarget && !openFolderId && !dragState) {
            closeLaunchpad();
          }
        }}
        onTouchStart={handleContainerTouchStart}
        onTouchEnd={handleContainerTouchEnd}
        onWheel={handleWheel}
        className={`relative z-10 w-full h-full flex flex-col items-center pt-[44px] sm:pt-[46px] ${dockSafePadding}`}
      >
        {/* Top Centered Search Field */}
        <div
          ref={searchBarRef}
          className="w-full flex items-center justify-center relative mb-4 sm:mb-6 shrink-0"
        >
          <div className="relative flex items-center w-[min(86vw,270px)] sm:w-[280px] focus-within:sm:w-[320px] transition-all duration-200 rounded-[12px] bg-white/16 hover:bg-white/22 focus-within:bg-white/24 backdrop-blur-xl border border-white/28 shadow-[0_8px_24px_rgba(0,0,0,0.22)] px-3 py-1.5">
            <Search className="w-4 h-4 text-white/75 shrink-0 mr-2" />
            <input
              ref={searchInputRef}
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setSelectedSearchIdx(0);
              }}
              placeholder="Search apps"
              aria-label="Search apps"
              className="w-full bg-transparent text-[13.5px] sm:text-[14px] text-white placeholder:text-white/60 outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setSelectedSearchIdx(0);
                  searchInputRef.current?.focus();
                }}
                aria-label="Clear search"
                className="w-4 h-4 rounded-full bg-white/25 hover:bg-white/40 text-white flex items-center justify-center shrink-0 ml-1.5 transition-colors"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          {visitorLayout && (
            <button
              type="button"
              onClick={resetVisitorLayout}
              title="Reset Launchpad layout to default"
              className="hidden sm:inline-flex items-center gap-1.5 absolute right-2 top-1/2 -translate-y-1/2 px-2.5 py-1 rounded-full bg-white/14 hover:bg-white/24 border border-white/20 text-[11px] font-medium text-white/85 hover:text-white transition-colors"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset Layout</span>
            </button>
          )}
        </div>

        {/* Center Grid Area (Search Results OR Paginated Launchpad Pages) */}
        <div className="relative flex-1 min-h-0 w-full max-w-[1120px] flex flex-col items-center justify-center overflow-hidden">
          {isSearching ? (
            searchResults.length === 0 ? (
              <div className="flex flex-col items-center justify-center text-center px-6 py-10 rounded-[24px] bg-white/10 backdrop-blur-xl border border-white/20 max-w-sm">
                <Sparkles className="w-8 h-8 text-white/70 mb-2.5" />
                <p className="text-[15px] font-semibold text-white">No Results</p>
                <p className="text-[12.5px] text-white/70 mt-1">
                  No applications match “{query.trim()}”.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    searchInputRef.current?.focus();
                  }}
                  className="mt-4 px-3.5 py-1.5 rounded-full bg-white/20 hover:bg-white/30 text-white text-[12px] font-medium transition-colors"
                >
                  Clear Search
                </button>
              </div>
            ) : (
              <div className="w-full h-full overflow-y-auto os-scroll flex items-start justify-center pt-2">
                <div
                  style={{
                    gridTemplateColumns: `repeat(${Math.min(
                      gridMetrics.columns,
                      Math.max(2, searchResults.length)
                    )}, minmax(0, 1fr))`,
                  }}
                  className="grid gap-x-4 gap-y-5 sm:gap-x-8 sm:gap-y-7 w-full max-w-[920px] px-2 place-items-center"
                >
                  {searchResults.map((app, idx) => (
                    <LaunchpadTile
                      key={app.id}
                      item={{ type: "app", token: app.id, id: app.id, app }}
                      iconSize={gridMetrics.effectiveIconSize}
                      isSelected={idx === safeSearchIdx}
                      onClick={() => handleLaunchApp(app.id)}
                    />
                  ))}
                </div>
              </div>
            )
          ) : (
            <>
              {/* Desktop Left/Right Page Chevrons */}
              {totalPages > 1 && safePage > 0 && (
                <button
                  type="button"
                  onClick={() => goToPage(safePage - 1)}
                  aria-label="Previous Launchpad page"
                  className="hidden sm:flex items-center justify-center absolute left-1 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-white/14 hover:bg-white/26 border border-white/20 text-white transition-colors focus-visible:outline-2 focus-visible:outline-[#0a84ff]"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
              )}

              {totalPages > 1 && safePage < totalPages - 1 && (
                <button
                  type="button"
                  onClick={() => goToPage(safePage + 1)}
                  aria-label="Next Launchpad page"
                  className="hidden sm:flex items-center justify-center absolute right-1 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-white/14 hover:bg-white/26 border border-white/20 text-white transition-colors focus-visible:outline-2 focus-visible:outline-[#0a84ff]"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              )}

              {/* Horizontal Sliding Pages Track */}
              <div className="w-full h-full overflow-hidden flex items-center">
                <div
                  style={{
                    transform: `translate3d(-${safePage * 100}%, 0, 0)`,
                  }}
                  className={`flex w-full h-full ${
                    reduceMotion || prefersReducedMotion()
                      ? ""
                      : "transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
                  }`}
                >
                  {pages.map((pageItems, pIdx) => (
                    <div
                      key={`lp-page-${pIdx}`}
                      aria-hidden={pIdx !== safePage || undefined}
                      onClick={(e) => {
                        if (e.target === e.currentTarget && !openFolderId && !dragState) {
                          closeLaunchpad();
                        }
                      }}
                      className="w-full h-full shrink-0 flex items-center justify-center px-2 sm:px-12"
                    >
                      <div
                        style={{
                          gridTemplateColumns: `repeat(${gridMetrics.columns}, minmax(0, 1fr))`,
                        }}
                        className="grid gap-x-3 gap-y-4 sm:gap-x-7 sm:gap-y-7 w-full max-w-[980px] place-items-center"
                      >
                        {pageItems.map((item) => {
                          const isDragging = dragState?.item?.token === item.token;
                          const isDropTarget = dragState?.targetToken === item.token;
                          return (
                            <LaunchpadTile
                              key={item.token}
                              item={item}
                              iconSize={gridMetrics.effectiveIconSize}
                              isDragging={isDragging}
                              isDropTarget={isDropTarget}
                              dropMode={isDropTarget ? dragState.dropMode : null}
                              tileRef={(el) => {
                                if (el) tileRefsMap.current.set(item.token, el);
                                else tileRefsMap.current.delete(item.token);
                              }}
                              onPointerDown={(e) => handleTilePointerDown(e, item)}
                              onClick={(e) => {
                                e.stopPropagation();
                                if (suppressNextClickRef.current) return;
                                if (item.type === "folder") {
                                  setOpenFolderId(item.id);
                                } else {
                                  handleLaunchApp(item.id);
                                }
                              }}
                            />
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>

        {/* Bottom Page Indicator Dots */}
        {!isSearching && normalizedConfig.showPageIndicators && totalPages > 1 && (
          <div
            role="tablist"
            aria-label="Launchpad pages"
            className="mt-3 sm:mt-4 flex items-center justify-center gap-2 shrink-0"
          >
            {pages.map((_, idx) => {
              const active = idx === safePage;
              return (
                <button
                  key={`dot-${idx}`}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  aria-label={`Page ${idx + 1} of ${totalPages}`}
                  onClick={() => goToPage(idx)}
                  className={`h-2 rounded-full transition-all duration-200 focus-visible:outline-2 focus-visible:outline-[#0a84ff] ${
                    active ? "w-5 bg-white" : "w-2 bg-white/40 hover:bg-white/70"
                  }`}
                />
              );
            })}
          </div>
        )}
      </div>

      {/* Floating Drag Ghost */}
      {dragState && (
        <div
          aria-hidden="true"
          style={{
            left: dragState.x,
            top: dragState.y,
            transform: "translate(-50%, -50%) scale(1.12)",
          }}
          className="fixed z-40 pointer-events-none opacity-90 drop-shadow-[0_18px_36px_rgba(0,0,0,0.45)]"
        >
          {dragState.item.type === "folder" ? (
            <div
              style={{ width: gridMetrics.effectiveIconSize, height: gridMetrics.effectiveIconSize }}
              className="rounded-[22%] bg-white/28 backdrop-blur-md border border-white/40 flex items-center justify-center text-white text-[11px] font-semibold"
            >
              {dragState.item.name}
            </div>
          ) : (
            <AppIconBadge
              app={dragState.item.app}
              sizePx={gridMetrics.effectiveIconSize}
              variant="launchpad"
            />
          )}
        </div>
      )}

      {/* Open Folder Panel */}
      {activeFolder && (
        <LaunchpadFolderModal
          key={activeFolder.id}
          folder={activeFolder}
          iconSize={gridMetrics.effectiveIconSize}
          allowEdit={true}
          onClose={() => setOpenFolderId(null)}
          onLaunchApp={handleLaunchApp}
          onRenameFolder={(folderId, newName) => {
            const next = renameFolderInLayout(currentLayoutState, folderId, newName);
            setVisitorLayout(next);
          }}
          onRemoveApp={(appId, folderId) => {
            const next = removeAppFromLaunchpadFolder(
              currentLayoutState,
              appId,
              folderId,
              safePage
            );
            setVisitorLayout(next);
            const updatedFolder = next.folders.find((f) => f.id === folderId);
            if (!updatedFolder || updatedFolder.appIds.length === 0) {
              setOpenFolderId(null);
            }
          }}
        />
      )}
    </div>
  );
}
