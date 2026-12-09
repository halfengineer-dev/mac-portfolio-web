import { addDays, toIsoDate } from "./dateUtils.js";
import { expandEventsForRange, normalizeRecurrence } from "./recurrenceEngine.js";

/**
 * Searches events by title, location, notes, or calendar name.
 * For recurring events, resolves the next upcoming (or most recent) occurrence so
 * selecting a result navigates cleanly to a real date.
 */
export function searchCalendarEvents(events = [], calendars = [], query = "", referenceDate = new Date()) {
  const q = String(query || "").trim().toLowerCase();
  if (!q) return [];

  const calendarsById = Object.fromEntries(calendars.map((c) => [c.id, c]));
  const todayIso = toIsoDate(referenceDate);
  const windowStart = addDays(todayIso, -180);
  const windowEnd = addDays(todayIso, 365);

  const matchingEvents = events.filter((evt) => {
    const cal = calendarsById[evt.calendarId];
    if (cal && cal.isVisible === false) return false;
    const haystack = [
      evt.title,
      evt.location,
      evt.notes,
      cal?.name || "",
    ]
      .join(" ")
      .toLowerCase();
    return haystack.includes(q);
  });

  if (matchingEvents.length === 0) return [];

  const results = [];
  for (const evt of matchingEvents) {
    const cal = calendarsById[evt.calendarId];
    const norm = normalizeRecurrence(evt.recurrence);
    if (norm.freq === "none") {
      results.push({
        ...evt,
        eventId: evt.id,
        occurrenceDate: evt.startDate,
        occurrenceId: evt.id,
        isRecurring: false,
        effectiveColor: evt.color || cal?.color || "#007aff",
        calendarName: cal?.name || "Calendar",
      });
    } else {
      const occs = expandEventsForRange([evt], calendarsById, windowStart, windowEnd);
      const upcoming = occs.find((o) => o.endDate >= todayIso) || occs[occs.length - 1];
      if (upcoming) {
        results.push(upcoming);
      } else {
        results.push({
          ...evt,
          eventId: evt.id,
          occurrenceDate: evt.startDate,
          occurrenceId: `${evt.id}::${evt.startDate}`,
          isRecurring: true,
          effectiveColor: evt.color || cal?.color || "#007aff",
          calendarName: cal?.name || "Calendar",
        });
      }
    }
  }

  return results.sort((a, b) => {
    const aUpcoming = a.startDate >= todayIso ? 0 : 1;
    const bUpcoming = b.startDate >= todayIso ? 0 : 1;
    if (aUpcoming !== bUpcoming) return aUpcoming - bUpcoming;
    if (a.startDate !== b.startDate) return a.startDate.localeCompare(b.startDate);
    return (a.startTime || "").localeCompare(b.startTime || "");
  });
}
