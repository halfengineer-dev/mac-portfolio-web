import { create } from "zustand";
import {
  DEFAULT_CALENDAR_SETTINGS,
  createDefaultCalendars,
  createSampleEvents,
} from "../data/defaultCalendarData.js";
import {
  addDays,
  addMonths,
  addYears,
  formatIsoParts,
  getIsoParts,
  toIsoDate,
} from "../engine/dateUtils.js";
import { normalizeRecurrence } from "../engine/recurrenceEngine.js";
import { defaultCalendarPersistence } from "../engine/calendarStorage.js";

function generateId(prefix = "id") {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

let activePersistence = defaultCalendarPersistence;

export function setCalendarPersistenceForTests(persistence) {
  activePersistence = persistence;
}

function persistSnapshot(state) {
  activePersistence
    .saveAll({
      calendars: state.calendars,
      events: state.events,
      settings: state.settings,
      dismissedReminders: state.dismissedReminders,
    })
    .catch(() => {});
}

const initialTodayIso = toIsoDate(new Date());
const initialParts = getIsoParts(initialTodayIso);
const initialMonthAnchor = formatIsoParts(initialParts.year, initialParts.monthIndex, 1);

export const useCalendarStore = create((set, get) => ({
  isHydrated: false,
  calendars: createDefaultCalendars(new Date()),
  events: createSampleEvents(new Date()),
  settings: { ...DEFAULT_CALENDAR_SETTINGS },
  dismissedReminders: [],

  // Shared UI & navigation state (synchronized between Widget and Calendar App)
  selectedDate: initialTodayIso,
  visibleMonthAnchor: initialMonthAnchor,
  viewMode: "month", // 'day' | 'week' | 'month' | 'year'
  searchQuery: "",

  // Selection & Modal state inside Calendar App
  selectedOccurrence: null, // expanded occurrence object for EventDetailsPopover
  isEventModalOpen: false,
  eventModalMode: "create", // 'create' | 'edit'
  eventModalDraft: null,
  editingTarget: null, // { eventId, occurrenceDate, isRecurring }
  isSettingsOpen: false,
  sidebarVisible: true,

  // Active in-app reminder notifications (synced with macOS Notification Center)
  activeNotifications: [], // { id, reminderKey, eventId, occurrenceDate, title, startTime, isAllDay, calendarName, color, firedAt }
  snoozedUntil: {}, // { [reminderKey]: epochMs }

  // ---------------------------------------------------------------------------
  // Hydration & Persistence
  // ---------------------------------------------------------------------------
  hydrate: async () => {
    if (get().isHydrated) return;
    const loaded = await activePersistence.loadOrInitialize(new Date());
    set({
      isHydrated: true,
      calendars: loaded.calendars,
      events: loaded.events,
      settings: loaded.settings,
      viewMode: loaded.settings.defaultView || "month",
      dismissedReminders: loaded.dismissedReminders || [],
    });
  },

  resetDemoData: async () => {
    const now = new Date();
    const fresh = await activePersistence.resetDemoData(now);
    const todayIso = toIsoDate(now);
    const p = getIsoParts(todayIso);
    set({
      calendars: fresh.calendars,
      events: fresh.events,
      settings: fresh.settings,
      dismissedReminders: [],
      activeNotifications: [],
      snoozedUntil: {},
      selectedDate: todayIso,
      visibleMonthAnchor: formatIsoParts(p.year, p.monthIndex, 1),
      selectedOccurrence: null,
    });
  },

  // ---------------------------------------------------------------------------
  // Navigation & Shared Date Selection
  // ---------------------------------------------------------------------------
  setSelectedDate: (iso) => {
    const p = getIsoParts(iso);
    if (!p) return;
    set({
      selectedDate: iso,
      visibleMonthAnchor: formatIsoParts(p.year, p.monthIndex, 1),
    });
  },

  setVisibleMonthAnchor: (iso) => {
    const p = getIsoParts(iso);
    if (!p) return;
    set({ visibleMonthAnchor: formatIsoParts(p.year, p.monthIndex, 1) });
  },

  setViewMode: (viewMode) => {
    set({ viewMode, selectedOccurrence: null });
  },

  goToToday: () => {
    const todayIso = toIsoDate(new Date());
    const p = getIsoParts(todayIso);
    set({
      selectedDate: todayIso,
      visibleMonthAnchor: formatIsoParts(p.year, p.monthIndex, 1),
    });
  },

  navigatePeriod: (direction) => {
    const { viewMode, selectedDate, visibleMonthAnchor } = get();
    const delta = direction >= 0 ? 1 : -1;

    if (viewMode === "day") {
      const next = addDays(selectedDate, delta);
      const p = getIsoParts(next);
      set({
        selectedDate: next,
        visibleMonthAnchor: formatIsoParts(p.year, p.monthIndex, 1),
      });
    } else if (viewMode === "week") {
      const next = addDays(selectedDate, delta * 7);
      const p = getIsoParts(next);
      set({
        selectedDate: next,
        visibleMonthAnchor: formatIsoParts(p.year, p.monthIndex, 1),
      });
    } else if (viewMode === "month") {
      const nextAnchor = addMonths(visibleMonthAnchor, delta, 1);
      const nextSelected = addMonths(selectedDate, delta);
      set({
        visibleMonthAnchor: nextAnchor,
        selectedDate: nextSelected,
      });
    } else if (viewMode === "year") {
      const nextSelected = addYears(selectedDate, delta);
      const p = getIsoParts(nextSelected);
      set({
        selectedDate: nextSelected,
        visibleMonthAnchor: formatIsoParts(p.year, p.monthIndex, 1),
      });
    }
  },

  setSearchQuery: (searchQuery) => set({ searchQuery }),
  toggleSidebar: () => set((s) => ({ sidebarVisible: !s.sidebarVisible })),
  setSidebarVisible: (sidebarVisible) => set({ sidebarVisible: Boolean(sidebarVisible) }),
  setSettingsOpen: (isSettingsOpen) => set({ isSettingsOpen: Boolean(isSettingsOpen) }),
  selectOccurrence: (selectedOccurrence) => set({ selectedOccurrence }),

  // ---------------------------------------------------------------------------
  // Event Modals
  // ---------------------------------------------------------------------------
  openCreateEventModal: (prefill = {}) => {
    const { selectedDate, calendars } = get();
    const defaultCal = calendars.find((c) => c.isDefault) || calendars[0];
    const startDate = prefill.startDate || selectedDate || toIsoDate(new Date());
    const endDate = prefill.endDate || startDate;

    set({
      isEventModalOpen: true,
      eventModalMode: "create",
      editingTarget: null,
      selectedOccurrence: null,
      eventModalDraft: {
        title: prefill.title || "",
        location: prefill.location || "",
        startDate,
        endDate,
        startTime: prefill.startTime || "09:00",
        endTime: prefill.endTime || "10:00",
        isAllDay: Boolean(prefill.isAllDay),
        calendarId: prefill.calendarId || defaultCal?.id || "cal-personal",
        color: prefill.color || null,
        notes: prefill.notes || "",
        url: prefill.url || "",
        reminder:
          prefill.reminder !== undefined
            ? String(prefill.reminder)
            : String(get().settings.defaultReminderMinutes ?? "15"),
        recurrence: normalizeRecurrence(prefill.recurrence),
      },
    });
  },

  openEditEventModal: (occurrence) => {
    if (!occurrence) return;
    const baseEvent = get().events.find((e) => e.id === occurrence.eventId);
    if (!baseEvent) return;
    set({
      isEventModalOpen: true,
      eventModalMode: "edit",
      selectedOccurrence: null,
      editingTarget: {
        eventId: baseEvent.id,
        occurrenceDate: occurrence.occurrenceDate || baseEvent.startDate,
        isRecurring: normalizeRecurrence(baseEvent.recurrence).freq !== "none",
      },
      eventModalDraft: {
        title: baseEvent.title,
        location: baseEvent.location || "",
        startDate: occurrence.startDate || baseEvent.startDate,
        endDate: occurrence.endDate || baseEvent.endDate,
        startTime: baseEvent.startTime || "09:00",
        endTime: baseEvent.endTime || "10:00",
        isAllDay: Boolean(baseEvent.isAllDay),
        calendarId: baseEvent.calendarId,
        color: baseEvent.color || null,
        notes: baseEvent.notes || "",
        url: baseEvent.url || "",
        reminder: baseEvent.reminder ?? "none",
        recurrence: normalizeRecurrence(baseEvent.recurrence),
      },
    });
  },

  closeEventModal: () =>
    set({
      isEventModalOpen: false,
      eventModalDraft: null,
      editingTarget: null,
    }),

  // ---------------------------------------------------------------------------
  // Event CRUD with Recurrence Scopes
  // ---------------------------------------------------------------------------
  createEvent: (input) => {
    const nowIso = new Date().toISOString();
    const recurrence = normalizeRecurrence(input.recurrence);
    const id = generateId("evt");
    const newEvent = {
      id,
      title: String(input.title || "").trim() || "Untitled Event",
      location: String(input.location || "").trim(),
      startDate: input.startDate,
      endDate: input.endDate || input.startDate,
      startTime: input.isAllDay ? "00:00" : input.startTime || "09:00",
      endTime: input.isAllDay ? "23:59" : input.endTime || "10:00",
      isAllDay: Boolean(input.isAllDay),
      calendarId: input.calendarId || get().calendars[0]?.id || "cal-personal",
      color: input.color || null,
      notes: String(input.notes || ""),
      url: String(input.url || "").trim(),
      reminder: input.reminder ?? "none",
      recurrence,
      recurrenceId: recurrence.freq !== "none" ? id : null,
      isSample: false,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    set((state) => {
      const nextEvents = [...state.events, newEvent];
      const nextState = { ...state, events: nextEvents };
      persistSnapshot(nextState);
      return { events: nextEvents };
    });

    return newEvent;
  },

  /**
   * Updates an event. For recurring events, supports scope:
   * - 'all': updates the entire recurring series
   * - 'this': excludes occurrenceDate on parent and detaches a single modified occurrence
   * - 'future': truncates parent before occurrenceDate and starts a new series from occurrenceDate
   */
  updateEvent: (eventId, updates, scope = "all", occurrenceDate = null) => {
    const state = get();
    const target = state.events.find((e) => e.id === eventId);
    if (!target) return null;

    const nowIso = new Date().toISOString();
    const targetNorm = normalizeRecurrence(target.recurrence);
    const isRecurring = targetNorm.freq !== "none";

    if (!isRecurring || scope === "all" || !occurrenceDate) {
      const nextRecurrence =
        updates.recurrence !== undefined
          ? normalizeRecurrence(updates.recurrence)
          : targetNorm;
      const updatedEvent = {
        ...target,
        ...updates,
        recurrence: nextRecurrence,
        recurrenceId: nextRecurrence.freq !== "none" ? target.id : null,
        updatedAt: nowIso,
      };
      const nextEvents = state.events.map((e) => (e.id === eventId ? updatedEvent : e));
      persistSnapshot({ ...state, events: nextEvents });
      set({ events: nextEvents, selectedOccurrence: null });
      return updatedEvent;
    }

    if (scope === "this") {
      const excluded = Array.from(new Set([...targetNorm.excludedDates, occurrenceDate]));
      const updatedParent = {
        ...target,
        recurrence: { ...targetNorm, excludedDates: excluded },
        updatedAt: nowIso,
      };
      const detachedId = generateId("evt");
      const detachedEvent = {
        ...target,
        ...updates,
        id: detachedId,
        startDate: updates.startDate || occurrenceDate,
        endDate: updates.endDate || updates.startDate || occurrenceDate,
        recurrence: normalizeRecurrence({ freq: "none" }),
        recurrenceId: target.id,
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      const nextEvents = state.events
        .map((e) => (e.id === eventId ? updatedParent : e))
        .concat(detachedEvent);
      persistSnapshot({ ...state, events: nextEvents });
      set({ events: nextEvents, selectedOccurrence: null });
      return detachedEvent;
    }

    if (scope === "future") {
      if (occurrenceDate <= target.startDate) {
        return get().updateEvent(eventId, updates, "all", occurrenceDate);
      }
      const prevDay = addDays(occurrenceDate, -1);
      const updatedParent = {
        ...target,
        recurrence: { ...targetNorm, until: prevDay },
        updatedAt: nowIso,
      };
      const splitId = generateId("evt");
      const nextRecurrence =
        updates.recurrence !== undefined
          ? normalizeRecurrence(updates.recurrence)
          : { ...targetNorm, excludedDates: [], overrides: {} };
      const splitEvent = {
        ...target,
        ...updates,
        id: splitId,
        startDate: updates.startDate || occurrenceDate,
        endDate: updates.endDate || updates.startDate || occurrenceDate,
        recurrence: nextRecurrence,
        recurrenceId: nextRecurrence.freq !== "none" ? splitId : null,
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      const nextEvents = state.events
        .map((e) => (e.id === eventId ? updatedParent : e))
        .concat(splitEvent);
      persistSnapshot({ ...state, events: nextEvents });
      set({ events: nextEvents, selectedOccurrence: null });
      return splitEvent;
    }

    return null;
  },

  deleteEvent: (eventId, scope = "all", occurrenceDate = null) => {
    const state = get();
    const target = state.events.find((e) => e.id === eventId);
    if (!target) return;

    const targetNorm = normalizeRecurrence(target.recurrence);
    const isRecurring = targetNorm.freq !== "none";
    const nowIso = new Date().toISOString();

    let nextEvents;

    if (!isRecurring || scope === "all" || !occurrenceDate) {
      nextEvents = state.events.filter((e) => e.id !== eventId);
    } else if (scope === "this") {
      const excluded = Array.from(new Set([...targetNorm.excludedDates, occurrenceDate]));
      nextEvents = state.events.map((e) =>
        e.id === eventId
          ? { ...e, recurrence: { ...targetNorm, excludedDates: excluded }, updatedAt: nowIso }
          : e
      );
    } else if (scope === "future") {
      if (occurrenceDate <= target.startDate) {
        nextEvents = state.events.filter((e) => e.id !== eventId);
      } else {
        const prevDay = addDays(occurrenceDate, -1);
        nextEvents = state.events.map((e) =>
          e.id === eventId
            ? { ...e, recurrence: { ...targetNorm, until: prevDay }, updatedAt: nowIso }
            : e
        );
      }
    } else {
      nextEvents = state.events.filter((e) => e.id !== eventId);
    }

    persistSnapshot({ ...state, events: nextEvents });
    set({ events: nextEvents, selectedOccurrence: null });
  },

  // ---------------------------------------------------------------------------
  // Calendar CRUD & Visibility
  // ---------------------------------------------------------------------------
  createCalendar: ({ name, color = "#007aff" }) => {
    const nowIso = new Date().toISOString();
    const newCal = {
      id: generateId("cal"),
      name: String(name || "").trim() || "New Calendar",
      color,
      isVisible: true,
      isDefault: false,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    set((state) => {
      const nextCalendars = [...state.calendars, newCal];
      persistSnapshot({ ...state, calendars: nextCalendars });
      return { calendars: nextCalendars };
    });
    return newCal;
  },

  updateCalendar: (calendarId, updates) => {
    const nowIso = new Date().toISOString();
    set((state) => {
      const nextCalendars = state.calendars.map((c) =>
        c.id === calendarId ? { ...c, ...updates, updatedAt: nowIso } : c
      );
      persistSnapshot({ ...state, calendars: nextCalendars });
      return { calendars: nextCalendars };
    });
  },

  toggleCalendarVisibility: (calendarId) => {
    const nowIso = new Date().toISOString();
    set((state) => {
      const nextCalendars = state.calendars.map((c) =>
        c.id === calendarId ? { ...c, isVisible: !c.isVisible, updatedAt: nowIso } : c
      );
      persistSnapshot({ ...state, calendars: nextCalendars });
      return { calendars: nextCalendars };
    });
  },

  deleteCalendar: (calendarId) => {
    const state = get();
    if (state.calendars.length <= 1) return false;
    const remaining = state.calendars.filter((c) => c.id !== calendarId);
    const fallbackId = remaining.find((c) => c.isDefault)?.id || remaining[0].id;
    const nextEvents = state.events.filter((e) => e.calendarId !== calendarId);
    // Ensure one default calendar exists
    const normalizedCals = remaining.some((c) => c.isDefault)
      ? remaining
      : remaining.map((c) => (c.id === fallbackId ? { ...c, isDefault: true } : c));
    persistSnapshot({ ...state, calendars: normalizedCals, events: nextEvents });
    set({ calendars: normalizedCals, events: nextEvents, selectedOccurrence: null });
    return true;
  },

  // ---------------------------------------------------------------------------
  // Settings & Reminders
  // ---------------------------------------------------------------------------
  updateSettings: (partial) => {
    set((state) => {
      const nextSettings = { ...state.settings, ...partial };
      persistSnapshot({ ...state, settings: nextSettings });
      return { settings: nextSettings };
    });
  },

  requestBrowserNotifications: async () => {
    if (typeof window === "undefined" || typeof Notification === "undefined") {
      get().updateSettings({ browserNotificationsEnabled: false });
      return "unsupported";
    }
    if (Notification.permission === "granted") {
      get().updateSettings({ browserNotificationsEnabled: true });
      return "granted";
    }
    if (Notification.permission === "denied") {
      get().updateSettings({ browserNotificationsEnabled: false });
      return "denied";
    }
    try {
      const result = await Notification.requestPermission();
      const granted = result === "granted";
      get().updateSettings({ browserNotificationsEnabled: granted });
      return result;
    } catch {
      return "denied";
    }
  },

  pushReminderNotification: (notification) => {
    const state = get();
    if (state.dismissedReminders.includes(notification.reminderKey)) return;
    if (state.activeNotifications.some((n) => n.reminderKey === notification.reminderKey)) return;

    const nextActive = [notification, ...state.activeNotifications].slice(0, 6);
    set({ activeNotifications: nextActive });

    // Optional native browser notification ONLY if user explicitly enabled & granted
    if (
      state.settings.browserNotificationsEnabled &&
      typeof window !== "undefined" &&
      typeof Notification !== "undefined" &&
      Notification.permission === "granted"
    ) {
      try {
        new Notification(notification.title, {
          body: `${notification.timeLabel} · ${notification.calendarName}`,
          tag: notification.reminderKey,
        });
      } catch {
        // Fallback already shown in simulated macOS Notification Center
      }
    }
  },

  dismissNotification: (reminderKey) => {
    set((state) => {
      const nextDismissed = Array.from(new Set([...state.dismissedReminders, reminderKey])).slice(-200);
      const nextActive = state.activeNotifications.filter((n) => n.reminderKey !== reminderKey);
      const nextSnoozed = { ...state.snoozedUntil };
      delete nextSnoozed[reminderKey];
      persistSnapshot({ ...state, dismissedReminders: nextDismissed });
      return {
        dismissedReminders: nextDismissed,
        activeNotifications: nextActive,
        snoozedUntil: nextSnoozed,
      };
    });
  },

  snoozeNotification: (reminderKey, minutes = 5) => {
    const wakeAt = Date.now() + minutes * 60 * 1000;
    set((state) => ({
      activeNotifications: state.activeNotifications.filter((n) => n.reminderKey !== reminderKey),
      snoozedUntil: { ...state.snoozedUntil, [reminderKey]: wakeAt },
    }));
  },
}));
