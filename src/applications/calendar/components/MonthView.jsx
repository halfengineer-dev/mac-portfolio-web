import { useMemo, useState } from "react";
import { Plus, X } from "lucide-react";
import { useDesktopStore } from "../../../store/desktopStore";
import {
  addDays,
  diffDays,
  formatDisplayTime,
  formatFriendlyDate,
  getIsoParts,
  getMonthGrid,
  getOrderedWeekdays,
  toIsoDate,
} from "../engine/dateUtils";
import { buildDaySegmentsMap, expandEventsForRange } from "../engine/recurrenceEngine";
import { useCalendarStore } from "../store/calendarStore";

const MAX_VISIBLE_PILLS = 3;

export default function MonthView({ onRequestMoveOccurrence }) {
  const visibleMonthAnchor = useCalendarStore((s) => s.visibleMonthAnchor);
  const selectedDate = useCalendarStore((s) => s.selectedDate);
  const events = useCalendarStore((s) => s.events);
  const calendars = useCalendarStore((s) => s.calendars);
  const settings = useCalendarStore((s) => s.settings);

  const setSelectedDate = useCalendarStore((s) => s.setSelectedDate);
  const selectOccurrence = useCalendarStore((s) => s.selectOccurrence);
  const openCreateEventModal = useCalendarStore((s) => s.openCreateEventModal);

  const use24Hour = useDesktopStore((s) => s.use24Hour);

  const [dragOverIso, setDragOverIso] = useState(null);
  const [overflowDayIso, setOverflowDayIso] = useState(null);

  const todayIso = toIsoDate(new Date());
  const anchorParts = getIsoParts(visibleMonthAnchor) || {
    year: new Date().getFullYear(),
    monthIndex: new Date().getMonth(),
  };

  const cells = useMemo(
    () =>
      getMonthGrid(anchorParts.year, anchorParts.monthIndex, settings.weekStartsOn, {
        fixedSixRows: true,
      }),
    [anchorParts.year, anchorParts.monthIndex, settings.weekStartsOn]
  );

  const weekdays = useMemo(
    () => getOrderedWeekdays(settings.weekStartsOn, "short"),
    [settings.weekStartsOn]
  );

  const calendarsById = useMemo(
    () => Object.fromEntries(calendars.map((c) => [c.id, c])),
    [calendars]
  );

  const daySegmentsMap = useMemo(() => {
    if (cells.length === 0) return {};
    const rangeStart = cells[0].iso;
    const rangeEnd = cells[cells.length - 1].iso;
    const occs = expandEventsForRange(events, calendarsById, rangeStart, rangeEnd);
    return buildDaySegmentsMap(occs, rangeStart, rangeEnd);
  }, [events, calendarsById, cells]);

  const handleDragStart = (e, seg) => {
    e.stopPropagation();
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData(
      "application/json",
      JSON.stringify({
        eventId: seg.eventId,
        occurrenceDate: seg.occurrenceDate,
        startDate: seg.startDate,
        endDate: seg.endDate,
        startTime: seg.startTime,
        endTime: seg.endTime,
        isRecurring: seg.isRecurring,
      })
    );
  };

  const handleDropOnDay = (e, targetIso) => {
    e.preventDefault();
    setDragOverIso(null);
    const raw = e.dataTransfer.getData("application/json");
    if (!raw) return;
    try {
      const payload = JSON.parse(raw);
      if (!payload.eventId || payload.startDate === targetIso) return;
      const span = Math.max(0, diffDays(payload.startDate, payload.endDate || payload.startDate));
      const nextEndIso = addDays(targetIso, span);
      onRequestMoveOccurrence?.(payload, {
        startDate: targetIso,
        endDate: nextEndIso,
        startTime: payload.startTime,
        endTime: payload.endTime,
      });
    } catch {
      // Ignore malformed drag payload
    }
  };

  const selectedDayEvents = daySegmentsMap[selectedDate] || [];
  const overflowEvents = overflowDayIso ? daySegmentsMap[overflowDayIso] || [] : [];

  return (
    <div className="flex-1 min-h-0 flex flex-col overflow-hidden relative select-none">
      {/* Weekday Header Row */}
      <div className="grid grid-cols-7 border-b border-[var(--os-separator)] bg-black/[0.015] dark:bg-white/[0.015] shrink-0">
        {weekdays.map((wd, idx) => (
          <div
            key={`${wd.label}-${idx}`}
            className={`py-1.5 px-2 text-right text-[11px] font-semibold tracking-tight ${
              wd.isWeekend ? "opacity-50" : "opacity-75"
            }`}
          >
            {wd.label}
          </div>
        ))}
      </div>

      {/* 6-row Month Grid */}
      <div className="flex-1 min-h-0 grid grid-cols-7 grid-rows-6">
        {cells.map((cell) => {
          const isToday = cell.iso === todayIso;
          const isSelected = cell.iso === selectedDate;
          const isDragOver = dragOverIso === cell.iso;
          const items = daySegmentsMap[cell.iso] || [];
          const visibleItems = items.slice(0, MAX_VISIBLE_PILLS);
          const overflowCount = Math.max(0, items.length - MAX_VISIBLE_PILLS);

          return (
            <div
              key={cell.iso}
              role="gridcell"
              aria-selected={isSelected}
              tabIndex={0}
              onClick={() => setSelectedDate(cell.iso)}
              onDoubleClick={() => {
                setSelectedDate(cell.iso);
                openCreateEventModal({ startDate: cell.iso, endDate: cell.iso });
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  setSelectedDate(cell.iso);
                }
              }}
              onDragOver={(e) => {
                e.preventDefault();
                e.dataTransfer.dropEffect = "move";
                if (dragOverIso !== cell.iso) setDragOverIso(cell.iso);
              }}
              onDragLeave={() => {
                if (dragOverIso === cell.iso) setDragOverIso(null);
              }}
              onDrop={(e) => handleDropOnDay(e, cell.iso)}
              className={`group relative border-b border-r border-[var(--os-separator)] p-1 sm:p-1.5 flex flex-col min-h-0 overflow-hidden transition-colors cursor-pointer ${
                !cell.inMonth ? "bg-black/[0.02] dark:bg-white/[0.015] opacity-55" : ""
              } ${cell.isWeekend && cell.inMonth ? "bg-black/[0.012] dark:bg-white/[0.01]" : ""} ${
                isSelected ? "bg-[var(--accent-primary)]/[0.07] ring-1 ring-inset ring-[var(--accent-primary)]/45" : ""
              } ${isDragOver ? "bg-[var(--accent-primary)]/18 ring-2 ring-inset ring-[var(--accent-primary)]" : ""}`}
            >
              {/* Date Number Row */}
              <div className="flex items-center justify-between gap-1 mb-0.5 shrink-0">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedDate(cell.iso);
                    openCreateEventModal({ startDate: cell.iso, endDate: cell.iso });
                  }}
                  aria-label={`Add event on ${cell.iso}`}
                  className="opacity-0 group-hover:opacity-70 hover:!opacity-100 w-4 h-4 rounded-full hidden sm:flex items-center justify-center hover:bg-black/10 dark:hover:bg-white/15 transition-opacity"
                >
                  <Plus className="w-2.5 h-2.5" />
                </button>

                <span
                  className={`ml-auto inline-flex items-center justify-center w-5 h-5 sm:w-6 sm:h-6 rounded-full text-[11px] sm:text-[12px] tabular-nums ${
                    isToday
                      ? "bg-[#ff3b30] text-white font-bold shadow-xs"
                      : isSelected
                      ? "bg-[var(--accent-primary)] text-white font-semibold"
                      : "font-medium"
                  }`}
                >
                  {cell.day}
                </span>
              </div>

              {/* Event Pills (Desktop / Tablet) */}
              <div className="hidden sm:flex flex-col gap-0.5 min-h-0 overflow-hidden">
                {visibleItems.map((seg) => (
                  <button
                    key={`${seg.occurrenceId}-${cell.iso}`}
                    type="button"
                    draggable
                    onDragStart={(e) => handleDragStart(e, seg)}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedDate(cell.iso);
                      selectOccurrence(seg);
                    }}
                    title={`${seg.title}${seg.isAllDay ? " (All Day)" : ` · ${formatDisplayTime(seg.startTime, use24Hour)}`}`}
                    className={`w-full text-left px-1.5 py-[2px] rounded-[5px] text-[10.5px] leading-tight truncate flex items-center gap-1 transition-transform active:scale-[0.98] ${
                      seg.isAllDay || seg.isMultiDay
                        ? "text-white font-semibold shadow-2xs"
                        : "hover:brightness-95 dark:hover:brightness-110 font-medium"
                    }`}
                    style={
                      seg.isAllDay || seg.isMultiDay
                        ? { backgroundColor: seg.effectiveColor }
                        : {
                            backgroundColor: `${seg.effectiveColor}20`,
                            borderLeft: `2.5px solid ${seg.effectiveColor}`,
                          }
                    }
                  >
                    {!seg.isAllDay && !seg.isMultiDay && (
                      <span className="opacity-65 tabular-nums shrink-0 text-[9.5px]">
                        {formatDisplayTime(seg.startTime, use24Hour).replace(" ", "")}
                      </span>
                    )}
                    <span className="truncate">{seg.title}</span>
                  </button>
                ))}

                {overflowCount > 0 && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setOverflowDayIso(cell.iso);
                    }}
                    className="text-left px-1.5 text-[10px] font-semibold text-[var(--accent-primary)] hover:underline"
                  >
                    +{overflowCount} more
                  </button>
                )}
              </div>

              {/* Compact Colored Dots (Mobile < 640px) */}
              {items.length > 0 && (
                <div className="sm:hidden mt-auto flex items-center justify-center gap-0.5 flex-wrap pb-0.5">
                  {items.slice(0, 3).map((seg) => (
                    <span
                      key={`${seg.occurrenceId}-dot`}
                      className="w-1.5 h-1.5 rounded-full"
                      style={{ backgroundColor: seg.effectiveColor }}
                    />
                  ))}
                  {items.length > 3 && (
                    <span className="text-[8px] font-bold opacity-70">+{items.length - 3}</span>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Mobile Selected Day Agenda Strip */}
      <div className="sm:hidden border-t border-[var(--os-separator)] bg-[var(--surface-secondary)] px-3 py-2 max-h-[140px] overflow-y-auto os-scroll shrink-0">
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-[11.5px] font-bold">
            {formatFriendlyDate(selectedDate, { weekday: "short", month: "short", day: "numeric" })}
          </span>
          <button
            type="button"
            onClick={() => openCreateEventModal({ startDate: selectedDate, endDate: selectedDate })}
            className="text-[11px] font-semibold text-[var(--accent-primary)] flex items-center gap-0.5"
          >
            <Plus className="w-3 h-3" />
            Add
          </button>
        </div>

        {selectedDayEvents.length === 0 ? (
          <p className="text-[11px] opacity-55">No events scheduled for this day.</p>
        ) : (
          <div className="space-y-1">
            {selectedDayEvents.map((seg) => (
              <button
                key={`${seg.occurrenceId}-mob`}
                type="button"
                onClick={() => selectOccurrence(seg)}
                className="w-full text-left px-2.5 py-1.5 rounded-[8px] bg-black/[0.04] dark:bg-white/[0.06] flex items-center justify-between gap-2"
                style={{ borderLeft: `3px solid ${seg.effectiveColor}` }}
              >
                <span className="text-[12px] font-medium truncate">{seg.title}</span>
                <span className="text-[10.5px] opacity-65 shrink-0">
                  {seg.isAllDay ? "All Day" : formatDisplayTime(seg.startTime, use24Hour)}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* "+N more" Overflow Modal */}
      {overflowDayIso && (
        <div
          onClick={() => setOverflowDayIso(null)}
          className="absolute inset-0 z-30 bg-black/20 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="tahoe-glass-elevated w-full max-w-xs rounded-[16px] p-3.5 space-y-2"
          >
            <div className="flex items-center justify-between">
              <span className="text-[13px] font-bold">{formatFriendlyDate(overflowDayIso)}</span>
              <button
                type="button"
                onClick={() => setOverflowDayIso(null)}
                aria-label="Close day events list"
                className="w-6 h-6 rounded-full flex items-center justify-center hover:bg-black/10 dark:hover:bg-white/10"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="space-y-1 max-h-60 overflow-y-auto os-scroll">
              {overflowEvents.map((seg) => (
                <button
                  key={`${seg.occurrenceId}-ovf`}
                  type="button"
                  onClick={() => {
                    setOverflowDayIso(null);
                    selectOccurrence(seg);
                  }}
                  className="w-full text-left px-2.5 py-1.5 rounded-[8px] hover:bg-black/6 dark:hover:bg-white/10 flex items-center justify-between gap-2 text-[12px]"
                  style={{ borderLeft: `3px solid ${seg.effectiveColor}` }}
                >
                  <span className="font-medium truncate">{seg.title}</span>
                  <span className="text-[10.5px] opacity-65 shrink-0">
                    {seg.isAllDay ? "All Day" : formatDisplayTime(seg.startTime, use24Hour)}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
