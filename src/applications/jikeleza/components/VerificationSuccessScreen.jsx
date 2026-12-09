import { useEffect } from "react";
import { useJikelezaPreviewStore } from "../store/jikelezaPreviewStore";

const PRIMARY_BLUE = "#2F50C1";

/**
 * Mirrors Jikeleza's VerificationSuccessScreen.tsx + success-check.json:
 * - "Account Verified" header
 * - Royal blue circle with bounce-in, expanding ripple ring, and animated white checkmark
 * - "Congratulations" + redirect copy
 * - Automatically advances to EnableLocationScreen after 2s
 */
export default function VerificationSuccessScreen() {
  const finishVerificationSuccess = useJikelezaPreviewStore(
    (s) => s.finishVerificationSuccess
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      finishVerificationSuccess();
    }, 2000);
    return () => clearTimeout(timer);
  }, [finishVerificationSuccess]);

  return (
    <div
      style={{
        fontFamily: "'Urbanist', -apple-system, BlinkMacSystemFont, sans-serif",
      }}
      onClick={finishVerificationSuccess}
      className="flex-1 min-h-0 flex flex-col items-center justify-center bg-white px-[32px] text-center cursor-pointer"
    >
      <style>{`
        @keyframes jikelezaCirclePop {
          0% { transform: scale(0); }
          70% { transform: scale(1.14); }
          100% { transform: scale(1); }
        }
        @keyframes jikelezaRingPulse {
          0% { transform: scale(1); opacity: 0.75; }
          100% { transform: scale(1.55); opacity: 0; }
        }
        @keyframes jikelezaCheckDraw {
          0% { stroke-dashoffset: 84; }
          100% { stroke-dashoffset: 0; }
        }
      `}</style>

      <h1 className="text-[30px] font-bold text-[#111827] mb-[44px]">
        Account <span style={{ color: PRIMARY_BLUE }}>Verified</span>
      </h1>

      {/* Animated Checkmark replicating success-check.json */}
      <div className="relative w-[160px] h-[160px] flex items-center justify-center mb-[28px]">
        <span
          style={{
            borderColor: PRIMARY_BLUE,
            animation: "jikelezaRingPulse 0.9s ease-out 0.25s forwards",
          }}
          className="absolute w-[112px] h-[112px] rounded-full border-[3px] opacity-0"
        />

        <div
          style={{
            backgroundColor: PRIMARY_BLUE,
            animation: "jikelezaCirclePop 0.38s cubic-bezier(0.25,1,0.5,1) forwards",
          }}
          className="w-[112px] h-[112px] rounded-full flex items-center justify-center shadow-[0_10px_24px_rgba(47,80,193,0.28)]"
        >
          <svg
            viewBox="0 0 100 100"
            className="w-[74px] h-[74px]"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M28 52 L44 68 L78 32"
              stroke="#FFFFFF"
              strokeWidth="8"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray="84"
              strokeDashoffset="84"
              style={{
                animation: "jikelezaCheckDraw 0.42s ease-out 0.24s forwards",
              }}
            />
          </svg>
        </div>
      </div>

      <h2 className="text-[23px] font-bold text-[#111827] mb-[12px]">
        Congratulations
      </h2>

      <p className="text-[14.5px] text-[#64748B] leading-[22px] max-w-[260px]">
        Your account is ready to use. You will be redirected to the Home Page in
        a few seconds.
      </p>
    </div>
  );
}
