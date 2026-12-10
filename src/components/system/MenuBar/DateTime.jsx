import { Bell } from "lucide-react";
import { formatMenuBarDateTime, useSystemClock } from "../../../hooks/useSystemClock";
import { useDesktopStore } from "../../../store/desktopStore";
import { useMomentsStore } from "../../../applications/moments/store/momentsStore";

export default function DateTime() {
  const now = useSystemClock(1000);
  const showClock = useDesktopStore((s) => s.showClock);
  const use24Hour = useDesktopStore((s) => s.use24Hour);
  const showSeconds = useDesktopStore((s) => s.showSeconds);
  const showWeekday = useDesktopStore((s) => s.showWeekday);
  const showDate = useDesktopStore((s) => s.showDate);
  const dateFormat = useDesktopStore((s) => s.dateFormat);
  const isNotificationCenterOpen = useDesktopStore((s) => s.isNotificationCenterOpen);
  const toggleNotificationCenter = useDesktopStore((s) => s.toggleNotificationCenter);
  const unreadMomentsCount = useMomentsStore(
    (s) => s.prefs.history.filter((m) => !m.read).length
  );

  const { dateLabel, timeLabel } = formatMenuBarDateTime(now, {
    use24Hour,
    showSeconds,
    showWeekday,
    showDate,
    showClock,
    dateFormat,
  });

  const hasText = Boolean(dateLabel || timeLabel);

  return (
    <button
      type="button"
      onClick={toggleNotificationCenter}
      aria-label="Notification Center and Date Time"
      aria-expanded={isNotificationCenterOpen}
      title="Open Notification Center"
      className={`h-[22px] px-[9px] rounded-[7px] flex items-center gap-[6px] text-[12.5px] font-medium tracking-[-0.01em] whitespace-nowrap transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)] ${isNotificationCenterOpen
          ? "bg-[var(--menubar-active)]"
          : "hover:bg-[var(--menubar-hover)]"
        }`}
    >
      {dateLabel && <span className="hidden xs:inline sm:inline">{dateLabel}</span>}
      {timeLabel && (
        <time dateTime={now.toISOString()} className="tabular-nums">
          {timeLabel}
        </time>
      )}
      {!hasText && <Bell className="w-[13px] h-[13px]" />}
      {unreadMomentsCount > 0 && !isNotificationCenterOpen && (
        <span
          aria-label={`${unreadMomentsCount} unread notifications`}
          className="w-1.5 h-1.5 rounded-full bg-[var(--accent-primary)] shrink-0"
        />
      )}
    </button>
  );
}
