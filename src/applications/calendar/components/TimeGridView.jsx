import { useEffect, useMemo, useRef, useState } from "react";
import { Plus } from "lucide-react";
import { useDesktopStore } from "../../../store/desktopStore";
import { useSystemClock } from "../../../hooks/useSystemClock";
import {
  addDays,
  diffDays,
  formatDisplayTime,
  formatHourLabel,
  getMinutesOfDay,
  minutesToTime24,
  toIsoDate,
} from "../engine/dateUtils";
import {
  buildDaySegmentsMap,
  expandEventsForRange,
  layoutOverlappingSegments,
} from "../engine/recurrenceEngine";
import { useCalendarStore } from "../store/calendarStore";

const HOUR_HEIGHT = 52;
const TOTAL_HEIGHT = HOUR_HEIGHT * 24;
const HOURS = Array.from({ length: 24 }, (_, i) => i);

function snapMinutes(mins) {
  return Math.max(0, Math.min(1440, Math.round(mins / 15) * 15));
}

export default function TimeGridView({
  days, // array of { iso, day, shortName, fullName, isWeekend }
  mode = "week", // 'week' | 'day'
  onRequestMoveOccurrence,
}) {
  const events = useCalendarStore((s) => s.events);
  const calendars = useCalendarStore((s) => s.calendars);
  const selectedDate = useCalendarStore((s) => s.selectedDate);

  const setSelectedDate = useCalendarStore((s) => s.setSelectedDate);
  const selectOccurrence = useCalendarStore((s) => s.selectOccurrence);
  const openCreateEventModal = useCalendarStore((s) => s.openCreateEventModal);

  const use24Hour = useDesktopStore((s) => s.use24Hour);
  const now = useSystemClock(30000);
  const todayIso = toIsoDate(now);
  const nowMinutes = now.getHours() * 60 + now.getMinutes();

  const scrollRef = useRef(null);
  const gridRef = useRef(null);
  const hasScrolledRef = useRef(false);

  // Interactive states: range selection, event drag, event resize
  const [rangeSelection, setRangeSelection] = useState(null); // { dayIso, startMin, endMin }
  const [dragPreview, setDragPreview] = useState(null); // { occId, dayIso, startMin, endMin }
  const [resizePreview, setResizePreview] = useState(null); // { occId, dayIso, startMin, endMin }

  useEffect(() => {
    if (!scrollRef.current || hasScrolledRef.current) return;
    hasScrolledRef.current = true;
    const targetHour = Math.max(0, Math.min(18, now.getHours() - 2));
    scrollRef.current.scrollTop = Math.max(7 * HOUR_HEIGHT, targetHour * HOUR_HEIGHT);
  }, [now]);

  const calendarsById = useMemo(
    () => Object.fromEntries(calendars.map((c) => [c.id, c])),
    [calendars]
  );

  const rangeStartIso = days[0]?.iso || selectedDate;
  const rangeEndIso = days[days.length - 1]?.iso || selectedDate;

  const daySegmentsMap = useMemo(() => {
    const occs = expandEventsForRange(events, calendarsById, rangeStartIso, rangeEndIso);
    return buildDaySegmentsMap(occs, rangeStartIso, rangeEndIso);
  }, [events, calendarsById, rangeStartIso, rangeEndIso]);

  const dayColumns = useMemo(() => {
    return days.map((d) => {
      const segs = daySegmentsMap[d.iso] || [];
      const allDaySegs = segs.filter((s) => s.renderAsAllDayRow);
      const timedSegs = layoutOverlappingSegments(segs.filter((s) => !s.renderAsAllDayRow));
      return { ...d, allDaySegs, timedSegs };
    });
  }, [days, daySegmentsMap]);

  const hasAnyAllDay = dayColumns.some((c) => c.allDaySegs.length > 0);

  const getMinutesFromPointerY = (clientY) => {
    const rect = gridRef.current?.getBoundingClientRect();
    if (!rect) return 0;
    const y = Math.max(0, Math.min(TOTAL_HEIGHT, clientY - rect.top));
    return snapMinutes((y / HOUR_HEIGHT) * 60);
  };

  const getDayIsoFromPointerX = (clientX) => {
    const rect = gridRef.current?.getBoundingClientRect();
    if (!rect || days.length === 0) return selectedDate;
    const relX = Math.max(0, Math.min(rect.width - 1, clientX - rect.left));
    const idx = Math.min(days.length - 1, Math.floor((relX / rect.width) * days.length));
    return days[idx].iso;
  };

  // Drag-to-select empty time range
  const handleGridPointerDown = (e, dayIso) => {
    if (e.button !== 0 || e.target.closest("[data-event-block]")) return;
    // On coarse touch devices, allow normal vertical scrolling unless tapping
    if (window.matchMedia?.("(pointer: coarse)").matches) return;

    const anchorMin = getMinutesFromPointerY(e.clientY);
    setSelectedDate(dayIso);
    setRangeSelection({ dayIso, startMin: anchorMin, endMin: Math.min(1440, anchorMin + 60) });

    let moved = false;
    const onMove = (ev) => {
      const curMin = getMinutesFromPointerY(ev.clientY);
      if (Math.abs(curMin - anchorMin) >= 15) moved = true;
      const startMin = Math.min(anchorMin, curMin);
      const endMin = Math.max(startMin + 30, Math.max(anchorMin, curMin));
      setRangeSelection({ dayIso, startMin, endMin: Math.min(1440, endMin) });
    };

    const onUp = (ev) => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      const curMin = getMinutesFromPointerY(ev.clientY);
      const startMin = moved ? Math.min(anchorMin, curMin) : anchorMin;
      const endMin = moved
        ? Math.min(1439, Math.max(startMin + 30, Math.max(anchorMin, curMin)))
        : Math.min(1439, anchorMin + 60);
      setRangeSelection(null);
      if (moved) {
        openCreateEventModal({
          startDate: dayIso,
          endDate: dayIso,
          startTime: minutesToTime24(startMin),
          endTime: minutesToTime24(endMin),
        });
      }
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  // Drag event block to another day/time
  const handleEventPointerDown = (e, seg) => {
    if (e.button !== 0 || e.target.closest("[data-resize-handle]")) return;
    if (seg.isMultiDay || window.matchMedia?.("(pointer: coarse)").matches) return;

    e.stopPropagation();
    const startX = e.clientX;
    const startY = e.clientY;
    const origStartMin = getMinutesOfDay(seg.startTime);
    const origEndMin = Math.max(origStartMin + 15, getMinutesOfDay(seg.endTime));
    const durationMin = origEndMin - origStartMin;
    const pointerOffsetMin = getMinutesFromPointerY(e.clientY) - origStartMin;

    let dragging = false;
    let latestPreview = null;

    const onMove = (ev) => {
      if (!dragging && (Math.abs(ev.clientX - startX) > 6 || Math.abs(ev.clientY - startY) > 6)) {
        dragging = true;
      }
      if (!dragging) return;
      const targetDayIso = getDayIsoFromPointerX(ev.clientX);
      const rawStart = getMinutesFromPointerY(ev.clientY) - pointerOffsetMin;
      const clampedStart = Math.max(0, Math.min(1440 - durationMin, snapMinutes(rawStart)));
      latestPreview = {
        occId: seg.occurrenceId,
        dayIso: targetDayIso,
        startMin: clampedStart,
        endMin: clampedStart + durationMin,
      };
      setDragPreview(latestPreview);
    };

    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      setDragPreview(null);
      if (dragging && latestPreview) {
        const changed =
          latestPreview.dayIso !== seg.startDate || latestPreview.startMin !== origStartMin;
        if (changed) {
          const span = Math.max(0, diffDays(seg.startDate, seg.endDate || seg.startDate));
          onRequestMoveOccurrence?.(seg, {
            startDate: latestPreview.dayIso,
            endDate: addDays(latestPreview.dayIso, span),
            startTime: minutesToTime24(latestPreview.startMin),
            endTime: minutesToTime24(Math.min(1439, latestPreview.endMin)),
          });
        }
      }
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  // Drag bottom handle to resize event duration
  const handleResizePointerDown = (e, seg) => {
    if (e.button !== 0 || seg.isMultiDay) return;
    e.preventDefault();
    e.stopPropagation();

    const startMin = seg.segmentStartMin;
    let latestEndMin = seg.segmentEndMin;
    setResizePreview({ occId: seg.occurrenceId, dayIso: seg.segmentDate, startMin, endMin: latestEndMin });

    const onMove = (ev) => {
      const pointerMin = getMinutesFromPointerY(ev.clientY);
      latestEndMin = Math.max(startMin + 15, Math.min(1439, pointerMin));
      setResizePreview({
        occId: seg.occurrenceId,
        dayIso: seg.segmentDate,
        startMin,
        endMin: latestEndMin,
      });
    };

    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      setResizePreview(null);
      if (latestEndMin !== seg.segmentEndMin) {
        onRequestMoveOccurrence?.(seg, {
          startDate: seg.startDate,
          endDate: seg.endDate,
          startTime: seg.startTime,
          endTime: minutesToTime24(latestEndMin),
        });
      }
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col overflow-hidden select-none">
      {/* Day Column Headers */}
      <div className="flex border-b border-[var(--os-separator)] bg-black/[0.015] dark:bg-white/[0.015] shrink-0">
        <div className="w-12 sm:w-14 shrink-0 border-r border-[var(--os-separator)] flex items-end justify-end pr-1.5 pb-1 text-[9.5px] opacity-45">
          {Intl.DateTimeFormat().resolvedOptions().timeZone?.split("/").pop()?.replace(/_/g, " ") || "Local"}
        </div>

        <div
          className="flex-1 grid"
          style={{ gridTemplateColumns: `repeat(${dayColumns.length}, minmax(0, 1fr))` }}
        >
          {dayColumns.map((col) => {
            const isToday = col.iso === todayIso;
            const isSelected = col.iso === selectedDate;
            return (
              <button
                key={col.iso}
                type="button"
                onClick={() => setSelectedDate(col.iso)}
                className={`py-1.5 px-1 border-r last:border-r-0 border-[var(--os-separator)] flex items-center justify-center gap-1.5 transition-colors ${
                  isSelected && mode === "week" ? "bg-[var(--accent-primary)]/[0.06]" : ""
                }`}
              >
                <span
                  className={`text-[11px] font-semibold ${
                    isToday ? "text-[#ff3b30]" : col.isWeekend ? "opacity-50" : "opacity-70"
                  }`}
                >
                  {mode === "day" ? col.fullName : col.shortName}
                </span>
                <span
                  className={`w-6 h-6 rounded-full inline-flex items-center justify-center text-[12px] tabular-nums ${
                    isToday
                      ? "bg-[#ff3b30] text-white font-bold"
                      : isSelected
                      ? "bg-[var(--accent-primary)] text-white font-semibold"
                      : "font-semibold"
                  }`}
                >
                  {col.day}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* All-Day Events Banner */}
      {hasAnyAllDay && (
        <div className="flex border-b border-[var(--os-separator)] bg-black/[0.02] dark:bg-white/[0.02] shrink-0 max-h-24 overflow-y-auto os-scroll">
          <div className="w-12 sm:w-14 shrink-0 border-r border-[var(--os-separator)] flex items-center justify-end pr-1.5 text-[10px] opacity-55">
            all-day
          </div>
          <div
            className="flex-1 grid"
            style={{ gridTemplateColumns: `repeat(${dayColumns.length}, minmax(0, 1fr))` }}
          >
            {dayColumns.map((col) => (
              <div
                key={`allday-${col.iso}`}
                className="p-1 border-r last:border-r-0 border-[var(--os-separator)] space-y-0.5 min-w-0"
              >
                {col.allDaySegs.map((seg) => (
                  <button
                    key={`${seg.occurrenceId}-ad-${col.iso}`}
                    type="button"
                    onClick={() => {
                      setSelectedDate(col.iso);
                      selectOccurrence(seg);
                    }}
                    className="w-full text-left px-1.5 py-0.5 rounded-[5px] text-[10.5px] font-semibold text-white truncate block"
                    style={{ backgroundColor: seg.effectiveColor }}
                  >
                    {seg.title}
                  </button>
                ))}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Scrollable 24-Hour Time Grid */}
      <div ref={scrollRef} className="flex-1 min-h-0 overflow-y-auto os-scroll relative">
        <div className="flex relative" style={{ height: TOTAL_HEIGHT }}>
          {/* Hour Labels Gutter */}
          <div className="w-12 sm:w-14 shrink-0 border-r border-[var(--os-separator)] relative">
            {HOURS.map((h) => (
              <div
                key={h}
                style={{ height: HOUR_HEIGHT }}
                className="relative pr-1.5 text-right"
              >
                {h > 0 && (
                  <span className="text-[10px] opacity-50 tabular-nums -translate-y-2 inline-block">
                    {formatHourLabel(h, use24Hour)}
                  </span>
                )}
              </div>
            ))}
          </div>

          {/* Day Columns Canvas */}
          <div
            ref={gridRef}
            className="flex-1 grid relative"
            style={{ gridTemplateColumns: `repeat(${dayColumns.length}, minmax(0, 1fr))` }}
          >
            {/* Horizontal Hour Lines */}
            <div className="pointer-events-none absolute inset-0">
              {HOURS.map((h) => (
                <div
                  key={`line-${h}`}
                  style={{ height: HOUR_HEIGHT }}
                  className="border-b border-[var(--os-separator)]/70 relative"
                >
                  <div className="absolute inset-x-0 top-1/2 border-b border-dashed border-[var(--os-separator)]/35" />
                </div>
              ))}
            </div>

            {dayColumns.map((col) => {
              const isToday = col.iso === todayIso;
              const isSelected = col.iso === selectedDate;
              const selForCol = rangeSelection?.dayIso === col.iso ? rangeSelection : null;
              const dragForCol = dragPreview?.dayIso === col.iso ? dragPreview : null;

              return (
                <div
                  key={`col-${col.iso}`}
                  onPointerDown={(e) => handleGridPointerDown(e, col.iso)}
                  onDoubleClick={(e) => {
                    if (e.target.closest("[data-event-block]")) return;
                    const startMin = getMinutesFromPointerY(e.clientY);
                    const snapped = Math.floor(startMin / 30) * 30;
                    openCreateEventModal({
                      startDate: col.iso,
                      endDate: col.iso,
                      startTime: minutesToTime24(snapped),
                      endTime: minutesToTime24(Math.min(1439, snapped + 60)),
                    });
                  }}
                  className={`relative border-r last:border-r-0 border-[var(--os-separator)] ${
                    col.isWeekend ? "bg-black/[0.014] dark:bg-white/[0.012]" : ""
                  } ${isSelected && mode === "week" ? "bg-[var(--accent-primary)]/[0.03]" : ""}`}
                >
                  {/* Quick Hover Add Slot Helper on empty click */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      openCreateEventModal({ startDate: col.iso, endDate: col.iso });
                    }}
                    aria-label={`New event on ${col.iso}`}
                    className="sm:hidden absolute top-1 right-1 z-10 w-5 h-5 rounded-full bg-[var(--accent-primary)]/15 text-[var(--accent-primary)] flex items-center justify-center"
                  >
                    <Plus className="w-3 h-3" />
                  </button>

                  {/* Drag-to-Create Selection Overlay */}
                  {selForCol && (
                    <div
                      style={{
                        top: (selForCol.startMin / 60) * HOUR_HEIGHT,
                        height: Math.max(18, ((selForCol.endMin - selForCol.startMin) / 60) * HOUR_HEIGHT),
                      }}
                      className="pointer-events-none absolute inset-x-1 z-20 rounded-[7px] bg-[var(--accent-primary)]/25 border border-[var(--accent-primary)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--accent-primary)]"
                    >
                      {formatDisplayTime(minutesToTime24(selForCol.startMin), use24Hour)} –{" "}
                      {formatDisplayTime(minutesToTime24(selForCol.endMin), use24Hour)}
                    </div>
                  )}

                  {/* Event Drag Preview Ghost */}
                  {dragForCol && (
                    <div
                      style={{
                        top: (dragForCol.startMin / 60) * HOUR_HEIGHT,
                        height: Math.max(20, ((dragForCol.endMin - dragForCol.startMin) / 60) * HOUR_HEIGHT),
                      }}
                      className="pointer-events-none absolute inset-x-1 z-30 rounded-[7px] bg-[var(--accent-primary)]/30 border-2 border-dashed border-[var(--accent-primary)] px-1.5 py-0.5 text-[10px] font-bold"
                    >
                      {formatDisplayTime(minutesToTime24(dragForCol.startMin), use24Hour)}
                    </div>
                  )}

                  {/* Timed Event Blocks */}
                  {col.timedSegs.map((seg) => {
                    const resizing =
                      resizePreview?.occId === seg.occurrenceId &&
                      resizePreview?.dayIso === col.iso;
                    const effStart = seg.segmentStartMin;
                    const effEnd = resizing ? resizePreview.endMin : seg.segmentEndMin;
                    const topPx = (effStart / 60) * HOUR_HEIGHT;
                    const heightPx = Math.max(20, ((effEnd - effStart) / 60) * HOUR_HEIGHT);
                    const widthPct = 100 / seg.layoutTotalCols;
                    const leftPct = seg.layoutCol * widthPct;

                    return (
                      <div
                        key={`${seg.occurrenceId}-${col.iso}`}
                        data-event-block
                        role="button"
                        tabIndex={0}
                        onPointerDown={(e) => handleEventPointerDown(e, seg)}
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedDate(col.iso);
                          selectOccurrence(seg);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            selectOccurrence(seg);
                          }
                        }}
                        style={{
                          top: topPx,
                          height: heightPx,
                          left: `calc(${leftPct}% + 2px)`,
                          width: `calc(${widthPct}% - 4px)`,
                          backgroundColor: `${seg.effectiveColor}26`,
                          borderLeft: `3px solid ${seg.effectiveColor}`,
                        }}
                        className="group absolute z-10 rounded-[7px] px-1.5 py-1 overflow-hidden cursor-pointer hover:brightness-95 dark:hover:brightness-115 shadow-2xs transition-shadow focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)]"
                      >
                        <div className="text-[11px] font-semibold leading-tight truncate">
                          {seg.title}
                        </div>
                        {heightPx >= 34 && (
                          <div className="text-[9.5px] opacity-75 truncate tabular-nums">
                            {formatDisplayTime(seg.startTime, use24Hour)}
                            {seg.location ? ` · ${seg.location}` : ""}
                          </div>
                        )}

                        {/* Bottom Resize Handle (single-day timed events) */}
                        {!seg.isMultiDay && (
                          <div
                            data-resize-handle
                            onPointerDown={(e) => handleResizePointerDown(e, seg)}
                            aria-hidden="true"
                            className="hidden sm:block absolute inset-x-0 bottom-0 h-2 cursor-ns-resize opacity-0 group-hover:opacity-100 bg-black/10 dark:bg-white/15"
                          />
                        )}
                      </div>
                    );
                  })}

                  {/* Current Time Indicator */}
                  {isToday && (
                    <div
                      aria-hidden="true"
                      style={{ top: (nowMinutes / 60) * HOUR_HEIGHT }}
                      className="pointer-events-none absolute inset-x-0 z-20 flex items-center"
                    >
                      <span className="w-2 h-2 rounded-full bg-[#ff3b30] -ml-1 shrink-0 shadow-xs" />
                      <div className="flex-1 h-[1.5px] bg-[#ff3b30]" />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
