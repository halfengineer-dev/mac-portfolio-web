import assert from "node:assert/strict";
import test from "node:test";
import {
  addDays,
  addMonths,
  addYears,
  diffDays,
  getDaysInMonth,
  getMonthGrid,
  getWeekDays,
  isLeapYear,
  parseIsoDate,
  toIsoDate,
} from "../engine/dateUtils.js";
import {
  buildDaySegmentsMap,
  expandEventsForRange,
  layoutOverlappingSegments,
} from "../engine/recurrenceEngine.js";
import {
  CalendarPersistence,
  createMemoryStorageBackend,
} from "../engine/calendarStorage.js";
import { evaluateDueReminders } from "../engine/reminderEngine.js";
import { searchCalendarEvents } from "../engine/searchEngine.js";
import {
  setCalendarPersistenceForTests,
  useCalendarStore,
} from "../store/calendarStore.js";

test("Test 1: Date math handles leap years, month clamping, and local round-trip without UTC drift", () => {
  assert.equal(isLeapYear(2024), true);
  assert.equal(isLeapYear(2026), false);
  assert.equal(isLeapYear(2100), false);
  assert.equal(isLeapYear(2000), true);

  assert.equal(getDaysInMonth(2024, 1), 29);
  assert.equal(getDaysInMonth(2026, 1), 28);

  // Month clamping on 31st -> Feb 28 / 29
  assert.equal(addMonths("2026-01-31", 1), "2026-02-28");
  assert.equal(addMonths("2024-01-31", 1), "2024-02-29");
  assert.equal(addYears("2024-02-29", 1), "2025-02-28");

  // Local date parse/format round-trip
  const parsed = parseIsoDate("2026-12-08");
  assert.equal(parsed.getFullYear(), 2026);
  assert.equal(parsed.getMonth(), 11);
  assert.equal(parsed.getDate(), 8);
  assert.equal(toIsoDate(parsed), "2026-12-08");

  // DST-safe day diff across US spring forward & fall back boundaries
  assert.equal(diffDays("2026-03-07", "2026-03-09"), 2);
  assert.equal(diffDays("2026-10-31", "2026-11-02"), 2);
  assert.equal(addDays("2026-03-07", 2), "2026-03-09");
});

test("Test 2: Month grid and Week days respect Sunday-first vs Monday-first settings", () => {
  const sunGrid = getMonthGrid(2026, 11, 0, { fixedSixRows: true }); // Dec 2026 (Dec 1 = Tuesday)
  assert.equal(sunGrid.length, 42);
  assert.equal(sunGrid[0].weekday, 0); // Sunday
  assert.equal(sunGrid[0].iso, "2026-11-29");
  assert.equal(sunGrid[2].iso, "2026-12-01");

  const monGrid = getMonthGrid(2026, 11, 1, { fixedSixRows: true });
  assert.equal(monGrid.length, 42);
  assert.equal(monGrid[0].weekday, 1); // Monday
  assert.equal(monGrid[0].iso, "2026-11-30");
  assert.equal(monGrid[1].iso, "2026-12-01");

  const weekSun = getWeekDays("2026-12-08", 0);
  assert.equal(weekSun[0].iso, "2026-12-06");
  assert.equal(weekSun[6].iso, "2026-12-12");

  const weekMon = getWeekDays("2026-12-08", 1);
  assert.equal(weekMon[0].iso, "2026-12-07");
  assert.equal(weekMon[6].iso, "2026-12-13");
});

test("Test 3: Recurrence expansion generates accurate occurrences within visible range", () => {
  const calendarsById = {
    "cal-work": { id: "cal-work", name: "Work", color: "#34c759", isVisible: true },
  };
  const events = [
    {
      id: "rec-daily",
      title: "Standup",
      startDate: "2026-12-01",
      endDate: "2026-12-01",
      startTime: "09:30",
      endTime: "09:45",
      isAllDay: false,
      calendarId: "cal-work",
      recurrence: {
        freq: "daily",
        interval: 1,
        unit: "days",
        excludedDates: ["2026-12-03"],
      },
    },
    {
      id: "rec-biweekly",
      title: "Sprint Sync",
      startDate: "2026-11-10",
      endDate: "2026-11-10",
      startTime: "14:00",
      endTime: "15:00",
      isAllDay: false,
      calendarId: "cal-work",
      recurrence: { freq: "biweekly", interval: 2, unit: "weeks" },
    },
    {
      id: "rec-custom",
      title: "Every 3 Months",
      startDate: "2026-01-31",
      endDate: "2026-01-31",
      startTime: "10:00",
      endTime: "11:00",
      isAllDay: false,
      calendarId: "cal-work",
      recurrence: { freq: "custom", interval: 3, unit: "months" },
    },
  ];

  const decOccs = expandEventsForRange(events, calendarsById, "2026-12-01", "2026-12-10");
  const standupDates = decOccs.filter((o) => o.eventId === "rec-daily").map((o) => o.startDate);
  assert.deepEqual(standupDates, [
    "2026-12-01",
    "2026-12-02",
    "2026-12-04",
    "2026-12-05",
    "2026-12-06",
    "2026-12-07",
    "2026-12-08",
    "2026-12-09",
    "2026-12-10",
  ]);

  const sprintDates = decOccs.filter((o) => o.eventId === "rec-biweekly").map((o) => o.startDate);
  assert.deepEqual(sprintDates, ["2026-12-08"]);

  const qtrOccs = expandEventsForRange(events, calendarsById, "2026-01-01", "2026-12-31");
  const customDates = qtrOccs.filter((o) => o.eventId === "rec-custom").map((o) => o.startDate);
  assert.deepEqual(customDates, ["2026-01-31", "2026-04-30", "2026-07-31", "2026-10-31"]);
});

test("Test 4: Midnight-crossing events split cleanly and overlapping events lay out in columns", () => {
  const calendarsById = {
    "cal-p": { id: "cal-p", name: "Personal", color: "#007aff", isVisible: true },
  };
  const events = [
    {
      id: "midnight-1",
      title: "Late Deploy",
      startDate: "2026-12-08",
      endDate: "2026-12-09",
      startTime: "22:30",
      endTime: "01:30",
      isAllDay: false,
      calendarId: "cal-p",
      recurrence: { freq: "none" },
    },
    {
      id: "overlap-a",
      title: "Overlap A",
      startDate: "2026-12-08",
      endDate: "2026-12-08",
      startTime: "10:00",
      endTime: "11:30",
      isAllDay: false,
      calendarId: "cal-p",
      recurrence: { freq: "none" },
    },
    {
      id: "overlap-b",
      title: "Overlap B",
      startDate: "2026-12-08",
      endDate: "2026-12-08",
      startTime: "10:30",
      endTime: "12:00",
      isAllDay: false,
      calendarId: "cal-p",
      recurrence: { freq: "none" },
    },
  ];

  const occs = expandEventsForRange(events, calendarsById, "2026-12-08", "2026-12-09");
  const map = buildDaySegmentsMap(occs, "2026-12-08", "2026-12-09");

  const dec8Late = map["2026-12-08"].find((s) => s.eventId === "midnight-1");
  const dec9Late = map["2026-12-09"].find((s) => s.eventId === "midnight-1");
  assert.equal(dec8Late.segmentStartMin, 22 * 60 + 30);
  assert.equal(dec8Late.segmentEndMin, 1440);
  assert.equal(dec9Late.segmentStartMin, 0);
  assert.equal(dec9Late.segmentEndMin, 90);

  const dec8Timed = map["2026-12-08"].filter((s) => !s.renderAsAllDayRow && s.eventId.startsWith("overlap"));
  const laidOut = layoutOverlappingSegments(dec8Timed);
  assert.equal(laidOut.length, 2);
  assert.equal(laidOut[0].layoutTotalCols, 2);
  assert.notEqual(laidOut[0].layoutCol, laidOut[1].layoutCol);
});

test("Test 5: Persistence initializes once and does not overwrite user-created events", async () => {
  const backend = createMemoryStorageBackend();
  const persistence = new CalendarPersistence(backend);

  const first = await persistence.loadOrInitialize(new Date(2026, 11, 8, 12, 0));
  assert.equal(first.calendars.length, 4);
  assert.ok(first.events.length >= 4);

  const customEvent = {
    id: "user-evt-1",
    title: "User Custom Event",
    startDate: "2026-12-20",
    endDate: "2026-12-20",
    startTime: "11:00",
    endTime: "12:00",
    isAllDay: false,
    calendarId: "cal-personal",
    recurrence: { freq: "none" },
  };
  await persistence.saveAll({
    calendars: first.calendars,
    events: [customEvent],
    settings: { ...first.settings, weekStartsOn: 1 },
  });

  const reloaded = await persistence.loadOrInitialize(new Date(2026, 11, 8, 12, 0));
  assert.equal(reloaded.events.length, 1);
  assert.equal(reloaded.events[0].id, "user-evt-1");
  assert.equal(reloaded.settings.weekStartsOn, 1);

  const reset = await persistence.resetDemoData(new Date(2026, 11, 8, 12, 0));
  assert.ok(reset.events.some((e) => e.isSample));
  assert.equal(reset.settings.weekStartsOn, 0);
});

test("Test 6: Store CRUD, recurrence edit/delete scopes, visibility toggle, search, and reminders", async () => {
  const backend = createMemoryStorageBackend();
  const persistence = new CalendarPersistence(backend);
  setCalendarPersistenceForTests(persistence);

  useCalendarStore.setState({ isHydrated: false });
  await useCalendarStore.getState().hydrate();

  const created = useCalendarStore.getState().createEvent({
    title: "Weekly Architecture Sync",
    location: "Remote",
    startDate: "2026-12-08",
    endDate: "2026-12-08",
    startTime: "16:00",
    endTime: "17:00",
    isAllDay: false,
    calendarId: "cal-work",
    reminder: "15",
    recurrence: { freq: "weekly" },
  });

  // Search finds the created event
  const hits = searchCalendarEvents(
    useCalendarStore.getState().events,
    useCalendarStore.getState().calendars,
    "Architecture Sync",
    new Date(2026, 11, 8, 12, 0)
  );
  assert.equal(hits.length, 1);
  assert.equal(hits[0].eventId, created.id);

  // Edit only single occurrence (Dec 15) -> detaches Dec 15 while preserving Dec 8 & Dec 22
  useCalendarStore.getState().updateEvent(
    created.id,
    { title: "Dec 15 Special Sync" },
    "this",
    "2026-12-15"
  );
  const calsById = Object.fromEntries(
    useCalendarStore.getState().calendars.map((c) => [c.id, c])
  );
  const decOccs = expandEventsForRange(
    useCalendarStore.getState().events,
    calsById,
    "2026-12-08",
    "2026-12-22"
  );
  const dec15 = decOccs.filter((o) => o.startDate === "2026-12-15" && o.title.includes("Special Sync"));
  const dec22 = decOccs.filter((o) => o.startDate === "2026-12-22" && o.title === "Weekly Architecture Sync");
  assert.equal(dec15.length, 1);
  assert.equal(dec22.length, 1);

  // Toggling calendar visibility hides its events from expanded views & search
  useCalendarStore.getState().toggleCalendarVisibility("cal-work");
  const hiddenHits = searchCalendarEvents(
    useCalendarStore.getState().events,
    useCalendarStore.getState().calendars,
    "Architecture Sync",
    new Date(2026, 11, 8, 12, 0)
  );
  assert.equal(hiddenHits.length, 0);
  useCalendarStore.getState().toggleCalendarVisibility("cal-work");

  // Delete future occurrences from Dec 22 onwards
  useCalendarStore.getState().deleteEvent(created.id, "future", "2026-12-22");
  const afterDelete = expandEventsForRange(
    useCalendarStore.getState().events,
    Object.fromEntries(useCalendarStore.getState().calendars.map((c) => [c.id, c])),
    "2026-12-08",
    "2026-12-29"
  );
  assert.equal(
    afterDelete.some((o) => o.eventId === created.id && o.startDate >= "2026-12-22"),
    false
  );
  assert.equal(
    afterDelete.some((o) => o.eventId === created.id && o.startDate === "2026-12-08"),
    true
  );

  // Reminder evaluation triggers due alert and avoids duplicate after dismiss
  const dueNow = new Date(2026, 11, 8, 15, 50, 0).getTime(); // 10 min before 16:00 (15m alert is due)
  const dueList = evaluateDueReminders({
    events: useCalendarStore.getState().events,
    calendarsById: Object.fromEntries(useCalendarStore.getState().calendars.map((c) => [c.id, c])),
    nowMs: dueNow,
    dismissedReminders: [],
  });
  const syncReminder = dueList.find((r) => r.eventId === created.id);
  assert.ok(syncReminder);

  const dueAgain = evaluateDueReminders({
    events: useCalendarStore.getState().events,
    calendarsById: Object.fromEntries(useCalendarStore.getState().calendars.map((c) => [c.id, c])),
    nowMs: dueNow,
    dismissedReminders: [syncReminder.reminderKey],
  });
  assert.equal(dueAgain.some((r) => r.eventId === created.id), false);
});
