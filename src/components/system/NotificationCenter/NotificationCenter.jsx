import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { Bell, Moon, X } from "lucide-react";
import { useDesktopStore } from "../../../store/desktopStore";
import { FOCUS_PRESETS } from "../../../applications/settings/config/settingsConfig";
import { useSystemClock } from "../../../hooks/useSystemClock";
import { useFocusTrap } from "../../../hooks/useFocusTrap";
import { createNotificationTimeline } from "../../../animations/notificationAnimations";
import { useCalendarStore } from "../../../applications/calendar/store/calendarStore";
import CalendarWidget from "./CalendarWidget";
import ClockWidget from "./ClockWidget";
import WeatherWidget from "./WeatherWidget";
import ActivityWidget from "./ActivityWidget";
import MusicWidget from "./MusicWidget";
import EventsWidget from "./EventsWidget";

export default function NotificationCenter() {
  const isOpen = useDesktopStore((s) => s.isNotificationCenterOpen);
  const closeNotificationCenter = useDesktopStore((s) => s.closeNotificationCenter);
  const openWindow = useDesktopStore((s) => s.openWindow);
  const focusMode = useDesktopStore((s) => s.focusMode);
  const setActiveFocusDirect = useDesktopStore((s) => s.setActiveFocusDirect);
  const notificationsEnabled = useDesktopStore((s) => s.notificationsEnabled);
  const notificationPreviews = useDesktopStore((s) => s.notificationPreviews);
  const activeCalendarNotifications = useCalendarStore((s) => s.activeNotifications);
  const dismissCalendarNotification = useCalendarStore((s) => s.dismissNotification);
  const snoozeCalendarNotification = useCalendarStore((s) => s.snoozeNotification);
  const setCalendarSelectedDate = useCalendarStore((s) => s.setSelectedDate);
  const selectCalendarOccurrence = useCalendarStore((s) => s.selectOccurrence);
  const now = useSystemClock(1000);

  const [shouldRender, setShouldRender] = useState(isOpen);
  const [prevOpen, setPrevOpen] = useState(isOpen);
  if (isOpen !== prevOpen) {
    setPrevOpen(isOpen);
    if (isOpen) setShouldRender(true);
  }

  const backdropRef = useRef(null);
  const panelRef = useRef(null);
  const tlRef = useRef(null);

  useFocusTrap(panelRef, isOpen);

  useEffect(() => {
    if (!shouldRender) {
      tlRef.current = null;
      return undefined;
    }

    const ctx = gsap.context(() => {
      if (!tlRef.current) {
        const widgets = panelRef.current?.querySelectorAll("[data-nc-widget]") || [];
        tlRef.current = createNotificationTimeline({
          backdrop: backdropRef.current,
          panel: panelRef.current,
          widgets,
        });
      }

      if (isOpen) {
        tlRef.current.eventCallback("onReverseComplete", null);
        tlRef.current.play(0);
      } else {
        tlRef.current.eventCallback("onReverseComplete", () => {
          tlRef.current = null;
          setShouldRender(false);
        });
        tlRef.current.reverse();
      }
    });

    return () => {
      if (!isOpen) ctx.revert();
    };
  }, [isOpen, shouldRender]);

  if (!shouldRender) return null;

  const weekday = new Intl.DateTimeFormat("en-US", { weekday: "long" }).format(now);
  const monthDay = new Intl.DateTimeFormat("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(now);

  return (
    <div
      className={`fixed inset-0 z-[9070] ${
        isOpen ? "pointer-events-auto" : "pointer-events-none"
      }`}
      aria-hidden={!isOpen}
    >
      {/* Translucent Dimming Backdrop */}
      <div
        ref={backdropRef}
        onClick={closeNotificationCenter}
        className="absolute inset-0 bg-black/22 dark:bg-black/40 backdrop-blur-[2px]"
      />

      {/* Right-Edge Tahoe Liquid Glass Drawer */}
      <aside
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label="Notification Center"
        className="os-surface tahoe-glass-standard fixed top-[36px] sm:top-[38px] right-0 sm:right-2.5 bottom-0 sm:bottom-2.5 w-full sm:w-[382px] md:w-[402px] sm:rounded-[24px] flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-start justify-between px-4.5 pt-4 pb-3 border-b border-[var(--os-separator)] shrink-0">
          <div>
            <div className="text-[21px] font-bold leading-tight tracking-tight">
              {weekday}
            </div>
            <div className="text-[12.5px] font-medium opacity-70">{monthDay}</div>
          </div>

          <button
            type="button"
            onClick={closeNotificationCenter}
            aria-label="Close Notification Center"
            className="w-7 h-7 rounded-full tahoe-glass-tinted hover:brightness-105 flex items-center justify-center transition-all"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Widgets Feed */}
        <div className="os-scroll flex-1 overflow-y-auto p-3.5 space-y-3">
          {focusMode !== "off" && (
            <div
              data-nc-widget
              className="os-widget-card rounded-[14px] px-3 py-2 flex items-center justify-between gap-2"
            >
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-6 h-6 rounded-full bg-[#5e5ce6]/20 text-[#5e5ce6] dark:text-[#9c9aff] flex items-center justify-center shrink-0">
                  <Moon className="w-3.5 h-3.5" />
                </span>
                <div className="min-w-0">
                  <div className="text-[11.5px] font-semibold truncate">
                    {FOCUS_PRESETS.find((p) => p.id === focusMode)?.name || "Focus"} Active
                  </div>
                  <div className="text-[10.5px] opacity-65 truncate">
                    Non-allowed notifications are silenced
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveFocusDirect("off")}
                className="text-[10.5px] font-semibold px-2 py-0.5 rounded-full bg-black/8 dark:bg-white/12 hover:bg-black/14 shrink-0"
              >
                Turn Off
              </button>
            </div>
          )}

          {notificationsEnabled && activeCalendarNotifications.length > 0 && (
            <div data-nc-widget className="space-y-2">
              {activeCalendarNotifications.map((notif) => (
                <div
                  key={notif.reminderKey}
                  className="os-widget-card rounded-[16px] p-3 flex items-start gap-2.5"
                >
                  <div
                    className="w-7 h-7 rounded-[9px] text-white flex items-center justify-center shrink-0"
                    style={{ backgroundColor: notif.color || "#ff3b30" }}
                  >
                    <Bell className="w-3.5 h-3.5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-[10.5px] font-semibold opacity-65">
                      Calendar Reminder · {notif.calendarName}
                    </div>
                    <div className="text-[12.5px] font-bold truncate">
                      {notificationPreviews === "never" ? "Calendar Event" : notif.title}
                    </div>
                    <div className="text-[11px] opacity-75">
                      {notificationPreviews === "never" ? "Preview hidden" : notif.timeLabel}
                    </div>
                    <div className="flex items-center gap-1.5 mt-2">
                      <button
                        type="button"
                        onClick={() => {
                          setCalendarSelectedDate(notif.occurrenceDate);
                          if (notif.occurrence) selectCalendarOccurrence(notif.occurrence);
                          dismissCalendarNotification(notif.reminderKey);
                          closeNotificationCenter();
                          openWindow("calendar");
                        }}
                        className="px-2 py-0.5 rounded-[6px] bg-[var(--accent-primary)] text-white text-[10.5px] font-semibold"
                      >
                        Open
                      </button>
                      <button
                        type="button"
                        onClick={() => snoozeCalendarNotification(notif.reminderKey, 5)}
                        className="px-2 py-0.5 rounded-[6px] bg-black/8 dark:bg-white/12 text-[10.5px] font-medium"
                      >
                        Snooze 5m
                      </button>
                      <button
                        type="button"
                        onClick={() => dismissCalendarNotification(notif.reminderKey)}
                        className="px-2 py-0.5 rounded-[6px] text-[10.5px] opacity-65 hover:opacity-100 ml-auto"
                      >
                        Dismiss
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div data-nc-widget>
            <CalendarWidget now={now} />
          </div>
          <div data-nc-widget>
            <ClockWidget now={now} />
          </div>
          <div data-nc-widget>
            <WeatherWidget />
          </div>
          <div data-nc-widget>
            <ActivityWidget />
          </div>
          <div data-nc-widget>
            <MusicWidget />
          </div>
          <div data-nc-widget>
            <EventsWidget />
          </div>
        </div>
      </aside>
    </div>
  );
}
