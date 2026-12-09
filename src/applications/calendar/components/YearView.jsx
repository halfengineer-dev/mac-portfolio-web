import { useMemo } from "react";
import { Plus } from "lucide-react";
import {
  MONTH_NAMES_FULL,
  addDays,
  formatFriendlyDate,
  formatIsoParts,
  getIsoParts,
  getMonthGrid,
  getOrderedWeekdays,
  toIsoDate,
} from "../engine/dateUtils";
import { expandEventsForRange } from "../engine/recurrenceEngine";
import { useCalendarStore } from "../store/calendarStore";

export default function YearView() {
  const selectedDate = useCalendarStore((s) => s.selectedDate);
  const events = useCalendarStore((s) => s.events);
  const calendars = useCalendarStore((s) => s.calendars);
  const settings = useCalendarStore((s) => s.settings);

  const setSelectedDate = useCalendarStore((s) => s.setSelectedDate);
  const setViewMode = useCalendarStore((s) => s.setViewMode);
  const openCreateEventModal = useCalendarStore((s) => s.openCreateEventModal);

  const todayIso = toIsoDate(new Date());
  const todayParts = getIsoParts(todayIso);
  const selectedParts = getIsoParts(selectedDate) || todayParts;
  const year = selectedParts.year;

  const weekdays = useMemo(
    () => getOrderedWeekdays(settings.weekStartsOn, "narrow"),
    [settings.weekStartsOn]
  );

  const calendarsById = useMemo(
    () => Object.fromEntries(calendars.map((c) => [c.id, c])),
    [calendars]
  );

  const eventDatesMap = useMemo(() => {
    const startIso = formatIsoParts(year, 0, 1);
    const endIso = formatIsoParts(year, 11, 31);
    const occs = expandEventsForRange(events, calendarsById, startIso, endIso);
    const map = {};
    for (const o of occs) {
      let cursor = o.startDate < startIso ? startIso : o.startDate;
      const limit = o.endDate > endIso ? endIso : o.endDate;
      let guard = 0;
      while (cursor <= limit && guard < 366) {
        if (!map[cursor]) map[cursor] = [];
        map[cursor].push(o.effectiveColor);
        cursor = addDays(cursor, 1);
        guard += 1;
      }
    }
    return map;
  }, [year, events, calendarsById]);

  const months = useMemo(() => {
    return MONTH_NAMES_FULL.map((name, monthIndex) => ({
      name,
      monthIndex,
      cells: getMonthGrid(year, monthIndex, settings.weekStartsOn, { fixedSixRows: true }),
    }));
  }, [year, settings.weekStartsOn]);

  const selectedDayCount = eventDatesMap[selectedDate]?.length || 0;

  return (
    <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
      {/* Quick Selected Date Strip */}
      <div className="px-4 py-2 border-b border-[var(--os-separator)] flex items-center justify-between gap-2 text-[12px] bg-black/[0.015] dark:bg-white/[0.015] shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <span className="font-semibold truncate">{formatFriendlyDate(selectedDate)}</span>
          <span className="text-[11px] opacity-60">
            {selectedDayCount === 0
              ? "No events"
              : `${selectedDayCount} event${selectedDayCount > 1 ? "s" : ""}`}
          </span>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setViewMode("day")}
            className="px-2.5 py-1 rounded-[7px] bg-black/[0.05] dark:bg-white/[0.08] hover:bg-black/[0.09] dark:hover:bg-white/[0.14] text-[11px] font-semibold"
          >
            Open Day
          </button>
          <button
            type="button"
            onClick={() => openCreateEventModal({ startDate: selectedDate, endDate: selectedDate })}
            className="px-2.5 py-1 rounded-[7px] bg-[var(--accent-primary)] text-white text-[11px] font-semibold flex items-center gap-1"
          >
            <Plus className="w-3 h-3" />
            Add
          </button>
        </div>
      </div>

      {/* 12 Months Grid */}
      <div className="flex-1 overflow-y-auto os-scroll p-3 sm:p-4">
        <div className="grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5">
          {months.map((m) => {
            const isCurrentMonth =
              todayParts && todayParts.year === year && todayParts.monthIndex === m.monthIndex;

            return (
              <section
                key={m.name}
                aria-label={`${m.name} ${year}`}
                className={`p-2.5 rounded-[12px] border transition-colors ${
                  isCurrentMonth
                    ? "border-[#ff3b30]/40 bg-[#ff3b30]/[0.03]"
                    : "border-[var(--os-separator)] bg-black/[0.015] dark:bg-white/[0.02]"
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    setSelectedDate(formatIsoParts(year, m.monthIndex, 1));
                    setViewMode("month");
                  }}
                  className={`text-left text-[13px] font-bold mb-1.5 px-1 hover:underline ${
                    isCurrentMonth ? "text-[#ff3b30]" : ""
                  }`}
                >
                  {m.name}
                </button>

                <div className="grid grid-cols-7 text-center mb-0.5">
                  {weekdays.map((wd, idx) => (
                    <div
                      key={`${m.monthIndex}-wd-${idx}`}
                      className={`text-[9.5px] font-semibold py-0.5 ${
                        wd.isWeekend ? "opacity-40" : "opacity-60"
                      }`}
                    >
                      {wd.label}
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-7 gap-y-0.5 text-center">
                  {m.cells.map((cell) => {
                    if (!cell.inMonth) {
                      return <div key={`${m.monthIndex}-${cell.iso}`} className="h-5" />;
                    }
                    const isToday = cell.iso === todayIso;
                    const isSelected = cell.iso === selectedDate;
                    const colors = eventDatesMap[cell.iso];

                    return (
                      <button
                        key={cell.iso}
                        type="button"
                        onClick={() => setSelectedDate(cell.iso)}
                        onDoubleClick={() => {
                          setSelectedDate(cell.iso);
                          setViewMode("day");
                        }}
                        aria-label={cell.iso}
                        aria-pressed={isSelected}
                        className={`relative h-5 w-5 mx-auto rounded-full flex items-center justify-center text-[10.5px] tabular-nums transition-colors ${
                          isToday
                            ? "bg-[#ff3b30] text-white font-bold"
                            : isSelected
                            ? "bg-[var(--accent-primary)] text-white font-semibold"
                            : colors
                            ? "font-semibold hover:bg-black/8 dark:hover:bg-white/12"
                            : "opacity-80 hover:bg-black/8 dark:hover:bg-white/12"
                        }`}
                      >
                        <span>{cell.day}</span>
                        {colors && !isToday && !isSelected && (
                          <span
                            className="absolute bottom-0 w-1 h-1 rounded-full"
                            style={{ backgroundColor: colors[0] }}
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      </div>
    </div>
  );
}
