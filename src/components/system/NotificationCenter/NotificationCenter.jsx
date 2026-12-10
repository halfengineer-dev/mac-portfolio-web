import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { Bell, CheckCheck, Moon, Settings, Sparkles, Trash2, X } from "lucide-react";
import { useDesktopStore } from "../../../store/desktopStore";
import { FOCUS_PRESETS } from "../../../applications/settings/config/settingsConfig";
import { useSystemClock } from "../../../hooks/useSystemClock";
import { useFocusTrap } from "../../../hooks/useFocusTrap";
import { createNotificationTimeline } from "../../../animations/notificationAnimations";
import { useCalendarStore } from "../../../applications/calendar/store/calendarStore";
import { useMomentsStore } from "../../../applications/moments/store/momentsStore";
import PortfolioMomentIcon from "../../../applications/moments/components/PortfolioMomentIcon";
import CalendarWidget from "./CalendarWidget";
import ClockWidget from "./ClockWidget";
import WeatherWidget from "./WeatherWidget";
import ActivityWidget from "./ActivityWidget";
import MusicWidget from "./MusicWidget";
import EventsWidget from "./EventsWidget";

function formatRelativeMomentTime(ts) {
  if (!ts) return "Just now";
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 45) return "Just now";
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return `${Math.floor(diffSec / 86400)}d ago`;
}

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
  const momentHistory = useMomentsStore((s) => s.prefs.history);
  const momentsEnabled = useMomentsStore((s) => s.prefs.enabled);
  const executeMomentAction = useMomentsStore((s) => s.executeMomentAction);
  const markMomentRead = useMomentsStore((s) => s.markHistoryRead);
  const markAllMomentsRead = useMomentsStore((s) => s.markAllHistoryRead);
  const dismissHistoryItem = useMomentsStore((s) => s.dismissHistoryItem);
  const clearMomentHistory = useMomentsStore((s) => s.clearHistory);
  const now = useSystemClock(1000);

  const announcementHistory = momentHistory.filter((m) => m.category === "announcement");
  const discoveryHistory = momentHistory.filter((m) => m.category !== "announcement");
  const unreadMomentsCount = momentHistory.filter((m) => !m.read).length;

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

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                closeNotificationCenter();
                openWindow("systemSettings", null, {
                  settingsTab: { screen: "notifications", subScreen: "moments" },
                });
              }}
              aria-label="Notification Settings"
              title="Portfolio Moments Settings"
              className="w-7 h-7 rounded-full tahoe-glass-tinted hover:brightness-105 flex items-center justify-center transition-all"
            >
              <Settings className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={closeNotificationCenter}
              aria-label="Close Notification Center"
              className="w-7 h-7 rounded-full tahoe-glass-tinted hover:brightness-105 flex items-center justify-center transition-all"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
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

          {/* Admin-Managed Announcements (Separated from Portfolio Moments & System Alerts) */}
          {announcementHistory.length > 0 && (
            <div data-nc-widget className="space-y-2">
              <div className="flex items-center justify-between px-1">
                <span className="text-[11px] font-bold uppercase tracking-wider opacity-60">
                  Announcements
                </span>
              </div>
              {announcementHistory.map((item) => (
                <div
                  key={item.instanceId}
                  onClick={() => {
                    markMomentRead(item.instanceId);
                    executeMomentAction(item, "primary", { fromHistory: true });
                  }}
                  className="os-widget-card rounded-[16px] p-3 flex items-start gap-2.5 cursor-pointer hover:brightness-[1.03] transition-all"
                >
                  <PortfolioMomentIcon icon={item.imageUrl || item.icon} size="sm" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10.5px] font-semibold opacity-65 truncate">
                        {item.sourceApp || "Announcement"} · {formatRelativeMomentTime(item.createdAt)}
                      </span>
                      <div className="flex items-center gap-1 shrink-0">
                        {!item.read && (
                          <span
                            aria-label="Unread"
                            className="w-2 h-2 rounded-full bg-[var(--accent-primary)]"
                          />
                        )}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            dismissHistoryItem(item.instanceId);
                          }}
                          aria-label="Remove announcement"
                          className="w-5 h-5 rounded-full flex items-center justify-center opacity-55 hover:opacity-100 hover:bg-black/10 dark:hover:bg-white/10"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                    <div className="text-[12.5px] font-bold truncate mt-0.5">{item.title}</div>
                    {item.description && (
                      <div className="text-[11px] opacity-75 line-clamp-2 mt-0.5">
                        {item.description}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Portfolio Moments History */}
          <div data-nc-widget className="space-y-2">
            <div className="flex items-center justify-between px-1">
              <div className="flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                <span className="text-[11px] font-bold uppercase tracking-wider opacity-65">
                  Portfolio Moments
                </span>
                {unreadMomentsCount > 0 && (
                  <span className="px-1.5 py-0.2 rounded-full bg-[var(--accent-primary)] text-white text-[10px] font-bold">
                    {unreadMomentsCount}
                  </span>
                )}
              </div>
              {discoveryHistory.length > 0 && (
                <div className="flex items-center gap-1.5">
                  {unreadMomentsCount > 0 && (
                    <button
                      type="button"
                      onClick={markAllMomentsRead}
                      title="Mark all read"
                      className="text-[10.5px] font-medium opacity-65 hover:opacity-100 inline-flex items-center gap-1 px-1.5 py-0.5 rounded hover:bg-black/8 dark:hover:bg-white/10"
                    >
                      <CheckCheck className="w-3 h-3" />
                      <span>Read</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={clearMomentHistory}
                    title="Clear history"
                    className="text-[10.5px] font-medium opacity-65 hover:opacity-100 inline-flex items-center gap-1 px-1.5 py-0.5 rounded hover:bg-black/8 dark:hover:bg-white/10"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>Clear</span>
                  </button>
                </div>
              )}
            </div>

            {discoveryHistory.length === 0 ? (
              <div className="os-widget-card rounded-[16px] px-3.5 py-3 text-[11.5px] opacity-70 flex items-center justify-between gap-2">
                <span>
                  {momentsEnabled
                    ? "Discoveries and quick tips will appear here as you explore."
                    : "Portfolio Moments are currently paused."}
                </span>
                {!momentsEnabled && (
                  <button
                    type="button"
                    onClick={() => {
                      closeNotificationCenter();
                      openWindow("systemSettings", null, {
                        settingsTab: { screen: "notifications", subScreen: "moments" },
                      });
                    }}
                    className="px-2 py-0.5 rounded-full bg-[var(--accent-primary)] text-white text-[10.5px] font-semibold shrink-0"
                  >
                    Enable
                  </button>
                )}
              </div>
            ) : (
              <div className="space-y-2">
                {discoveryHistory.slice(0, 8).map((item) => (
                  <div
                    key={item.instanceId}
                    role="button"
                    tabIndex={0}
                    onClick={() => {
                      markMomentRead(item.instanceId);
                      executeMomentAction(item, "primary", { fromHistory: true });
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        markMomentRead(item.instanceId);
                        executeMomentAction(item, "primary", { fromHistory: true });
                      }
                    }}
                    className="os-widget-card rounded-[16px] p-3 flex items-start gap-2.5 cursor-pointer hover:brightness-[1.03] transition-all focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)]"
                  >
                    <PortfolioMomentIcon icon={item.imageUrl || item.icon} size="sm" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10.5px] font-semibold opacity-65 truncate">
                          {item.sourceApp || "Portfolio"} · {formatRelativeMomentTime(item.createdAt)}
                        </span>
                        <div className="flex items-center gap-1 shrink-0">
                          {!item.read && (
                            <span
                              aria-label="Unread"
                              className="w-2 h-2 rounded-full bg-[var(--accent-primary)]"
                            />
                          )}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              dismissHistoryItem(item.instanceId);
                            }}
                            aria-label="Remove notification from history"
                            className="w-5 h-5 rounded-full flex items-center justify-center opacity-55 hover:opacity-100 hover:bg-black/10 dark:hover:bg-white/10"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                      <div className="text-[12.5px] font-bold truncate mt-0.5">
                        {notificationPreviews === "never" ? "Portfolio Discovery" : item.title}
                      </div>
                      {item.description && notificationPreviews !== "never" && (
                        <div className="text-[11px] opacity-75 line-clamp-2 mt-0.5">
                          {item.description}
                        </div>
                      )}
                      {item.primaryAction?.label && (
                        <div className="mt-1.5 text-[10.5px] font-semibold text-[var(--accent-primary)]">
                          {item.primaryAction.label} →
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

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
