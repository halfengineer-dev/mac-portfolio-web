import { useMemo, useState } from "react";
import {
  Bell,
  Check,
  ChevronLeft,
  ChevronRight,
  Pencil,
  Plus,
  Settings,
  Trash2,
  X,
} from "lucide-react";
import { CALENDAR_COLOR_PALETTE } from "../data/defaultCalendarData";
import {
  MONTH_NAMES_SHORT,
  addDays,
  addMonths,
  formatDisplayTime,
  formatIsoParts,
  getIsoParts,
  getMonthGrid,
  getOrderedWeekdays,
  toIsoDate,
} from "../engine/dateUtils";
import { expandEventsForRange } from "../engine/recurrenceEngine";
import { formatReminderLabel, parseReminderMinutes } from "../engine/reminderEngine";
import { useDesktopStore } from "../../../store/desktopStore";
import { useCalendarStore } from "../store/calendarStore";

export default function CalendarSidebar({ mobileDrawerOpen, onCloseMobileDrawer }) {
  const calendars = useCalendarStore((s) => s.calendars);
  const events = useCalendarStore((s) => s.events);
  const settings = useCalendarStore((s) => s.settings);
  const selectedDate = useCalendarStore((s) => s.selectedDate);
  const sidebarVisible = useCalendarStore((s) => s.sidebarVisible);

  const setSelectedDate = useCalendarStore((s) => s.setSelectedDate);
  const setViewMode = useCalendarStore((s) => s.setViewMode);
  const selectOccurrence = useCalendarStore((s) => s.selectOccurrence);
  const toggleCalendarVisibility = useCalendarStore((s) => s.toggleCalendarVisibility);
  const createCalendar = useCalendarStore((s) => s.createCalendar);
  const updateCalendar = useCalendarStore((s) => s.updateCalendar);
  const deleteCalendar = useCalendarStore((s) => s.deleteCalendar);
  const setSettingsOpen = useCalendarStore((s) => s.setSettingsOpen);

  const use24Hour = useDesktopStore((s) => s.use24Hour);

  const selectedParts = getIsoParts(selectedDate) || {
    year: new Date().getFullYear(),
    monthIndex: new Date().getMonth(),
    day: new Date().getDate(),
  };

  const [miniMonthIso, setMiniMonthIso] = useState(() =>
    formatIsoParts(selectedParts.year, selectedParts.monthIndex, 1)
  );
  const [prevSelectedMonthKey, setPrevSelectedMonthKey] = useState(
    `${selectedParts.year}-${selectedParts.monthIndex}`
  );
  const currentSelectedMonthKey = `${selectedParts.year}-${selectedParts.monthIndex}`;
  if (currentSelectedMonthKey !== prevSelectedMonthKey) {
    setPrevSelectedMonthKey(currentSelectedMonthKey);
    setMiniMonthIso(formatIsoParts(selectedParts.year, selectedParts.monthIndex, 1));
  }

  const [addingCalendar, setAddingCalendar] = useState(false);
  const [newCalName, setNewCalName] = useState("");
  const [newCalColor, setNewCalColor] = useState(CALENDAR_COLOR_PALETTE[4].hex);
  const [editingCalId, setEditingCalId] = useState(null);
  const [editCalName, setEditCalName] = useState("");
  const [editCalColor, setEditCalColor] = useState("#007aff");

  const miniParts = getIsoParts(miniMonthIso) || selectedParts;
  const todayIso = toIsoDate(new Date());

  const calendarsById = useMemo(
    () => Object.fromEntries(calendars.map((c) => [c.id, c])),
    [calendars]
  );

  const miniGrid = useMemo(
    () => getMonthGrid(miniParts.year, miniParts.monthIndex, settings.weekStartsOn),
    [miniParts.year, miniParts.monthIndex, settings.weekStartsOn]
  );

  const weekdayHeaders = useMemo(
    () => getOrderedWeekdays(settings.weekStartsOn, "narrow"),
    [settings.weekStartsOn]
  );

  const miniEventDays = useMemo(() => {
    if (miniGrid.length === 0) return new Set();
    const occs = expandEventsForRange(
      events,
      calendarsById,
      miniGrid[0].iso,
      miniGrid[miniGrid.length - 1].iso
    );
    const set = new Set();
    for (const o of occs) {
      let cursor = o.startDate;
      let guard = 0;
      while (cursor <= o.endDate && guard < 45) {
        set.add(cursor);
        cursor = addDays(cursor, 1);
        guard += 1;
      }
    }
    return set;
  }, [events, calendarsById, miniGrid]);

  const eventCountsByCal = useMemo(() => {
    const counts = {};
    for (const evt of events) {
      counts[evt.calendarId] = (counts[evt.calendarId] || 0) + 1;
    }
    return counts;
  }, [events]);

  const scheduledReminders = useMemo(() => {
    const occs = expandEventsForRange(events, calendarsById, todayIso, addDays(todayIso, 14));
    return occs
      .filter((o) => parseReminderMinutes(o.reminder) !== null)
      .slice(0, 5);
  }, [events, calendarsById, todayIso]);

  const handleCreateCalendar = (e) => {
    e.preventDefault();
    if (!newCalName.trim()) return;
    createCalendar({ name: newCalName.trim(), color: newCalColor });
    setNewCalName("");
    setAddingCalendar(false);
  };

  const handleSaveCalendarEdit = (e) => {
    e.preventDefault();
    if (!editingCalId || !editCalName.trim()) return;
    updateCalendar(editingCalId, { name: editCalName.trim(), color: editCalColor });
    setEditingCalId(null);
  };

  const sidebarContent = (
    <div className="flex flex-col h-full gap-3.5 text-[12px]">
      {/* Mobile Drawer Close Header */}
      {mobileDrawerOpen && (
        <div className="flex items-center justify-between pb-2 border-b border-[var(--os-separator)] md:hidden">
          <span className="font-bold text-[13px]">Calendars</span>
          <button
            type="button"
            onClick={onCloseMobileDrawer}
            aria-label="Close calendar sidebar"
            className="w-7 h-7 rounded-full flex items-center justify-center hover:bg-black/10 dark:hover:bg-white/10"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Mini Calendar */}
      <section aria-label="Mini Calendar" className="shrink-0">
        <div className="flex items-center justify-between px-1 mb-1.5">
          <span className="text-[12px] font-bold">
            {MONTH_NAMES_SHORT[miniParts.monthIndex]} {miniParts.year}
          </span>
          <div className="flex items-center gap-0.5">
            <button
              type="button"
              aria-label="Previous mini month"
              onClick={() => setMiniMonthIso((prev) => addMonths(prev, -1, 1))}
              className="w-5 h-5 rounded-full flex items-center justify-center hover:bg-black/8 dark:hover:bg-white/12"
            >
              <ChevronLeft className="w-3 h-3" />
            </button>
            <button
              type="button"
              aria-label="Next mini month"
              onClick={() => setMiniMonthIso((prev) => addMonths(prev, 1, 1))}
              className="w-5 h-5 rounded-full flex items-center justify-center hover:bg-black/8 dark:hover:bg-white/12"
            >
              <ChevronRight className="w-3 h-3" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-7 text-center mb-0.5">
          {weekdayHeaders.map((wd, idx) => (
            <div
              key={`${wd.label}-${idx}`}
              className={`text-[10px] font-semibold py-0.5 ${
                wd.isWeekend ? "opacity-45" : "opacity-65"
              }`}
            >
              {wd.label}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-y-0.5 text-center">
          {miniGrid.map((cell) => {
            const isToday = cell.iso === todayIso;
            const isSelected = cell.iso === selectedDate;
            const hasEvents = miniEventDays.has(cell.iso);

            return (
              <button
                key={cell.iso}
                type="button"
                onClick={() => {
                  setSelectedDate(cell.iso);
                  onCloseMobileDrawer?.();
                }}
                aria-label={cell.iso}
                aria-pressed={isSelected}
                className={`relative h-6 w-6 mx-auto rounded-full flex items-center justify-center text-[11px] tabular-nums transition-colors ${
                  isToday
                    ? "bg-[#ff3b30] text-white font-bold"
                    : isSelected
                    ? "bg-[var(--accent-primary)] text-white font-semibold"
                    : !cell.inMonth
                    ? "opacity-30 hover:bg-black/6 dark:hover:bg-white/10"
                    : cell.isWeekend
                    ? "opacity-60 hover:bg-black/8 dark:hover:bg-white/12"
                    : "hover:bg-black/8 dark:hover:bg-white/12 font-medium"
                }`}
              >
                <span>{cell.day}</span>
                {hasEvents && (
                  <span
                    className={`absolute bottom-[1px] w-1 h-1 rounded-full ${
                      isToday || isSelected ? "bg-white" : "bg-[var(--accent-primary)]"
                    }`}
                  />
                )}
              </button>
            );
          })}
        </div>
      </section>

      <div className="h-[1px] bg-[var(--os-separator)] shrink-0" />

      {/* My Calendars */}
      <section aria-label="My Calendars" className="space-y-1.5">
        <div className="flex items-center justify-between px-1">
          <h3 className="text-[11px] font-semibold uppercase tracking-wider opacity-50">
            My Calendars
          </h3>
          <button
            type="button"
            onClick={() => setAddingCalendar((v) => !v)}
            aria-label="Add new calendar"
            title="New Calendar"
            className="w-5 h-5 rounded-md flex items-center justify-center hover:bg-black/8 dark:hover:bg-white/12 opacity-70 hover:opacity-100"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>

        <ul className="space-y-0.5">
          {calendars.map((cal) => {
            const count = eventCountsByCal[cal.id] || 0;
            const isEditing = editingCalId === cal.id;

            if (isEditing) {
              return (
                <li
                  key={cal.id}
                  className="p-2 rounded-[10px] bg-black/[0.04] dark:bg-white/[0.06] space-y-2"
                >
                  <form onSubmit={handleSaveCalendarEdit} className="space-y-2">
                    <input
                      type="text"
                      value={editCalName}
                      onChange={(e) => setEditCalName(e.target.value)}
                      aria-label="Calendar name"
                      autoFocus
                      className="w-full px-2 py-1 rounded-[6px] text-[12px] bg-white/80 dark:bg-black/30 border border-[var(--os-separator)] outline-none focus:border-[var(--accent-primary)]"
                    />
                    <div className="flex items-center gap-1 flex-wrap">
                      {CALENDAR_COLOR_PALETTE.map((swatch) => (
                        <button
                          key={swatch.id}
                          type="button"
                          onClick={() => setEditCalColor(swatch.hex)}
                          aria-label={swatch.label}
                          className={`w-4 h-4 rounded-full transition-transform ${
                            editCalColor === swatch.hex ? "scale-125 ring-2 ring-white shadow-xs" : ""
                          }`}
                          style={{ backgroundColor: swatch.hex }}
                        />
                      ))}
                    </div>
                    <div className="flex items-center justify-between gap-1">
                      {calendars.length > 1 ? (
                        <button
                          type="button"
                          onClick={() => {
                            deleteCalendar(cal.id);
                            setEditingCalId(null);
                          }}
                          aria-label={`Delete ${cal.name}`}
                          className="p-1 rounded text-[#ff3b30] hover:bg-[#ff3b30]/12"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      ) : (
                        <span />
                      )}
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setEditingCalId(null)}
                          className="px-2 py-0.5 rounded text-[11px] opacity-70 hover:opacity-100"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          className="px-2 py-0.5 rounded bg-[var(--accent-primary)] text-white text-[11px] font-semibold"
                        >
                          Save
                        </button>
                      </div>
                    </div>
                  </form>
                </li>
              );
            }

            return (
              <li
                key={cal.id}
                className="group flex items-center justify-between gap-1.5 px-1.5 py-1 rounded-[8px] hover:bg-black/[0.04] dark:hover:bg-white/[0.06] transition-colors"
              >
                <button
                  type="button"
                  onClick={() => toggleCalendarVisibility(cal.id)}
                  aria-pressed={cal.isVisible}
                  className="flex items-center gap-2 min-w-0 flex-1 text-left"
                >
                  <span
                    className="w-3.5 h-3.5 rounded-[4px] flex items-center justify-center shrink-0 border transition-colors"
                    style={{
                      backgroundColor: cal.isVisible ? cal.color : "transparent",
                      borderColor: cal.color,
                    }}
                  >
                    {cal.isVisible && <Check className="w-2.5 h-2.5 text-white stroke-[3]" />}
                  </span>
                  <span
                    className={`text-[12px] font-medium truncate ${
                      cal.isVisible ? "" : "opacity-45 line-through"
                    }`}
                  >
                    {cal.name}
                  </span>
                </button>

                <div className="flex items-center gap-1 shrink-0">
                  <span className="text-[10px] opacity-45 tabular-nums">{count}</span>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingCalId(cal.id);
                      setEditCalName(cal.name);
                      setEditCalColor(cal.color);
                    }}
                    aria-label={`Edit ${cal.name}`}
                    className="opacity-0 group-hover:opacity-75 hover:!opacity-100 p-0.5 rounded transition-opacity"
                  >
                    <Pencil className="w-3 h-3" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>

        {addingCalendar && (
          <form
            onSubmit={handleCreateCalendar}
            className="p-2 rounded-[10px] bg-black/[0.04] dark:bg-white/[0.06] space-y-2"
          >
            <input
              type="text"
              value={newCalName}
              onChange={(e) => setNewCalName(e.target.value)}
              placeholder="Calendar name..."
              autoFocus
              className="w-full px-2 py-1 rounded-[6px] text-[12px] bg-white/80 dark:bg-black/30 border border-[var(--os-separator)] outline-none focus:border-[var(--accent-primary)]"
            />
            <div className="flex items-center gap-1 flex-wrap">
              {CALENDAR_COLOR_PALETTE.map((swatch) => (
                <button
                  key={swatch.id}
                  type="button"
                  onClick={() => setNewCalColor(swatch.hex)}
                  aria-label={swatch.label}
                  className={`w-4 h-4 rounded-full transition-transform ${
                    newCalColor === swatch.hex ? "scale-125 ring-2 ring-white shadow-xs" : ""
                  }`}
                  style={{ backgroundColor: swatch.hex }}
                />
              ))}
            </div>
            <div className="flex justify-end gap-1">
              <button
                type="button"
                onClick={() => setAddingCalendar(false)}
                className="px-2 py-0.5 rounded text-[11px] opacity-70 hover:opacity-100"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-2 py-0.5 rounded bg-[var(--accent-primary)] text-white text-[11px] font-semibold"
              >
                Create
              </button>
            </div>
          </form>
        )}
      </section>

      <div className="h-[1px] bg-[var(--os-separator)] shrink-0" />

      {/* Scheduled Reminders */}
      <section aria-label="Scheduled Reminders" className="flex-1 min-h-0 flex flex-col">
        <div className="flex items-center gap-1.5 px-1 mb-1.5">
          <Bell className="w-3 h-3 text-[#ff9500]" />
          <h3 className="text-[11px] font-semibold uppercase tracking-wider opacity-50">
            Scheduled Reminders
          </h3>
        </div>

        {scheduledReminders.length > 0 ? (
          <div className="space-y-1 overflow-y-auto os-scroll pr-0.5">
            {scheduledReminders.map((occ) => (
              <button
                key={occ.occurrenceId}
                type="button"
                onClick={() => {
                  setSelectedDate(occ.startDate);
                  setViewMode("day");
                  selectOccurrence(occ);
                  onCloseMobileDrawer?.();
                }}
                className="w-full text-left px-2 py-1.5 rounded-[8px] hover:bg-black/[0.05] dark:hover:bg-white/[0.08] transition-colors flex items-start gap-2"
              >
                <span
                  className="w-2 h-2 rounded-full mt-1 shrink-0"
                  style={{ backgroundColor: occ.effectiveColor }}
                />
                <div className="min-w-0">
                  <div className="text-[11.5px] font-medium truncate">{occ.title}</div>
                  <div className="text-[10px] opacity-60 truncate">
                    {occ.startDate === todayIso ? "Today" : occ.startDate} ·{" "}
                    {occ.isAllDay ? "All Day" : formatDisplayTime(occ.startTime, use24Hour)} ·{" "}
                    {formatReminderLabel(occ.reminder)}
                  </div>
                </div>
              </button>
            ))}
          </div>
        ) : (
          <p className="px-1 text-[11px] opacity-50">No upcoming reminders</p>
        )}
      </section>

      {/* Settings Quick Access */}
      <button
        type="button"
        onClick={() => {
          setSettingsOpen(true);
          onCloseMobileDrawer?.();
        }}
        className="w-full flex items-center gap-2 px-2 py-1.5 rounded-[8px] hover:bg-black/[0.05] dark:hover:bg-white/[0.08] text-[11.5px] font-medium opacity-80 hover:opacity-100 transition-colors shrink-0"
      >
        <Settings className="w-3.5 h-3.5" />
        <span>Calendar Settings...</span>
      </button>
    </div>
  );

  return (
    <>
      {/* Desktop / Tablet Persistent Inset Sidebar */}
      {sidebarVisible && (
        <aside className="hidden md:flex flex-col w-[228px] lg:w-[242px] m-2 mr-0 rounded-[14px] border border-[var(--os-separator)] bg-[var(--surface-secondary)] backdrop-blur-md p-3 shrink-0 overflow-y-auto os-scroll">
          {sidebarContent}
        </aside>
      )}

      {/* Mobile / Narrow Responsive Drawer */}
      {mobileDrawerOpen && (
        <div className="md:hidden fixed inset-0 z-50 flex">
          <div
            onClick={onCloseMobileDrawer}
            className="absolute inset-0 bg-black/35 backdrop-blur-[2px]"
          />
          <aside className="relative z-10 w-[264px] max-w-[82vw] h-full bg-[var(--surface-primary)] border-r border-[var(--os-separator)] p-3.5 overflow-y-auto os-scroll shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
}
