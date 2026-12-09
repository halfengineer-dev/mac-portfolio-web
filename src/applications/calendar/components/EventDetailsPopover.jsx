import { useState } from "react";
import {
  Bell,
  Calendar as CalendarIcon,
  Clock,
  ExternalLink,
  FileText,
  MapPin,
  Pencil,
  Repeat,
  Trash2,
  X,
} from "lucide-react";
import { useDesktopStore } from "../../../store/desktopStore";
import {
  formatDisplayTime,
  formatDurationLabel,
  formatFriendlyDate,
  getEventDurationMinutes,
  sanitizeExternalUrl,
} from "../engine/dateUtils";
import { formatRecurrenceSummary } from "../engine/recurrenceEngine";
import { formatReminderLabel } from "../engine/reminderEngine";
import { useCalendarStore } from "../store/calendarStore";

export default function EventDetailsPopover() {
  const occurrence = useCalendarStore((s) => s.selectedOccurrence);
  const selectOccurrence = useCalendarStore((s) => s.selectOccurrence);
  const openEditEventModal = useCalendarStore((s) => s.openEditEventModal);
  const deleteEvent = useCalendarStore((s) => s.deleteEvent);

  const use24Hour = useDesktopStore((s) => s.use24Hour);
  const [confirmDelete, setConfirmDelete] = useState(false);

  if (!occurrence) return null;

  const durationMins = getEventDurationMinutes(occurrence);
  const safeUrl = sanitizeExternalUrl(occurrence.url);
  const isMultiDay = occurrence.endDate && occurrence.endDate !== occurrence.startDate;

  const dateLine = isMultiDay
    ? `${formatFriendlyDate(occurrence.startDate)} → ${formatFriendlyDate(occurrence.endDate)}`
    : formatFriendlyDate(occurrence.startDate, {
        weekday: "long",
        month: "long",
        day: "numeric",
        year: "numeric",
      });

  const timeLine = occurrence.isAllDay
    ? "All Day"
    : `${formatDisplayTime(occurrence.startTime, use24Hour)} – ${formatDisplayTime(
        occurrence.endTime,
        use24Hour
      )}`;

  return (
    <div
      onClick={() => {
        setConfirmDelete(false);
        selectOccurrence(null);
      }}
      className="absolute inset-0 z-40 bg-black/22 backdrop-blur-[1px] flex items-center justify-center p-3 sm:p-4"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={occurrence.title}
        onClick={(e) => e.stopPropagation()}
        className="tahoe-glass-elevated w-full max-w-[390px] rounded-[18px] overflow-hidden shadow-2xl"
      >
        {/* Colored Top Accent Strip */}
        <div
          className="h-2 w-full"
          style={{ backgroundColor: occurrence.effectiveColor }}
        />

        <div className="p-4 space-y-3">
          {/* Header */}
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-semibold"
                  style={{
                    backgroundColor: `${occurrence.effectiveColor}20`,
                    color: occurrence.effectiveColor,
                  }}
                >
                  <span
                    className="w-1.5 h-1.5 rounded-full"
                    style={{ backgroundColor: occurrence.effectiveColor }}
                  />
                  {occurrence.calendarName}
                </span>
                {occurrence.isSample && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-black/8 dark:bg-white/12 opacity-75">
                    Sample Event
                  </span>
                )}
              </div>
              <h3 className="text-[16px] font-bold leading-snug mt-1.5 break-words">
                {occurrence.title}
              </h3>
            </div>

            <button
              type="button"
              onClick={() => {
                setConfirmDelete(false);
                selectOccurrence(null);
              }}
              aria-label="Close event details"
              className="w-7 h-7 rounded-full flex items-center justify-center hover:bg-black/8 dark:hover:bg-white/12 shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Metadata List */}
          <div className="space-y-2 text-[12px] pt-1 border-t border-[var(--os-separator)]">
            <div className="flex items-start gap-2.5">
              <CalendarIcon className="w-4 h-4 opacity-60 mt-0.5 shrink-0" />
              <div>
                <div className="font-medium">{dateLine}</div>
                <div className="opacity-70 text-[11.5px] flex items-center gap-1.5">
                  <span>{timeLine}</span>
                  <span>·</span>
                  <span className="inline-flex items-center gap-0.5">
                    <Clock className="w-3 h-3" />
                    {formatDurationLabel(durationMins)}
                  </span>
                </div>
              </div>
            </div>

            {occurrence.location && (
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 opacity-60 mt-0.5 shrink-0" />
                <span className="break-words">{occurrence.location}</span>
              </div>
            )}

            <div className="flex items-center gap-2.5">
              <Repeat className="w-4 h-4 opacity-60 shrink-0" />
              <span className="opacity-85">
                {formatRecurrenceSummary(occurrence.recurrence)}
              </span>
            </div>

            <div className="flex items-center gap-2.5">
              <Bell className="w-4 h-4 opacity-60 shrink-0" />
              <span className="opacity-85">
                Alert: {formatReminderLabel(occurrence.reminder)}
              </span>
            </div>

            {safeUrl && (
              <div className="flex items-start gap-2.5">
                <ExternalLink className="w-4 h-4 opacity-60 mt-0.5 shrink-0" />
                <a
                  href={safeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[var(--accent-primary)] hover:underline truncate"
                >
                  {safeUrl}
                </a>
              </div>
            )}

            {occurrence.notes && (
              <div className="flex items-start gap-2.5 pt-1">
                <FileText className="w-4 h-4 opacity-60 mt-0.5 shrink-0" />
                <p className="opacity-80 text-[11.5px] leading-relaxed whitespace-pre-wrap break-words max-h-28 overflow-y-auto os-scroll">
                  {occurrence.notes}
                </p>
              </div>
            )}
          </div>

          {/* Delete Confirmation / Actions */}
          {confirmDelete ? (
            <div className="pt-2.5 border-t border-[var(--os-separator)] space-y-2">
              <div className="text-[11.5px] font-semibold text-[#ff3b30]">
                {occurrence.isRecurring
                  ? "Delete Recurring Event"
                  : "Delete this event?"}
              </div>

              {occurrence.isRecurring ? (
                <div className="flex flex-col gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      deleteEvent(occurrence.eventId, "this", occurrence.occurrenceDate);
                      setConfirmDelete(false);
                    }}
                    className="w-full py-1.5 px-3 rounded-[8px] bg-[#ff3b30]/12 hover:bg-[#ff3b30] hover:text-white text-[#ff3b30] text-[12px] font-semibold transition-colors"
                  >
                    Delete Only This Event
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      deleteEvent(occurrence.eventId, "future", occurrence.occurrenceDate);
                      setConfirmDelete(false);
                    }}
                    className="w-full py-1.5 px-3 rounded-[8px] bg-[#ff3b30]/12 hover:bg-[#ff3b30] hover:text-white text-[#ff3b30] text-[12px] font-semibold transition-colors"
                  >
                    Delete This & Future Events
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      deleteEvent(occurrence.eventId, "all", occurrence.occurrenceDate);
                      setConfirmDelete(false);
                    }}
                    className="w-full py-1.5 px-3 rounded-[8px] bg-[#ff3b30] text-white text-[12px] font-semibold"
                  >
                    Delete Entire Series
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="w-full py-1 rounded-[8px] text-[11.5px] opacity-70 hover:opacity-100"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="px-3 py-1.5 rounded-[8px] text-[12px] font-medium hover:bg-black/8 dark:hover:bg-white/10"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      deleteEvent(occurrence.eventId, "all", occurrence.occurrenceDate);
                      setConfirmDelete(false);
                    }}
                    className="px-3 py-1.5 rounded-[8px] bg-[#ff3b30] text-white text-[12px] font-semibold"
                  >
                    Delete Event
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="pt-2.5 border-t border-[var(--os-separator)] flex items-center justify-between">
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="px-2.5 py-1.5 rounded-[8px] text-[#ff3b30] hover:bg-[#ff3b30]/12 text-[12px] font-semibold flex items-center gap-1.5 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete</span>
              </button>

              <button
                type="button"
                onClick={() => openEditEventModal(occurrence)}
                className="px-3.5 py-1.5 rounded-[8px] bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-white text-[12px] font-semibold flex items-center gap-1.5 transition-colors"
              >
                <Pencil className="w-3.5 h-3.5" />
                <span>Edit Event</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
