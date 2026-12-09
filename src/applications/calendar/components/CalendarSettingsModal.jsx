import { useState } from "react";
import { Bell, RotateCcw, X } from "lucide-react";
import { REMINDER_OPTIONS } from "../engine/recurrenceEngine";
import { useCalendarStore } from "../store/calendarStore";

export default function CalendarSettingsModal() {
  const isOpen = useCalendarStore((s) => s.isSettingsOpen);
  const settings = useCalendarStore((s) => s.settings);
  const setSettingsOpen = useCalendarStore((s) => s.setSettingsOpen);
  const updateSettings = useCalendarStore((s) => s.updateSettings);
  const requestBrowserNotifications = useCalendarStore((s) => s.requestBrowserNotifications);
  const resetDemoData = useCalendarStore((s) => s.resetDemoData);

  const [confirmReset, setConfirmReset] = useState(false);
  const [permStatus, setPermStatus] = useState("");

  if (!isOpen) return null;

  const handleEnableBrowserNotifications = async () => {
    const res = await requestBrowserNotifications();
    if (res === "granted") {
      setPermStatus("Browser notifications enabled.");
    } else if (res === "unsupported") {
      setPermStatus("Browser notifications unavailable; using macOS Notification Center.");
    } else {
      setPermStatus("Permission not granted; reminders will show in macOS Notification Center.");
    }
  };

  return (
    <div
      onClick={() => setSettingsOpen(false)}
      className="absolute inset-0 z-50 bg-black/28 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-4"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Calendar Settings"
        onClick={(e) => e.stopPropagation()}
        className="tahoe-glass-elevated w-full max-w-[390px] rounded-[18px] overflow-hidden shadow-2xl"
      >
        <div className="px-4 py-3 border-b border-[var(--os-separator)] flex items-center justify-between">
          <h3 className="text-[14px] font-bold">Calendar Settings</h3>
          <button
            type="button"
            onClick={() => setSettingsOpen(false)}
            aria-label="Close calendar settings"
            className="w-6 h-6 rounded-full flex items-center justify-center hover:bg-black/8 dark:hover:bg-white/12"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-3.5 text-[12.5px]">
          {/* Week Start */}
          <div className="flex items-center justify-between gap-3">
            <span className="font-medium">Start week on</span>
            <select
              value={settings.weekStartsOn}
              onChange={(e) => updateSettings({ weekStartsOn: Number(e.target.value) })}
              aria-label="Start week on"
              className="px-2.5 py-1 rounded-[8px] bg-white/80 dark:bg-black/30 border border-[var(--os-separator)] text-[12px]"
            >
              <option value={0}>Sunday</option>
              <option value={1}>Monday</option>
            </select>
          </div>

          {/* Default View */}
          <div className="flex items-center justify-between gap-3">
            <span className="font-medium">Default view</span>
            <select
              value={settings.defaultView}
              onChange={(e) => updateSettings({ defaultView: e.target.value })}
              aria-label="Default calendar view"
              className="px-2.5 py-1 rounded-[8px] bg-white/80 dark:bg-black/30 border border-[var(--os-separator)] text-[12px]"
            >
              <option value="day">Day</option>
              <option value="week">Week</option>
              <option value="month">Month</option>
              <option value="year">Year</option>
            </select>
          </div>

          {/* Default Reminder */}
          <div className="flex items-center justify-between gap-3">
            <span className="font-medium">Default alert</span>
            <select
              value={String(settings.defaultReminderMinutes ?? "15")}
              onChange={(e) => updateSettings({ defaultReminderMinutes: e.target.value })}
              aria-label="Default alert"
              className="px-2.5 py-1 rounded-[8px] bg-white/80 dark:bg-black/30 border border-[var(--os-separator)] text-[12px]"
            >
              {REMINDER_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="h-[1px] bg-[var(--os-separator)]" />

          {/* Explicit Opt-in Browser Notification Permission */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="font-medium flex items-center gap-1.5">
                  <Bell className="w-3.5 h-3.5 text-[#ff9500]" />
                  <span>System Browser Alerts</span>
                </div>
                <div className="text-[11px] opacity-65">
                  Optional native browser notifications in addition to Notification Center.
                </div>
              </div>
              <button
                type="button"
                onClick={handleEnableBrowserNotifications}
                className="px-2.5 py-1 rounded-[8px] bg-[var(--accent-primary)]/12 text-[var(--accent-primary)] hover:bg-[var(--accent-primary)] hover:text-white text-[11px] font-semibold transition-colors shrink-0"
              >
                {settings.browserNotificationsEnabled ? "Enabled" : "Allow"}
              </button>
            </div>
            {permStatus && (
              <p className="text-[11px] opacity-75">{permStatus}</p>
            )}
          </div>

          <div className="h-[1px] bg-[var(--os-separator)]" />

          {/* Reset Demo Data */}
          {confirmReset ? (
            <div className="p-2.5 rounded-[10px] bg-[#ff3b30]/10 border border-[#ff3b30]/30 space-y-2">
              <div className="text-[11.5px] font-semibold text-[#ff3b30]">
                Restore default calendars and sample events?
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="px-2.5 py-1 rounded-[7px] text-[11.5px] hover:bg-black/8 dark:hover:bg-white/10"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await resetDemoData();
                    setConfirmReset(false);
                    setSettingsOpen(false);
                  }}
                  className="px-2.5 py-1 rounded-[7px] bg-[#ff3b30] text-white text-[11.5px] font-semibold"
                >
                  Reset Data
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="w-full py-1.5 px-3 rounded-[9px] border border-[var(--os-separator)] hover:bg-black/5 dark:hover:bg-white/8 text-[12px] font-medium flex items-center justify-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Sample Calendar Data</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
