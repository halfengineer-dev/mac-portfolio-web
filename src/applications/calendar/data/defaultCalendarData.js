import { addDays, toIsoDate } from "../engine/dateUtils.js";

export const CALENDAR_COLOR_PALETTE = [
  { id: "blue", label: "Blue", hex: "#007aff" },
  { id: "green", label: "Green", hex: "#34c759" },
  { id: "purple", label: "Purple", hex: "#af52de" },
  { id: "red", label: "Red", hex: "#ff3b30" },
  { id: "orange", label: "Orange", hex: "#ff9500" },
  { id: "teal", label: "Teal", hex: "#30b0c7" },
  { id: "pink", label: "Pink", hex: "#ff2d55" },
  { id: "indigo", label: "Indigo", hex: "#5856d6" },
];

export const DEFAULT_CALENDAR_SETTINGS = {
  weekStartsOn: 0, // 0 = Sunday, 1 = Monday
  defaultView: "month",
  defaultReminderMinutes: 15,
  browserNotificationsEnabled: false,
};

export function createDefaultCalendars(now = new Date()) {
  const ts = now.toISOString();
  return [
    {
      id: "cal-personal",
      name: "Personal",
      color: "#007aff",
      isVisible: true,
      isDefault: true,
      createdAt: ts,
      updatedAt: ts,
    },
    {
      id: "cal-work",
      name: "Work",
      color: "#34c759",
      isVisible: true,
      isDefault: false,
      createdAt: ts,
      updatedAt: ts,
    },
    {
      id: "cal-projects",
      name: "Projects",
      color: "#af52de",
      isVisible: true,
      isDefault: false,
      createdAt: ts,
      updatedAt: ts,
    },
    {
      id: "cal-important",
      name: "Important Dates",
      color: "#ff3b30",
      isVisible: true,
      isDefault: false,
      createdAt: ts,
      updatedAt: ts,
    },
  ];
}

/**
 * Generates realistic portfolio-themed sample events anchored relative to the
 * visitor's current local date. Clearly marked as sample events and fully editable/deletable.
 */
export function createSampleEvents(now = new Date()) {
  const today = toIsoDate(now);
  const tomorrow = addDays(today, 1);
  const inThreeDays = addDays(today, 3);
  const inFiveDays = addDays(today, 5);
  const twoDaysAgo = addDays(today, -2);
  const ts = now.toISOString();

  return [
    {
      id: "sample-evt-portfolio-dev",
      title: "Portfolio Development (Sample)",
      location: "Ludhiana Studio · Local Workspace",
      startDate: today,
      endDate: today,
      startTime: "10:00",
      endTime: "11:30",
      isAllDay: false,
      calendarId: "cal-projects",
      color: null,
      notes: "Sample portfolio event: Refining macOS Tahoe Liquid Glass surfaces and interactive apps.",
      url: "https://souravdubey.dev",
      reminder: "15",
      recurrence: { freq: "none" },
      recurrenceId: null,
      isSample: true,
      createdAt: ts,
      updatedAt: ts,
    },
    {
      id: "sample-evt-coding-session",
      title: "Coding Session — React Native & UI (Sample)",
      location: "Home Desk",
      startDate: today,
      endDate: today,
      startTime: "15:00",
      endTime: "16:30",
      isAllDay: false,
      calendarId: "cal-work",
      color: null,
      notes: "Sample event: Daily deep-work block for mobile gestures and TypeScript architecture.",
      url: "https://github.com/souravdubey",
      reminder: "15",
      recurrence: { freq: "daily", interval: 1, unit: "days", count: 14 },
      recurrenceId: "sample-evt-coding-session",
      isSample: true,
      createdAt: ts,
      updatedAt: ts,
    },
    {
      id: "sample-evt-project-review",
      title: "Project Review — Jikeleza & ChainVault (Sample)",
      location: "Portfolio Showcase",
      startDate: tomorrow,
      endDate: tomorrow,
      startTime: "14:00",
      endTime: "15:00",
      isAllDay: false,
      calendarId: "cal-projects",
      color: null,
      notes: "Sample event: Weekly milestone review of featured full-stack and Web3 repositories.",
      url: "https://github.com/souravdubey",
      reminder: "30",
      recurrence: { freq: "weekly", interval: 1, unit: "weeks" },
      recurrenceId: "sample-evt-project-review",
      isSample: true,
      createdAt: ts,
      updatedAt: ts,
    },
    {
      id: "sample-evt-personal-reminder",
      title: "Personal Reminder — Update Resume & Case Studies (Sample)",
      location: "",
      startDate: inThreeDays,
      endDate: inThreeDays,
      startTime: "09:00",
      endTime: "09:30",
      isAllDay: false,
      calendarId: "cal-personal",
      color: null,
      notes: "Sample personal reminder. You can edit or delete any sample event at any time.",
      url: "",
      reminder: "60",
      recurrence: { freq: "monthly", interval: 1, unit: "months" },
      recurrenceId: "sample-evt-personal-reminder",
      isSample: true,
      createdAt: ts,
      updatedAt: ts,
    },
    {
      id: "sample-evt-portfolio-milestone",
      title: "macOS Portfolio Launch Milestone (Sample)",
      location: "souravdubey.dev",
      startDate: inFiveDays,
      endDate: inFiveDays,
      startTime: "00:00",
      endTime: "23:59",
      isAllDay: true,
      calendarId: "cal-important",
      color: null,
      notes: "Sample annual milestone event in Important Dates.",
      url: "https://souravdubey.dev",
      reminder: "1440",
      recurrence: { freq: "yearly", interval: 1, unit: "years" },
      recurrenceId: "sample-evt-portfolio-milestone",
      isSample: true,
      createdAt: ts,
      updatedAt: ts,
    },
    {
      id: "sample-evt-design-audit",
      title: "Design System Accessibility Audit (Sample)",
      location: "Figma & Chrome DevTools",
      startDate: twoDaysAgo,
      endDate: twoDaysAgo,
      startTime: "11:00",
      endTime: "12:00",
      isAllDay: false,
      calendarId: "cal-work",
      color: null,
      notes: "Sample event: Keyboard focus rings, contrast checks, and reduced-motion verification.",
      url: "",
      reminder: "none",
      recurrence: { freq: "none" },
      recurrenceId: null,
      isSample: true,
      createdAt: ts,
      updatedAt: ts,
    },
  ];
}
