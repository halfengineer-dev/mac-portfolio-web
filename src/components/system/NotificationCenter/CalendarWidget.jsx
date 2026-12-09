import { useMemo } from "react";
import {
  ArrowUpRight,
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { useDesktopStore } from "../../../store/desktopStore";
import {
  MONTH_NAMES_FULL,
  MONTH_NAMES_SHORT,
  addDays,
  addMonths,
  formatDisplayTime,
  formatFriendlyDate,
  formatIsoParts,
  getIsoParts,
  getMonthGrid,
  getOrderedWeekdays,
  toIsoDate,
} from "../../../applications/calendar/engine/dateUtils";
import { expandEventsForRange } from "../../../applications/calendar/engine/recurrenceEngine";
import { useCalendarStore } from "../../../applications/calendar/store/calendarStore";

export default function CalendarWidget({ now }) {
  const openWindow = useDesktopStore((s) => s.openWindow);
  const closeNotificationCenter = useDesktopStore((s) => s.closeNotificationCenter);
  const use24Hour = useDesktopStore((s) => s.use24Hour);

  const selectedDate = useCalendarStore((s) => s.selectedDate);
  const visibleMonthAnchor = useCalendarStore((s) => s.visibleMonthAnchor);
  const events = useCalendarStore((s) => s.events);
  const calendars = useCalendarStore((s) => s.calendars);
  const settings = useCalendarStore((s) => s.settings);

  const setSelectedDate = useCalendarStore((s) => s.setSelectedDate);
  const setVisibleMonthAnchor = useCalendarStore((s) => s.setVisibleMonthAnchor);
  const selectOccurrence = useCalendarStore((s) => s.selectOccurrence);

  const todayIso = toIsoDate(now);
  const anchorParts = getIsoParts(visibleMonthAnchor) || {
    year: now.getFullYear(),
    monthIndex: now.getMonth(),
    day: 1,
  };

  const year = anchorParts.year;
  const monthIndex = anchorParts.monthIndex;
  const isCurrentMonth = year === now.getFullYear() && monthIndex === now.getMonth();

  const calendarsById = useMemo(
    () => Object.fromEntries(calendars.map((c) => [c.id, c])),
    [calendars]
  );

  const cells = useMemo(
    () => getMonthGrid(year, monthIndex, settings.weekStartsOn),
    [year, monthIndex, settings.weekStartsOn]
  );

  const weekdays = useMemo(
    () => getOrderedWeekdays(settings.weekStartsOn, "narrow"),
    [settings.weekStartsOn]
  );

  const eventMap = useMemo(() => {
    if (cells.length === 0) return {};
    const rangeStart = cells[0].iso;
    const rangeEnd = cells[cells.length - 1].iso;
    const occs = expandEventsForRange(events, calendarsById, rangeStart, rangeEnd);
    const map = {};
    for (const occ of occs) {
      let cursor = occ.startDate < rangeStart ? rangeStart : occ.startDate;
      const limit = occ.endDate > rangeEnd ? rangeEnd : occ.endDate;
      let guard = 0;
      while (cursor <= limit && guard < 45) {
        if (!map[cursor]) map[cursor] = [];
        map[cursor].push(occ);
        cursor = addDays(cursor, 1);
        guard += 1;
      }
    }
    return map;
  }, [events, calendarsById, cells]);

  const selectedEvents = eventMap[selectedDate] || [];

  const openFullCalendar = (dateIso = selectedDate, occurrence = null) => {
    if (dateIso) {
      setSelectedDate(dateIso);
    }
    if (occurrence) {
      selectOccurrence(occurrence);
    }
    closeNotificationCenter();
    openWindow("calendar");
  };

  return (
    <section
      aria-label="Calendar widget"
      onClick={() => openFullCalendar(selectedDate)}
      className="os-widget-card rounded-[18px] p-4 cursor-pointer transition-colors hover:brightness-[1.02]"
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-2.5">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            openFullCalendar(selectedDate);
          }}
          className="flex items-center gap-1.5 text-left group rounded-md px-1 -ml-1 py-0.5 hover:bg-black/6 dark:hover:bg-white/10 transition-colors"
        >
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#ff3b30]">
            {MONTH_NAMES_SHORT[monthIndex]}
          </span>
          <h3 className="text-[13px] font-semibold opacity-90">
            {MONTH_NAMES_FULL[monthIndex]} {year}
          </h3>
          <ArrowUpRight className="w-3 h-3 opacity-0 group-hover:opacity-70 transition-opacity" />
        </button>

        <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
          {!isCurrentMonth && (
            <button
              type="button"
              onClick={() => {
                setSelectedDate(todayIso);
                setVisibleMonthAnchor(formatIsoParts(now.getFullYear(), now.getMonth(), 1));
              }}
              className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-black/8 dark:bg-white/12 hover:bg-black/15 dark:hover:bg-white/20"
            >
              Today
            </button>
          )}
          <button
            type="button"
            aria-label="Previous month"
            onClick={() => setVisibleMonthAnchor(addMonths(visibleMonthAnchor, -1, 1))}
            className="w-6 h-6 rounded-full flex items-center justify-center hover:bg-black/8 dark:hover:bg-white/12"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            aria-label="Next month"
            onClick={() => setVisibleMonthAnchor(addMonths(visibleMonthAnchor, 1, 1))}
            className="w-6 h-6 rounded-full flex items-center justify-center hover:bg-black/8 dark:hover:bg-white/12"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Weekday Row */}
      <div className="grid grid-cols-7 text-center mb-1">
        {weekdays.map((wd, idx) => (
          <div
            key={`${wd.label}-${idx}`}
            className={`text-[10.5px] font-semibold py-0.5 ${
              wd.isWeekend ? "opacity-45" : "opacity-65"
            }`}
          >
            {wd.label}
          </div>
        ))}
      </div>

      {/* Days Grid */}
      <div className="grid grid-cols-7 gap-y-0.5 text-center">
        {cells.map((cell) => {
          if (!cell.inMonth) {
            return (
              <div
                key={`pad-${cell.iso}`}
                className="h-7 flex items-center justify-center text-[11.5px] opacity-25"
              >
                {cell.day}
              </div>
            );
          }

          const isToday = cell.iso === todayIso;
          const isSelected = cell.iso === selectedDate;
          const dayOccs = eventMap[cell.iso] || [];
          const hasEvents = dayOccs.length > 0;
          const dotColor = dayOccs[0]?.effectiveColor || "#007aff";

          return (
            <button
              key={cell.iso}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                openFullCalendar(cell.iso);
              }}
              aria-label={`Open ${cell.iso} in Calendar`}
              aria-pressed={isSelected}
              className={`relative h-7 w-7 mx-auto rounded-full flex flex-col items-center justify-center text-[12px] tabular-nums transition-all ${
                isToday
                  ? "bg-[#ff3b30] text-white font-bold shadow-sm hover:brightness-105"
                  : isSelected
                  ? "bg-[var(--accent-primary)] text-white font-semibold"
                  : cell.isWeekend
                  ? "opacity-60 hover:bg-black/10 dark:hover:bg-white/14"
                  : "hover:bg-black/10 dark:hover:bg-white/14 font-medium"
              }`}
            >
              <span>{cell.day}</span>
              {hasEvents && (
                <span
                  className="absolute bottom-[2px] w-1 h-1 rounded-full"
                  style={{
                    backgroundColor: isToday || isSelected ? "#ffffff" : dotColor,
                  }}
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Selected Date Detail */}
      <div className="mt-2.5 pt-2.5 border-t border-[var(--os-separator)]">
        <div className="flex items-center justify-between text-[11px] opacity-75 mb-1.5">
          <span className="flex items-center gap-1 font-medium">
            <CalendarIcon className="w-3 h-3" />
            {formatFriendlyDate(selectedDate)}
          </span>
          <span className="text-[var(--accent-primary)] font-semibold">
            {selectedDate === todayIso ? "Today · Open App" : "Open Calendar"}
          </span>
        </div>

        {selectedEvents.length > 0 ? (
          <div className="space-y-1">
            {selectedEvents.slice(0, 3).map((evt) => (
              <button
                key={evt.occurrenceId}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  openFullCalendar(selectedDate, evt);
                }}
                className="w-full text-left px-2 py-1.5 rounded-[8px] text-[11.5px] transition-colors hover:brightness-95 dark:hover:brightness-115"
                style={{
                  backgroundColor: `${evt.effectiveColor}18`,
                  borderLeft: `2.5px solid ${evt.effectiveColor}`,
                }}
              >
                <div className="font-semibold truncate">{evt.title}</div>
                <div className="opacity-70 text-[10.5px] truncate">
                  {evt.calendarName} ·{" "}
                  {evt.isAllDay ? "All Day" : formatDisplayTime(evt.startTime, use24Hour)}
                </div>
              </button>
            ))}
            {selectedEvents.length > 3 && (
              <div className="text-[10.5px] font-semibold text-[var(--accent-primary)] px-1">
                +{selectedEvents.length - 3} more in Calendar
              </div>
            )}
          </div>
        ) : (
          <p className="text-[11px] opacity-55">
            No scheduled events for this date. Click to open Calendar.
          </p>
        )}
      </div>
    </section>
  );
}
