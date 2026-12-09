import { useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  HelpCircle,
  X,
} from "lucide-react";
import { useJikelezaPreviewStore } from "../store/jikelezaPreviewStore";

const PRIMARY_BLUE = "#2F50C1";

const HELP_FAQS = [
  {
    question: "What is OTP and why is it required?",
    answer:
      "OTP ensures your account and rides remain protected. In this preview, passenger uses 123456 and driver uses 654321 automatically.",
  },
  {
    question: "Can I change my role later?",
    answer:
      "Yes, you can switch between Passenger and Driver mode anytime inside the app menu or by returning to Role Selection.",
  },
  {
    question: "Which test numbers are prefilled?",
    answer:
      "Passenger prefills +27 820000001 (OTP 123456) and Driver prefills +27 820000002 (OTP 654321).",
  },
];

function SelectionIndicator({ isSelected }) {
  if (isSelected) {
    return (
      <span
        style={{ backgroundColor: PRIMARY_BLUE }}
        className="inline-flex items-center gap-1 px-[8px] py-[3px] rounded-[12px] text-white text-[10.5px] font-bold shrink-0"
      >
        <CheckCircle2 className="w-[12px] h-[12px] stroke-[2.4]" />
        <span>Selected</span>
      </span>
    );
  }
  return (
    <span
      style={{ borderColor: PRIMARY_BLUE }}
      className="w-[19px] h-[19px] rounded-full border-2 shrink-0"
    />
  );
}

/**
 * Mirrors Jikeleza's RoleSelectionScreen.tsx:
 * - Header logo + Help pill
 * - Hero title "Choose your journey" with yellow swoosh & right car skyline
 * - Passenger & Driver cards with avatar circles, blue role pill, and selection state
 * - Continue pill button + "Already have an account? Log in" + bottom wave graphic
 */
export default function RoleSelectionScreen() {
  const storeRole = useJikelezaPreviewStore((s) => s.role);
  const selectAuthRole = useJikelezaPreviewStore((s) => s.selectAuthRole);
  const proceedFromRoleSelection = useJikelezaPreviewStore(
    (s) => s.proceedFromRoleSelection
  );

  const [selectedRole, setSelectedRole] = useState(
    storeRole === "driver" ? "driver" : "passenger"
  );
  const [helpOpen, setHelpOpen] = useState(false);
  const [expandedFaq, setExpandedFaq] = useState(0);

  const handleSelect = (role) => {
    setSelectedRole(role);
    selectAuthRole(role);
  };

  const handleContinue = () => {
    proceedFromRoleSelection(selectedRole);
  };

  return (
    <div
      style={{
        fontFamily: "'Urbanist', -apple-system, BlinkMacSystemFont, sans-serif",
      }}
      className="relative flex-1 min-h-0 flex flex-col bg-white overflow-hidden"
    >
      {/* Decorative Wave Background at Bottom */}
      <img
        src="/images/apps/jikeleza/login_bottom.webp"
        alt=""
        draggable={false}
        className="pointer-events-none absolute bottom-0 inset-x-0 w-full h-[108px] object-cover z-0"
      />

      {/* Main Scrollable Content */}
      <div className="relative z-10 flex-1 min-h-0 overflow-y-auto px-[20px] pb-[28px] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between pt-[10px] pb-[14px]">
          <img
            src="/images/apps/jikeleza/logo-header.webp"
            alt="Jikeleza"
            draggable={false}
            className="w-[126px] h-[44px] object-contain object-left"
          />
          <button
            type="button"
            onClick={() => setHelpOpen(true)}
            className="inline-flex items-center gap-[5px] bg-[#EEF4FF] hover:bg-[#E2ECFF] text-[#2F50C1] px-[14px] py-[7px] rounded-full text-[13px] font-semibold transition-colors cursor-pointer"
          >
            <HelpCircle className="w-[15px] h-[15px]" />
            <span>Help</span>
          </button>
        </div>

        {/* Hero / Title Section */}
        <div className="relative mb-[18px] min-h-[126px] flex items-center">
          <img
            src="/images/apps/jikeleza/login_car_bg.webp"
            alt=""
            draggable={false}
            className="pointer-events-none absolute -right-[20px] top-[2px] w-[224px] h-[112px] object-contain opacity-80"
          />

          <div className="relative z-10 max-w-[60%]">
            <h1 className="text-[28px] font-bold text-[#111827] leading-[33px] tracking-[-0.6px]">
              Choose your
            </h1>
            <div className="inline-block relative mb-[8px]">
              <span
                style={{ color: PRIMARY_BLUE }}
                className="text-[28px] font-bold leading-[33px] tracking-[-0.6px] block"
              >
                journey
              </span>
              <img
                src="/images/apps/jikeleza/login_tick.webp"
                alt=""
                draggable={false}
                className="w-[106px] h-[34px] object-contain -mt-[11px] -mb-[10px] pointer-events-none"
              />
            </div>
            <p className="text-[12.5px] leading-[18px] text-[#1E293B]">
              Tell us how you want to use Jikeleza today so we can personalize
              your experience.
            </p>
          </div>
        </div>

        {/* Role Cards */}
        <div className="space-y-[14px]">
          {/* Passenger Card */}
          <button
            type="button"
            onClick={() => handleSelect("passenger")}
            className={`w-full text-left rounded-[20px] py-[13px] px-[13px] flex items-center transition-all cursor-pointer ${
              selectedRole === "passenger"
                ? "bg-[#F0F6FE] border-[1.5px] border-[#2F50C1] shadow-[0_4px_10px_rgba(47,80,193,0.08)]"
                : "bg-white border-[1.5px] border-[#E2E8F0] shadow-[0_2px_8px_rgba(0,0,0,0.04)] hover:border-slate-300"
            }`}
          >
            <div className="w-[68px] h-[68px] rounded-full bg-[#EBF3FE] flex items-center justify-center overflow-hidden shrink-0">
              <img
                src="/images/apps/jikeleza/login_girl.webp"
                alt="Passenger"
                draggable={false}
                className="w-[64px] h-[64px] object-contain"
              />
            </div>

            <div className="w-[1px] h-[56px] bg-[#E2E8F0] mx-[11px] shrink-0" />

            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2 mb-[3px]">
                <span className="text-[17px] font-bold text-[#111827]">
                  Passenger
                </span>
                <SelectionIndicator isSelected={selectedRole === "passenger"} />
              </div>

              <span
                style={{ backgroundColor: PRIMARY_BLUE }}
                className="inline-block text-white text-[10.5px] font-bold px-[9px] py-[3px] rounded-[12px] mb-[4px]"
              >
                Register to book a ride
              </span>

              <p className="text-[12px] text-[#64748B] leading-[16px]">
                Find and book shared or solo rides.
              </p>
            </div>
          </button>

          {/* Driver Card */}
          <button
            type="button"
            onClick={() => handleSelect("driver")}
            className={`w-full text-left rounded-[20px] py-[13px] px-[13px] flex items-center transition-all cursor-pointer ${
              selectedRole === "driver"
                ? "bg-[#F0F6FE] border-[1.5px] border-[#2F50C1] shadow-[0_4px_10px_rgba(47,80,193,0.08)]"
                : "bg-white border-[1.5px] border-[#E2E8F0] shadow-[0_2px_8px_rgba(0,0,0,0.04)] hover:border-slate-300"
            }`}
          >
            <div className="w-[68px] h-[68px] rounded-full bg-[#EBF3FE] flex items-center justify-center overflow-hidden shrink-0">
              <img
                src="/images/apps/jikeleza/login_driver.webp"
                alt="Driver"
                draggable={false}
                className="w-[64px] h-[64px] object-contain"
              />
            </div>

            <div className="w-[1px] h-[56px] bg-[#E2E8F0] mx-[11px] shrink-0" />

            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2 mb-[3px]">
                <span className="text-[17px] font-bold text-[#111827]">
                  Driver
                </span>
                <SelectionIndicator isSelected={selectedRole === "driver"} />
              </div>

              <span
                style={{ backgroundColor: PRIMARY_BLUE }}
                className="inline-block text-white text-[10.5px] font-bold px-[9px] py-[3px] rounded-[12px] mb-[4px]"
              >
                Register to drive
              </span>

              <p className="text-[12px] text-[#64748B] leading-[16px]">
                Join Jikeleza and earn by driving.
              </p>
            </div>
          </button>
        </div>

        {/* Action Section */}
        <div className="mt-[34px] mb-[12px]">
          <button
            type="button"
            onClick={handleContinue}
            style={{
              backgroundColor: PRIMARY_BLUE,
              boxShadow: "0 4px 10px rgba(47, 80, 193, 0.25)",
            }}
            className="w-full h-[52px] rounded-[28px] text-white text-[16px] font-bold flex items-center justify-center relative hover:brightness-110 active:scale-[0.985] transition-all cursor-pointer mb-[14px]"
          >
            <span>Continue</span>
            <ArrowRight className="w-[18px] h-[18px] absolute right-[20px]" />
          </button>

          <div className="flex items-center justify-center px-1">
            <div className="flex-1 h-[1px] bg-[#E2E8F0]" />
            <p className="mx-2.5 text-[13px] text-[#64748B] whitespace-nowrap">
              Already have an account?{" "}
              <button
                type="button"
                onClick={handleContinue}
                style={{ color: PRIMARY_BLUE }}
                className="font-bold hover:underline cursor-pointer"
              >
                Log in
              </button>
            </p>
            <div className="flex-1 h-[1px] bg-[#E2E8F0]" />
          </div>
        </div>
      </div>

      {/* Help Bottom Sheet */}
      {helpOpen && (
        <div
          onClick={() => setHelpOpen(false)}
          className="absolute inset-0 z-30 bg-slate-900/45 flex items-end"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full bg-white rounded-t-[24px] p-5 pb-6 shadow-2xl space-y-3"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-[16px] font-bold text-[#111827]">
                Jikeleza Help &amp; FAQs
              </h3>
              <button
                type="button"
                onClick={() => setHelpOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-2">
              {HELP_FAQS.map((faq, idx) => {
                const open = expandedFaq === idx;
                return (
                  <button
                    key={faq.question}
                    type="button"
                    onClick={() => setExpandedFaq(open ? -1 : idx)}
                    className="w-full text-left rounded-xl border border-slate-200 p-3 cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[13px] font-semibold text-slate-900">
                        {faq.question}
                      </span>
                      {open ? (
                        <ChevronUp className="w-4 h-4 text-[#2F50C1] shrink-0" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
                      )}
                    </div>
                    {open && (
                      <p className="mt-2 pt-2 border-t border-slate-100 text-[12px] text-slate-600 leading-relaxed">
                        {faq.answer}
                      </p>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
