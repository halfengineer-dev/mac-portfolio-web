import { useState } from "react";
import { Info, MapPin, ShieldOff, X } from "lucide-react";

const CANCELLATION_REASONS = [
  "Booked by mistake",
  "Driver is taking too long",
  "Change of plans",
  "Found another ride",
  "Pickup location issue",
  "Price or fare concern",
  "Other",
];

const FEEDBACK_CATEGORIES = [
  "Refund issues",
  "App behavior",
  "Safety concern",
];

/**
 * Full 3-step Jikeleza Ride Cancellation Flow ported from:
 * 1. CancelConfirmationBottomSheet.tsx
 * 2. CancelReasonBottomSheet.tsx
 * 3. RideCancelledScreen.tsx
 *
 * step: null | 'confirm' | 'reason' | 'cancelled'
 */
export default function RideCancellationFlow({
  step,
  pickup,
  drop,
  onClose,
  onConfirmStep,
  onSubmitReason,
  onFinishGoHome,
}) {
  const [confirmExpanded, setConfirmExpanded] = useState(false);
  const [selectedReason, setSelectedReason] = useState(null);
  const [customReasonText, setCustomReasonText] = useState("");
  const [selectedFeedbackCat, setSelectedFeedbackCat] = useState(null);
  const [feedbackText, setFeedbackText] = useState("");

  if (!step) return null;

  // Step 1: Cancel Confirmation Bottom Sheet
  if (step === "confirm") {
    return (
      <div
        onClick={onClose}
        className="absolute inset-0 z-50 bg-black/50 flex flex-col justify-end"
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="bg-white rounded-t-[24px] px-5 pt-2.5 pb-6 shadow-2xl space-y-4 max-h-[78%] overflow-y-auto"
        >
          <button
            type="button"
            aria-label={confirmExpanded ? "Collapse cancel sheet" : "Expand cancel sheet"}
            onClick={() => setConfirmExpanded((v) => !v)}
            className="w-full py-1 flex justify-center"
          >
            <span className="w-9 h-[3.5px] rounded-full bg-[#E2E8F0]" />
          </button>

          {confirmExpanded && (
            <div className="space-y-3">
              <div className="text-[10.5px] font-bold tracking-wider uppercase text-[#64748B]">
                TRIP SUMMARY
              </div>
              <div className="relative space-y-3 pl-6">
                <span className="absolute left-[7px] top-2 bottom-2 w-[1.5px] bg-[#E2E8F0]" />
                <div className="relative">
                  <span className="absolute -left-6 top-1 w-3.5 h-3.5 rounded-full bg-[#2F50C1]" />
                  <div className="text-[13px] font-bold text-[#111827]">Current Location</div>
                  <div className="text-[11.5px] text-[#64748B] truncate">
                    {pickup?.suburb || pickup?.name || "Pickup Location"}
                  </div>
                </div>
                <div className="relative">
                  <span className="absolute -left-6 top-1 w-3.5 h-3.5 rounded-[3px] bg-[#1F2937]" />
                  <div className="text-[13px] font-bold text-[#111827]">
                    {drop?.name || "Destination"}
                  </div>
                  <div className="text-[11.5px] text-[#64748B] truncate">
                    {drop?.suburb || drop?.name || "Drop-off Location"}
                  </div>
                </div>
              </div>
            </div>
          )}

          <div>
            <h3 className="text-[22px] font-extrabold text-[#111827] leading-tight">
              Cancel Ride?
            </h3>
            <p className="text-[13.5px] text-[#64748B] leading-relaxed mt-2">
              This will cancel your current ride request and you may lose your priority matching status.
            </p>
          </div>

          {confirmExpanded && (
            <div className="rounded-[12px] bg-[#F8F9FB] border border-[#E2E8F0] p-3.5 space-y-2">
              <div className="flex items-center gap-2 text-[13px] font-bold text-[#111827]">
                <Info className="w-4 h-4 text-[#2F50C1]" />
                <span>Cancellation Policy</span>
              </div>
              <div className="flex items-start gap-2 text-[12px] text-[#64748B]">
                <span className="w-1.5 h-1.5 rounded-full bg-[#2F50C1] mt-1.5 shrink-0" />
                <span>
                  A cancellation fee of <strong className="text-[#111827]">R40.00</strong> may apply if a driver is already on the way.
                </span>
              </div>
              <div className="flex items-start gap-2 text-[12px] text-[#64748B]">
                <span className="w-1.5 h-1.5 rounded-full bg-[#2F50C1] mt-1.5 shrink-0" />
                <span>
                  Cancelling frequently may impact your <strong className="text-[#111827]">Priority Rider</strong> status.
                </span>
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3 pt-1">
            <button
              type="button"
              onClick={() => {
                setConfirmExpanded(false);
                onClose?.();
              }}
              className="py-3.5 rounded-[12px] bg-[#1F2937] text-white font-bold text-[14px] hover:brightness-110 transition-all"
            >
              Keep Ride
            </button>
            <button
              type="button"
              onClick={() => {
                setConfirmExpanded(false);
                onConfirmStep?.();
              }}
              className="py-3.5 rounded-[12px] bg-[#FEF2F2] border border-[#FEE2E2] text-[#EF4444] font-bold text-[14px] hover:bg-red-100 transition-all"
            >
              Yes, Cancel
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Step 2: Cancel Reason Selection Sheet
  if (step === "reason") {
    return (
      <div
        onClick={onClose}
        className="absolute inset-0 z-50 bg-black/50 flex flex-col justify-end"
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="bg-white rounded-t-[24px] px-5 pt-2.5 pb-5 shadow-2xl flex flex-col max-h-[86%]"
        >
          <div className="w-9 h-[3.5px] rounded-full bg-[#E2E8F0] mx-auto mb-3 shrink-0" />

          <div className="mb-3 shrink-0">
            <h3 className="text-[20px] font-extrabold text-[#111827]">
              Why are you cancelling?
            </h3>
            <p className="text-[12.5px] text-[#64748B] mt-0.5">
              Please select a reason to help us improve.
            </p>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto space-y-2 pr-0.5">
            {CANCELLATION_REASONS.map((reason) => {
              const isSelected = selectedReason === reason;
              return (
                <div key={reason}>
                  <button
                    type="button"
                    onClick={() => setSelectedReason(reason)}
                    className={`w-full px-3.5 py-3 rounded-[12px] flex items-center justify-between text-left transition-all ${
                      isSelected
                        ? "border-2 border-[#2563EB] bg-[#F0F7FF]"
                        : "border border-[#E2E8F0] bg-white hover:bg-slate-50"
                    }`}
                  >
                    <span
                      className={`text-[13.5px] ${
                        isSelected
                          ? "font-bold text-[#111827]"
                          : "font-medium text-[#111827]"
                      }`}
                    >
                      {reason}
                    </span>
                    <span
                      className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                        isSelected ? "border-[#2563EB]" : "border-[#CBD5E1]"
                      }`}
                    >
                      {isSelected && <span className="w-2.5 h-2.5 rounded-full bg-[#2563EB]" />}
                    </span>
                  </button>

                  {reason === "Other" && isSelected && (
                    <div className="mt-2 space-y-1">
                      <textarea
                        rows={2}
                        maxLength={200}
                        value={customReasonText}
                        onChange={(e) => setCustomReasonText(e.target.value)}
                        placeholder="Please specify your reason (optional)"
                        className="w-full rounded-[12px] border border-[#E2E8F0] bg-[#F8F9FB] p-2.5 text-[12.5px] text-[#111827] outline-none focus:border-[#2563EB]"
                      />
                      <div className="text-right text-[10.5px] text-[#64748B]">
                        {customReasonText.length}/200
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="pt-3 mt-2 border-t border-slate-100 space-y-2.5 shrink-0">
            <p className="text-[11px] text-[#64748B] text-center">
              Your feedback helps us improve our service and ensure driver accountability.
            </p>
            <button
              type="button"
              disabled={!selectedReason}
              onClick={() => {
                if (!selectedReason) return;
                const finalReason =
                  selectedReason === "Other" && customReasonText.trim()
                    ? `Other: ${customReasonText.trim()}`
                    : selectedReason;
                setSelectedReason(null);
                setCustomReasonText("");
                onSubmitReason?.(finalReason);
              }}
              className={`w-full py-3.5 rounded-[12px] font-bold text-[14.5px] transition-all ${
                selectedReason
                  ? "bg-[#EF4444] text-white hover:brightness-105"
                  : "bg-[#E2E8F0] text-[#64748B] cursor-not-allowed"
              }`}
            >
              Submit &amp; Cancel
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Step 3: Full-Screen Ride Cancelled Screen (RideCancelledScreen.tsx)
  return (
    <div className="absolute inset-0 z-50 bg-white flex flex-col overflow-hidden">
      {/* Header */}
      <div className="px-4 py-3 flex items-center justify-between border-b border-slate-100 shrink-0">
        <div className="w-8" />
        <h3 className="text-[16px] font-bold text-[#111827]">Ride Details</h3>
        <button
          type="button"
          onClick={() => {
            setSelectedFeedbackCat(null);
            setFeedbackText("");
            onFinishGoHome?.();
          }}
          aria-label="Close ride details"
          className="w-8 h-8 rounded-full flex items-center justify-center text-[#111827] hover:bg-slate-100"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 min-h-0 overflow-y-auto px-4 pb-24">
        {/* Hero Section */}
        <div className="py-6 flex flex-col items-center text-center">
          <div className="w-20 h-20 rounded-full bg-[#EFF6FF] flex items-center justify-center mb-4">
            <ShieldOff className="w-10 h-10 text-[#2563EB]" />
          </div>
          <h2 className="text-[24px] font-black text-[#111827]">Ride Cancelled</h2>
          <p className="text-[13.5px] text-[#64748B] mt-1">
            You have not been charged for this trip.
          </p>
        </div>

        {/* Trip Summary Card */}
        <div className="rounded-[14px] border border-[#E2E8F0] bg-white overflow-hidden mb-5">
          <div className="relative h-[82px] bg-[#E5E7EB]">
            <div className="absolute inset-x-0 bottom-0 h-9 bg-black/25" />
            <div className="absolute bottom-2.5 left-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/95 text-[#111827] text-[10.5px] font-bold tracking-wider">
              <X className="w-3 h-3" />
              <span>CANCELLED</span>
            </div>
          </div>

          <div className="p-4 flex gap-3">
            <div className="flex flex-col items-center pt-1 shrink-0">
              <span className="w-3.5 h-3.5 rounded-full border-2 border-[#2563EB]" />
              <span className="w-[1.5px] h-7 bg-[#E2E8F0] my-1" />
              <MapPin className="w-4 h-4 text-[#111827]" />
            </div>

            <div className="flex-1 min-w-0 space-y-3">
              <div>
                <div className="text-[13.5px] font-semibold text-[#111827] truncate">
                  {pickup?.name?.split(",")[0] || "Pickup Location"}
                </div>
                <div className="text-[11.5px] text-[#64748B]">Pickup • --:--</div>
              </div>
              <div>
                <div className="text-[13.5px] font-semibold text-[#111827] truncate">
                  {drop?.name?.split(",")[0] || "Drop Location"}
                </div>
                <div className="text-[11.5px] text-[#64748B]">Drop-off • --:--</div>
              </div>
            </div>
          </div>
        </div>

        {/* Feedback Section */}
        <div className="space-y-3">
          <h4 className="text-[16.5px] font-bold text-[#111827]">
            How can we improve?
          </h4>

          <div className="flex flex-wrap gap-2">
            {FEEDBACK_CATEGORIES.map((cat) => {
              const selected = selectedFeedbackCat === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedFeedbackCat(cat)}
                  className={`px-3.5 py-2 rounded-full text-[12.5px] transition-all ${
                    selected
                      ? "bg-[#EFF6FF] border-2 border-[#2563EB] text-[#2563EB] font-bold"
                      : "bg-white border border-[#E2E8F0] text-[#111827] font-medium"
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          <textarea
            rows={3}
            value={feedbackText}
            onChange={(e) => setFeedbackText(e.target.value)}
            placeholder={
              selectedFeedbackCat
                ? `Tell us more regarding the ${selectedFeedbackCat.toLowerCase()}...`
                : "Tell us more about your experience..."
            }
            className="w-full rounded-[12px] border border-[#E2E8F0] bg-[#F1F5F9] p-3 text-[13px] text-[#111827] placeholder:text-[#64748B] outline-none focus:border-[#2563EB]"
          />
        </div>
      </div>

      {/* Footer Back to Home CTA */}
      <div className="absolute bottom-0 inset-x-0 p-4 bg-white border-t border-[#E2E8F0]">
        <button
          type="button"
          onClick={() => {
            setSelectedFeedbackCat(null);
            setFeedbackText("");
            onFinishGoHome?.();
          }}
          className="w-full py-3.5 rounded-[12px] bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-bold text-[14.5px] transition-all"
        >
          Back to Home
        </button>
      </div>
    </div>
  );
}
