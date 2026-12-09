import {
  addDays,
  addMonths,
  addYears,
  diffDays,
  getIsoParts,
  getMinutesOfDay,
  isValidIsoDate,
} from "./dateUtils.js";

export const RECURRENCE_OPTIONS = [
  { value: "none", label: "Never" },
  { value: "daily", label: "Every Day" },
  { value: "weekly", label: "Every Week" },
  { value: "biweekly", label: "Every 2 Weeks" },
  { value: "monthly", label: "Every Month" },
  { value: "yearly", label: "Every Year" },
  { value: "custom", label: "Custom..." },
];

export const REMINDER_OPTIONS = [
  { value: "none", label: "None", minutes: null },
  { value: "0", label: "At time of event", minutes: 0 },
  { value: "5", label: "5 minutes before", minutes: 5 },
  { value: "15", label: "15 minutes before", minutes: 15 },
  { value: "30", label: "30 minutes before", minutes: 30 },
  { value: "60", label: "1 hour before", minutes: 60 },
  { value: "1440", label: "1 day before", minutes: 1440 },
];

export function normalizeRecurrence(recurrence) {
  if (!recurrence || recurrence === "none" || recurrence.freq === "none") {
    return { freq: "none", interval: 1, unit: "days", until: null, count: null, excludedDates: [], overrides: {} };
  }
  const freq = recurrence.freq || "none";
  let interval = Math.max(1, Number(recurrence.interval) || 1);
  let unit = recurrence.unit || "days";

  if (freq === "daily") unit = "days";
  else if (freq === "weekly") unit = "weeks";
  else if (freq === "biweekly") {
    unit = "weeks";
    interval = 2;
  } else if (freq === "monthly") unit = "months";
  else if (freq === "yearly") unit = "years";

  return {
    freq,
    interval,
    unit,
    until: isValidIsoDate(recurrence.until) ? recurrence.until : null,
    count: recurrence.count ? Math.max(1, Number(recurrence.count)) : null,
    excludedDates: Array.isArray(recurrence.excludedDates) ? recurrence.excludedDates : [],
    overrides:
      recurrence.overrides && typeof recurrence.overrides === "object" ? recurrence.overrides : {},
  };
}

export function formatRecurrenceSummary(recurrence) {
  const norm = normalizeRecurrence(recurrence);
  if (norm.freq === "none") return "Does not repeat";
  if (norm.freq === "daily") return norm.interval === 1 ? "Every day" : `Every ${norm.interval} days`;
  if (norm.freq === "weekly") return norm.interval === 1 ? "Every week" : `Every ${norm.interval} weeks`;
  if (norm.freq === "biweekly") return "Every 2 weeks";
  if (norm.freq === "monthly") return norm.interval === 1 ? "Every month" : `Every ${norm.interval} months`;
  if (norm.freq === "yearly") return norm.interval === 1 ? "Every year" : `Every ${norm.interval} years`;
  if (norm.freq === "custom") {
    const unitLabel = norm.interval === 1 ? norm.unit.replace(/s$/, "") : norm.unit;
    return `Every ${norm.interval} ${unitLabel}`;
  }
  return "Repeats";
}

function advanceOccurrence(originStartIso, stepIndex, norm) {
  const originParts = getIsoParts(originStartIso);
  const preferredDay = originParts ? originParts.day : 1;

  if (norm.unit === "days") {
    return addDays(originStartIso, stepIndex * norm.interval);
  }
  if (norm.unit === "weeks") {
    return addDays(originStartIso, stepIndex * norm.interval * 7);
  }
  if (norm.unit === "months") {
    return addMonths(originStartIso, stepIndex * norm.interval, preferredDay);
  }
  if (norm.unit === "years") {
    return addYears(originStartIso, stepIndex * norm.interval, preferredDay);
  }
  return addDays(originStartIso, stepIndex * norm.interval);
}

/**
 * Generates occurrence start dates for a single event within [rangeStartIso, rangeEndIso].
 * Jumps mathematically near rangeStartIso for long-running recurrences so we never iterate thousands of unused dates.
 */
export function generateOccurrenceStartDates(event, rangeStartIso, rangeEndIso, maxIterations = 600) {
  if (!event || !isValidIsoDate(event.startDate)) return [];
  const norm = normalizeRecurrence(event.recurrence);
  const durationDays = Math.max(0, diffDays(event.startDate, event.endDate || event.startDate));

  if (norm.freq === "none") {
    const endIso = event.endDate || event.startDate;
    if (endIso < rangeStartIso || event.startDate > rangeEndIso) return [];
    return [{ occurrenceStartIso: event.startDate, index: 0 }];
  }

  const effectiveEnd = norm.until && norm.until < rangeEndIso ? norm.until : rangeEndIso;
  if (effectiveEnd < event.startDate) return [];

  // Estimate starting step index so we jump close to rangeStartIso - durationDays
  const searchFloorIso = addDays(rangeStartIso, -durationDays);
  let stepIndex = 0;

  if (searchFloorIso > event.startDate) {
    const daysDelta = diffDays(event.startDate, searchFloorIso);
    if (norm.unit === "days") {
      stepIndex = Math.max(0, Math.floor(daysDelta / norm.interval) - 1);
    } else if (norm.unit === "weeks") {
      stepIndex = Math.max(0, Math.floor(daysDelta / (norm.interval * 7)) - 1);
    } else if (norm.unit === "months") {
      const approxMonths = Math.floor(daysDelta / 31);
      stepIndex = Math.max(0, Math.floor(approxMonths / norm.interval) - 1);
    } else if (norm.unit === "years") {
      const approxYears = Math.floor(daysDelta / 366);
      stepIndex = Math.max(0, Math.floor(approxYears / norm.interval) - 1);
    }
  }

  const excluded = new Set(norm.excludedDates);
  const results = [];
  let safety = 0;

  while (safety < maxIterations) {
    safety += 1;
    if (norm.count && stepIndex >= norm.count) break;

    const occStartIso = advanceOccurrence(event.startDate, stepIndex, norm);
    if (occStartIso > effectiveEnd) break;

    const occEndIso = addDays(occStartIso, durationDays);
    if (occEndIso >= rangeStartIso && !excluded.has(occStartIso)) {
      results.push({ occurrenceStartIso: occStartIso, index: stepIndex });
    }
    stepIndex += 1;
  }

  return results;
}

/**
 * Expands all visible events into occurrence instances for [rangeStartIso, rangeEndIso].
 */
export function expandEventsForRange(
  events = [],
  calendarsById = {},
  rangeStartIso,
  rangeEndIso,
  { includeHiddenCalendars = false } = {}
) {
  const occurrences = [];

  for (const event of events) {
    const calendar = calendarsById[event.calendarId];
    if (!includeHiddenCalendars && calendar && calendar.isVisible === false) {
      continue;
    }

    const norm = normalizeRecurrence(event.recurrence);
    const isRecurring = norm.freq !== "none";
    const baseDurationDays = Math.max(0, diffDays(event.startDate, event.endDate || event.startDate));
    const occStarts = generateOccurrenceStartDates(event, rangeStartIso, rangeEndIso);

    for (const { occurrenceStartIso } of occStarts) {
      const override = norm.overrides[occurrenceStartIso] || null;
      const merged = override ? { ...event, ...override } : event;
      const startIso = override?.startDate || occurrenceStartIso;
      const endIso =
        override?.endDate ||
        addDays(occurrenceStartIso, baseDurationDays);
      const startTime = merged.isAllDay ? "00:00" : merged.startTime || "09:00";
      const endTime = merged.isAllDay ? "23:59" : merged.endTime || "10:00";

      occurrences.push({
        ...merged,
        eventId: event.id,
        occurrenceDate: occurrenceStartIso,
        occurrenceId: isRecurring ? `${event.id}::${occurrenceStartIso}` : event.id,
        isRecurring,
        isOverridden: Boolean(override),
        startDate: startIso,
        endDate: endIso,
        startTime,
        endTime,
        effectiveColor: merged.color || calendar?.color || "#007aff",
        calendarName: calendar?.name || "Calendar",
      });
    }
  }

  return occurrences.sort((a, b) => {
    if (a.startDate !== b.startDate) return a.startDate.localeCompare(b.startDate);
    if (a.isAllDay !== b.isAllDay) return a.isAllDay ? -1 : 1;
    return (a.startTime || "").localeCompare(b.startTime || "");
  });
}

/**
 * Maps expanded occurrences into per-day segments for Day / Week / Month views,
 * properly splitting midnight-crossing and multi-day events across each day they touch.
 */
export function buildDaySegmentsMap(occurrences, rangeStartIso, rangeEndIso) {
  const map = {};

  for (const occ of occurrences) {
    const clampedStart = occ.startDate < rangeStartIso ? rangeStartIso : occ.startDate;
    const clampedEnd = occ.endDate > rangeEndIso ? rangeEndIso : occ.endDate;
    const spanDays = diffDays(occ.startDate, occ.endDate);

    let cursor = clampedStart;
    let guard = 0;
    while (cursor <= clampedEnd && guard < 400) {
      guard += 1;
      if (!map[cursor]) map[cursor] = [];

      const isStartDay = cursor === occ.startDate;
      const isEndDay = cursor === occ.endDate;

      let segmentStartMin = 0;
      let segmentEndMin = 1440;

      if (occ.isAllDay || spanDays >= 1) {
        // Multi-day timed events show in the all-day banner or partial day segments:
        // If single midnight-crossing event (spanDays === 1 and not isAllDay), keep timed segments on both days!
        if (!occ.isAllDay && spanDays === 1) {
          segmentStartMin = isStartDay ? getMinutesOfDay(occ.startTime) : 0;
          segmentEndMin = isEndDay ? Math.max(15, getMinutesOfDay(occ.endTime)) : 1440;
        }
      } else {
        segmentStartMin = getMinutesOfDay(occ.startTime);
        segmentEndMin = Math.max(segmentStartMin + 15, getMinutesOfDay(occ.endTime));
      }

      const renderAsAllDayRow = occ.isAllDay || (!occ.isAllDay && spanDays > 1);

      map[cursor].push({
        ...occ,
        segmentDate: cursor,
        isStartDay,
        isEndDay,
        isMultiDay: spanDays >= 1,
        renderAsAllDayRow,
        segmentStartMin,
        segmentEndMin,
      });

      cursor = addDays(cursor, 1);
    }
  }

  // Sort each day's segments cleanly
  for (const key of Object.keys(map)) {
    map[key].sort((a, b) => {
      if (a.renderAsAllDayRow !== b.renderAsAllDayRow) return a.renderAsAllDayRow ? -1 : 1;
      if (a.segmentStartMin !== b.segmentStartMin) return a.segmentStartMin - b.segmentStartMin;
      return (b.segmentEndMin - b.segmentStartMin) - (a.segmentEndMin - a.segmentStartMin);
    });
  }

  return map;
}

/**
 * Computes non-overlapping column layout for timed events on a single day (Week / Day views).
 */
export function layoutOverlappingSegments(timedSegments = []) {
  if (!timedSegments.length) return [];

  const sorted = [...timedSegments].sort((a, b) => {
    if (a.segmentStartMin !== b.segmentStartMin) return a.segmentStartMin - b.segmentStartMin;
    return b.segmentEndMin - a.segmentEndMin;
  });

  // Group into connected overlap clusters
  const clusters = [];
  let currentCluster = [];
  let clusterEnd = -1;

  for (const seg of sorted) {
    if (currentCluster.length === 0 || seg.segmentStartMin < clusterEnd) {
      currentCluster.push(seg);
      clusterEnd = Math.max(clusterEnd, seg.segmentEndMin);
    } else {
      clusters.push(currentCluster);
      currentCluster = [seg];
      clusterEnd = seg.segmentEndMin;
    }
  }
  if (currentCluster.length > 0) clusters.push(currentCluster);

  const positioned = [];

  for (const cluster of clusters) {
    const columnEnds = [];
    const assignments = [];

    for (const seg of cluster) {
      let assignedCol = -1;
      for (let c = 0; c < columnEnds.length; c++) {
        if (columnEnds[c] <= seg.segmentStartMin) {
          assignedCol = c;
          columnEnds[c] = seg.segmentEndMin;
          break;
        }
      }
      if (assignedCol === -1) {
        assignedCol = columnEnds.length;
        columnEnds.push(seg.segmentEndMin);
      }
      assignments.push({ seg, col: assignedCol });
    }

    const totalCols = Math.max(1, columnEnds.length);
    for (const { seg, col } of assignments) {
      positioned.push({
        ...seg,
        layoutCol: col,
        layoutTotalCols: totalCols,
      });
    }
  }

  return positioned;
}
