/**
 * Local-time calendar date & time utilities.
 * Uses local calendar components and UTC-noon / Date.UTC for day arithmetic
 * to avoid UTC off-by-one bugs and DST 23h/25h day-count drift.
 */

export const WEEKDAY_NAMES_SHORT_SUN = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
export const WEEKDAY_NAMES_NARROW_SUN = ["S", "M", "T", "W", "T", "F", "S"];
export const WEEKDAY_NAMES_FULL_SUN = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

export const MONTH_NAMES_FULL = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

export const MONTH_NAMES_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const TIME_24_RE = /^(\d{1,2}):(\d{2})$/;

export function isValidIsoDate(iso) {
  if (typeof iso !== "string") return false;
  const match = ISO_DATE_RE.exec(iso.trim());
  if (!match) return false;
  const y = Number(match[1]);
  const m = Number(match[2]);
  const d = Number(match[3]);
  if (m < 1 || m > 12 || d < 1) return false;
  return d <= getDaysInMonth(y, m - 1);
}

export function toIsoDate(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function formatIsoParts(year, monthIndex, day) {
  return `${year}-${String(monthIndex + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function parseIsoDate(iso) {
  const match = ISO_DATE_RE.exec(String(iso || "").trim());
  if (!match) return new Date(NaN);
  const y = Number(match[1]);
  const m = Number(match[2]) - 1;
  const d = Number(match[3]);
  return new Date(y, m, d, 0, 0, 0, 0);
}

export function getIsoParts(iso) {
  const match = ISO_DATE_RE.exec(String(iso || "").trim());
  if (!match) return null;
  return {
    year: Number(match[1]),
    monthIndex: Number(match[2]) - 1,
    day: Number(match[3]),
  };
}

export function isLeapYear(year) {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

export function getDaysInMonth(year, monthIndex) {
  // monthIndex: 0..11
  const normalizedYear = year + Math.floor(monthIndex / 12);
  const normalizedMonth = ((monthIndex % 12) + 12) % 12;
  if (normalizedMonth === 1) return isLeapYear(normalizedYear) ? 29 : 28;
  return [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][normalizedMonth];
}

export function addDays(iso, deltaDays) {
  const parts = getIsoParts(iso);
  if (!parts) return iso;
  const d = new Date(Date.UTC(parts.year, parts.monthIndex, parts.day + deltaDays, 12, 0, 0));
  return formatIsoParts(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
}

export function addMonths(iso, deltaMonths, preferredDay = null) {
  const parts = getIsoParts(iso);
  if (!parts) return iso;
  const targetDay = preferredDay ?? parts.day;
  const totalMonths = parts.year * 12 + parts.monthIndex + deltaMonths;
  const nextYear = Math.floor(totalMonths / 12);
  const nextMonth = ((totalMonths % 12) + 12) % 12;
  const maxDay = getDaysInMonth(nextYear, nextMonth);
  return formatIsoParts(nextYear, nextMonth, Math.min(targetDay, maxDay));
}

export function addYears(iso, deltaYears, preferredDay = null) {
  const parts = getIsoParts(iso);
  if (!parts) return iso;
  const targetDay = preferredDay ?? parts.day;
  const nextYear = parts.year + deltaYears;
  const maxDay = getDaysInMonth(nextYear, parts.monthIndex);
  return formatIsoParts(nextYear, parts.monthIndex, Math.min(targetDay, maxDay));
}

/**
 * Pure calendar day difference (b - a) independent of DST transitions.
 */
export function diffDays(aIso, bIso) {
  const a = getIsoParts(aIso);
  const b = getIsoParts(bIso);
  if (!a || !b) return 0;
  const utcA = Date.UTC(a.year, a.monthIndex, a.day);
  const utcB = Date.UTC(b.year, b.monthIndex, b.day);
  return Math.round((utcB - utcA) / 86400000);
}

export function getWeekdayIndex(iso) {
  const parts = getIsoParts(iso);
  if (!parts) return 0;
  return new Date(Date.UTC(parts.year, parts.monthIndex, parts.day)).getUTCDay();
}

export function getOrderedWeekdays(weekStartsOn = 0, format = "short") {
  const source =
    format === "narrow"
      ? WEEKDAY_NAMES_NARROW_SUN
      : format === "full"
      ? WEEKDAY_NAMES_FULL_SUN
      : WEEKDAY_NAMES_SHORT_SUN;
  const start = weekStartsOn === 1 ? 1 : 0;
  return Array.from({ length: 7 }, (_, i) => {
    const weekday = (start + i) % 7;
    return {
      weekday,
      label: source[weekday],
      isWeekend: weekday === 0 || weekday === 6,
    };
  });
}

export function getMonthGrid(year, monthIndex, weekStartsOn = 0, { fixedSixRows = false } = {}) {
  const firstOfMonthIso = formatIsoParts(year, monthIndex, 1);
  const firstWeekday = getWeekdayIndex(firstOfMonthIso);
  const start = weekStartsOn === 1 ? 1 : 0;
  const leadingDays = (firstWeekday - start + 7) % 7;
  const daysInMonth = getDaysInMonth(year, monthIndex);

  const totalCells = fixedSixRows ? 42 : Math.ceil((leadingDays + daysInMonth) / 7) * 7;
  const gridStartIso = addDays(firstOfMonthIso, -leadingDays);

  const cells = [];
  for (let i = 0; i < totalCells; i++) {
    const iso = addDays(gridStartIso, i);
    const p = getIsoParts(iso);
    const weekday = getWeekdayIndex(iso);
    cells.push({
      iso,
      year: p.year,
      monthIndex: p.monthIndex,
      day: p.day,
      inMonth: p.year === year && p.monthIndex === monthIndex,
      weekday,
      isWeekend: weekday === 0 || weekday === 6,
    });
  }
  return cells;
}

export function getWeekStartIso(iso, weekStartsOn = 0) {
  const weekday = getWeekdayIndex(iso);
  const start = weekStartsOn === 1 ? 1 : 0;
  const diff = (weekday - start + 7) % 7;
  return addDays(iso, -diff);
}

export function getWeekDays(selectedIso, weekStartsOn = 0) {
  const startIso = getWeekStartIso(selectedIso, weekStartsOn);
  return Array.from({ length: 7 }, (_, i) => {
    const iso = addDays(startIso, i);
    const p = getIsoParts(iso);
    const weekday = getWeekdayIndex(iso);
    return {
      iso,
      year: p.year,
      monthIndex: p.monthIndex,
      day: p.day,
      weekday,
      shortName: WEEKDAY_NAMES_SHORT_SUN[weekday],
      fullName: WEEKDAY_NAMES_FULL_SUN[weekday],
      isWeekend: weekday === 0 || weekday === 6,
    };
  });
}

export function parseTime24(timeStr = "09:00") {
  const match = TIME_24_RE.exec(String(timeStr || "").trim());
  if (!match) return { hours: 9, minutes: 0 };
  const hours = Math.max(0, Math.min(23, Number(match[1])));
  const minutes = Math.max(0, Math.min(59, Number(match[2])));
  return { hours, minutes };
}

export function formatTime24(hours, minutes) {
  const h = Math.max(0, Math.min(23, Math.floor(hours)));
  const m = Math.max(0, Math.min(59, Math.floor(minutes)));
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function minutesToTime24(totalMinutes) {
  const clamped = Math.max(0, Math.min(1439, Math.round(totalMinutes)));
  return formatTime24(Math.floor(clamped / 60), clamped % 60);
}

export function getMinutesOfDay(timeStr) {
  const { hours, minutes } = parseTime24(timeStr);
  return hours * 60 + minutes;
}

export function formatDisplayTime(timeStr, use24Hour = false) {
  const { hours, minutes } = parseTime24(timeStr);
  if (use24Hour) {
    return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
  }
  const period = hours >= 12 ? "PM" : "AM";
  const h12 = hours % 12 === 0 ? 12 : hours % 12;
  return `${h12}:${String(minutes).padStart(2, "0")} ${period}`;
}

export function formatHourLabel(hour, use24Hour = false) {
  if (use24Hour) return `${String(hour).padStart(2, "0")}:00`;
  if (hour === 0) return "12 AM";
  if (hour === 12) return "12 PM";
  return hour > 12 ? `${hour - 12} PM` : `${hour} AM`;
}

export function combineDateTime(isoDate, timeStr = "00:00") {
  const p = getIsoParts(isoDate);
  if (!p) return new Date(NaN);
  const { hours, minutes } = parseTime24(timeStr);
  return new Date(p.year, p.monthIndex, p.day, hours, minutes, 0, 0);
}

export function getEventDurationMinutes(event) {
  if (!event) return 0;
  if (event.isAllDay) {
    const days = Math.max(1, diffDays(event.startDate, event.endDate || event.startDate) + 1);
    return days * 1440;
  }
  const start = combineDateTime(event.startDate, event.startTime || "09:00");
  const end = combineDateTime(event.endDate || event.startDate, event.endTime || "10:00");
  return Math.max(0, Math.round((end.getTime() - start.getTime()) / 60000));
}

export function formatDurationLabel(minutes) {
  if (minutes <= 0) return "0m";
  if (minutes >= 1440) {
    const days = Math.round(minutes / 1440);
    return days === 1 ? "All day" : `${days} days`;
  }
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h > 0 && m > 0) return `${h}h ${m}m`;
  if (h > 0) return `${h} hr${h > 1 ? "s" : ""}`;
  return `${m} min`;
}

export function formatFriendlyDate(iso, options = {}) {
  const date = parseIsoDate(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
    ...options,
  }).format(date);
}

export function formatMonthYearTitle(iso) {
  const p = getIsoParts(iso);
  if (!p) return "";
  return `${MONTH_NAMES_FULL[p.monthIndex]} ${p.year}`;
}

export function sanitizeExternalUrl(url) {
  if (!url || typeof url !== "string") return null;
  const trimmed = url.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed.startsWith("http") ? trimmed : `https://${trimmed}`);
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return parsed.href;
    }
    return null;
  } catch {
    return null;
  }
}
