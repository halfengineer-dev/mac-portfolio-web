import { useState } from "react";
import { X } from "lucide-react";
import { CALENDAR_COLOR_PALETTE } from "../data/defaultCalendarData";
import { isValidIsoDate } from "../engine/dateUtils";
import { RECURRENCE_OPTIONS, REMINDER_OPTIONS, normalizeRecurrence } from "../engine/recurrenceEngine";
import { useCalendarStore } from "../store/calendarStore";

const PRESET_REMINDER_VALUES = new Set(REMINDER_OPTIONS.map((r) => r.value));

function buildInitialForm(draft) {
  const normRec = normalizeRecurrence(draft.recurrence);
  const reminderStr = String(draft.reminder ?? "none");
  return {
    ...draft,
    reminder: reminderStr,
    recurrenceFreq: normRec.freq,
    recurrenceInterval: normRec.interval,
    recurrenceUnit: normRec.unit,
    recurrenceUntil: normRec.until || "",
  };
}

export default function EventFormModal() {
  const isOpen = useCalendarStore((s) => s.isEventModalOpen);
  const mode = useCalendarStore((s) => s.eventModalMode);
  const draft = useCalendarStore((s) => s.eventModalDraft);
  const editingTarget = useCalendarStore((s) => s.editingTarget);

  if (!isOpen || !draft) return null;

  const modalKey = `${mode}-${editingTarget?.eventId || "new"}-${draft.startDate}-${draft.startTime}`;
  return <EventFormModalInner key={modalKey} mode={mode} draft={draft} editingTarget={editingTarget} />;
}

function EventFormModalInner({ mode, draft, editingTarget }) {
  const calendars = useCalendarStore((s) => s.calendars);
  const closeEventModal = useCalendarStore((s) => s.closeEventModal);
  const createEvent = useCalendarStore((s) => s.createEvent);
  const updateEvent = useCalendarStore((s) => s.updateEvent);

  const [form, setForm] = useState(() => buildInitialForm(draft));
  const [error, setError] = useState("");
  const [pendingScopePayload, setPendingScopePayload] = useState(null);
  const [customReminderMode, setCustomReminderMode] = useState(() => {
    const reminderStr = String(draft.reminder ?? "none");
    return reminderStr !== "none" && !PRESET_REMINDER_VALUES.has(reminderStr);
  });

  const validateAndBuildPayload = () => {
    const title = form.title.trim();
    if (!title) {
      setError("Please enter an event title.");
      return null;
    }
    if (!isValidIsoDate(form.startDate) || !isValidIsoDate(form.endDate)) {
      setError("Please choose valid start and end dates.");
      return null;
    }
    if (form.endDate < form.startDate) {
      setError("End date cannot be earlier than start date.");
      return null;
    }
    if (!form.isAllDay && form.endDate === form.startDate && form.endTime <= form.startTime) {
      setError("End time must be after start time.");
      return null;
    }

    const recurrence = normalizeRecurrence({
      freq: form.recurrenceFreq,
      interval: form.recurrenceInterval,
      unit: form.recurrenceUnit,
      until: form.recurrenceUntil || null,
    });

    return {
      title,
      location: form.location.trim(),
      startDate: form.startDate,
      endDate: form.endDate,
      startTime: form.isAllDay ? "00:00" : form.startTime,
      endTime: form.isAllDay ? "23:59" : form.endTime,
      isAllDay: Boolean(form.isAllDay),
      calendarId: form.calendarId,
      color: form.color || null,
      notes: form.notes,
      url: form.url.trim(),
      reminder: form.reminder,
      recurrence,
    };
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const payload = validateAndBuildPayload();
    if (!payload) return;

    if (mode === "create") {
      createEvent(payload);
      closeEventModal();
      return;
    }

    if (editingTarget?.isRecurring) {
      setPendingScopePayload(payload);
      return;
    }

    updateEvent(editingTarget.eventId, payload, "all", editingTarget?.occurrenceDate);
    closeEventModal();
  };

  const handleScopeSave = (scope) => {
    if (!pendingScopePayload || !editingTarget) return;
    updateEvent(
      editingTarget.eventId,
      pendingScopePayload,
      scope,
      editingTarget.occurrenceDate
    );
    closeEventModal();
  };

  return (
    <div
      onClick={closeEventModal}
      className="absolute inset-0 z-50 bg-black/28 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-4"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={mode === "create" ? "New Event" : "Edit Event"}
        onClick={(e) => e.stopPropagation()}
        className="tahoe-glass-elevated w-full max-w-[460px] max-h-[92%] rounded-[18px] flex flex-col overflow-hidden shadow-2xl"
      >
        {/* Header */}
        <div className="px-4 py-3 border-b border-[var(--os-separator)] flex items-center justify-between shrink-0">
          <h3 className="text-[14px] font-bold">
            {mode === "create" ? "New Event" : "Edit Event"}
          </h3>
          <button
            type="button"
            onClick={closeEventModal}
            aria-label="Close event dialog"
            className="w-6 h-6 rounded-full flex items-center justify-center hover:bg-black/8 dark:hover:bg-white/12"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Recurring Edit Scope Step */}
        {pendingScopePayload ? (
          <div className="p-5 space-y-3 text-[12.5px]">
            <div className="font-semibold text-[14px]">Save changes to recurring event?</div>
            <p className="opacity-75 text-[12px]">
              Choose whether to update only this occurrence, this and future occurrences, or the entire series.
            </p>
            <div className="flex flex-col gap-2 pt-1">
              <button
                type="button"
                onClick={() => handleScopeSave("this")}
                className="w-full py-2 px-3 rounded-[10px] bg-[var(--accent-primary)]/12 hover:bg-[var(--accent-primary)] hover:text-white text-[var(--accent-primary)] font-semibold transition-colors"
              >
                Save for This Event Only
              </button>
              <button
                type="button"
                onClick={() => handleScopeSave("future")}
                className="w-full py-2 px-3 rounded-[10px] bg-[var(--accent-primary)]/12 hover:bg-[var(--accent-primary)] hover:text-white text-[var(--accent-primary)] font-semibold transition-colors"
              >
                Save for This & Future Events
              </button>
              <button
                type="button"
                onClick={() => handleScopeSave("all")}
                className="w-full py-2 px-3 rounded-[10px] bg-[var(--accent-primary)] text-white font-semibold"
              >
                Save for Entire Series
              </button>
              <button
                type="button"
                onClick={() => setPendingScopePayload(null)}
                className="w-full py-1.5 text-[12px] opacity-70 hover:opacity-100"
              >
                Back to Editor
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex-1 min-h-0 flex flex-col overflow-hidden">
            <div className="flex-1 overflow-y-auto os-scroll p-4 space-y-3 text-[12.5px]">
              {error && (
                <div
                  role="alert"
                  className="px-3 py-2 rounded-[9px] bg-[#ff3b30]/12 border border-[#ff3b30]/35 text-[#ff3b30] text-[11.5px] font-medium"
                >
                  {error}
                </div>
              )}

              {/* Title & Location */}
              <div className="space-y-2">
                <input
                  type="text"
                  value={form.title}
                  onChange={(e) => {
                    setError("");
                    setForm((f) => ({ ...f, title: e.target.value }));
                  }}
                  placeholder="Event Title"
                  aria-label="Event title"
                  autoFocus
                  className="w-full px-3 py-2 rounded-[10px] text-[13.5px] font-semibold bg-white/80 dark:bg-black/30 border border-[var(--os-separator)] outline-none focus:border-[var(--accent-primary)]"
                />
                <input
                  type="text"
                  value={form.location}
                  onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))}
                  placeholder="Add Location or Video Call"
                  aria-label="Location"
                  className="w-full px-3 py-1.5 rounded-[10px] text-[12px] bg-white/65 dark:bg-black/25 border border-[var(--os-separator)] outline-none focus:border-[var(--accent-primary)]"
                />
              </div>

              {/* Date & Time */}
              <div className="p-3 rounded-[12px] border border-[var(--os-separator)] bg-black/[0.02] dark:bg-white/[0.03] space-y-2.5">
                <label className="flex items-center justify-between cursor-pointer">
                  <span className="font-medium">All-day</span>
                  <input
                    type="checkbox"
                    checked={form.isAllDay}
                    onChange={(e) => setForm((f) => ({ ...f, isAllDay: e.target.checked }))}
                    className="w-4 h-4 accent-[var(--accent-primary)]"
                  />
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10.5px] opacity-65 mb-1">Starts</label>
                    <div className="flex gap-1.5">
                      <input
                        type="date"
                        value={form.startDate}
                        onChange={(e) => {
                          const nextStart = e.target.value;
                          setForm((f) => ({
                            ...f,
                            startDate: nextStart,
                            endDate: f.endDate < nextStart ? nextStart : f.endDate,
                          }));
                        }}
                        aria-label="Start date"
                        className="flex-1 min-w-0 px-2 py-1 rounded-[7px] text-[11.5px] bg-white/80 dark:bg-black/30 border border-[var(--os-separator)]"
                      />
                      {!form.isAllDay && (
                        <input
                          type="time"
                          value={form.startTime}
                          onChange={(e) => setForm((f) => ({ ...f, startTime: e.target.value }))}
                          aria-label="Start time"
                          className="w-[96px] px-2 py-1 rounded-[7px] text-[11.5px] bg-white/80 dark:bg-black/30 border border-[var(--os-separator)]"
                        />
                      )}
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10.5px] opacity-65 mb-1">Ends</label>
                    <div className="flex gap-1.5">
                      <input
                        type="date"
                        value={form.endDate}
                        min={form.startDate}
                        onChange={(e) => setForm((f) => ({ ...f, endDate: e.target.value }))}
                        aria-label="End date"
                        className="flex-1 min-w-0 px-2 py-1 rounded-[7px] text-[11.5px] bg-white/80 dark:bg-black/30 border border-[var(--os-separator)]"
                      />
                      {!form.isAllDay && (
                        <input
                          type="time"
                          value={form.endTime}
                          onChange={(e) => setForm((f) => ({ ...f, endTime: e.target.value }))}
                          aria-label="End time"
                          className="w-[96px] px-2 py-1 rounded-[7px] text-[11.5px] bg-white/80 dark:bg-black/30 border border-[var(--os-separator)]"
                        />
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Calendar & Color Override */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[10.5px] opacity-65 mb-1">Calendar</label>
                  <select
                    value={form.calendarId}
                    onChange={(e) => setForm((f) => ({ ...f, calendarId: e.target.value }))}
                    aria-label="Calendar"
                    className="w-full px-2.5 py-1.5 rounded-[8px] text-[12px] bg-white/80 dark:bg-black/30 border border-[var(--os-separator)]"
                  >
                    {calendars.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[10.5px] opacity-65 mb-1">
                    Event Color (Optional)
                  </label>
                  <div className="flex items-center gap-1.5 h-[30px]">
                    <button
                      type="button"
                      onClick={() => setForm((f) => ({ ...f, color: null }))}
                      className={`px-2 py-0.5 rounded text-[10.5px] border ${
                        !form.color
                          ? "border-[var(--accent-primary)] bg-[var(--accent-primary)]/12 font-semibold"
                          : "border-[var(--os-separator)] opacity-70"
                      }`}
                    >
                      Auto
                    </button>
                    {CALENDAR_COLOR_PALETTE.slice(0, 6).map((sw) => (
                      <button
                        key={sw.id}
                        type="button"
                        aria-label={`Color ${sw.label}`}
                        onClick={() => setForm((f) => ({ ...f, color: sw.hex }))}
                        className={`w-4 h-4 rounded-full transition-transform ${
                          form.color === sw.hex ? "scale-125 ring-2 ring-white shadow-xs" : ""
                        }`}
                        style={{ backgroundColor: sw.hex }}
                      />
                    ))}
                  </div>
                </div>
              </div>

              {/* Repeat & Alert */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[10.5px] opacity-65 mb-1">Repeat</label>
                  <select
                    value={form.recurrenceFreq}
                    onChange={(e) => {
                      const freq = e.target.value;
                      setForm((f) => ({
                        ...f,
                        recurrenceFreq: freq,
                        recurrenceInterval: freq === "biweekly" ? 2 : f.recurrenceInterval || 1,
                      }));
                    }}
                    aria-label="Repeat frequency"
                    className="w-full px-2.5 py-1.5 rounded-[8px] text-[12px] bg-white/80 dark:bg-black/30 border border-[var(--os-separator)]"
                  >
                    {RECURRENCE_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[10.5px] opacity-65 mb-1">Alert / Reminder</label>
                  <select
                    value={customReminderMode ? "custom" : form.reminder}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (val === "custom") {
                        setCustomReminderMode(true);
                        if (form.reminder === "none") {
                          setForm((f) => ({ ...f, reminder: "45" }));
                        }
                      } else {
                        setCustomReminderMode(false);
                        setForm((f) => ({ ...f, reminder: val }));
                      }
                    }}
                    aria-label="Reminder alert"
                    className="w-full px-2.5 py-1.5 rounded-[8px] text-[12px] bg-white/80 dark:bg-black/30 border border-[var(--os-separator)]"
                  >
                    {REMINDER_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                    <option value="custom">Custom minutes before...</option>
                  </select>
                </div>
              </div>

              {customReminderMode && (
                <div className="flex items-center gap-2 p-2 rounded-[9px] bg-black/[0.03] dark:bg-white/[0.05]">
                  <span className="text-[11.5px] opacity-75">Remind</span>
                  <input
                    type="number"
                    min={1}
                    max={10080}
                    value={form.reminder === "none" ? 45 : form.reminder}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        reminder: String(Math.max(1, Number(e.target.value) || 1)),
                      }))
                    }
                    className="w-20 px-2 py-1 rounded-[6px] text-[12px] bg-white/80 dark:bg-black/30 border border-[var(--os-separator)]"
                  />
                  <span className="text-[11.5px] opacity-75">minutes before</span>
                </div>
              )}

              {form.recurrenceFreq === "custom" && (
                <div className="p-2.5 rounded-[10px] border border-[var(--os-separator)] bg-black/[0.02] dark:bg-white/[0.03] flex flex-wrap items-center gap-2 text-[11.5px]">
                  <span>Every</span>
                  <input
                    type="number"
                    min={1}
                    max={365}
                    value={form.recurrenceInterval}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        recurrenceInterval: Math.max(1, Number(e.target.value) || 1),
                      }))
                    }
                    className="w-14 px-2 py-1 rounded-[6px] bg-white/80 dark:bg-black/30 border border-[var(--os-separator)]"
                  />
                  <select
                    value={form.recurrenceUnit}
                    onChange={(e) => setForm((f) => ({ ...f, recurrenceUnit: e.target.value }))}
                    className="px-2 py-1 rounded-[6px] bg-white/80 dark:bg-black/30 border border-[var(--os-separator)]"
                  >
                    <option value="days">day(s)</option>
                    <option value="weeks">week(s)</option>
                    <option value="months">month(s)</option>
                    <option value="years">year(s)</option>
                  </select>
                </div>
              )}

              {form.recurrenceFreq !== "none" && (
                <div className="flex items-center justify-between gap-2 text-[11.5px]">
                  <span className="opacity-70">End Repeat (Optional)</span>
                  <input
                    type="date"
                    value={form.recurrenceUntil}
                    min={form.startDate}
                    onChange={(e) => setForm((f) => ({ ...f, recurrenceUntil: e.target.value }))}
                    aria-label="Repeat until date"
                    className="px-2 py-1 rounded-[7px] bg-white/80 dark:bg-black/30 border border-[var(--os-separator)]"
                  />
                </div>
              )}

              {/* URL & Notes */}
              <div className="space-y-2">
                <input
                  type="url"
                  value={form.url}
                  onChange={(e) => setForm((f) => ({ ...f, url: e.target.value }))}
                  placeholder="URL (https://...)"
                  aria-label="Event URL"
                  className="w-full px-3 py-1.5 rounded-[9px] text-[12px] bg-white/65 dark:bg-black/25 border border-[var(--os-separator)] outline-none focus:border-[var(--accent-primary)]"
                />
                <textarea
                  rows={3}
                  value={form.notes}
                  onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
                  placeholder="Notes"
                  aria-label="Event notes"
                  className="w-full px-3 py-2 rounded-[9px] text-[12px] bg-white/65 dark:bg-black/25 border border-[var(--os-separator)] outline-none focus:border-[var(--accent-primary)] resize-none"
                />
              </div>
            </div>

            {/* Footer */}
            <div className="px-4 py-3 border-t border-[var(--os-separator)] flex items-center justify-end gap-2 shrink-0">
              <button
                type="button"
                onClick={closeEventModal}
                className="px-3.5 py-1.5 rounded-[8px] text-[12px] font-medium hover:bg-black/8 dark:hover:bg-white/10"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded-[8px] bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-white text-[12px] font-semibold shadow-xs"
              >
                {mode === "create" ? "Add Event" : "Save Changes"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
