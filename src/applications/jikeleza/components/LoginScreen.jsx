import { useState } from "react";
import {
  ArrowLeft,
  Banknote,
  Check,
  ChevronDown,
  ChevronRight,
  Gift,
  Info,
  Lock,
  Percent,
  Phone,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  TicketPercent,
  User,
  X,
} from "lucide-react";
import { useJikelezaPreviewStore } from "../store/jikelezaPreviewStore";

const PRIMARY_BLUE = "#2F50C1";

const COUNTRIES = [
  {
    code: "+27",
    name: "South Africa",
    placeholder: "82 123 4567",
  },
  {
    code: "+91",
    name: "India",
    placeholder: "98765 43210",
  },
];

function CountryFlag({ code }) {
  if (code === "+91") {
    return (
      <span className="inline-flex flex-col w-[20px] h-[14px] rounded-[2px] overflow-hidden border border-slate-200 shrink-0">
        <span className="flex-1 bg-[#FF9933]" />
        <span className="flex-1 bg-white flex items-center justify-center">
          <span className="w-[3px] h-[3px] rounded-full bg-[#000080]" />
        </span>
        <span className="flex-1 bg-[#138808]" />
      </span>
    );
  }
  // Crisp South Africa flag SVG matching Android Screenshot
  return (
    <svg
      viewBox="0 0 24 16"
      className="w-[20px] h-[14px] rounded-[2px] shrink-0 border border-black/10"
      aria-hidden="true"
    >
      <rect width="24" height="16" fill="#007A4D" />
      <polygon points="0,0 24,0 24,5.3 9,5.3" fill="#DE3831" />
      <polygon points="0,16 24,16 24,10.7 9,10.7" fill="#002395" />
      <polygon points="0,0 10.5,8 0,16" fill="#000000" />
      <path
        d="M0,1.4 L8.6,8 L0,14.6"
        fill="none"
        stroke="#FFB612"
        strokeWidth="1.6"
      />
      <path
        d="M0,0 L9.8,6.5 L24,6.5 M0,16 L9.8,9.5 L24,9.5"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="1.3"
      />
    </svg>
  );
}

/**
 * Mirrors Jikeleza's LoginScreen.tsx:
 * - Sky-blue hero header with login_bg.webp, back button, tagline, and "Welcome Back"
 * - Google vs Phone Number toggle tabs
 * - Country selector (+27 default) + prefilled phone input (820000001 / 820000002)
 * - Referral promotional card with 3 benefit badges & orange gradient CTA
 * - Security banner with login_security_lock.webp
 * - Send OTP button + Terms footer
 */
export default function LoginScreen({ deviceProfile = "iphone" }) {
  const role = useJikelezaPreviewStore((s) => s.role);
  const authPhone = useJikelezaPreviewStore((s) => s.authPhone);
  const authCountryCode = useJikelezaPreviewStore((s) => s.authCountryCode);
  const authReferralCode = useJikelezaPreviewStore((s) => s.authReferralCode);
  const setAuthPhone = useJikelezaPreviewStore((s) => s.setAuthPhone);
  const setAuthCountryCode = useJikelezaPreviewStore(
    (s) => s.setAuthCountryCode
  );
  const setAuthReferralCode = useJikelezaPreviewStore(
    (s) => s.setAuthReferralCode
  );
  const sendAuthOtp = useJikelezaPreviewStore((s) => s.sendAuthOtp);
  const completeOtpVerification = useJikelezaPreviewStore(
    (s) => s.completeOtpVerification
  );
  const goBack = useJikelezaPreviewStore((s) => s.goBack);
  const showNotice = useJikelezaPreviewStore((s) => s.showNotice);

  const [isPhoneLogin, setIsPhoneLogin] = useState(true);
  const [sending, setSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [showCountryModal, setShowCountryModal] = useState(false);
  const [showReferralModal, setShowReferralModal] = useState(false);
  const [tempReferral, setTempReferral] = useState(authReferralCode);

  const selectedCountry =
    COUNTRIES.find((c) => c.code === authCountryCode) || COUNTRIES[0];

  const handlePhoneChange = (e) => {
    const digits = e.target.value.replace(/[^0-9]/g, "").slice(0, 10);
    setErrorMsg("");
    setAuthPhone(digits);
  };

  const handleSendOtp = () => {
    const raw = authPhone.replace(/\s/g, "");
    if (selectedCountry.code === "+91" && raw.length !== 10) {
      setErrorMsg("Please enter a valid 10-digit phone number.");
      return;
    }
    if (
      selectedCountry.code === "+27" &&
      raw.length !== 9 &&
      raw.length !== 10
    ) {
      setErrorMsg("Please enter a valid South African phone number.");
      return;
    }

    setErrorMsg("");
    setSending(true);
    setTimeout(() => {
      setSending(false);
      sendAuthOtp();
    }, 240);
  };

  const handleApplyReferral = () => {
    setAuthReferralCode(tempReferral.trim().toUpperCase());
    setShowReferralModal(false);
    if (tempReferral.trim()) {
      showNotice(`Referral ${tempReferral.trim().toUpperCase()} applied`);
    }
  };

  const skyTopClass =
    deviceProfile === "android"
      ? "h-[34px] max-sm:h-[10px]"
      : "h-[44px] max-sm:h-[10px]";

  return (
    <div
      style={{
        fontFamily: "'Urbanist', -apple-system, BlinkMacSystemFont, sans-serif",
      }}
      className="relative flex-1 min-h-0 flex flex-col bg-white overflow-hidden"
    >
      <div className="flex-1 min-h-0 overflow-y-auto pb-[24px]">
        {/* Header Hero Illustration */}
        <div className="relative w-full bg-[#BCE8FD] overflow-hidden">
          <div className={`w-full bg-[#BCE8FD] ${skyTopClass}`} />

          <div className="relative w-full">
            <img
              src="/images/apps/jikeleza/login_bg.webp"
              alt=""
              draggable={false}
              className="w-full h-[160px] object-cover object-top block"
            />

            {/* Back Button */}
            <button
              type="button"
              aria-label="Back to role selection"
              onClick={() => {
                if (!isPhoneLogin) {
                  setIsPhoneLogin(true);
                } else {
                  goBack();
                }
              }}
              className="absolute top-[4px] left-[14px] z-10 w-[36px] h-[36px] rounded-full bg-white/88 shadow-sm flex items-center justify-center text-[#111827] hover:bg-white cursor-pointer"
            >
              <ArrowLeft className="w-[18px] h-[18px]" />
            </button>

            {/* Tagline + Welcome Back Overlay */}
            <div className="absolute inset-x-0 bottom-[6px] z-10 flex flex-col items-center text-center px-6 pointer-events-none">
              <p className="text-[10px] text-[#64748B] mb-[3px]">
                From door to door in one scroll.
              </p>
              <h1 className="text-[22px] font-bold text-[#111827] leading-tight">
                Welcome{" "}
                <span style={{ color: PRIMARY_BLUE }}>Back</span>
              </h1>
              <p className="text-[12.5px] text-[#64748B] mt-[1px]">
                Login to continue to your account
              </p>
            </div>
          </div>
        </div>

        {/* Main Form Container */}
        <div className="px-[18px] pt-[14px]">
          {/* Toggle Tab Bar: Google vs Phone Number */}
          <div className="flex bg-[#F8FAFC] border border-[#F1F5F9] rounded-[16px] p-[4px] mb-[16px]">
            <button
              type="button"
              onClick={() => setIsPhoneLogin(false)}
              className={`flex-1 h-[44px] rounded-[12px] flex items-center justify-center gap-2 text-[13.5px] transition-all cursor-pointer ${
                !isPhoneLogin
                  ? "bg-[#EEF2FF] border-[1.5px] border-[#2F50C1] text-[#2F50C1] font-bold"
                  : "text-[#64748B] font-semibold"
              }`}
            >
              <img
                src="/images/apps/jikeleza/google.png"
                alt=""
                draggable={false}
                className="w-[17px] h-[17px] object-contain"
              />
              <span>Google</span>
            </button>

            <button
              type="button"
              onClick={() => setIsPhoneLogin(true)}
              className={`flex-1 h-[44px] rounded-[12px] flex items-center justify-center gap-1.5 text-[13.5px] transition-all cursor-pointer ${
                isPhoneLogin
                  ? "bg-[#EEF2FF] border-[1.5px] border-[#2F50C1] text-[#2F50C1] font-bold"
                  : "text-[#64748B] font-semibold"
              }`}
            >
              <Phone className="w-[16px] h-[16px]" />
              <span>Phone Number</span>
            </button>
          </div>

          {isPhoneLogin ? (
            <div>
              <div className="flex items-center justify-between mb-[2px]">
                <h2 className="text-[15.5px] font-bold text-[#111827]">
                  Enter your phone number
                </h2>
                <span className="text-[10.5px] font-semibold px-2 py-0.5 rounded-full bg-[#EEF4FF] text-[#2F50C1] capitalize">
                  {role}
                </span>
              </div>
              <p className="text-[12.5px] text-[#64748B] mb-[13px]">
                We&apos;ll send you a 6-digit OTP to verify
              </p>

              {/* Phone Input Row */}
              <div className="flex gap-[10px] mb-[14px]">
                <button
                  type="button"
                  onClick={() => setShowCountryModal(true)}
                  className="h-[50px] px-[12px] rounded-[14px] bg-white border border-[#E2E8F0] flex items-center gap-[6px] shrink-0 cursor-pointer hover:border-slate-300"
                >
                  <CountryFlag code={selectedCountry.code} />
                  <span className="text-[14.5px] font-semibold text-[#111827]">
                    {selectedCountry.code}
                  </span>
                  <ChevronDown className="w-[15px] h-[15px] text-[#64748B]" />
                </button>

                <div className="flex-1 h-[50px] px-[12px] rounded-[14px] bg-white border border-[#E2E8F0] focus-within:border-[#2F50C1] flex items-center gap-[8px]">
                  <Smartphone className="w-[18px] h-[18px] text-[#9CA3AF] shrink-0" />
                  <input
                    type="tel"
                    inputMode="numeric"
                    aria-label="Phone number"
                    placeholder={selectedCountry.placeholder}
                    value={authPhone}
                    onChange={handlePhoneChange}
                    className="w-full h-full bg-transparent text-[15.5px] font-medium text-[#111827] placeholder:text-[#94A3B8] outline-none"
                  />
                </div>
              </div>

              {errorMsg && (
                <p className="text-[12px] text-red-600 font-medium mb-[12px]">
                  {errorMsg}
                </p>
              )}

              {/* Referral Promotional Card */}
              <div className="relative bg-[#FFFDF7] border-[1.5px] border-[#FCD34D] rounded-[18px] p-[14px] mb-[14px] shadow-[0_4px_10px_rgba(245,158,11,0.08)]">
                <div className="flex items-center relative mb-[6px]">
                  <div className="w-[36px] h-[36px] rounded-full bg-[#FEF3C7] flex items-center justify-center shrink-0 mr-[10px]">
                    <Gift className="w-[18px] h-[18px] text-[#D97706]" />
                  </div>
                  <div className="flex-1 pr-[62px]">
                    <h3 className="text-[14.5px] font-bold text-[#111827] leading-tight mb-[2px]">
                      Have a referral code?
                    </h3>
                    <p className="text-[11.5px] text-[#64748B] leading-[15px]">
                      {authReferralCode
                        ? `Code applied: ${authReferralCode}`
                        : "Use a referral code to unlock special rewards and benefits!"}
                    </p>
                  </div>
                  <img
                    src="/images/apps/jikeleza/gift_login.webp"
                    alt=""
                    draggable={false}
                    className="w-[74px] h-[74px] object-contain absolute -right-[4px] -top-[10px] pointer-events-none"
                  />
                </div>

                {/* 3 Benefit Badges */}
                <div className="grid grid-cols-3 gap-2 my-[10px] text-center">
                  <div className="flex flex-col items-center">
                    <div className="w-[36px] h-[36px] rounded-full bg-[#FEF3C7] flex items-center justify-center mb-[5px]">
                      <Banknote className="w-[17px] h-[17px] text-[#D97706]" />
                    </div>
                    <span className="text-[10.5px] font-medium text-[#475569] leading-[13px]">
                      Lower
                      <br />
                      ride costs
                    </span>
                  </div>

                  <div className="flex flex-col items-center">
                    <div className="w-[36px] h-[36px] rounded-full bg-[#DCFCE7] flex items-center justify-center mb-[5px]">
                      <Percent className="w-[16px] h-[16px] text-[#10B981]" />
                    </div>
                    <span className="text-[10.5px] font-medium text-[#475569] leading-[13px]">
                      Exclusive
                      <br />
                      offers
                    </span>
                  </div>

                  <div className="flex flex-col items-center">
                    <div className="w-[36px] h-[36px] rounded-full bg-[#DBEAFE] flex items-center justify-center mb-[5px]">
                      <Gift className="w-[17px] h-[17px] text-[#3B82F6]" />
                    </div>
                    <span className="text-[10.5px] font-medium text-[#475569] leading-[13px]">
                      More
                      <br />
                      savings
                    </span>
                  </div>
                </div>

                {/* Orange Gradient Referral CTA */}
                <button
                  type="button"
                  onClick={() => {
                    setTempReferral(authReferralCode);
                    setShowReferralModal(true);
                  }}
                  style={{
                    background: "linear-gradient(to right, #E68A00, #D97706)",
                  }}
                  className="w-full h-[44px] rounded-[14px] px-[14px] flex items-center justify-between text-white font-bold text-[14px] cursor-pointer hover:brightness-105 active:scale-[0.99] transition-all"
                >
                  <span className="flex items-center gap-2">
                    <Gift className="w-[17px] h-[17px]" />
                    <span>
                      {authReferralCode
                        ? `Referral Applied: ${authReferralCode}`
                        : "Enter Referral Code"}
                    </span>
                  </span>
                  {authReferralCode ? (
                    <Check className="w-[17px] h-[17px]" />
                  ) : (
                    <ChevronRight className="w-[17px] h-[17px]" />
                  )}
                </button>
              </div>

              {/* Security Banner */}
              <div className="bg-[#F8FAFC] border border-[#F1F5F9] rounded-[16px] py-[10px] px-[14px] flex items-center mb-[16px]">
                <div className="w-[36px] h-[36px] rounded-full bg-[#EEF2FF] flex items-center justify-center mr-[10px] shrink-0">
                  <ShieldCheck
                    className="w-[18px] h-[18px]"
                    style={{ color: PRIMARY_BLUE }}
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[13px] font-bold text-[#111827] leading-tight mb-[2px]">
                    We never share your number
                  </p>
                  <p className="text-[11.5px] text-[#64748B] leading-tight">
                    Your data is safe and secure with us.
                  </p>
                </div>
                <img
                  src="/images/apps/jikeleza/login_security_lock.webp"
                  alt=""
                  draggable={false}
                  className="w-[40px] h-[40px] object-contain ml-2 shrink-0"
                />
              </div>

              {/* Send OTP Button */}
              <button
                type="button"
                onClick={handleSendOtp}
                disabled={sending}
                style={{
                  backgroundColor: PRIMARY_BLUE,
                  boxShadow: "0 4px 10px rgba(47, 80, 193, 0.22)",
                }}
                className="w-full h-[50px] rounded-[14px] text-white text-[15.5px] font-bold flex items-center justify-center gap-2 hover:brightness-110 active:scale-[0.985] disabled:opacity-65 transition-all cursor-pointer mb-[14px]"
              >
                <Lock className="w-[17px] h-[17px]" />
                <span>{sending ? "Sending..." : "Send OTP"}</span>
              </button>

              {/* Terms & Conditions Footer */}
              <div className="flex items-center justify-center gap-1.5 pb-1">
                <ShieldCheck className="w-[15px] h-[15px] text-[#64748B] shrink-0" />
                <p className="text-center text-[11.5px] text-[#64748B] leading-[16px]">
                  By logging in, you agree to our
                  <br />
                  <button
                    type="button"
                    onClick={() =>
                      showNotice("Terms & Conditions verified in demo mode")
                    }
                    style={{ color: PRIMARY_BLUE }}
                    className="font-semibold hover:underline cursor-pointer"
                  >
                    Terms and Conditions
                  </button>
                </p>
              </div>
            </div>
          ) : (
            /* Google Sign-In Section */
            <div className="flex flex-col items-center pt-1">
              <div className="relative w-[132px] h-[132px] flex items-center justify-center mb-3">
                <img
                  src="/images/apps/jikeleza/google_shield_base.webp"
                  alt=""
                  draggable={false}
                  className="w-full h-full object-contain"
                />
                <img
                  src="/images/apps/jikeleza/google.png"
                  alt="Google"
                  draggable={false}
                  className="absolute w-[40px] h-[40px] object-contain"
                />
              </div>

              <h2 className="text-[23px] font-bold text-[#111827] text-center mb-1.5">
                Sign in with <span style={{ color: PRIMARY_BLUE }}>Google</span>
              </h2>
              <p className="text-[13px] text-[#64748B] text-center leading-[18px] mb-6">
                Sign in to your Google account to continue
                <br />
                to Jikeleza
              </p>

              <div className="w-full space-y-4 mb-6">
                <div className="flex items-center gap-3.5">
                  <div className="w-[42px] h-[42px] rounded-full bg-[#EEF2FF] flex items-center justify-center shrink-0">
                    <ShieldCheck
                      className="w-[20px] h-[20px]"
                      style={{ color: PRIMARY_BLUE }}
                    />
                  </div>
                  <div>
                    <p className="text-[14px] font-bold text-[#111827]">
                      Secure &amp; Safe
                    </p>
                    <p className="text-[12px] text-[#64748B]">
                      Your information is protected with Google&apos;s secure
                      login
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3.5">
                  <div className="w-[42px] h-[42px] rounded-full bg-[#EEF2FF] flex items-center justify-center shrink-0">
                    <User
                      className="w-[20px] h-[20px]"
                      style={{ color: PRIMARY_BLUE }}
                    />
                  </div>
                  <div>
                    <p className="text-[14px] font-bold text-[#111827]">
                      Fast &amp; Convenient
                    </p>
                    <p className="text-[12px] text-[#64748B]">
                      No need to remember another password
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3.5">
                  <div className="w-[42px] h-[42px] rounded-full bg-[#EEF2FF] flex items-center justify-center shrink-0">
                    <RefreshCw
                      className="w-[20px] h-[20px]"
                      style={{ color: PRIMARY_BLUE }}
                    />
                  </div>
                  <div>
                    <p className="text-[14px] font-bold text-[#111827]">
                      Seamless Experience
                    </p>
                    <p className="text-[12px] text-[#64748B]">
                      Quick access across all your devices
                    </p>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={completeOtpVerification}
                style={{ backgroundColor: PRIMARY_BLUE }}
                className="relative w-full h-[50px] rounded-[12px] text-white font-bold text-[15px] flex items-center justify-center cursor-pointer hover:brightness-110 transition-all mb-3"
              >
                <span className="w-[34px] h-[34px] rounded-full bg-white flex items-center justify-center absolute left-[8px]">
                  <img
                    src="/images/apps/jikeleza/google.png"
                    alt=""
                    className="w-[18px] h-[18px]"
                  />
                </span>
                <span>Continue with Google</span>
              </button>

              <div className="flex items-center justify-center gap-1.5 text-[12px] text-[#64748B]">
                <Lock className="w-[14px] h-[14px]" />
                <span>We never post anything without your permission</span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Country Picker Modal */}
      {showCountryModal && (
        <div
          onClick={() => setShowCountryModal(false)}
          className="absolute inset-0 z-30 bg-black/50 flex items-end"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full bg-white rounded-t-[24px] p-5 pb-7 shadow-2xl"
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-[18px] font-bold text-[#111827]">
                Select Country
              </h3>
              <button
                type="button"
                onClick={() => setShowCountryModal(false)}
                className="p-1 text-[#111827] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-2">
              {COUNTRIES.map((c) => {
                const active = c.code === selectedCountry.code;
                return (
                  <button
                    key={c.code}
                    type="button"
                    onClick={() => {
                      setAuthCountryCode(c.code);
                      setShowCountryModal(false);
                    }}
                    className={`w-full flex items-center justify-between px-3 py-3.5 rounded-[12px] cursor-pointer ${
                      active ? "bg-[#EEF2FF]" : "hover:bg-slate-50"
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <CountryFlag code={c.code} />
                      <span className="text-[15px] font-semibold text-[#111827]">
                        {c.name}
                      </span>
                    </span>
                    <span className="flex items-center gap-2">
                      <span className="text-[15px] font-bold text-[#64748B]">
                        {c.code}
                      </span>
                      {active && (
                        <Check
                          className="w-4 h-4"
                          style={{ color: PRIMARY_BLUE }}
                        />
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Referral Modal Bottom Sheet */}
      {showReferralModal && (
        <div
          onClick={() => setShowReferralModal(false)}
          className="absolute inset-0 z-30 bg-black/50 flex items-end"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full bg-white rounded-t-[28px] p-5 pb-6 flex flex-col items-center shadow-2xl"
          >
            <div className="w-10 h-1 rounded-full bg-slate-200 mb-4" />
            <button
              type="button"
              onClick={() => setShowReferralModal(false)}
              className="absolute top-5 right-5 w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-[#111827] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <img
              src="/images/apps/jikeleza/gift_login.webp"
              alt=""
              className="w-[68px] h-[68px] object-contain mb-2"
            />
            <h3 className="text-[18px] font-bold text-[#111827] mb-1">
              Enter Referral Code
            </h3>
            <p className="text-[12.5px] text-[#64748B] text-center mb-4">
              If you have a referral code, enter it below to enjoy exclusive
              benefits.
            </p>

            <div className="w-full h-[50px] px-3.5 rounded-[12px] border border-[#E5E7EB] flex items-center gap-2.5 mb-3">
              <TicketPercent
                className="w-5 h-5 shrink-0"
                style={{ color: PRIMARY_BLUE }}
              />
              <input
                type="text"
                placeholder="Enter referral code"
                value={tempReferral}
                onChange={(e) => setTempReferral(e.target.value.toUpperCase())}
                className="flex-1 h-full bg-transparent text-[15px] text-[#111827] outline-none uppercase"
              />
              {tempReferral && (
                <button
                  type="button"
                  onClick={() => setTempReferral("")}
                  style={{ color: PRIMARY_BLUE }}
                  className="text-[13px] font-semibold cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>

            <div className="w-full bg-[#F8FAFC] rounded-[12px] p-3 flex items-center gap-2.5 mb-4">
              <div className="w-7 h-7 rounded-full bg-[#60A5FA] flex items-center justify-center text-white shrink-0">
                <Info className="w-4 h-4" />
              </div>
              <div className="flex-1">
                <p className="text-[12px] font-bold text-[#111827]">
                  Where can I find my code?
                </p>
                <p className="text-[11px] text-[#64748B] leading-snug">
                  You can get referral codes from friends, family or promotional
                  offers.
                </p>
              </div>
              <img
                src="/images/apps/jikeleza/referral_people.webp"
                alt=""
                className="w-12 h-12 object-contain shrink-0"
              />
            </div>

            <button
              type="button"
              onClick={handleApplyReferral}
              style={{ backgroundColor: PRIMARY_BLUE }}
              className="w-full h-[48px] rounded-[14px] text-white font-bold text-[15px] cursor-pointer"
            >
              Apply Code
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
