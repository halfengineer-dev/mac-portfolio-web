import { useEffect, useState } from "react";
import {
  Car,
  CheckCircle2,
  ChevronDown,
  MapPin,
  Search,
  Zap,
  X,
} from "lucide-react";

const STEPS = ["Searching", "Matching", "Confirming", "Almost there"];
const INITIAL_SECONDS = 105; // 01:45 matching screenshot

function formatTime(sec) {
  const m = Math.floor(Math.max(0, sec) / 60);
  const s = Math.max(0, sec) % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

/**
 * Searching Rider bottom sheet overlay matching Screenshot 4 & SearchingRiderOverlay.tsx:
 * - Car + magnifying glass badge, title, 01:45 timer pill
 * - 4-step progress stepper (Searching, Matching, Confirming, Almost there)
 * - Pickup -> Dropoff address card
 * - PRICE GUARANTEED + Fare + Payment selector
 * - Speed up search CTA + Cancel Request button
 */
export default function SearchingRiderOverlay({
  store,
  fareSummary,
  onOpenCancel,
}) {
  const [timeLeft, setTimeLeft] = useState(INITIAL_SECONDS);
  const [speedUpOpen, setSpeedUpOpen] = useState(false);

  useEffect(() => {
    const id = setInterval(() => {
      setTimeLeft((t) => (t > 0 ? t - 1 : 0));
    }, 1000);
    return () => clearInterval(id);
  }, []);

  const elapsed = INITIAL_SECONDS - timeLeft;
  const activeStep = Math.min(3, Math.floor(elapsed / 6));

  const paymentShort =
    (store.paymentMethod || "Cash").toLowerCase().includes("wallet")
      ? "Wallet"
      : (store.paymentMethod || "Cash").toLowerCase().includes("card")
        ? "Card"
        : "Cash";

  return (
    <>
      <div className="relative z-20 bg-white rounded-t-[24px] -mt-4 shadow-[0_-8px_28px_rgba(15,23,42,0.16)] border-t border-slate-100 px-4 pt-2.5 pb-4 space-y-3.5">
        {/* Handle */}
        <div className="w-9 h-[3.5px] rounded-full bg-[#E2E8F0] mx-auto" />

        {/* Header Row */}
        <div className="flex items-start gap-3">
          <div className="relative w-11 h-11 rounded-full bg-[#2F50C1]/10 text-[#2F50C1] flex items-center justify-center shrink-0">
            <Car className="w-5 h-5" />
            <span className="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full bg-[#2F50C1] text-white flex items-center justify-center ring-2 ring-white">
              <Search className="w-2.5 h-2.5" />
            </span>
          </div>

          <div className="flex-1 min-w-0">
            <h3 className="text-[15px] font-bold text-[#111827] leading-snug">
              Finding you the best driver
            </h3>
            <p className="text-[11.5px] text-[#64748B] leading-snug mt-0.5">
              We&apos;re checking nearby drivers to get you the fastest ride
            </p>
          </div>

          <span className="shrink-0 px-2.5 py-1 rounded-[8px] bg-[#2F50C1]/10 text-[#2F50C1] text-[12px] font-bold tabular-nums">
            {formatTime(timeLeft)}
          </span>
        </div>

        {/* 4-Step Progress Stepper */}
        <div className="px-1 pt-0.5">
          <div className="flex items-center justify-between">
            {STEPS.map((step, idx) => {
              const active = idx <= activeStep;
              return (
                <div key={step} className="flex-1 flex flex-col items-center relative">
                  <div className="w-full flex items-center justify-center relative">
                    {idx > 0 && (
                      <span
                        className={`absolute left-0 right-1/2 h-[2px] ${
                          idx <= activeStep ? "bg-[#2F50C1]" : "bg-[#E2E8F0]"
                        }`}
                      />
                    )}
                    {idx < STEPS.length - 1 && (
                      <span
                        className={`absolute left-1/2 right-0 h-[2px] ${
                          idx < activeStep ? "bg-[#2F50C1]" : "bg-[#E2E8F0]"
                        }`}
                      />
                    )}
                    <span
                      className={`relative z-10 w-2.5 h-2.5 rounded-full ${
                        active ? "bg-[#2F50C1]" : "bg-[#E2E8F0]"
                      }`}
                    />
                  </div>
                  <span
                    className={`mt-1.5 text-[10.5px] font-semibold truncate ${
                      active ? "text-[#2F50C1]" : "text-[#94A3B8]"
                    }`}
                  >
                    {step}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Locations Card */}
        <div className="rounded-[14px] border border-[#E2E8F0] bg-white p-3 space-y-2">
          <div className="flex items-center gap-2.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#10B981] shrink-0" />
            <span className="text-[12px] text-[#111827] font-medium truncate">
              {store.pickup?.suburb || store.pickup?.name || "Pickup Location"}
            </span>
          </div>
          <div className="pl-[4px]">
            <div className="w-[1px] h-3 border-l border-dashed border-slate-300" />
          </div>
          <div className="flex items-center gap-2.5">
            <MapPin className="w-3.5 h-3.5 text-[#EF4444] -ml-0.5 shrink-0" />
            <span className="text-[12px] text-[#111827] font-bold truncate">
              {store.dropoff?.suburb || store.dropoff?.name || "Drop-off Location"}
            </span>
          </div>
        </div>

        {/* Price & Payment Row */}
        <div className="flex items-end justify-between px-0.5">
          <div>
            <div className="flex items-center gap-1 text-[10px] font-bold text-[#10B981] uppercase tracking-wide">
              <CheckCircle2 className="w-3 h-3" />
              <span>PRICE GUARANTEED</span>
            </div>
            <div className="text-[22px] font-extrabold text-[#111827] leading-tight mt-0.5">
              R{fareSummary.activeFare}
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              const methods = ["Cash", "Jikeleza Wallet", "Credit/Debit Card"];
              const currIdx = methods.findIndex((m) =>
                m.toLowerCase().includes(paymentShort.toLowerCase())
              );
              const next = methods[(currIdx + 1) % methods.length];
              store.setPaymentMethod(next);
              store.showNotice(`Payment switched to ${next}`);
            }}
            className="text-right"
          >
            <div className="text-[10.5px] text-[#64748B]">Payment</div>
            <div className="flex items-center gap-1 text-[13px] font-bold text-[#111827] mt-0.5">
              <span>{paymentShort}</span>
              <ChevronDown className="w-3.5 h-3.5" />
            </div>
          </button>
        </div>

        {/* Speed Up Search CTA */}
        <button
          type="button"
          onClick={() => setSpeedUpOpen(true)}
          className="w-full py-3 rounded-[14px] bg-[#2F50C1] hover:bg-[#243F99] text-white font-bold text-[14px] flex items-center justify-center gap-1.5 shadow-[0_4px_14px_rgba(47,80,193,0.3)] active:scale-[0.99] transition-all"
        >
          <Zap className="w-4 h-4 fill-white" />
          <span>Speed up search</span>
        </button>

        {/* Cancel Request */}
        <button
          type="button"
          onClick={onOpenCancel}
          className="w-full py-1.5 text-center text-[13px] font-semibold text-[#64748B] hover:text-[#EF4444] transition-colors"
        >
          Cancel Request
        </button>
      </div>

      {/* Speed Up Search / Boost Offer Sheet */}
      {speedUpOpen && (
        <div
          onClick={() => setSpeedUpOpen(false)}
          className="absolute inset-0 z-50 bg-black/50 flex items-end justify-center"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full rounded-t-[24px] bg-white p-5 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-9 h-9 rounded-xl bg-[#2F50C1]/10 text-[#2F50C1] flex items-center justify-center">
                  <Zap className="w-4 h-4" />
                </span>
                <div>
                  <h4 className="font-bold text-[15px] text-[#111827]">
                    Speed Up Driver Match
                  </h4>
                  <p className="text-[11.5px] text-[#64748B]">
                    Boost your offer or match a nearby demo driver now
                  </p>
                </div>
              </div>
              <button type="button" onClick={() => setSpeedUpOpen(false)}>
                <X className="w-4 h-4 text-slate-400" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {[0, 5, 10].map((inc) => (
                <button
                  key={inc}
                  type="button"
                  onClick={() => {
                    if (inc > 0) store.setOfferedFare(fareSummary.activeFare + inc);
                    setSpeedUpOpen(false);
                    store.advanceDemoRidePhase();
                  }}
                  className="py-2.5 rounded-xl border border-[#E2E8F0] hover:border-[#2F50C1] bg-[#F8F9FB] font-bold text-[12.5px] text-[#111827]"
                >
                  {inc === 0 ? "Match Now" : `+R${inc} (R${fareSummary.activeFare + inc})`}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
