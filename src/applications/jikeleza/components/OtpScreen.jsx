import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Lock, ShieldCheck } from "lucide-react";
import { useJikelezaPreviewStore } from "../store/jikelezaPreviewStore";

const PRIMARY_BLUE = "#2F50C1";

function formatBadgePhone(countryCode, phone) {
  const digits = (phone || "").replace(/\s/g, "");
  if (countryCode === "+27" && digits.length === 9) {
    return `+27 ${digits.slice(0, 2)} ${digits.slice(2, 5)} ${digits.slice(5)}`;
  }
  return `${countryCode} ${digits}`;
}

/**
 * Mirrors Jikeleza's OtpScreen.tsx:
 * - Auto-fills 123456 (passenger) or 654321 (driver)
 * - 6 individual OTP digit boxes with active royal-blue highlight
 * - Auto-verifies into VerificationSuccessScreen (or manual Verify OTP click)
 */
export default function OtpScreen() {
  const role = useJikelezaPreviewStore((s) => s.role);
  const authPhone = useJikelezaPreviewStore((s) => s.authPhone);
  const authCountryCode = useJikelezaPreviewStore((s) => s.authCountryCode);
  const completeOtpVerification = useJikelezaPreviewStore(
    (s) => s.completeOtpVerification
  );
  const goBack = useJikelezaPreviewStore((s) => s.goBack);
  const showNotice = useJikelezaPreviewStore((s) => s.showNotice);

  const expectedOtp = role === "driver" ? "654321" : "123456";
  const [digits, setDigits] = useState(() => expectedOtp.split(""));
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState("");
  const [timer, setTimer] = useState(30);
  const inputsRef = useRef([]);
  const hasAutoSubmittedRef = useRef(false);

  const submitOtp = useCallback(
    (codeOverride) => {
      const code = (codeOverride || digits.join("")).trim();
      if (code.length !== 6 || !/^\d{6}$/.test(code)) {
        setError("Please enter a complete 6-digit OTP.");
        return;
      }
      if (verifying) return;
      setError("");
      setVerifying(true);
      setTimeout(() => {
        completeOtpVerification();
      }, 420);
    },
    [digits, verifying, completeOtpVerification]
  );

  // Auto-submit prefilled OTP after a short pause so the user sees 123456 / 654321 filled
  useEffect(() => {
    if (hasAutoSubmittedRef.current) return undefined;
    const t = setTimeout(() => {
      hasAutoSubmittedRef.current = true;
      submitOtp(expectedOtp);
    }, 950);
    return () => clearTimeout(t);
  }, [expectedOtp, submitOtp]);

  // Countdown timer
  useEffect(() => {
    if (timer <= 0) return undefined;
    const id = setInterval(() => {
      setTimer((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(id);
  }, [timer]);

  const handleChange = (val, index) => {
    setError("");
    const cleaned = val.replace(/[^0-9]/g, "");
    if (!cleaned) {
      const next = [...digits];
      next[index] = "";
      setDigits(next);
      return;
    }

    if (cleaned.length >= 6) {
      const code = cleaned.slice(0, 6);
      setDigits(code.split(""));
      submitOtp(code);
      return;
    }

    const next = [...digits];
    next[index] = cleaned.slice(-1);
    setDigits(next);
    if (index < 5) {
      inputsRef.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (e, index) => {
    if (e.key === "Backspace" && !digits[index] && index > 0) {
      const next = [...digits];
      next[index - 1] = "";
      setDigits(next);
      inputsRef.current[index - 1]?.focus();
    }
  };

  const handleResend = () => {
    if (timer > 0) return;
    setTimer(30);
    setDigits(expectedOtp.split(""));
    setError("");
    showNotice(`OTP ${expectedOtp} resent`);
  };

  return (
    <div
      style={{
        fontFamily: "'Urbanist', -apple-system, BlinkMacSystemFont, sans-serif",
      }}
      className="flex-1 min-h-0 flex flex-col bg-white overflow-hidden"
    >
      {/* Header */}
      <div className="px-[20px] pt-[12px] pb-[6px]">
        <button
          type="button"
          aria-label="Back to login"
          disabled={verifying}
          onClick={goBack}
          className="w-[40px] h-[40px] rounded-[12px] bg-white border border-[#F3F4F6] shadow-[0_2px_8px_rgba(0,0,0,0.05)] flex items-center justify-center text-[#111827] hover:bg-slate-50 cursor-pointer disabled:opacity-50"
        >
          <ArrowLeft className="w-[20px] h-[20px]" />
        </button>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 min-h-0 overflow-y-auto px-[20px] pt-[8px]">
        <div className="flex justify-center mb-[18px]">
          <img
            src="/images/apps/jikeleza/otp_illustration.webp"
            alt="OTP Verification"
            draggable={false}
            className="w-[122px] h-[122px] object-contain"
          />
        </div>

        <h1 className="text-[26px] font-bold text-[#111827] text-center mb-[6px]">
          Enter Your <span style={{ color: PRIMARY_BLUE }}>OTP</span>
        </h1>

        <p className="text-[14px] text-[#64748B] text-center mb-[4px]">
          A verification code has been sent to
        </p>

        <div className="flex items-center justify-center gap-2 mb-[24px]">
          <span className="text-[15px]">
            {authCountryCode === "+91" ? "🇮🇳" : "🇿🇦"}
          </span>
          <span className="text-[14.5px] font-bold text-[#111827]">
            {formatBadgePhone(authCountryCode, authPhone)}
          </span>
        </div>

        {/* 6 OTP Boxes */}
        <div className="flex items-center justify-between gap-1.5 mb-[20px]">
          {digits.map((digit, index) => {
            const firstEmpty = digits.findIndex((d) => d === "");
            const isHighlighted =
              digit !== "" || (firstEmpty === index && firstEmpty !== -1);

            return (
              <input
                key={index}
                ref={(el) => {
                  inputsRef.current[index] = el;
                }}
                type="text"
                inputMode="numeric"
                maxLength={6}
                aria-label={`OTP digit ${index + 1}`}
                value={digit}
                disabled={verifying}
                onChange={(e) => handleChange(e.target.value, index)}
                onKeyDown={(e) => handleKeyDown(e, index)}
                style={{
                  borderColor: error
                    ? "#EF4444"
                    : isHighlighted
                      ? PRIMARY_BLUE
                      : "#E5E7EB",
                  backgroundColor: isHighlighted ? "#EEF2FF" : "#FFFFFF",
                }}
                className="w-[46px] h-[54px] rounded-[12px] border-[1.5px] text-center text-[21px] font-semibold text-[#111827] outline-none transition-colors"
              />
            );
          })}
        </div>

        {/* Info Banner */}
        <div className="bg-[#F9FAFB] rounded-[12px] p-[14px] flex items-center gap-[14px] mb-[22px]">
          <div className="w-[38px] h-[38px] rounded-full bg-[#EEF2FF] flex items-center justify-center shrink-0">
            <ShieldCheck
              className="w-[20px] h-[20px]"
              style={{ color: PRIMARY_BLUE }}
            />
          </div>
          <div>
            <p className="text-[13.5px] font-bold text-[#111827] mb-[2px]">
              Didn&apos;t receive the code?
            </p>
            <p className="text-[11.5px] text-[#64748B]">
              Auto-filled demo OTP ({expectedOtp}) for {role}.
            </p>
          </div>
        </div>

        {/* Resend Countdown */}
        <div className="text-center mb-[16px]">
          {timer > 0 ? (
            <p className="text-[13.5px] text-[#64748B]">
              Resend code in{" "}
              <span style={{ color: PRIMARY_BLUE }} className="font-semibold">
                00:{timer < 10 ? `0${timer}` : timer}
              </span>
            </p>
          ) : (
            <button
              type="button"
              onClick={handleResend}
              style={{ color: PRIMARY_BLUE }}
              className="text-[14.5px] font-semibold hover:underline cursor-pointer"
            >
              Resend Code
            </button>
          )}
        </div>

        {error && (
          <p className="text-[13px] text-red-600 text-center font-medium mb-3">
            {error}
          </p>
        )}
      </div>

      {/* Footer CTA */}
      <div className="px-[20px] pb-[22px] pt-[8px] bg-white">
        <button
          type="button"
          disabled={verifying}
          onClick={() => submitOtp()}
          style={{ backgroundColor: PRIMARY_BLUE }}
          className="relative w-full h-[50px] rounded-[12px] text-white text-[15.5px] font-semibold flex items-center justify-center mb-[16px] hover:brightness-110 active:scale-[0.985] disabled:opacity-75 transition-all cursor-pointer"
        >
          {verifying ? (
            <span className="flex items-center gap-2">
              <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
              <span>Verifying...</span>
            </span>
          ) : (
            <>
              <span>Verify OTP</span>
              <ArrowRight className="w-[18px] h-[18px] absolute right-[18px]" />
            </>
          )}
        </button>

        <div className="flex items-center justify-center gap-1.5 text-[12.5px] text-[#64748B]">
          <Lock className="w-[14px] h-[14px]" />
          <span>Your information is secure with us</span>
        </div>
      </div>
    </div>
  );
}
