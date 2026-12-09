import { useMemo } from "react";
import { Calendar as CalendarIcon, MapPin, Repeat, SearchX, X } from "lucide-react";
import { useDesktopStore } from "../../../store/desktopStore";
import { formatDisplayTime, formatFriendlyDate } from "../engine/dateUtils";
import { formatRecurrenceSummary } from "../engine/recurrenceEngine";
import { searchCalendarEvents } from "../engine/searchEngine";
import { useCalendarStore } from "../store/calendarStore";

export default function SearchResultsPanel() {
  const searchQuery = useCalendarStore((s) => s.searchQuery);
  const events = useCalendarStore((s) => s.events);
  const calendars = useCalendarStore((s) => s.calendars);
  const setSearchQuery = useCalendarStore((s) => s.setSearchQuery);
  const setSelectedDate = useCalendarStore((s) => s.setSelectedDate);
  const setViewMode = useCalendarStore((s) => s.setViewMode);
  const selectOccurrence = useCalendarStore((s) => s.selectOccurrence);

  const use24Hour = useDesktopStore((s) => s.use24Hour);

  const results = useMemo(
    () => searchCalendarEvents(events, calendars, searchQuery),
    [events, calendars, searchQuery]
  );

  if (!searchQuery.trim()) return null;

  return (
    <div
      role="region"
      aria-label="Search results"
      className="flex-1 min-h-0 flex flex-col overflow-hidden bg-[var(--surface-primary)]"
    >
      <div className="px-4 py-2.5 border-b border-[var(--os-separator)] flex items-center justify-between">
        <div className="text-[12.5px] font-semibold">
          Search Results for “{searchQuery.trim()}”{" "}
          <span className="opacity-55 font-normal">({results.length})</span>
        </div>
        <button
          type="button"
          onClick={() => setSearchQuery("")}
          className="text-[11.5px] font-medium px-2 py-0.5 rounded-md hover:bg-black/6 dark:hover:bg-white/10 flex items-center gap-1"
        >
          <X className="w-3 h-3" />
          <span>Close Search</span>
        </button>
      </div>

      <div className="flex-1 overflow-y-auto os-scroll p-3 sm:p-4">
        {results.length === 0 ? (
          <div className="h-full min-h-[220px] flex flex-col items-center justify-center text-center opacity-65">
            <SearchX className="w-9 h-9 mb-2 opacity-50" />
            <div className="text-[14px] font-semibold">No Matching Events</div>
            <p className="text-[12px] mt-1 max-w-xs">
              Try searching by event title, location, notes, or calendar name.
            </p>
          </div>
        ) : (
          <div className="space-y-1.5 max-w-2xl mx-auto">
            {results.map((occ) => (
              <button
                key={occ.occurrenceId}
                type="button"
                onClick={() => {
                  setSelectedDate(occ.startDate);
                  setViewMode("day");
                  selectOccurrence(occ);
                  setSearchQuery("");
                }}
                className="w-full text-left p-3 rounded-[12px] border border-[var(--os-separator)] bg-black/[0.02] dark:bg-white/[0.03] hover:bg-black/[0.05] dark:hover:bg-white/[0.07] transition-colors flex items-start justify-between gap-3"
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  <span
                    className="w-3 h-3 rounded-full mt-1 shrink-0"
                    style={{ backgroundColor: occ.effectiveColor }}
                  />
                  <div className="min-w-0">
                    <div className="text-[13.5px] font-semibold truncate">{occ.title}</div>
                    <div className="text-[11.5px] opacity-70 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 mt-0.5">
                      <span className="inline-flex items-center gap-1">
                        <CalendarIcon className="w-3 h-3" />
                        {formatFriendlyDate(occ.startDate)}
                      </span>
                      <span>
                        {occ.isAllDay
                          ? "All Day"
                          : `${formatDisplayTime(occ.startTime, use24Hour)} – ${formatDisplayTime(
                              occ.endTime,
                              use24Hour
                            )}`}
                      </span>
                      {occ.location && (
                        <span className="inline-flex items-center gap-1 truncate">
                          <MapPin className="w-3 h-3" />
                          {occ.location}
                        </span>
                      )}
                      {occ.isRecurring && (
                        <span className="inline-flex items-center gap-1 text-[var(--accent-primary)]">
                          <Repeat className="w-3 h-3" />
                          {formatRecurrenceSummary(occ.recurrence)}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <span
                  className="text-[10.5px] font-semibold px-2 py-0.5 rounded-full shrink-0"
                  style={{
                    backgroundColor: `${occ.effectiveColor}20`,
                    color: occ.effectiveColor,
                  }}
                >
                  {occ.calendarName}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
