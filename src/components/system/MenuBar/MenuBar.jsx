import { useEffect, useMemo, useRef, useState } from "react";
import { Menu } from "lucide-react";
import { selectHasFullscreenWindow, useDesktopStore } from "../../../store/desktopStore";
import { useOutsideClick } from "../../../hooks/useOutsideClick";
import { AppleGlyph } from "../../ui/SystemIcons";
import MenuDropdown from "./MenuDropdown";
import { getAppleMenuItems, getApplicationMenus } from "./menuDefinitions";
import StatusIcons from "./StatusIcons";
import DateTime from "./DateTime";

export default function MenuBar() {
  const barRef = useRef(null);
  const store = useDesktopStore();
  const {
    activeMenu,
    toggleMenu,
    setActiveMenu,
    closeAllMenus,
    isControlCenterOpen,
    isNotificationCenterOpen,
    isLaunchpadOpen,
  } = store;
  const hasFullscreenWindow = selectHasFullscreenWindow(store);
  const [menuHoverRevealed, setMenuHoverRevealed] = useState(false);
  const hideTimerRef = useRef(null);

  useEffect(() => {
    if (!hasFullscreenWindow) {
      const raf = requestAnimationFrame(() => setMenuHoverRevealed(false));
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
        setMenuHoverRevealed(false);
      }, 220);
    };

    const onPointerMove = (e) => {
      if (e.clientY <= 10) {
        cancelHide();
        setMenuHoverRevealed(true);
        return;
      }
      if (e.clientY <= 44 && barRef.current?.matches(":hover")) {
        cancelHide();
      } else if (e.clientY > 44) {
        scheduleHide();
      }
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    return () => {
      cancelHide();
      window.removeEventListener("pointermove", onPointerMove);
    };
  }, [hasFullscreenWindow]);

  const isMenuBarVisible =
    !hasFullscreenWindow ||
    isLaunchpadOpen ||
    menuHoverRevealed ||
    Boolean(activeMenu) ||
    isControlCenterOpen ||
    isNotificationCenterOpen;

  useOutsideClick(barRef, closeAllMenus, Boolean(activeMenu));

  const appleItems = useMemo(() => getAppleMenuItems(store), [store]);
  const { categories, activeAppName } = useMemo(() => getApplicationMenus(store), [store]);

  const orderedMenuIds = useMemo(
    () => ["apple", ...categories.map((c) => c.id)],
    [categories]
  );

  const handleCategorySwitch = (direction) => {
    const idx = orderedMenuIds.indexOf(activeMenu);
    if (idx === -1) return;
    const nextIdx = (idx + direction + orderedMenuIds.length) % orderedMenuIds.length;
    setActiveMenu(orderedMenuIds[nextIdx]);
  };

  const handleTriggerHover = (menuId) => {
    if (activeMenu && !activeMenu.startsWith("status-") && activeMenu !== menuId) {
      setActiveMenu(menuId);
    }
  };

  return (
    <>
      {/* Top-edge hot zone to reveal Menu Bar when an app is in full screen */}
      {hasFullscreenWindow && !isMenuBarVisible && (
        <div
          aria-hidden="true"
          onPointerEnter={() => setMenuHoverRevealed(true)}
          className="fixed inset-x-0 top-0 h-2.5 z-[9055]"
        />
      )}

      {/* Separate backdrop-filter bar layer outside <header> so dropdowns retain full compositor blur */}
      <div
        aria-hidden="true"
        data-fullscreen={hasFullscreenWindow ? "true" : "false"}
        className={`tahoe-menubar-glass pointer-events-none fixed top-0 left-0 right-0 h-[34px] sm:h-[30px] transition-all duration-200 ease-out ${
          hasFullscreenWindow ? "z-[9059]" : "z-[8999]"
        } ${
          isMenuBarVisible ? "translate-y-0 opacity-100" : "-translate-y-full opacity-0"
        }`}
      />

      <header
        ref={barRef}
        role="menubar"
        aria-label="macOS System Menu Bar"
        data-fullscreen={hasFullscreenWindow ? "true" : "false"}
        className={`tahoe-menubar-text fixed top-0 left-0 right-0 h-[34px] sm:h-[30px] px-2.5 sm:px-3.5 flex items-center justify-between select-none transition-all duration-200 ease-out ${
          hasFullscreenWindow ? "z-[9060]" : "z-[9000]"
        } ${
          isMenuBarVisible
            ? "translate-y-0 opacity-100 pointer-events-auto"
            : "-translate-y-full opacity-0 pointer-events-none"
        }`}
      >
      {/* Left Side: Apple Menu + Active Application + App Menus */}
      <div className="flex items-center gap-[2px] min-w-0">
        {/* Apple Logo Menu */}
        <div className="relative">
          <button
            type="button"
            role="menuitem"
            aria-label="Apple menu"
            aria-haspopup="menu"
            aria-expanded={activeMenu === "apple"}
            onClick={() => toggleMenu("apple")}
            onMouseEnter={() => handleTriggerHover("apple")}
            className={`h-[24px] sm:h-[22px] px-[10px] rounded-[7px] flex items-center justify-center transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-[#0a84ff] ${
              activeMenu === "apple"
                ? "bg-[var(--menubar-active)]"
                : "hover:bg-[var(--menubar-hover)]"
            }`}
          >
            <AppleGlyph className="w-[13px] h-[15px]" />
          </button>

          {activeMenu === "apple" && (
            <MenuDropdown
              items={appleItems}
              onClose={closeAllMenus}
              onSwitchCategory={handleCategorySwitch}
              minWidth={236}
            />
          )}
        </div>

        {/* Desktop Application Menus */}
        <nav aria-label="Application menu bar" className="hidden sm:flex items-center gap-[1px]">
          {categories.map((cat) => {
            const isOpen = activeMenu === cat.id;
            return (
              <div key={cat.id} className="relative">
                <button
                  type="button"
                  role="menuitem"
                  aria-haspopup="menu"
                  aria-expanded={isOpen}
                  onClick={() => toggleMenu(cat.id)}
                  onMouseEnter={() => handleTriggerHover(cat.id)}
                  className={`h-[22px] px-[9px] rounded-[7px] text-[13px] tracking-[-0.01em] whitespace-nowrap transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-[#0a84ff] ${
                    cat.bold ? "font-bold" : "font-medium"
                  } ${
                    isOpen
                      ? "bg-[var(--menubar-active)]"
                      : "hover:bg-[var(--menubar-hover)]"
                  }`}
                >
                  {cat.label}
                </button>

                {isOpen && (
                  <MenuDropdown
                    items={cat.items}
                    onClose={closeAllMenus}
                    onSwitchCategory={handleCategorySwitch}
                  />
                )}
              </div>
            );
          })}
        </nav>

        {/* Mobile Condensed App Name + Quick Menu */}
        <div className="flex sm:hidden items-center gap-1 relative">
          <button
            type="button"
            onClick={() => toggleMenu("app")}
            aria-haspopup="menu"
            aria-expanded={activeMenu === "app"}
            className={`h-[24px] px-2.5 rounded-[7px] text-[13px] font-bold flex items-center gap-1 ${
              activeMenu === "app"
                ? "bg-[var(--menubar-active)]"
                : "hover:bg-[var(--menubar-hover)]"
            }`}
          >
            <span>{activeAppName}</span>
          </button>
          <button
            type="button"
            onClick={() => toggleMenu("go")}
            aria-label="Portfolio navigation menu"
            aria-haspopup="menu"
            aria-expanded={activeMenu === "go"}
            className={`h-[24px] px-2 rounded-[7px] flex items-center ${
              activeMenu === "go"
                ? "bg-[var(--menubar-active)]"
                : "hover:bg-[var(--menubar-hover)]"
            }`}
          >
            <Menu className="w-3.5 h-3.5" />
          </button>

          {activeMenu === "app" && (
            <MenuDropdown
              items={categories[0].items}
              onClose={closeAllMenus}
              minWidth={210}
            />
          )}
          {activeMenu === "go" && (
            <MenuDropdown
              items={categories.find((c) => c.id === "go")?.items || []}
              onClose={closeAllMenus}
              minWidth={210}
            />
          )}
        </div>
      </div>

      {/* Right Side: Focus, Wi-Fi, Bluetooth, Battery, Spotlight, Control Center, Date/Time */}
      <div className="flex items-center gap-[3px] shrink-0">
        <StatusIcons />
        <DateTime />
      </div>
    </header>
    </>
  );
}
