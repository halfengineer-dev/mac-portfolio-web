import { useMemo } from "react";
import { Plus } from "lucide-react";
import { useDesktopStore } from "../../../store/desktopStore";
import {
  formatDisplayTime,
  formatFriendlyDate,
  getWeekDays,
  toIsoDate,
} from "../engine/dateUtils";
import { buildDaySegmentsMap, expandEventsForRange } from "../engine/recurrenceEngine";
import { useCalendarStore } from "../store/calendarStore";
import TimeGridView from "./TimeGridView";

export default function WeekView({ onRequestMoveOccurrence }) {
  const selectedDate = useCalendarStore((s) => s.selectedDate);
  const settings = useCalendarStore((s) => s.settings);
  const events = useCalendarStore((s) => s.events);
  const calendars = useCalendarStore((s) => s.calendars);

  const setSelectedDate = useCalendarStore((s) => s.setSelectedDate);
  const selectOccurrence = useCalendarStore((s) => s.selectOccurrence);
  const openCreateEventModal = useCalendarStore((s) => s.openCreateEventModal);
  const use24Hour = useDesktopStore((s) => s.use24Hour);

  const todayIso = toIsoDate(new Date());

  const weekDays = useMemo(
    () => getWeekDays(selectedDate, settings.weekStartsOn),
    [selectedDate, settings.weekStartsOn]
  );

  const calendarsById = useMemo(
    () => Object.fromEntries(calendars.map((c) => [c.id, c])),
    [calendars]
  );

  const selectedDaySegs = useMemo(() => {
    const occs = expandEventsForRange(events, calendarsById, selectedDate, selectedDate);
    const map = buildDaySegmentsMap(occs, selectedDate, selectedDate);
    return map[selectedDate] || [];
  }, [events, calendarsById, selectedDate]);

  return (
    <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
      {/* Desktop / Tablet 7-Column Week Time Grid */}
      <div className="hidden sm:flex flex-1 min-h-0 flex-col overflow-hidden">
        <TimeGridView
          days={weekDays}
          mode="week"
          onRequestMoveOccurrence={onRequestMoveOccurrence}
        />
      </div>

      {/* Mobile Responsive Week Strip + Agenda View (prevents cramped 7-col overflow) */}
      <div className="sm:hidden flex-1 min-h-0 flex flex-col overflow-hidden">
        <div className="grid grid-cols-7 gap-1 px-2 py-2 border-b border-[var(--os-separator)] bg-black/[0.02] dark:bg-white/[0.02] shrink-0">
          {weekDays.map((d) => {
            const isToday = d.iso === todayIso;
            const isSelected = d.iso === selectedDate;
            return (
              <button
                key={d.iso}
                type="button"
                onClick={() => setSelectedDate(d.iso)}
                className={`py-1.5 rounded-[10px] flex flex-col items-center gap-0.5 transition-colors ${
                  isSelected ? "bg-[var(--accent-primary)]/14" : ""
                }`}
              >
                <span className="text-[10px] font-semibold opacity-65">{d.shortName}</span>
                <span
                  className={`w-6 h-6 rounded-full flex items-center justify-center text-[12px] tabular-nums ${
                    isToday
                      ? "bg-[#ff3b30] text-white font-bold"
                      : isSelected
                      ? "bg-[var(--accent-primary)] text-white font-semibold"
                      : "font-semibold"
                  }`}
                >
                  {d.day}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex-1 overflow-y-auto os-scroll p-3 space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-[13px] font-bold">{formatFriendlyDate(selectedDate)}</h3>
            <button
              type="button"
              onClick={() => openCreateEventModal({ startDate: selectedDate, endDate: selectedDate })}
              className="px-2.5 py-1 rounded-[7px] bg-[var(--accent-primary)] text-white text-[11px] font-semibold flex items-center gap-1"
            >
              <Plus className="w-3 h-3" />
              New Event
            </button>
          </div>

          {selectedDaySegs.length === 0 ? (
            <div className="p-6 text-center rounded-[12px] border border-dashed border-[var(--os-separator)] opacity-60 text-[12px]">
              No events scheduled for this day.
            </div>
          ) : (
            <div className="space-y-1.5">
              {selectedDaySegs.map((seg) => (
                <button
                  key={`${seg.occurrenceId}-wk-mob`}
                  type="button"
                  onClick={() => selectOccurrence(seg)}
                  className="w-full text-left p-2.5 rounded-[10px] border border-[var(--os-separator)] bg-black/[0.02] dark:bg-white/[0.03] flex items-center justify-between gap-2"
                  style={{ borderLeft: `3.5px solid ${seg.effectiveColor}` }}
                >
                  <div className="min-w-0">
                    <div className="text-[13px] font-semibold truncate">{seg.title}</div>
                    {seg.location && (
                      <div className="text-[11px] opacity-65 truncate">{seg.location}</div>
                    )}
                  </div>
                  <div className="text-[11px] opacity-70 tabular-nums shrink-0">
                    {seg.isAllDay ? "All Day" : formatDisplayTime(seg.startTime, use24Hour)}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
