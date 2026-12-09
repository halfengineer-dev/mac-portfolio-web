import { Bell, Clock, X } from "lucide-react";
import { shouldDeliverNotification, useDesktopStore } from "../../../store/desktopStore";
import { useCalendarStore } from "../store/calendarStore";

/**
 * macOS Tahoe-style Calendar reminder banner shown in top-right when an event reminder is due.
 * Supports opening the event directly in Calendar, snoozing (5m), or dismissing without duplication.
 */
export default function CalendarNotificationBanner() {
  const activeNotifications = useCalendarStore((s) => s.activeNotifications);
  const dismissNotification = useCalendarStore((s) => s.dismissNotification);
  const snoozeNotification = useCalendarStore((s) => s.snoozeNotification);
  const selectOccurrence = useCalendarStore((s) => s.selectOccurrence);
  const setSelectedDate = useCalendarStore((s) => s.setSelectedDate);
  const setViewMode = useCalendarStore((s) => s.setViewMode);

  const openWindow = useDesktopStore((s) => s.openWindow);
  const desktopState = useDesktopStore();
  const notificationPreviews = desktopState.notificationPreviews;
  const calendarPreviews = desktopState.notificationApps?.calendar?.previews;

  if (!shouldDeliverNotification(desktopState, "calendar") || activeNotifications.length === 0) {
    return null;
  }

  const hidePreview = notificationPreviews === "never" || calendarPreviews === "never";

  const latest = activeNotifications[0];

  const handleOpenEvent = () => {
    setSelectedDate(latest.occurrenceDate);
    setViewMode("day");
    if (latest.occurrence) {
      selectOccurrence(latest.occurrence);
    }
    openWindow("calendar");
    dismissNotification(latest.reminderKey);
  };

  return (
    <div
      role="alert"
      aria-live="polite"
      className="os-surface tahoe-glass-elevated fixed top-[44px] right-3 z-[9350] w-[min(92vw,336px)] rounded-[18px] p-3.5 shadow-2xl"
    >
      <div className="flex items-start gap-2.5">
        <div
          className="w-8 h-8 rounded-[10px] text-white flex items-center justify-center shrink-0 shadow-xs"
          style={{ backgroundColor: latest.color || "#ff3b30" }}
        >
          <Bell className="w-4 h-4" />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10.5px] font-semibold uppercase tracking-wider opacity-65">
              Calendar · {latest.calendarName}
            </span>
            <button
              type="button"
              onClick={() => dismissNotification(latest.reminderKey)}
              aria-label="Dismiss reminder"
              className="w-5 h-5 rounded-full flex items-center justify-center hover:bg-black/10 dark:hover:bg-white/10 opacity-65 hover:opacity-100"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="text-[13px] font-bold leading-snug mt-0.5 truncate">
            {hidePreview ? "Upcoming Calendar Event" : latest.title}
          </div>
          <div className="text-[11.5px] opacity-75 truncate">
            {hidePreview ? "Notification preview hidden" : latest.timeLabel}
          </div>

          <div className="flex items-center gap-1.5 mt-2.5">
            <button
              type="button"
              onClick={handleOpenEvent}
              className="px-2.5 py-1 rounded-[7px] bg-[var(--accent-primary)] text-white text-[11px] font-semibold hover:bg-[var(--accent-primary-hover)] transition-colors"
            >
              Open Event
            </button>
            <button
              type="button"
              onClick={() => snoozeNotification(latest.reminderKey, 5)}
              className="px-2.5 py-1 rounded-[7px] bg-black/[0.06] dark:bg-white/[0.1] hover:bg-black/[0.12] dark:hover:bg-white/[0.16] text-[11px] font-medium inline-flex items-center gap-1 transition-colors"
            >
              <Clock className="w-3 h-3" />
              <span>Snooze 5m</span>
            </button>
            <button
              type="button"
              onClick={() => dismissNotification(latest.reminderKey)}
              className="px-2 py-1 rounded-[7px] text-[11px] opacity-65 hover:opacity-100 ml-auto"
            >
              Dismiss
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
