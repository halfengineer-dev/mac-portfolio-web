import { useEffect } from "react";
import { shouldDeliverNotification, useDesktopStore } from "../../../store/desktopStore";
import { evaluateDueReminders } from "../engine/reminderEngine";
import { useCalendarStore } from "../store/calendarStore";

/**
 * Periodically evaluates due calendar event reminders without duplicating notifications.
 * Runs globally so reminders fire even when the Calendar window is closed or minimized.
 */
export function useCalendarReminders() {
  const isHydrated = useCalendarStore((s) => s.isHydrated);
  const hydrate = useCalendarStore((s) => s.hydrate);
  const use24Hour = useDesktopStore((s) => s.use24Hour);

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  useEffect(() => {
    if (!isHydrated) return undefined;

    const checkReminders = () => {
      const calState = useCalendarStore.getState();
      const desktopState = useDesktopStore.getState();
      if (desktopState.startupPhase !== "complete") return;
      if (!shouldDeliverNotification(desktopState, "calendar")) return;

      const calendarsById = Object.fromEntries(
        calState.calendars.map((c) => [c.id, c])
      );
      const due = evaluateDueReminders({
        events: calState.events,
        calendarsById,
        nowMs: Date.now(),
        dismissedReminders: calState.dismissedReminders,
        snoozedUntil: calState.snoozedUntil,
        activeReminderKeys: calState.activeNotifications.map((n) => n.reminderKey),
        use24Hour: desktopState.use24Hour,
      });

      for (const notif of due) {
        calState.pushReminderNotification(notif);
      }
    };

    checkReminders();
    const timerId = window.setInterval(checkReminders, 15000);
    return () => window.clearInterval(timerId);
  }, [isHydrated, use24Hour]);
}
