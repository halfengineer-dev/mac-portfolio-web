import { useMemo } from "react";
import { Calendar as CalendarIcon, Clock, MapPin, Plus } from "lucide-react";
import { useDesktopStore } from "../../../store/desktopStore";
import {
  WEEKDAY_NAMES_FULL_SUN,
  WEEKDAY_NAMES_SHORT_SUN,
  formatDisplayTime,
  formatFriendlyDate,
  getIsoParts,
  getWeekdayIndex,
} from "../engine/dateUtils";
import { buildDaySegmentsMap, expandEventsForRange } from "../engine/recurrenceEngine";
import { useCalendarStore } from "../store/calendarStore";
import TimeGridView from "./TimeGridView";

export default function DayView({ onRequestMoveOccurrence }) {
  const selectedDate = useCalendarStore((s) => s.selectedDate);
  const events = useCalendarStore((s) => s.events);
  const calendars = useCalendarStore((s) => s.calendars);

  const selectOccurrence = useCalendarStore((s) => s.selectOccurrence);
  const openCreateEventModal = useCalendarStore((s) => s.openCreateEventModal);
  const use24Hour = useDesktopStore((s) => s.use24Hour);

  const dayList = useMemo(() => {
    const p = getIsoParts(selectedDate) || {
      year: new Date().getFullYear(),
      monthIndex: new Date().getMonth(),
      day: new Date().getDate(),
    };
    const weekday = getWeekdayIndex(selectedDate);
    return [
      {
        iso: selectedDate,
        year: p.year,
        monthIndex: p.monthIndex,
        day: p.day,
        weekday,
        shortName: WEEKDAY_NAMES_SHORT_SUN[weekday],
        fullName: WEEKDAY_NAMES_FULL_SUN[weekday],
        isWeekend: weekday === 0 || weekday === 6,
      },
    ];
  }, [selectedDate]);

  const calendarsById = useMemo(
    () => Object.fromEntries(calendars.map((c) => [c.id, c])),
    [calendars]
  );

  const daySchedule = useMemo(() => {
    const occs = expandEventsForRange(events, calendarsById, selectedDate, selectedDate);
    const map = buildDaySegmentsMap(occs, selectedDate, selectedDate);
    return map[selectedDate] || [];
  }, [events, calendarsById, selectedDate]);

  return (
    <div className="flex-1 min-h-0 flex overflow-hidden">
      {/* Main Hourly Timeline */}
      <TimeGridView
        days={dayList}
        mode="day"
        onRequestMoveOccurrence={onRequestMoveOccurrence}
      />

      {/* Right Day Summary Panel (Desktop) */}
      <aside className="hidden lg:flex flex-col w-[240px] border-l border-[var(--os-separator)] bg-black/[0.015] dark:bg-white/[0.015] p-3 shrink-0 overflow-hidden">
        <div className="flex items-center justify-between mb-2">
          <div className="min-w-0">
            <div className="text-[12.5px] font-bold truncate">
              {formatFriendlyDate(selectedDate, { weekday: "long" })}
            </div>
            <div className="text-[11px] opacity-60">
              {formatFriendlyDate(selectedDate, { month: "long", day: "numeric", year: "numeric" })}
            </div>
          </div>
          <button
            type="button"
            onClick={() => openCreateEventModal({ startDate: selectedDate, endDate: selectedDate })}
            aria-label="Add event on this day"
            className="w-6 h-6 rounded-md bg-[var(--accent-primary)] text-white flex items-center justify-center shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto os-scroll space-y-1.5 mt-1">
          {daySchedule.length === 0 ? (
            <div className="py-8 text-center opacity-55 text-[11.5px]">
              <CalendarIcon className="w-6 h-6 mx-auto mb-1.5 opacity-50" />
              No events scheduled
            </div>
          ) : (
            daySchedule.map((seg) => (
              <button
                key={`${seg.occurrenceId}-day-aside`}
                type="button"
                onClick={() => selectOccurrence(seg)}
                className="w-full text-left p-2 rounded-[9px] border border-[var(--os-separator)] bg-[var(--surface-primary)] hover:brightness-97 dark:hover:brightness-110 transition-all"
                style={{ borderLeft: `3px solid ${seg.effectiveColor}` }}
              >
                <div className="text-[12px] font-semibold truncate">{seg.title}</div>
                <div className="text-[10.5px] opacity-65 flex items-center gap-1 mt-0.5">
                  <Clock className="w-3 h-3 shrink-0" />
                  <span>
                    {seg.isAllDay
                      ? "All Day"
                      : `${formatDisplayTime(seg.startTime, use24Hour)} – ${formatDisplayTime(
                          seg.endTime,
                          use24Hour
                        )}`}
                  </span>
                </div>
                {seg.location && (
                  <div className="text-[10.5px] opacity-60 flex items-center gap-1 mt-0.5 truncate">
                    <MapPin className="w-3 h-3 shrink-0" />
                    <span className="truncate">{seg.location}</span>
                  </div>
                )}
              </button>
            ))
          )}
        </div>
      </aside>
    </div>
  );
}
