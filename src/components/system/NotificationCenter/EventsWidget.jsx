import { useMemo } from "react";
import { CalendarClock, ChevronRight } from "lucide-react";
import { useDesktopStore } from "../../../store/desktopStore";
import {
  addDays,
  formatDisplayTime,
  formatFriendlyDate,
  toIsoDate,
} from "../../../applications/calendar/engine/dateUtils";
import { expandEventsForRange } from "../../../applications/calendar/engine/recurrenceEngine";
import { useCalendarStore } from "../../../applications/calendar/store/calendarStore";

export default function EventsWidget() {
  const openWindow = useDesktopStore((s) => s.openWindow);
  const closeNotificationCenter = useDesktopStore((s) => s.closeNotificationCenter);
  const use24Hour = useDesktopStore((s) => s.use24Hour);

  const events = useCalendarStore((s) => s.events);
  const calendars = useCalendarStore((s) => s.calendars);
  const setSelectedDate = useCalendarStore((s) => s.setSelectedDate);
  const selectOccurrence = useCalendarStore((s) => s.selectOccurrence);

  const upcoming = useMemo(() => {
    const todayIso = toIsoDate(new Date());
    const calendarsById = Object.fromEntries(calendars.map((c) => [c.id, c]));
    return expandEventsForRange(events, calendarsById, todayIso, addDays(todayIso, 30)).slice(0, 4);
  }, [events, calendars]);

  return (
    <section aria-label="Upcoming Calendar Events" className="os-widget-card rounded-[16px] p-3.5">
      <div className="flex items-center justify-between mb-2.5">
        <div className="flex items-center gap-1.5 text-[12px] font-semibold">
          <CalendarClock className="w-3.5 h-3.5 text-[#af52de]" />
          <span>Upcoming Events</span>
        </div>
        <button
          type="button"
          onClick={() => {
            closeNotificationCenter();
            openWindow("calendar");
          }}
          className="text-[10.5px] font-semibold text-[var(--accent-primary)] hover:underline"
        >
          Open Calendar
        </button>
      </div>

      {upcoming.length === 0 ? (
        <p className="text-[11px] opacity-55">No upcoming events in the next 30 days.</p>
      ) : (
        <div className="space-y-1.5">
          {upcoming.map((occ) => (
            <button
              key={occ.occurrenceId}
              type="button"
              onClick={() => {
                setSelectedDate(occ.startDate);
                selectOccurrence(occ);
                closeNotificationCenter();
                openWindow("calendar");
              }}
              className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-[10px] bg-black/5 dark:bg-white/6 hover:bg-black/9 dark:hover:bg-white/12 text-left transition-colors"
            >
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: occ.effectiveColor }}
                />
                <div className="min-w-0">
                  <div className="text-[12px] font-semibold truncate">{occ.title}</div>
                  <div className="text-[10.5px] opacity-65 truncate">
                    {formatFriendlyDate(occ.startDate, { month: "short", day: "numeric" })} ·{" "}
                    {occ.isAllDay ? "All Day" : formatDisplayTime(occ.startTime, use24Hour)} ·{" "}
                    {occ.calendarName}
                  </div>
                </div>
              </div>
              <ChevronRight className="w-3.5 h-3.5 opacity-50 shrink-0" />
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
