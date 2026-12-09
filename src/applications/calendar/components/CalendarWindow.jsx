import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { prefersReducedMotion } from "../../../animations/motionPrefs";
import { useDesktopStore } from "../../../store/desktopStore";
import WindowFrame from "../../../components/windows/WindowFrame";
import { useCalendarStore } from "../store/calendarStore";
import CalendarAppIcon from "./CalendarAppIcon";
import CalendarSettingsModal from "./CalendarSettingsModal";
import CalendarSidebar from "./CalendarSidebar";
import CalendarToolbar from "./CalendarToolbar";
import DayView from "./DayView";
import EventDetailsPopover from "./EventDetailsPopover";
import EventFormModal from "./EventFormModal";
import MonthView from "./MonthView";
import SearchResultsPanel from "./SearchResultsPanel";
import WeekView from "./WeekView";
import YearView from "./YearView";

function isEditableElement(target) {
  if (!target) return false;
  const tag = target.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || target.isContentEditable;
}

export default function CalendarWindow() {
  const viewMode = useCalendarStore((s) => s.viewMode);
  const searchQuery = useCalendarStore((s) => s.searchQuery);
  const hydrate = useCalendarStore((s) => s.hydrate);
  const toggleSidebar = useCalendarStore((s) => s.toggleSidebar);
  const updateEvent = useCalendarStore((s) => s.updateEvent);

  const focusedWindowId = useDesktopStore((s) => s.focusedWindowId);

  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [pendingMove, setPendingMove] = useState(null); // { occ, updates }
  const searchInputRef = useRef(null);
  const viewContainerRef = useRef(null);

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  // Subtle view transition animation respecting reduced-motion
  useEffect(() => {
    if (!viewContainerRef.current || prefersReducedMotion()) return undefined;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        viewContainerRef.current,
        { opacity: 0.65, y: 4 },
        { opacity: 1, y: 0, duration: 0.18, ease: "power2.out", clearProps: "transform" }
      );
    });
    return () => ctx.revert();
  }, [viewMode]);

  // Scoped Calendar keyboard shortcuts (only when Calendar is focused and no desktop overlay is open)
  useEffect(() => {
    const onKeyDown = (e) => {
      const desktop = useDesktopStore.getState();
      if (desktop.focusedWindowId !== "calendar") return;
      if (
        desktop.isSpotlightOpen ||
        desktop.isNotificationCenterOpen ||
        desktop.isControlCenterOpen ||
        desktop.isForceQuitOpen
      ) {
        return;
      }

      const cal = useCalendarStore.getState();

      if (e.key === "Escape") {
        if (pendingMove) {
          e.preventDefault();
          setPendingMove(null);
          return;
        }
        if (cal.isEventModalOpen) {
          e.preventDefault();
          cal.closeEventModal();
          return;
        }
        if (cal.isSettingsOpen) {
          e.preventDefault();
          cal.setSettingsOpen(false);
          return;
        }
        if (cal.selectedOccurrence) {
          e.preventDefault();
          cal.selectOccurrence(null);
          return;
        }
        if (cal.searchQuery) {
          e.preventDefault();
          cal.setSearchQuery("");
          return;
        }
        return;
      }

      const mod = e.metaKey || e.ctrlKey;
      if (!mod) return;

      const key = e.key.toLowerCase();

      if (key === "f" && !e.shiftKey) {
        e.preventDefault();
        searchInputRef.current?.focus();
        searchInputRef.current?.select();
        return;
      }

      if (isEditableElement(e.target)) return;

      if (key === "n" && !e.shiftKey) {
        e.preventDefault();
        cal.openCreateEventModal();
        return;
      }

      if (key === "t" && !e.shiftKey) {
        e.preventDefault();
        cal.goToToday();
        return;
      }

      if (key === "1") {
        e.preventDefault();
        cal.setViewMode("day");
      } else if (key === "2") {
        e.preventDefault();
        cal.setViewMode("week");
      } else if (key === "3") {
        e.preventDefault();
        cal.setViewMode("month");
      } else if (key === "4") {
        e.preventDefault();
        cal.setViewMode("year");
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [pendingMove]);

  const handleToggleSidebar = () => {
    if (typeof window !== "undefined" && window.innerWidth < 768) {
      setMobileDrawerOpen((v) => !v);
    } else {
      toggleSidebar();
    }
  };

  const handleRequestMoveOccurrence = (occ, updates) => {
    if (!occ) return;
    if (!occ.isRecurring) {
      updateEvent(occ.eventId, updates, "all", occ.occurrenceDate);
      return;
    }
    setPendingMove({ occ, updates });
  };

  return (
    <WindowFrame
      windowId="calendar"
      title="Calendar"
      icon={<CalendarAppIcon size="sm" />}
      widthClass="w-[calc(100vw-12px)] sm:w-[min(94vw,1040px)]"
      heightClass="h-[calc(100dvh-118px)] sm:h-[min(84dvh,700px)]"
      initialPosition={{ top: 48, left: 64 }}
    >
      <div
        data-calendar-active={focusedWindowId === "calendar"}
        className="relative flex-1 min-h-0 flex flex-col overflow-hidden"
      >
        <CalendarToolbar
          searchInputRef={searchInputRef}
          onToggleSidebar={handleToggleSidebar}
        />

        <div className="flex-1 min-h-0 flex overflow-hidden">
          <CalendarSidebar
            mobileDrawerOpen={mobileDrawerOpen}
            onCloseMobileDrawer={() => setMobileDrawerOpen(false)}
          />

          <div
            ref={viewContainerRef}
            className="flex-1 min-w-0 min-h-0 flex flex-col overflow-hidden"
          >
            {searchQuery.trim() ? (
              <SearchResultsPanel />
            ) : viewMode === "day" ? (
              <DayView onRequestMoveOccurrence={handleRequestMoveOccurrence} />
            ) : viewMode === "week" ? (
              <WeekView onRequestMoveOccurrence={handleRequestMoveOccurrence} />
            ) : viewMode === "year" ? (
              <YearView />
            ) : (
              <MonthView onRequestMoveOccurrence={handleRequestMoveOccurrence} />
            )}
          </div>
        </div>

        {/* Modals & Popovers scoped inside Calendar Window */}
        <EventDetailsPopover />
        <EventFormModal />
        <CalendarSettingsModal />

        {/* Recurring Drag/Resize Scope Dialog */}
        {pendingMove && (
          <div
            onClick={() => setPendingMove(null)}
            className="absolute inset-0 z-50 bg-black/28 backdrop-blur-[2px] flex items-center justify-center p-4"
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Reschedule Recurring Event"
              onClick={(e) => e.stopPropagation()}
              className="tahoe-glass-elevated w-full max-w-[340px] rounded-[18px] p-4 space-y-2.5 text-[12.5px] shadow-2xl"
            >
              <div className="font-bold text-[14px]">Move Recurring Event?</div>
              <p className="opacity-75 text-[12px]">
                Apply this schedule change only to this occurrence or to this and future occurrences?
              </p>
              <div className="flex flex-col gap-1.5 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    updateEvent(
                      pendingMove.occ.eventId,
                      pendingMove.updates,
                      "this",
                      pendingMove.occ.occurrenceDate
                    );
                    setPendingMove(null);
                  }}
                  className="w-full py-1.5 px-3 rounded-[9px] bg-[var(--accent-primary)]/12 hover:bg-[var(--accent-primary)] hover:text-white text-[var(--accent-primary)] font-semibold transition-colors"
                >
                  Only This Occurrence
                </button>
                <button
                  type="button"
                  onClick={() => {
                    updateEvent(
                      pendingMove.occ.eventId,
                      pendingMove.updates,
                      "future",
                      pendingMove.occ.occurrenceDate
                    );
                    setPendingMove(null);
                  }}
                  className="w-full py-1.5 px-3 rounded-[9px] bg-[var(--accent-primary)] text-white font-semibold"
                >
                  This & Future Occurrences
                </button>
                <button
                  type="button"
                  onClick={() => setPendingMove(null)}
                  className="w-full py-1 text-[11.5px] opacity-70 hover:opacity-100"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </WindowFrame>
  );
}
