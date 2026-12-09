import { addDays, combineDateTime, formatDisplayTime, toIsoDate } from "./dateUtils.js";
import { expandEventsForRange } from "./recurrenceEngine.js";

export function parseReminderMinutes(reminderValue) {
  if (reminderValue === null || reminderValue === undefined || reminderValue === "none" || reminderValue === "") {
    return null;
  }
  const num = Number(reminderValue);
  if (!Number.isFinite(num) || num < 0) return null;
  return num;
}

export function formatReminderLabel(reminderValue) {
  const mins = parseReminderMinutes(reminderValue);
  if (mins === null) return "None";
  if (mins === 0) return "At time of event";
  if (mins < 60) return `${mins} minutes before`;
  if (mins === 60) return "1 hour before";
  if (mins === 1440) return "1 day before";
  if (mins % 1440 === 0) return `${mins / 1440} days before`;
  if (mins % 60 === 0) return `${mins / 60} hours before`;
  return `${mins} minutes before`;
}

export function computeReminderTriggerMs(occurrence) {
  const mins = parseReminderMinutes(occurrence.reminder);
  if (mins === null) return null;
  const startDateObj = occurrence.isAllDay
    ? combineDateTime(occurrence.startDate, "09:00")
    : combineDateTime(occurrence.startDate, occurrence.startTime || "09:00");
  if (Number.isNaN(startDateObj.getTime())) return null;
  return startDateObj.getTime() - mins * 60 * 1000;
}

/**
 * Evaluates due reminders for a given timestamp `nowMs`.
 * Returns notification payloads for occurrences whose trigger time has arrived
 * and whose event hasn't expired far in the past.
 */
export function evaluateDueReminders({
  events,
  calendarsById,
  nowMs = Date.now(),
  dismissedReminders = [],
  snoozedUntil = {},
  activeReminderKeys = [],
  use24Hour = false,
}) {
  const now = new Date(nowMs);
  const todayIso = toIsoDate(now);
  const rangeStart = addDays(todayIso, -1);
  const rangeEnd = addDays(todayIso, 2);

  const occurrences = expandEventsForRange(events, calendarsById, rangeStart, rangeEnd, {
    includeHiddenCalendars: false,
  });

  const dismissedSet = new Set(dismissedReminders);
  const activeSet = new Set(activeReminderKeys);
  const due = [];

  for (const occ of occurrences) {
    const mins = parseReminderMinutes(occ.reminder);
    if (mins === null) continue;

    const reminderKey = `${occ.eventId}::${occ.occurrenceDate}::${mins}`;
    if (dismissedSet.has(reminderKey) || activeSet.has(reminderKey)) continue;

    const snoozeWake = snoozedUntil[reminderKey];
    if (snoozeWake && nowMs < snoozeWake) continue;

    const triggerMs = computeReminderTriggerMs(occ);
    if (triggerMs === null) continue;

    const eventEndObj = occ.isAllDay
      ? combineDateTime(occ.endDate || occ.startDate, "23:59")
      : combineDateTime(occ.endDate || occ.startDate, occ.endTime || "23:59");
    const expirationMs = eventEndObj.getTime() + 60 * 60 * 1000;

    // Trigger if we are past triggerMs (or snoozeWake) and within event active window
    const effectiveTrigger = snoozeWake || triggerMs;
    if (nowMs >= effectiveTrigger && nowMs <= expirationMs) {
      const timeLabel = occ.isAllDay
        ? "All Day"
        : `${formatDisplayTime(occ.startTime, use24Hour)} – ${formatDisplayTime(occ.endTime, use24Hour)}`;

      due.push({
        id: reminderKey,
        reminderKey,
        eventId: occ.eventId,
        occurrenceDate: occ.occurrenceDate,
        occurrence: occ,
        title: occ.title,
        location: occ.location || "",
        timeLabel,
        calendarName: occ.calendarName,
        color: occ.effectiveColor,
        firedAt: nowMs,
      });
    }
  }

  return due;
}
