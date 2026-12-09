import { useRef, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  PanelLeft,
  Plus,
  Search,
  Settings,
  X,
} from "lucide-react";
import { useOutsideClick } from "../../../hooks/useOutsideClick";
import {
  MONTH_NAMES_FULL,
  MONTH_NAMES_SHORT,
  formatIsoParts,
  getIsoParts,
} from "../engine/dateUtils";
import { useCalendarStore } from "../store/calendarStore";

const VIEW_TABS = [
  { id: "day", label: "Day", shortcut: "⌘1" },
  { id: "week", label: "Week", shortcut: "⌘2" },
  { id: "month", label: "Month", shortcut: "⌘3" },
  { id: "year", label: "Year", shortcut: "⌘4" },
];

export default function CalendarToolbar({ searchInputRef, onToggleSidebar }) {
  const viewMode = useCalendarStore((s) => s.viewMode);
  const selectedDate = useCalendarStore((s) => s.selectedDate);
  const visibleMonthAnchor = useCalendarStore((s) => s.visibleMonthAnchor);
  const searchQuery = useCalendarStore((s) => s.searchQuery);
  const sidebarVisible = useCalendarStore((s) => s.sidebarVisible);

  const setViewMode = useCalendarStore((s) => s.setViewMode);
  const navigatePeriod = useCalendarStore((s) => s.navigatePeriod);
  const goToToday = useCalendarStore((s) => s.goToToday);
  const setSelectedDate = useCalendarStore((s) => s.setSelectedDate);
  const setSearchQuery = useCalendarStore((s) => s.setSearchQuery);
  const toggleSidebar = useCalendarStore((s) => s.toggleSidebar);
  const openCreateEventModal = useCalendarStore((s) => s.openCreateEventModal);
  const setSettingsOpen = useCalendarStore((s) => s.setSettingsOpen);

  const [datePickerOpen, setDatePickerOpen] = useState(false);
  const pickerRef = useRef(null);
  useOutsideClick(pickerRef, () => setDatePickerOpen(false), datePickerOpen);

  const anchorParts = getIsoParts(viewMode === "month" ? visibleMonthAnchor : selectedDate) || {
    year: new Date().getFullYear(),
    monthIndex: new Date().getMonth(),
    day: 1,
  };
  const [pickerYear, setPickerYear] = useState(anchorParts.year);

  const headingLabel =
    viewMode === "year"
      ? String(anchorParts.year)
      : viewMode === "day"
      ? `${MONTH_NAMES_SHORT[anchorParts.monthIndex]} ${anchorParts.day}, ${anchorParts.year}`
      : `${MONTH_NAMES_FULL[anchorParts.monthIndex]} ${anchorParts.year}`;

  return (
    <header className="px-2.5 sm:px-3.5 py-2 border-b border-[var(--os-separator)] bg-black/[0.02] dark:bg-white/[0.02] flex flex-wrap items-center justify-between gap-2 shrink-0">
      {/* Left: Sidebar Toggle, Navigation, Month/Year Picker */}
      <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
        <button
          type="button"
          onClick={() => (onToggleSidebar ? onToggleSidebar() : toggleSidebar())}
          aria-label={sidebarVisible ? "Hide Calendar Sidebar" : "Show Calendar Sidebar"}
          title="Toggle Sidebar"
          className={`w-7 h-7 rounded-[7px] flex items-center justify-center transition-colors ${
            sidebarVisible
              ? "bg-black/8 dark:bg-white/12 text-[var(--accent-primary)]"
              : "hover:bg-black/8 dark:hover:bg-white/10 opacity-75"
          }`}
        >
          <PanelLeft className="w-4 h-4" />
        </button>

        <div className="flex items-center rounded-[8px] border border-[var(--os-separator)] bg-black/[0.03] dark:bg-white/[0.05] p-0.5">
          <button
            type="button"
            onClick={() => navigatePeriod(-1)}
            aria-label="Previous"
            className="w-6 h-6 rounded-[6px] flex items-center justify-center hover:bg-black/8 dark:hover:bg-white/12"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={goToToday}
            className="px-2 h-6 rounded-[6px] text-[11.5px] font-semibold hover:bg-black/8 dark:hover:bg-white/12 transition-colors"
          >
            Today
          </button>
          <button
            type="button"
            onClick={() => navigatePeriod(1)}
            aria-label="Next"
            className="w-6 h-6 rounded-[6px] flex items-center justify-center hover:bg-black/8 dark:hover:bg-white/12"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="relative" ref={pickerRef}>
          <button
            type="button"
            onClick={() => {
              setPickerYear(anchorParts.year);
              setDatePickerOpen((v) => !v);
            }}
            aria-expanded={datePickerOpen}
            aria-label="Jump to month and year"
            className="px-2 py-1 rounded-[8px] hover:bg-black/6 dark:hover:bg-white/10 text-[13.5px] sm:text-[15px] font-bold tracking-tight truncate max-w-[170px] sm:max-w-none transition-colors"
          >
            {headingLabel}
          </button>

          {datePickerOpen && (
            <div
              role="dialog"
              aria-label="Select Month and Year"
              className="tahoe-glass-elevated absolute left-0 top-full mt-1.5 z-40 w-60 rounded-[14px] p-3"
            >
              <div className="flex items-center justify-between mb-2">
                <button
                  type="button"
                  aria-label="Previous year"
                  onClick={() => setPickerYear((y) => y - 1)}
                  className="w-6 h-6 rounded-full flex items-center justify-center hover:bg-black/8 dark:hover:bg-white/12"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <span className="text-[13px] font-bold tabular-nums">{pickerYear}</span>
                <button
                  type="button"
                  aria-label="Next year"
                  onClick={() => setPickerYear((y) => y + 1)}
                  className="w-6 h-6 rounded-full flex items-center justify-center hover:bg-black/8 dark:hover:bg-white/12"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="grid grid-cols-3 gap-1">
                {MONTH_NAMES_SHORT.map((name, idx) => {
                  const isCurrent =
                    pickerYear === anchorParts.year && idx === anchorParts.monthIndex;
                  return (
                    <button
                      key={name}
                      type="button"
                      onClick={() => {
                        setSelectedDate(formatIsoParts(pickerYear, idx, 1));
                        setDatePickerOpen(false);
                      }}
                      className={`py-1.5 rounded-[8px] text-[12px] font-medium transition-colors ${
                        isCurrent
                          ? "bg-[var(--accent-primary)] text-white font-semibold"
                          : "hover:bg-black/8 dark:hover:bg-white/12"
                      }`}
                    >
                      {name}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Center: Segmented View Selector */}
      <div
        role="tablist"
        aria-label="Calendar view mode"
        className="flex items-center gap-0.5 p-0.5 rounded-[9px] bg-black/7 dark:bg-white/10"
      >
        {VIEW_TABS.map((tab) => {
          const active = viewMode === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              title={`${tab.label} View (${tab.shortcut})`}
              onClick={() => setViewMode(tab.id)}
              className={`px-2.5 sm:px-3 py-1 rounded-[7px] text-[11.5px] font-semibold transition-all ${
                active
                  ? "bg-white dark:bg-white/20 shadow-xs text-[var(--accent-primary)] dark:text-white"
                  : "opacity-70 hover:opacity-100"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Right: Search, Create Event, Settings */}
      <div className="flex items-center gap-1.5 w-full sm:w-auto justify-end">
        <div className="relative flex-1 sm:flex-initial sm:w-44 md:w-48">
          <Search className="w-3.5 h-3.5 opacity-50 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            ref={searchInputRef}
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search events (⌘F)"
            aria-label="Search calendar events"
            className="w-full h-7 pl-7 pr-6 rounded-[8px] text-[12px] bg-black/[0.05] dark:bg-white/[0.08] border border-transparent focus:border-[var(--accent-primary)] focus:bg-white/80 dark:focus:bg-black/30 outline-none transition-all"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              aria-label="Clear search"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 w-4 h-4 rounded-full flex items-center justify-center opacity-60 hover:opacity-100"
            >
              <X className="w-3 h-3" />
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() => openCreateEventModal()}
          aria-label="Create new event"
          title="New Event (⌘N)"
          className="h-7 px-2.5 rounded-[8px] bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-white text-[12px] font-semibold flex items-center gap-1 shadow-xs transition-colors shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          <span className="hidden md:inline">New Event</span>
        </button>

        <button
          type="button"
          onClick={() => setSettingsOpen(true)}
          aria-label="Calendar Settings"
          title="Calendar Settings"
          className="w-7 h-7 rounded-[8px] flex items-center justify-center hover:bg-black/8 dark:hover:bg-white/12 opacity-75 hover:opacity-100 transition-colors shrink-0"
        >
          <Settings className="w-3.5 h-3.5" />
        </button>
      </div>
    </header>
  );
}
