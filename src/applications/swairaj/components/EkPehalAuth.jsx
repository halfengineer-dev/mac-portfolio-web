import { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Eye,
  EyeOff,
  Fingerprint,
  HelpCircle,
  Lock,
  Mail,
  Phone,
  Shield,
  ShieldCheck,
  Smartphone,
  Sparkles,
  User,
  Users,
} from "lucide-react";
import { useSwairajPreviewStore } from "../store/swairajPreviewStore";

function formatIndianPhone(digits = "") {
  const cleaned = digits.replace(/\D/g, "").slice(0, 10);
  if (cleaned.length > 5) {
    return `${cleaned.slice(0, 5)} ${cleaned.slice(5)}`;
  }
  return cleaned;
}

function VolunteerHandsIcon() {
  return (
    <svg width="42" height="30" viewBox="0 0 46 34" aria-hidden="true">
      <g transform="translate(5, 7) rotate(-14)">
        <rect x="0" y="8" width="7.5" height="13" rx="3" fill="#F97316" />
        <rect x="1.5" y="4" width="2.8" height="8" rx="1.4" fill="#F97316" />
        <rect x="4.5" y="2" width="2.8" height="10" rx="1.4" fill="#F97316" />
        <rect x="-2" y="9" width="2.8" height="6" rx="1.4" fill="#F97316" />
        <rect x="0" y="16" width="7.5" height="5" rx="1" fill="#2563EB" />
      </g>
      <g transform="translate(19, 1)">
        <rect x="0" y="10" width="9" height="15" rx="3.5" fill="#EA580C" />
        <rect x="0" y="4" width="3" height="11" rx="1.5" fill="#EA580C" />
        <rect x="3.2" y="1" width="3" height="14" rx="1.5" fill="#EA580C" />
        <rect x="6.4" y="4" width="3" height="11" rx="1.5" fill="#EA580C" />
        <rect x="-2.2" y="10" width="2.8" height="7" rx="1.4" fill="#EA580C" />
        <rect x="0" y="20" width="9" height="5.5" rx="1" fill="#1D4ED8" />
      </g>
      <g transform="translate(34, 7) rotate(14)">
        <rect x="0" y="8" width="7.5" height="13" rx="3" fill="#F97316" />
        <rect x="0" y="2" width="2.8" height="10" rx="1.4" fill="#F97316" />
        <rect x="3" y="4" width="2.8" height="8" rx="1.4" fill="#F97316" />
        <rect x="6.5" y="9" width="2.8" height="6" rx="1.4" fill="#F97316" />
        <rect x="0" y="16" width="7.5" height="5" rx="1" fill="#2563EB" />
      </g>
    </svg>
  );
}

function LeaderPodiumIcon() {
  return (
    <svg width="42" height="30" viewBox="0 0 46 34" aria-hidden="true">
      <path d="M 8,17 Q 9,13 14,14 L 14,17 Z" fill="#F97316" />
      <path d="M 38,17 Q 37,13 32,14 L 32,17 Z" fill="#F97316" />
      <circle cx="23" cy="7.5" r="4.8" fill="#0B1B48" />
      <path d="M 16,19 L 18,13.5 Q 23,12.5 28,13.5 L 30,19 Z" fill="#1E3A8A" />
      <path d="M 21.5,13.5 L 23,17.5 L 24.5,13.5 Z" fill="#FFFFFF" />
      <path d="M 22.5,15 L 23,18 L 23.5,15 Z" fill="#1D4ED8" />
      <rect x="12" y="18" width="22" height="3.5" rx="1.75" fill="#1D4ED8" />
      <path d="M 15,21.5 L 16,32 L 30,32 L 31,21.5 Z" fill="#1E3A8A" />
      <rect x="14" y="30" width="18" height="2.5" rx="1" fill="#0B1B48" />
    </svg>
  );
}

export function EkPehalLoginScreen({ deviceProfile = "iphone" }) {
  const {
    scheme,
    navigate,
    enterGuestFeed,
    enterDemoCitizen,
    startDemoOtpFlow,
    showNotice,
  } = useSwairajPreviewStore();

  const isDark = scheme === "dark";
  const isAndroid = deviceProfile === "android";
  const topPadClass = isAndroid
    ? "pt-[34px] max-sm:pt-3"
    : "pt-[42px] max-sm:pt-3";

  const [activeTab, setActiveTab] = useState("phone");
  const [phoneDigits, setPhoneDigits] = useState("9876543210");
  const [email, setEmail] = useState("demo@ekpehal.org");
  const [password, setPassword] = useState("Demo@1234");
  const [showPassword, setShowPassword] = useState(false);
  const [localError, setLocalError] = useState("");

  const handleFillDemo = () => {
    setLocalError("");
    if (activeTab === "phone") {
      setPhoneDigits("9876543210");
      showNotice("Filled dummy number +91 98765 43210 (OTP: 123456)");
    } else {
      setEmail("demo@ekpehal.org");
      setPassword("Demo@1234");
      showNotice("Filled demo email credentials");
    }
  };

  const handlePhoneSubmit = (e) => {
    e.preventDefault();
    if (phoneDigits.length < 10) {
      setLocalError("Please enter a 10-digit number (or tap Use Dummy)");
      return;
    }
    setLocalError("");
    startDemoOtpFlow({
      mode: "login",
      method: "phone",
      phone: phoneDigits,
      fullName: "Sourav (Demo Citizen)",
      role: "volunteer",
    });
  };

  const handleEmailSubmit = (e) => {
    e.preventDefault();
    if (!email.includes("@")) {
      setLocalError("Please enter a valid email address");
      return;
    }
    if (password.length < 6) {
      setLocalError("Password must be at least 6 characters");
      return;
    }
    setLocalError("");
    enterDemoCitizen({
      name: "Sourav (Demo Citizen)",
      email: email.trim(),
      role: "volunteer",
    });
  };

  return (
    <div
      style={{
        background: isDark
          ? "linear-gradient(180deg, #0A1128 0%, #101B3B 50%, #16234D 100%)"
          : "linear-gradient(180deg, #B8D8FA 0%, #CFE3FA 35%, #E4F0FC 72%, #EEF6FD 100%)",
      }}
      className="relative flex-1 min-h-0 flex flex-col overflow-hidden"
    >
      {/* Bottom Monuments Skyline */}
      <img
        src="/images/apps/swairaj/signin-bottom.webp"
        alt=""
        className={`pointer-events-none absolute bottom-0 inset-x-0 w-full h-[64px] object-cover ${
          isDark ? "opacity-30" : "opacity-85"
        }`}
      />

      {/* Scrollable Body */}
      <div className={`relative z-10 flex-1 overflow-y-auto pb-8 ${topPadClass}`}>
        {/* Subtle Back to Guest Feed button */}
        <button
          type="button"
          onClick={enterGuestFeed}
          aria-label="Back to guest feed"
          className={`absolute left-3.5 ${
            isAndroid ? "top-[36px] max-sm:top-3" : "top-[44px] max-sm:top-3"
          } z-20 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold backdrop-blur-sm cursor-pointer ${
            isDark
              ? "bg-white/10 text-white/90 border border-white/15"
              : "bg-white/80 text-[#0B1B48] border border-white/80 shadow-xs"
          }`}
        >
          <ArrowLeft className="w-3 h-3" />
          <span>Guest</span>
        </button>

        {/* Top Branding */}
        <div className="flex flex-col items-center px-4">
          <img
            src="/images/apps/swairaj/logo.webp"
            alt="Ek Pehal"
            className="w-11 h-11 object-contain"
          />
          <div className="flex items-center justify-center gap-2.5 mt-0.5">
            <span
              className={`w-7 h-[1px] ${
                isDark ? "bg-white/20" : "bg-[#9DBBDC]"
              }`}
            />
            <span
              className={`text-[20px] font-extrabold tracking-[-0.02em] ${
                isDark ? "text-white" : "text-[#0B1B48]"
              }`}
            >
              Ek Pehal
            </span>
            <span
              className={`w-7 h-[1px] ${
                isDark ? "bg-white/20" : "bg-[#9DBBDC]"
              }`}
            />
          </div>
          <span
            className={`text-[11px] font-semibold ${
              isDark ? "text-slate-300" : "text-[#1E293B]"
            }`}
          >
            India&apos;s Civic Platform
          </span>
        </div>

        {/* Hero Illustration (signin-top.webp) */}
        <div className="relative w-full h-[112px] -mt-1 flex items-end justify-center overflow-hidden">
          <img
            src="/images/apps/swairaj/signin-top.webp"
            alt=""
            className="w-full h-full object-contain object-bottom"
          />
        </div>

        {/* Main White Floating Card */}
        <div
          className={`relative z-10 mx-3.5 -mt-4 rounded-[28px] px-4 pt-4 pb-4 border shadow-[0_10px_28px_rgba(26,54,93,0.12)] ${
            isDark
              ? "bg-[#131F37] border-white/10 text-white"
              : "bg-white border-white/90 text-slate-900"
          }`}
        >
          <h2
            className={`text-[18px] font-extrabold text-center tracking-[-0.02em] ${
              isDark ? "text-white" : "text-[#0B1B48]"
            }`}
          >
            Sign In to Your Account
          </h2>
          <p
            className={`text-[11px] text-center leading-[1.4] mt-1 mb-3.5 ${
              isDark ? "text-slate-400" : "text-[#64748B]"
            }`}
          >
            Join the movement for a better, more transparent and participative India.
          </p>

          {/* Segmented Tab Switcher (Phone / Email) */}
          <div
            className={`relative grid grid-cols-2 rounded-full p-1 h-[42px] mb-3.5 ${
              isDark ? "bg-white/10" : "bg-[#EDF2F8]"
            }`}
          >
            <div
              style={{
                transform: `translateX(${activeTab === "email" ? "100%" : "0%"})`,
              }}
              className={`absolute top-1 bottom-1 left-1 w-[calc(50%-4px)] rounded-full shadow-xs transition-transform duration-200 ${
                isDark ? "bg-white/15" : "bg-white"
              }`}
            />
            <button
              type="button"
              onClick={() => {
                setActiveTab("phone");
                setLocalError("");
              }}
              className={`relative z-10 flex items-center justify-center gap-1.5 text-[12.5px] cursor-pointer ${
                activeTab === "phone"
                  ? isDark
                    ? "text-sky-400 font-bold"
                    : "text-[#1D4ED8] font-bold"
                  : isDark
                    ? "text-slate-400 font-medium"
                    : "text-[#64748B] font-medium"
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span>Phone</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab("email");
                setLocalError("");
              }}
              className={`relative z-10 flex items-center justify-center gap-1.5 text-[12.5px] cursor-pointer ${
                activeTab === "email"
                  ? isDark
                    ? "text-sky-400 font-bold"
                    : "text-[#1D4ED8] font-bold"
                  : isDark
                    ? "text-slate-400 font-medium"
                    : "text-[#64748B] font-medium"
              }`}
            >
              <Mail className="w-3.5 h-3.5" />
              <span>Email</span>
            </button>
          </div>

          {localError && (
            <div className="mb-3 px-3 py-2 rounded-xl bg-red-500/10 border border-red-500/20 text-red-500 text-[11.5px] font-medium">
              {localError}
            </div>
          )}

          {activeTab === "phone" ? (
            <form onSubmit={handlePhoneSubmit} className="space-y-3">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label
                    className={`text-[12px] font-semibold ${
                      isDark ? "text-slate-300" : "text-[#475569]"
                    }`}
                  >
                    Mobile Number
                  </label>
                  <button
                    type="button"
                    onClick={handleFillDemo}
                    className="text-[10.5px] font-bold text-[#1862F5] hover:underline cursor-pointer"
                  >
                    Use Dummy
                  </button>
                </div>
                <div
                  className={`flex items-center h-[44px] px-3 rounded-[14px] border ${
                    isDark
                      ? "bg-white/5 border-white/15"
                      : "bg-white border-[#E2E8F0]"
                  }`}
                >
                  <Phone className="w-4 h-4 text-slate-400 shrink-0" />
                  <span className="ml-2 text-[13px] font-semibold">+91</span>
                  <span
                    className={`w-[1px] h-5 mx-2.5 ${
                      isDark ? "bg-white/15" : "bg-[#E2E8F0]"
                    }`}
                  />
                  <input
                    type="tel"
                    inputMode="numeric"
                    value={formatIndianPhone(phoneDigits)}
                    onChange={(e) =>
                      setPhoneDigits(e.target.value.replace(/\D/g, "").slice(0, 10))
                    }
                    placeholder="98765 43210"
                    className="flex-1 min-w-0 bg-transparent text-[13.5px] font-medium outline-none"
                  />
                  <Smartphone className="w-4 h-4 text-slate-400 shrink-0" />
                </div>
              </div>

              {/* Demo Login Helper */}
              <div
                className={`rounded-xl px-2.5 py-2 border flex items-start gap-2 text-[10.5px] leading-snug ${
                  isDark
                    ? "bg-blue-500/10 border-blue-400/20 text-blue-200"
                    : "bg-[#EFF6FF] border-[#BFDBFE]/80 text-[#1E3A8A]"
                }`}
              >
                <HelpCircle className="w-3.5 h-3.5 text-[#1862F5] shrink-0 mt-0.5" />
                <div className="flex-1">
                  <span className="font-bold">Demo Login Help:</span> Dummy number{" "}
                  <span className="font-mono font-bold">+91 98765 43210</span> · OTP{" "}
                  <span className="font-mono font-bold">123456</span> (no real SMS sent).
                </div>
              </div>

              <button
                type="submit"
                style={{
                  background: "linear-gradient(90deg, #1862F5 0%, #0848CA 100%)",
                }}
                className="w-full h-[44px] rounded-[14px] text-white font-bold text-[13.5px] flex items-center justify-center gap-2 shadow-[0_6px_14px_rgba(24,98,245,0.3)] active:scale-[0.985] transition-transform cursor-pointer"
              >
                <span>Verify via OTP</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          ) : (
            <form onSubmit={handleEmailSubmit} className="space-y-2.5">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label
                    className={`text-[12px] font-semibold ${
                      isDark ? "text-slate-300" : "text-[#475569]"
                    }`}
                  >
                    Email Address
                  </label>
                  <button
                    type="button"
                    onClick={handleFillDemo}
                    className="text-[10.5px] font-bold text-[#1862F5] hover:underline cursor-pointer"
                  >
                    Use Demo
                  </button>
                </div>
                <div
                  className={`flex items-center h-[42px] px-3 rounded-[14px] border ${
                    isDark
                      ? "bg-white/5 border-white/15"
                      : "bg-white border-[#E2E8F0]"
                  }`}
                >
                  <Mail className="w-4 h-4 text-slate-400 mr-2 shrink-0" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="flex-1 min-w-0 bg-transparent text-[13px] font-medium outline-none"
                  />
                </div>
              </div>

              <div>
                <label
                  className={`block text-[12px] font-semibold mb-1 ${
                    isDark ? "text-slate-300" : "text-[#475569]"
                  }`}
                >
                  Password
                </label>
                <div
                  className={`flex items-center h-[42px] px-3 rounded-[14px] border ${
                    isDark
                      ? "bg-white/5 border-white/15"
                      : "bg-white border-[#E2E8F0]"
                  }`}
                >
                  <Lock className="w-4 h-4 text-slate-400 mr-2 shrink-0" />
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="flex-1 min-w-0 bg-transparent text-[13px] font-medium outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="text-slate-400 p-1 cursor-pointer"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              <div
                className={`rounded-xl px-2.5 py-1.5 border flex items-center gap-2 text-[10.5px] ${
                  isDark
                    ? "bg-blue-500/10 border-blue-400/20 text-blue-200"
                    : "bg-[#EFF6FF] border-[#BFDBFE]/80 text-[#1E3A8A]"
                }`}
              >
                <HelpCircle className="w-3.5 h-3.5 text-[#1862F5] shrink-0" />
                <span>
                  Demo Email: <strong className="font-mono">demo@ekpehal.org</strong> ·{" "}
                  <strong className="font-mono">Demo@1234</strong>
                </span>
              </div>

              <button
                type="submit"
                style={{
                  background: "linear-gradient(90deg, #1862F5 0%, #0848CA 100%)",
                }}
                className="w-full h-[44px] rounded-[14px] text-white font-bold text-[13.5px] flex items-center justify-center gap-2 shadow-[0_6px_14px_rgba(24,98,245,0.3)] active:scale-[0.985] transition-transform cursor-pointer"
              >
                <span>Sign In</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          )}

          {/* OR Divider */}
          <div className="flex items-center my-3">
            <span
              className={`flex-1 h-[1px] ${
                isDark ? "bg-white/10" : "bg-[#EEF2F6]"
              }`}
            />
            <span className="mx-3 text-[10.5px] font-semibold text-[#94A3B8]">
              OR
            </span>
            <span
              className={`flex-1 h-[1px] ${
                isDark ? "bg-white/10" : "bg-[#EEF2F6]"
              }`}
            />
          </div>

          {/* Google Sign In */}
          <button
            type="button"
            onClick={() =>
              enterDemoCitizen({
                name: "Sourav (Google Demo)",
                email: "sourav.demo@gmail.com",
                role: "volunteer",
              })
            }
            className={`w-full h-[42px] rounded-[14px] border flex items-center justify-center gap-2.5 text-[13px] font-semibold cursor-pointer transition-colors ${
              isDark
                ? "bg-slate-800 border-white/10 text-white hover:bg-slate-700"
                : "bg-white border-[#E2E8F0] text-[#1E293B] hover:bg-slate-50"
            }`}
          >
            <img
              src="/images/apps/swairaj/google.png"
              alt="Google"
              className="w-4 h-4 object-contain"
            />
            <span>Sign in with Google</span>
          </button>

          {/* Secure Citizen Verification Card */}
          <button
            type="button"
            onClick={() =>
              enterDemoCitizen({
                name: "Verified Demo Citizen",
                role: "volunteer",
              })
            }
            className={`relative w-full mt-3 rounded-[18px] p-3 border overflow-hidden flex items-center text-left cursor-pointer ${
              isDark
                ? "bg-emerald-950/40 border-emerald-500/25"
                : "bg-[#F0FDF4] border-[#DCFCE7]"
            }`}
          >
            <Fingerprint className="pointer-events-none absolute -right-3 -bottom-5 w-20 h-20 text-emerald-500/12" />
            <div className="w-9 h-9 rounded-full bg-[#16A34A] flex items-center justify-center shrink-0 mr-3 shadow-xs">
              <ShieldCheck className="w-[18px] h-[18px] text-white" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1">
                <span
                  className={`text-[12.5px] font-bold leading-tight ${
                    isDark ? "text-white" : "text-[#0F243E]"
                  }`}
                >
                  Secure Citizen
                </span>
                <CheckCircle2 className="w-3.5 h-3.5 text-[#2563EB] shrink-0" />
              </div>
              <div
                className={`text-[12.5px] font-bold leading-tight mb-0.5 ${
                  isDark ? "text-white" : "text-[#0F243E]"
                }`}
              >
                Verification
              </div>
              <p
                className={`text-[10px] leading-[1.35] ${
                  isDark ? "text-slate-300" : "text-[#475569]"
                }`}
              >
                Link your Aadhaar or Voter ID to get a verified badge and access citizen voting features.
              </p>
            </div>
            <ChevronRight
              className={`w-4 h-4 shrink-0 ml-1 ${
                isDark ? "text-sky-400" : "text-[#1E3A8A]"
              }`}
            />
          </button>

          {/* Disclaimer */}
          <div className="flex items-center justify-center gap-1.5 mt-2.5 px-1">
            <Shield className="w-3 h-3 text-[#64748B] shrink-0" />
            <p className="text-[9.5px] text-[#64748B] text-center leading-tight">
              Ek Pehal is an independent platform and is not affiliated with any government entity.
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="mt-4 flex flex-col items-center px-5 text-center space-y-2">
          <div className="text-[12.5px]">
            <span className={isDark ? "text-slate-400" : "text-[#475569]"}>
              Didn&apos;t have account?{" "}
            </span>
            <button
              type="button"
              onClick={() => navigate("signup")}
              className={`font-bold hover:underline cursor-pointer ${
                isDark ? "text-sky-400" : "text-[#1862F5]"
              }`}
            >
              Join us!
            </button>
          </div>

          <p className="text-[10.5px] text-[#94A3B8] leading-snug">
            By continuing, you agree to Ek Pehal&apos;s{" "}
            <span className="text-[#1862F5] font-semibold">Terms of Service</span> and{" "}
            <span className="text-[#1862F5] font-semibold">Privacy Policy</span>.
          </p>

          <div className="text-[9.5px] font-bold tracking-[0.16em] text-[#94A3B8]">
            MADE FOR INDIA 🇮🇳
          </div>
        </div>
      </div>
    </div>
  );
}

export function EkPehalSignupScreen({ deviceProfile = "iphone" }) {
  const {
    scheme,
    navigate,
    enterDemoCitizen,
    startDemoOtpFlow,
    showNotice,
  } = useSwairajPreviewStore();

  const isDark = scheme === "dark";
  const isAndroid = deviceProfile === "android";
  const topPadClass = isAndroid
    ? "pt-[34px] max-sm:pt-3"
    : "pt-[42px] max-sm:pt-3";

  const [activeTab, setActiveTab] = useState("phone");
  const [selectedRole, setSelectedRole] = useState("volunteer");
  const [fullName, setFullName] = useState("Aarav Sharma");
  const [phoneDigits, setPhoneDigits] = useState("9876543210");
  const [email, setEmail] = useState("aarav@ekpehal.org");
  const [password, setPassword] = useState("Demo@1234");
  const [showPassword, setShowPassword] = useState(false);
  const [localError, setLocalError] = useState("");

  const usernameClean = fullName
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9_]/g, "");

  const handleFillDemo = () => {
    setLocalError("");
    setFullName(selectedRole === "leader" ? "Meera Deshmukh" : "Aarav Sharma");
    setPhoneDigits("9876543210");
    setEmail("aarav@ekpehal.org");
    setPassword("Demo@1234");
    showNotice("Filled dummy signup credentials (OTP: 123456)");
  };

  const handleRegister = (e) => {
    e.preventDefault();
    if (!fullName.trim()) {
      setLocalError("Please enter your full name");
      return;
    }
    if (activeTab === "phone") {
      if (phoneDigits.length < 10) {
        setLocalError("Please enter a valid 10-digit mobile number");
        return;
      }
      setLocalError("");
      startDemoOtpFlow({
        mode: "signup",
        method: "phone",
        phone: phoneDigits,
        fullName: fullName.trim(),
        role: selectedRole,
      });
    } else {
      if (!email.includes("@")) {
        setLocalError("Please enter a valid email address");
        return;
      }
      if (password.length < 6) {
        setLocalError("Password must be at least 6 characters");
        return;
      }
      setLocalError("");
      enterDemoCitizen({
        name: fullName.trim(),
        email: email.trim(),
        role: selectedRole,
      });
    }
  };

  return (
    <div
      style={{
        background: isDark
          ? "linear-gradient(180deg, #0A1128 0%, #101B3B 50%, #16234D 100%)"
          : "linear-gradient(180deg, #B8D8FA 0%, #CFE3FA 35%, #E4F0FC 72%, #EEF6FD 100%)",
      }}
      className="relative flex-1 min-h-0 flex flex-col overflow-hidden"
    >
      {/* Bottom Skyline */}
      <img
        src="/images/apps/swairaj/signin-bottom.webp"
        alt=""
        className={`pointer-events-none absolute bottom-0 inset-x-0 w-full h-[64px] object-cover ${
          isDark ? "opacity-30" : "opacity-85"
        }`}
      />

      <div className={`relative z-10 flex-1 overflow-y-auto pb-8 ${topPadClass}`}>
        {/* Top Row: Brand Left + Slogan Right */}
        <div className="flex items-center justify-between px-4">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => navigate("guest-auth")}
              aria-label="Back to sign in"
              className={`w-7 h-7 rounded-full flex items-center justify-center cursor-pointer ${
                isDark ? "bg-white/10 text-white" : "bg-white/75 text-[#0B1B48]"
              }`}
            >
              <ArrowLeft className="w-3.5 h-3.5" />
            </button>
            <img
              src="/images/apps/swairaj/logo.webp"
              alt="Ek Pehal"
              className="w-8 h-8 object-contain"
            />
            <div>
              <div
                className={`text-[16px] font-extrabold leading-tight tracking-[-0.02em] ${
                  isDark ? "text-white" : "text-[#0B1B48]"
                }`}
              >
                Ek Pehal
              </div>
              <div
                className={`text-[10px] font-semibold ${
                  isDark ? "text-slate-300" : "text-[#1E293B]"
                }`}
              >
                India&apos;s Civic Platform
              </div>
            </div>
          </div>

          <div className="flex flex-col items-end">
            <span
              className={`text-[12.5px] font-bold italic leading-[1.15] text-right ${
                isDark ? "text-slate-100" : "text-[#0B1B48]"
              }`}
            >
              Together for
              <br />a Better India
            </span>
            <svg width="78" height="5" viewBox="0 0 90 6" className="mt-0.5">
              <path
                d="M 0,3 Q 45,6 90,1"
                stroke="#FF671F"
                strokeWidth="2.4"
                fill="none"
                strokeLinecap="round"
              />
            </svg>
          </div>
        </div>

        {/* Hero Illustration (register-top.webp) */}
        <div className="relative w-full h-[120px] -mt-1 flex items-end justify-center overflow-hidden">
          <img
            src="/images/apps/swairaj/register-top.webp"
            alt=""
            className="w-full h-full object-contain object-bottom"
          />
        </div>

        {/* Floating White Card */}
        <div
          className={`relative z-10 mx-3.5 -mt-4 rounded-[28px] px-4 pt-4 pb-4 border shadow-[0_10px_28px_rgba(26,54,93,0.12)] ${
            isDark
              ? "bg-[#131F37] border-white/10 text-white"
              : "bg-white border-white/90 text-slate-900"
          }`}
        >
          <h2
            className={`text-[17.5px] font-extrabold text-center tracking-[-0.02em] ${
              isDark ? "text-white" : "text-[#0B1B48]"
            }`}
          >
            Create Your Ek Pehal Account
          </h2>
          <p
            className={`text-[11px] text-center mt-0.5 mb-3 ${
              isDark ? "text-slate-400" : "text-[#64748B]"
            }`}
          >
            Join the movement. Be the change.
          </p>

          {/* Segmented Tab Switcher */}
          <div
            className={`relative grid grid-cols-2 rounded-full p-1 h-[40px] mb-3.5 ${
              isDark ? "bg-white/10" : "bg-[#EDF2F8]"
            }`}
          >
            <div
              style={{
                transform: `translateX(${activeTab === "email" ? "100%" : "0%"})`,
              }}
              className={`absolute top-1 bottom-1 left-1 w-[calc(50%-4px)] rounded-full shadow-xs transition-transform duration-200 ${
                isDark ? "bg-white/15" : "bg-white"
              }`}
            />
            <button
              type="button"
              onClick={() => {
                setActiveTab("phone");
                setLocalError("");
              }}
              className={`relative z-10 flex items-center justify-center gap-1.5 text-[12.5px] cursor-pointer ${
                activeTab === "phone"
                  ? isDark
                    ? "text-sky-400 font-bold"
                    : "text-[#1D4ED8] font-bold"
                  : isDark
                    ? "text-slate-400 font-medium"
                    : "text-[#64748B] font-medium"
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span>Phone</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab("email");
                setLocalError("");
              }}
              className={`relative z-10 flex items-center justify-center gap-1.5 text-[12.5px] cursor-pointer ${
                activeTab === "email"
                  ? isDark
                    ? "text-sky-400 font-bold"
                    : "text-[#1D4ED8] font-bold"
                  : isDark
                    ? "text-slate-400 font-medium"
                    : "text-[#64748B] font-medium"
              }`}
            >
              <Mail className="w-3.5 h-3.5" />
              <span>Email</span>
            </button>
          </div>

          {localError && (
            <div className="mb-3 px-3 py-2 rounded-xl bg-red-500/10 border border-red-500/20 text-red-500 text-[11.5px] font-medium">
              {localError}
            </div>
          )}

          <form onSubmit={handleRegister} className="space-y-3">
            {/* Become a (Role Selection) */}
            <div>
              <div className="flex items-center gap-1.5 mb-2">
                <Users className="w-4 h-4 text-[#1D4ED8]" />
                <span
                  className={`text-[12.5px] font-bold ${
                    isDark ? "text-white" : "text-[#0F243E]"
                  }`}
                >
                  Become a
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setSelectedRole("volunteer")}
                  className={`relative rounded-[16px] py-3 px-2.5 flex flex-col items-center text-center border transition-colors cursor-pointer ${
                    selectedRole === "volunteer"
                      ? isDark
                        ? "bg-blue-600/20 border-[#2563EB]"
                        : "bg-[#EFF6FF] border-[#2563EB]"
                      : isDark
                        ? "bg-white/5 border-white/12"
                        : "bg-white border-[#E2E8F0]"
                  }`}
                >
                  {selectedRole === "volunteer" && (
                    <CheckCircle2 className="absolute top-2 right-2 w-4 h-4 text-[#2563EB]" />
                  )}
                  <div className="mb-1.5">
                    <VolunteerHandsIcon />
                  </div>
                  <div className="text-[13.5px] font-bold">Volunteer</div>
                  <div
                    className={`text-[10px] leading-tight mt-0.5 ${
                      isDark ? "text-slate-400" : "text-[#64748B]"
                    }`}
                  >
                    Raise issues &amp; contribute
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedRole("leader")}
                  className={`relative rounded-[16px] py-3 px-2.5 flex flex-col items-center text-center border transition-colors cursor-pointer ${
                    selectedRole === "leader"
                      ? isDark
                        ? "bg-blue-600/20 border-[#2563EB]"
                        : "bg-[#EFF6FF] border-[#2563EB]"
                      : isDark
                        ? "bg-white/5 border-white/12"
                        : "bg-white border-[#E2E8F0]"
                  }`}
                >
                  {selectedRole === "leader" && (
                    <CheckCircle2 className="absolute top-2 right-2 w-4 h-4 text-[#2563EB]" />
                  )}
                  <div className="mb-1.5">
                    <LeaderPodiumIcon />
                  </div>
                  <div className="text-[13.5px] font-bold">Leader</div>
                  <div
                    className={`text-[10px] leading-tight mt-0.5 ${
                      isDark ? "text-slate-400" : "text-[#64748B]"
                    }`}
                  >
                    Serve &amp; lead your constituency
                  </div>
                </button>
              </div>
            </div>

            {/* Full Name */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <span className="flex items-center gap-1.5 text-[12px] font-semibold">
                  <User className="w-3.5 h-3.5" />
                  <span>Full Name</span>
                </span>
                {usernameClean.length >= 3 && (
                  <span
                    className={`text-[10.5px] font-semibold flex items-center gap-1 ${
                      isDark ? "text-emerald-400" : "text-emerald-600"
                    }`}
                  >
                    <span>@{usernameClean}</span>
                    <CheckCircle2 className="w-3 h-3" />
                  </span>
                )}
              </div>
              <div
                className={`flex items-center h-[42px] px-3 rounded-[14px] border ${
                  isDark
                    ? "bg-white/5 border-white/15"
                    : "bg-white border-[#E2E8F0]"
                }`}
              >
                <User className="w-4 h-4 text-slate-400 mr-2 shrink-0" />
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Enter your full name"
                  className="flex-1 min-w-0 bg-transparent text-[13px] font-medium outline-none"
                />
              </div>
            </div>

            {/* Phone or Email + Password */}
            {activeTab === "phone" ? (
              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="flex items-center gap-1.5 text-[12px] font-semibold">
                    <Phone className="w-3.5 h-3.5" />
                    <span>Mobile Number</span>
                  </span>
                  <button
                    type="button"
                    onClick={handleFillDemo}
                    className="text-[10.5px] font-bold text-[#FF6B00] hover:underline cursor-pointer"
                  >
                    Use Dummy
                  </button>
                </div>
                <div
                  className={`flex items-center h-[42px] px-3 rounded-[14px] border ${
                    isDark
                      ? "bg-white/5 border-white/15"
                      : "bg-white border-[#E2E8F0]"
                  }`}
                >
                  <span className="text-[14px] mr-1">🇮🇳</span>
                  <span className="text-[13px] font-semibold">+91</span>
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400 ml-0.5" />
                  <span
                    className={`w-[1px] h-5 mx-2.5 ${
                      isDark ? "bg-white/15" : "bg-[#E2E8F0]"
                    }`}
                  />
                  <input
                    type="tel"
                    inputMode="numeric"
                    value={formatIndianPhone(phoneDigits)}
                    onChange={(e) =>
                      setPhoneDigits(e.target.value.replace(/\D/g, "").slice(0, 10))
                    }
                    placeholder="98765 43210"
                    className="flex-1 min-w-0 bg-transparent text-[13.5px] font-medium outline-none"
                  />
                  <Smartphone className="w-4 h-4 text-slate-400 shrink-0" />
                </div>
              </div>
            ) : (
              <>
                <div>
                  <label className="flex items-center gap-1.5 text-[12px] font-semibold mb-1">
                    <Mail className="w-3.5 h-3.5" />
                    <span>Email Address</span>
                  </label>
                  <div
                    className={`flex items-center h-[42px] px-3 rounded-[14px] border ${
                      isDark
                        ? "bg-white/5 border-white/15"
                        : "bg-white border-[#E2E8F0]"
                    }`}
                  >
                    <Mail className="w-4 h-4 text-slate-400 mr-2 shrink-0" />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="flex-1 min-w-0 bg-transparent text-[13px] font-medium outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label className="flex items-center gap-1.5 text-[12px] font-semibold mb-1">
                    <Lock className="w-3.5 h-3.5" />
                    <span>Password</span>
                  </label>
                  <div
                    className={`flex items-center h-[42px] px-3 rounded-[14px] border ${
                      isDark
                        ? "bg-white/5 border-white/15"
                        : "bg-white border-[#E2E8F0]"
                    }`}
                  >
                    <Lock className="w-4 h-4 text-slate-400 mr-2 shrink-0" />
                    <input
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Min. 8 characters"
                      className="flex-1 min-w-0 bg-transparent text-[13px] font-medium outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="text-slate-400 p-1 cursor-pointer"
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>
              </>
            )}

            {/* Demo Signup Helper */}
            <div
              className={`rounded-xl px-2.5 py-2 border flex items-start gap-2 text-[10.5px] leading-snug ${
                isDark
                  ? "bg-amber-500/10 border-amber-400/20 text-amber-200"
                  : "bg-[#FFF7ED] border-[#FED7AA] text-[#9A3412]"
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 text-[#FF6B00] shrink-0 mt-0.5" />
              <div className="flex-1">
                <span className="font-bold">Demo Signup Help:</span> Prefilled with{" "}
                <span className="font-mono font-bold">+91 98765 43210</span> · OTP{" "}
                <span className="font-mono font-bold">123456</span>. Tap Register Account to preview.
              </div>
            </div>

            {/* Saffron Register Account CTA */}
            <button
              type="submit"
              style={{
                background: "linear-gradient(90deg, #FF6B00 0%, #FF3D00 100%)",
              }}
              className="w-full h-[44px] rounded-[14px] text-white font-bold text-[14px] flex items-center justify-center gap-2 shadow-[0_6px_14px_rgba(255,107,0,0.32)] active:scale-[0.985] transition-transform cursor-pointer"
            >
              <span>Register Account</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {/* OR Divider */}
          <div className="flex items-center my-3">
            <span
              className={`flex-1 h-[1px] ${
                isDark ? "bg-white/10" : "bg-[#EEF2F6]"
              }`}
            />
            <span className="mx-3 text-[10.5px] font-semibold text-[#94A3B8]">
              OR
            </span>
            <span
              className={`flex-1 h-[1px] ${
                isDark ? "bg-white/10" : "bg-[#EEF2F6]"
              }`}
            />
          </div>

          {/* Google Sign Up */}
          <button
            type="button"
            onClick={() =>
              enterDemoCitizen({
                name: fullName.trim() || "Aarav Sharma",
                email: "aarav.demo@gmail.com",
                role: selectedRole,
              })
            }
            className={`w-full h-[42px] rounded-[14px] border flex items-center justify-center gap-2.5 text-[13px] font-semibold cursor-pointer ${
              isDark
                ? "bg-slate-800 border-white/10 text-white"
                : "bg-white border-[#E2E8F0] text-[#1E293B] hover:bg-slate-50"
            }`}
          >
            <img
              src="/images/apps/swairaj/google.png"
              alt="Google"
              className="w-4 h-4 object-contain"
            />
            <span>Sign up with Google</span>
          </button>
        </div>

        {/* Footer */}
        <div className="mt-4 flex flex-col items-center px-5 text-center space-y-2">
          <div className="text-[12.5px]">
            <span className={isDark ? "text-slate-400" : "text-[#475569]"}>
              Already have an account?{" "}
            </span>
            <button
              type="button"
              onClick={() => navigate("guest-auth")}
              className={`font-bold hover:underline cursor-pointer ${
                isDark ? "text-sky-400" : "text-[#1862F5]"
              }`}
            >
              Sign In
            </button>
          </div>
          <p className="text-[10.5px] text-[#94A3B8] leading-snug">
            By registering, you agree to Ek Pehal&apos;s{" "}
            <span className="text-[#1862F5] font-semibold">Terms of Service</span> and{" "}
            <span className="text-[#1862F5] font-semibold">Privacy Policy</span>.
          </p>
          <div className="flex items-center gap-1.5 text-[9.5px] font-bold tracking-[0.14em] text-[#94A3B8]">
            <span>SECURE IDENTITY</span>
            <ShieldCheck className="w-3 h-3" />
          </div>
          <div className="text-[9.5px] font-bold tracking-[0.16em] text-[#94A3B8]">
            MADE FOR INDIA 🇮🇳
          </div>
        </div>
      </div>
    </div>
  );
}

export function EkPehalOtpScreen({ deviceProfile = "iphone" }) {
  const { scheme, pendingAuth, goBack, completeDemoOtp } =
    useSwairajPreviewStore();
  const isDark = scheme === "dark";
  const isAndroid = deviceProfile === "android";
  const topPadClass = isAndroid
    ? "pt-[38px] max-sm:pt-4"
    : "pt-[48px] max-sm:pt-4";

  const [otp, setOtp] = useState("123456");
  const [error, setError] = useState("");

  const formattedTarget = `+91 ${formatIndianPhone(pendingAuth?.phone || "9876543210")}`;

  const handleVerify = (e) => {
    e.preventDefault();
    if (otp.replace(/\D/g, "").length < 6) {
      setError("Enter all 6 digits (Demo OTP: 123456)");
      return;
    }
    setError("");
    completeDemoOtp();
  };

  return (
    <div
      style={{
        background: isDark
          ? "linear-gradient(180deg, #0A1128 0%, #101B3B 50%, #16234D 100%)"
          : "linear-gradient(180deg, #B8D8FA 0%, #CFE3FA 38%, #E4F0FC 72%, #EEF6FD 100%)",
      }}
      className={`relative flex-1 min-h-0 flex flex-col px-4 ${topPadClass}`}
    >
      <button
        type="button"
        onClick={goBack}
        className={`self-start inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11.5px] font-semibold mb-5 cursor-pointer ${
          isDark
            ? "bg-white/10 text-white"
            : "bg-white/85 text-[#0B1B48] shadow-xs"
        }`}
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        <span>Back</span>
      </button>

      <div
        className={`rounded-[28px] p-5 border shadow-[0_10px_28px_rgba(26,54,93,0.12)] ${
          isDark
            ? "bg-[#131F37] border-white/10 text-white"
            : "bg-white border-white/90 text-slate-900"
        }`}
      >
        <div className="w-12 h-12 rounded-2xl bg-[#EFF6FF] flex items-center justify-center mx-auto mb-3">
          <ShieldCheck className="w-6 h-6 text-[#1862F5]" />
        </div>
        <h2 className="text-[18px] font-extrabold text-center">
          Verify Mobile OTP
        </h2>
        <p className="text-[11.5px] text-slate-500 text-center mt-1">
          Demo verification for{" "}
          <strong className={isDark ? "text-white" : "text-[#0B1B48]"}>
            {formattedTarget}
          </strong>
        </p>

        <form onSubmit={handleVerify} className="mt-4 space-y-3.5">
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-[11.5px] font-semibold text-slate-500">
                6-Digit Demo OTP
              </label>
              <button
                type="button"
                onClick={() => {
                  setOtp("123456");
                  setError("");
                }}
                className="text-[11px] font-bold text-[#1862F5] hover:underline cursor-pointer"
              >
                Fill 123456
              </button>
            </div>
            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
              className={`w-full h-[48px] text-center tracking-[0.45em] font-mono text-[20px] font-extrabold rounded-[14px] border outline-none ${
                isDark
                  ? "bg-white/5 border-white/15 text-white"
                  : "bg-slate-50 border-[#CBD5E1] text-[#0B1B48]"
              }`}
            />
          </div>

          {error && (
            <div className="text-[11.5px] text-red-500 font-medium text-center">
              {error}
            </div>
          )}

          <div
            className={`rounded-xl px-3 py-2 border text-[11px] flex items-start gap-2 ${
              isDark
                ? "bg-blue-500/10 border-blue-400/20 text-blue-200"
                : "bg-[#EFF6FF] border-[#BFDBFE]/80 text-[#1E3A8A]"
            }`}
          >
            <HelpCircle className="w-3.5 h-3.5 text-[#1862F5] shrink-0 mt-0.5" />
            <span>
              Sandbox Mode: Use <strong className="font-mono">123456</strong> to complete{" "}
              {pendingAuth?.mode === "signup" ? "account registration" : "sign-in"} without real SMS.
            </span>
          </div>

          <button
            type="submit"
            style={{
              background:
                pendingAuth?.mode === "signup"
                  ? "linear-gradient(90deg, #FF6B00 0%, #FF3D00 100%)"
                  : "linear-gradient(90deg, #1862F5 0%, #0848CA 100%)",
            }}
            className="w-full h-[46px] rounded-[14px] text-white font-bold text-[14px] flex items-center justify-center gap-2 shadow-md cursor-pointer"
          >
            <span>Verify &amp; Continue</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
