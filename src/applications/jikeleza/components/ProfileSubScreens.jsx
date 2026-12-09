import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  Banknote,
  Briefcase,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  CreditCard,
  Dumbbell,
  FileText,
  HelpCircle,
  Home,
  Lock,
  MapPin,
  MessageCircle,
  Phone,
  Plus,
  Share2,
  ShieldCheck,
  Trash2,
  User,
  Wallet,
  X,
} from "lucide-react";
import { SA_LANDMARKS } from "../data/jikelezaDemoData";
import {
  createSessionToken,
  fetchGooglePlaceDetails,
  fetchGooglePlaceSuggestions,
} from "../services/googleMapsService";

const FAQS = [
  {
    category: "Rides & Trips",
    questions: [
      {
        q: "What should I do if my driver did not arrive?",
        a: "If your driver is delayed or fails to arrive, you can cancel without a fee once the grace threshold passes or contact Support.",
      },
      {
        q: "How does OTP verification work for safety?",
        a: "OTP ensures your ride begins only when you are in the vehicle with your assigned driver. Always confirm vehicle registration first.",
      },
      {
        q: "How do shared rides (carpooling) work on Jikeleza?",
        a: "Shared rides allow passengers traveling in the same general corridor to share a vehicle while keeping individual payments independent.",
      },
    ],
  },
  {
    category: "Fares & Payments",
    questions: [
      {
        q: "Why was my fare higher than estimated?",
        a: "Fares reflect route distance, duration, or offered price boosts. Disputed charges can be reviewed directly in Support.",
      },
      {
        q: "How are refunds handled?",
        a: "Approved refunds are credited directly to your Jikeleza in-app wallet instantly for future trips or withdrawals.",
      },
    ],
  },
  {
    category: "Safety & Emergency",
    questions: [
      {
        q: "What is the Jikeleza Safety Emergency protocol?",
        a: "Call emergency services (10111) immediately or tap SOS in the Safety Center to alert trusted contacts with live trip telemetry.",
      },
    ],
  },
];

const PRIVACY_SECTIONS = [
  {
    num: "1",
    title: "Information We Collect (POPIA)",
    content:
      "Jikeleza Mobility (Pty) Ltd collects only the personal details required to connect passengers and drivers safely, including name, mobile number, trip coordinates, and payment preferences.",
  },
  {
    num: "2",
    title: "Location & Live Trip Telemetry",
    content:
      "GPS coordinates are used during active searches and live trips to match nearby drivers, calculate authoritative routes, and power emergency SOS sharing.",
  },
  {
    num: "3",
    title: "Data Protection & Retention",
    content:
      "All records are processed in accordance with the Protection of Personal Information Act 4 of 2013 (POPIA). You may request profile updates or account deletion at any time.",
  },
];

const TERMS_SECTIONS = [
  {
    num: "1",
    title: "Definitions and Role of Jikeleza",
    content:
      "Jikeleza operates a digital mobility platform connecting passengers with independent licensed drivers across South Africa.",
  },
  {
    num: "2",
    title: "Ride Requests, Matching & Carpooling",
    content:
      "Passengers may request Solo or Shared carpooling rides. In shared rides, passengers traveling along overlapping corridors share the vehicle at R24 per passenger.",
  },
  {
    num: "3",
    title: "Fares, Cancellation & Refunds",
    content:
      "Requests may be cancelled free of charge before driver dispatch or within the 2-minute grace period. Refunds are processed within 14 days.",
  },
  {
    num: "4",
    title: "Governing Law",
    content:
      "Governed by the laws of the Republic of South Africa, including the Consumer Protection Act 68 of 2008.",
  },
];

function SubHeader({ title, onBack, rightSlot = null, dark = false }) {
  return (
    <div
      className={`px-4 py-3 flex items-center justify-between border-b shrink-0 ${
        dark ? "bg-slate-900 border-slate-800 text-white" : "bg-white border-[#E2E8F0] text-[#111827]"
      }`}
    >
      <button
        type="button"
        onClick={onBack}
        aria-label="Back"
        className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors ${
          dark ? "hover:bg-white/10" : "hover:bg-slate-100"
        }`}
      >
        <ArrowLeft className="w-[18px] h-[18px] text-[#2F50C1]" />
      </button>
      <h3 className="text-[15.5px] font-bold truncate">{title}</h3>
      <div className="w-9 flex justify-end">{rightSlot}</div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 1. Edit Profile                                                            */
/* -------------------------------------------------------------------------- */
export function EditProfileSubScreen({ store, onBack, dark }) {
  const isDriver = store.role === "driver";
  const activeProfile = isDriver ? store.driverProfile : store.userProfile;

  const [firstName, setFirstName] = useState(
    activeProfile?.firstName || (isDriver ? "GooglePlay" : "Sourav")
  );
  const [lastName, setLastName] = useState(
    activeProfile?.lastName || (isDriver ? "Driver" : "Dubey")
  );
  const [email, setEmail] = useState(
    activeProfile?.email ||
      (isDriver ? "play-driver@jikeleza.taxi" : "sourav@jikeleza.taxi")
  );
  const [mobile, setMobile] = useState(
    activeProfile?.mobile || (isDriver ? "+27820000002" : "+27 820000001")
  );

  const handleSave = (e) => {
    e.preventDefault();
    if (!firstName.trim()) {
      store.showNotice("First name is required");
      return;
    }
    const patch = {
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      email: email.trim(),
      mobile: mobile.trim(),
    };
    if (isDriver) {
      store.updateDriverProfile(patch);
    } else {
      store.updateUserProfile(patch);
    }
    onBack();
  };

  return (
    <div className={`flex-1 min-h-0 flex flex-col ${dark ? "bg-slate-950 text-white" : "bg-[#F8F9FB] text-[#111827]"}`}>
      <SubHeader title="Edit Profile" onBack={onBack} dark={dark} />
      <form onSubmit={handleSave} className="flex-1 min-h-0 overflow-y-auto p-4 space-y-4">
        <div className="flex flex-col items-center py-2">
          <div className="w-20 h-20 rounded-full border-[3px] border-[#2F50C1] bg-[#F0F4FF] flex items-center justify-center">
            <User className="w-9 h-9 text-[#2F50C1]" />
          </div>
          <span className="text-[11.5px] text-[#64748B] mt-2">
            {isDriver ? "Demo driver profile" : "Demo passenger profile"}
          </span>
        </div>

        <div className={`rounded-[16px] border p-4 space-y-3 ${dark ? "bg-slate-900 border-slate-800" : "bg-white border-[#E2E8F0]"}`}>
          <Field label="First Name" value={firstName} onChange={setFirstName} dark={dark} />
          <Field label="Last Name" value={lastName} onChange={setLastName} dark={dark} />
          <Field label="Email Address" value={email} onChange={setEmail} dark={dark} />
          <Field label="Phone Number" value={mobile} onChange={setMobile} dark={dark} />
        </div>

        <button
          type="submit"
          className="w-full py-3 rounded-[14px] bg-[#2F50C1] hover:bg-[#243F99] text-white font-bold text-[14px] shadow-md"
        >
          Save Changes
        </button>
      </form>
    </div>
  );
}

function Field({ label, value, onChange, dark }) {
  return (
    <div>
      <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#64748B] mb-1">
        {label}
      </label>
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`w-full px-3 py-2.5 rounded-xl border text-[13px] font-medium outline-none focus:border-[#2F50C1] ${
          dark
            ? "bg-slate-800 border-slate-700 text-white"
            : "bg-[#F8F9FB] border-[#E2E8F0] text-[#111827]"
        }`}
      />
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 2. Saved Addresses (matches AddressScreen.tsx + Google Places search)      */
/* -------------------------------------------------------------------------- */
export function SavedAddressesSubScreen({ store, onBack, dark }) {
  const [addOpen, setAddOpen] = useState(false);
  const [addrType, setAddrType] = useState("HOME");
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const tokenRef = useRef(createSessionToken());

  const saved = store.savedFavourites || [];
  const hasHome = saved.some((s) => s.type === "HOME");
  const hasOffice = saved.some((s) => s.type === "OFFICE");

  useEffect(() => {
    if (!addOpen || query.trim().length < 2) return undefined;
    let cancelled = false;
    const t = setTimeout(async () => {
      const res = await fetchGooglePlaceSuggestions(query.trim(), store.pickup, tokenRef.current);
      if (!cancelled) setResults(res);
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [addOpen, query, store.pickup]);

  const iconForType = (type) => {
    if (type === "HOME") return { Icon: Home, color: "text-[#2F50C1]", bg: "bg-[#F0F4FF]" };
    if (type === "OFFICE") return { Icon: Briefcase, color: "text-emerald-600", bg: "bg-emerald-50" };
    if (type === "GYM") return { Icon: Dumbbell, color: "text-amber-600", bg: "bg-amber-50" };
    return { Icon: MapPin, color: "text-[#2F50C1]", bg: "bg-[#F0F4FF]" };
  };

  return (
    <div className={`relative flex-1 min-h-0 flex flex-col ${dark ? "bg-slate-950 text-white" : "bg-[#F8F9FB] text-[#111827]"}`}>
      <SubHeader title="Saved Addresses" onBack={onBack} dark={dark} />

      <div className="flex-1 min-h-0 overflow-y-auto p-4 pb-24 space-y-4">
        {(!hasHome || !hasOffice) && (
          <div className="space-y-2">
            <div className="text-[12px] font-bold uppercase tracking-wider text-[#64748B]">
              Quick Add
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {!hasHome && (
                <button
                  type="button"
                  onClick={() => {
                    setAddrType("HOME");
                    setAddOpen(true);
                  }}
                  className={`p-3 rounded-[14px] border text-left flex items-center gap-2.5 ${
                    dark ? "bg-slate-900 border-slate-800" : "bg-white border-[#E2E8F0]"
                  }`}
                >
                  <span className="w-9 h-9 rounded-full bg-[#F0F4FF] text-[#2F50C1] flex items-center justify-center shrink-0">
                    <Home className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-[13px] font-bold">Home</div>
                    <div className="text-[10.5px] text-[#64748B] truncate">Add home address</div>
                  </div>
                </button>
              )}
              {!hasOffice && (
                <button
                  type="button"
                  onClick={() => {
                    setAddrType("OFFICE");
                    setAddOpen(true);
                  }}
                  className={`p-3 rounded-[14px] border text-left flex items-center gap-2.5 ${
                    dark ? "bg-slate-900 border-slate-800" : "bg-white border-[#E2E8F0]"
                  }`}
                >
                  <span className="w-9 h-9 rounded-full bg-[#F0F4FF] text-[#2F50C1] flex items-center justify-center shrink-0">
                    <Briefcase className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-[13px] font-bold">Office</div>
                    <div className="text-[10.5px] text-[#64748B] truncate">Add office address</div>
                  </div>
                </button>
              )}
            </div>
          </div>
        )}

        <div className="space-y-2">
          <div className="text-[12px] font-bold uppercase tracking-wider text-[#64748B]">
            Your Saved Addresses
          </div>

          {saved.length > 0 ? (
            <div className="space-y-2.5">
              {saved.map((loc, idx) => {
                const meta = iconForType(loc.type);
                const IconComp = meta.Icon;
                return (
                  <div
                    key={loc.id}
                    className={`rounded-[16px] border p-3.5 space-y-2 ${
                      dark ? "bg-slate-900 border-slate-800" : "bg-white border-[#E2E8F0]"
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <span className={`w-10 h-10 rounded-full ${meta.bg} ${meta.color} flex items-center justify-center shrink-0`}>
                        <IconComp className="w-5 h-5" />
                      </span>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-[14px] truncate">{loc.label}</span>
                          {idx === 0 && (
                            <span className="px-2 py-0.5 rounded-full bg-[#2F50C1]/10 text-[#2F50C1] text-[10px] font-bold">
                              Default
                            </span>
                          )}
                        </div>
                        <div className="text-[11.5px] text-[#64748B] mt-0.5 line-clamp-2">
                          {loc.address}
                        </div>
                      </div>
                      <button
                        type="button"
                        aria-label={`Remove ${loc.label}`}
                        onClick={() => store.removeFavouriteLocation(loc.id)}
                        className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className={`rounded-[16px] border p-6 text-center space-y-1.5 ${dark ? "bg-slate-900 border-slate-800" : "bg-white border-[#E2E8F0]"}`}>
              <MapPin className="w-9 h-9 text-[#94A3B8] mx-auto mb-1" />
              <div className="font-bold text-[14px]">No saved addresses</div>
              <div className="text-[11.5px] text-[#64748B]">
                Add your frequently visited places for quick booking
              </div>
            </div>
          )}
        </div>

        {/* Security Banner */}
        <div className={`rounded-[14px] border p-3.5 flex items-center gap-3 ${dark ? "bg-slate-900 border-slate-800" : "bg-[#F0F4FF] border-[#DBEAFE]"}`}>
          <ShieldCheck className="w-6 h-6 text-[#2F50C1] shrink-0" />
          <div>
            <div className="text-[12.5px] font-bold">Your addresses are safe with us</div>
            <div className="text-[11px] text-[#64748B]">
              Stored locally in your preview session only.
            </div>
          </div>
        </div>
      </div>

      <div className={`absolute bottom-0 inset-x-0 p-4 border-t ${dark ? "bg-slate-900 border-slate-800" : "bg-white border-[#E2E8F0]"}`}>
        <button
          type="button"
          onClick={() => setAddOpen(true)}
          className="w-full py-3 rounded-[14px] bg-[#2F50C1] text-white font-bold text-[13.5px] flex items-center justify-center gap-1.5"
        >
          <Plus className="w-4 h-4" />
          <span>Add New Address</span>
        </button>
      </div>

      {addOpen && (
        <div onClick={() => setAddOpen(false)} className="absolute inset-0 z-50 bg-black/45 flex items-end">
          <div onClick={(e) => e.stopPropagation()} className="w-full bg-white text-[#111827] rounded-t-[24px] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-[14.5px]">Save Address</h4>
              <button type="button" onClick={() => setAddOpen(false)}>
                <X className="w-4 h-4 text-slate-400" />
              </button>
            </div>
            <div className="flex gap-1.5">
              {["HOME", "OFFICE", "GYM"].map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setAddrType(t)}
                  className={`flex-1 py-1.5 rounded-lg text-[11.5px] font-bold border ${
                    addrType === t ? "bg-[#2F50C1] text-white border-[#2F50C1]" : "bg-slate-50 border-slate-200"
                  }`}
                >
                  {t.charAt(0) + t.slice(1).toLowerCase()}
                </button>
              ))}
            </div>
            <input
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                if (e.target.value.trim().length < 2) setResults([]);
              }}
              placeholder="Search Google Places..."
              className="w-full px-3 py-2 rounded-xl bg-[#F8F9FB] border border-[#E2E8F0] text-[12.5px] outline-none focus:border-[#2F50C1]"
            />
            <div className="space-y-1.5 max-h-[180px] overflow-y-auto">
              {results.map((r) => (
                <button
                  key={r.place_id}
                  type="button"
                  onClick={async () => {
                    const det = await fetchGooglePlaceDetails(r.place_id, tokenRef.current);
                    if (det) {
                      store.saveFavouriteLocation(addrType, {
                        ...det,
                        label: addrType.charAt(0) + addrType.slice(1).toLowerCase(),
                        address: det.suburb || det.name,
                      });
                      store.showNotice(`${addrType} saved`);
                      setAddOpen(false);
                      setQuery("");
                    }
                  }}
                  className="w-full p-2.5 rounded-xl bg-slate-50 hover:bg-[#2F50C1]/8 border border-slate-200 text-left flex justify-between items-center gap-2"
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-[12px] truncate">{r.structured_formatting?.main_text}</div>
                    <div className="text-[10.5px] text-[#64748B] truncate">{r.structured_formatting?.secondary_text}</div>
                  </div>
                  <span className="text-[10.5px] font-bold text-[#2F50C1]">Save</span>
                </button>
              ))}
              {results.length === 0 &&
                SA_LANDMARKS.map((lm) => (
                  <button
                    key={lm.id}
                    type="button"
                    onClick={() => {
                      store.saveFavouriteLocation(addrType, {
                        ...lm,
                        label: addrType.charAt(0) + addrType.slice(1).toLowerCase(),
                        address: `${lm.name}, ${lm.suburb}`,
                      });
                      store.showNotice(`${addrType} saved`);
                      setAddOpen(false);
                      setQuery("");
                    }}
                    className="w-full p-2.5 rounded-xl bg-slate-50 hover:bg-[#2F50C1]/8 border border-slate-200 text-left flex justify-between items-center"
                  >
                    <div>
                      <div className="font-semibold text-[12px]">{lm.name}</div>
                      <div className="text-[10.5px] text-[#64748B]">{lm.suburb}</div>
                    </div>
                    <span className="text-[10.5px] font-bold text-[#2F50C1]">Save</span>
                  </button>
                ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 3. Invite Friends (matches InviteFriendsScreen.tsx)                        */
/* -------------------------------------------------------------------------- */
export function InviteFriendsSubScreen({ store, onBack, onOpenStatement, dark }) {
  const referralCode = "JIKELEZA-SA25";
  const referralRewards = [
    { id: "r-1", name: "Thabo Mokoena", date: "Dec 06 · Completed Ride", amount: "+R25.00" },
    { id: "r-2", name: "Naledi Sithole", date: "Dec 03 · Completed Ride", amount: "+R25.00" },
    { id: "r-3", name: "Kabelo Dlamini", date: "Nov 29 · Completed Ride", amount: "+R25.00" },
  ];

  return (
    <div className={`flex-1 min-h-0 flex flex-col ${dark ? "bg-slate-950 text-white" : "bg-[#F8F9FB] text-[#111827]"}`}>
      <SubHeader title="Refer & Earn" onBack={onBack} dark={dark} />

      <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-4">
        <div className="rounded-[18px] overflow-hidden border border-[#E2E8F0] bg-[#FAFAFA]">
          <img
            src="/images/apps/jikeleza/invite-banner.webp"
            alt="Rides are nothing without friends"
            className="w-full h-[142px] object-contain"
          />
        </div>

        <div className="text-center space-y-1">
          <h4 className="text-[17px] font-extrabold">Invite Friends &amp; Earn Rewards</h4>
          <p className="text-[12px] text-[#64748B]">
            Share your code with riders in South Africa and earn R25 when they complete their first trip.
          </p>
        </div>

        {/* Referral Code Card */}
        <div className={`rounded-[16px] border p-3.5 space-y-2 ${dark ? "bg-slate-900 border-slate-800" : "bg-white border-[#E2E8F0]"}`}>
          <div className="text-[10.5px] font-bold uppercase tracking-wider text-[#64748B]">
            Your Referral Code
          </div>
          <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-[#2F50C1]/8 border border-dashed border-[#2F50C1]/40">
            <span className="font-mono font-extrabold text-[15px] text-[#2F50C1]">
              {referralCode}
            </span>
            <button
              type="button"
              onClick={() => store.showNotice(`Copied ${referralCode}`)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#2F50C1] text-white text-[11px] font-bold"
            >
              <Copy className="w-3 h-3" /> Copy
            </button>
          </div>
        </div>

        {/* 3 Stats Cards */}
        <div className="grid grid-cols-3 gap-2">
          {[
            { label: "Invited", value: "12" },
            { label: "Active", value: "8" },
            { label: "Earned", value: "R200" },
          ].map((st) => (
            <div
              key={st.label}
              className={`rounded-[14px] border p-2.5 text-center ${
                dark ? "bg-slate-900 border-slate-800" : "bg-white border-[#E2E8F0]"
              }`}
            >
              <div className="text-[10px] text-[#64748B] font-semibold uppercase">{st.label}</div>
              <div className="text-[16px] font-extrabold text-[#2F50C1] mt-0.5">{st.value}</div>
            </div>
          ))}
        </div>

        {/* Share CTA */}
        <button
          type="button"
          onClick={() => store.showNotice("Invite link shared (Demo)")}
          className="w-full py-3 rounded-[14px] bg-[#2F50C1] text-white font-bold text-[13.5px] flex items-center justify-center gap-2"
        >
          <Share2 className="w-4 h-4" />
          <span>Share Invite Link</span>
        </button>

        {/* Marketer Statement Link */}
        <button
          type="button"
          onClick={onOpenStatement}
          className={`w-full p-3.5 rounded-[14px] border flex items-center justify-between ${
            dark ? "bg-slate-900 border-slate-800" : "bg-white border-[#E2E8F0]"
          }`}
        >
          <div className="flex items-center gap-2.5">
            <FileText className="w-5 h-5 text-[#2F50C1]" />
            <div className="text-left">
              <div className="text-[13px] font-bold">Marketer Income Statement</div>
              <div className="text-[11px] text-[#64748B]">View verified earnings summary</div>
            </div>
          </div>
          <span className="text-[11px] font-bold text-[#2F50C1]">View</span>
        </button>

        {/* Recent Referral Earnings */}
        <div className="space-y-2">
          <div className="text-[11.5px] font-bold uppercase tracking-wider text-[#64748B]">
            Recent Referral Rewards
          </div>
          <div className={`rounded-[14px] border divide-y ${dark ? "bg-slate-900 border-slate-800 divide-slate-800" : "bg-white border-[#E2E8F0] divide-[#E2E8F0]"}`}>
            {referralRewards.map((rw) => (
              <div key={rw.id} className="p-3 flex items-center justify-between">
                <div>
                  <div className="text-[12.5px] font-bold">{rw.name}</div>
                  <div className="text-[10.5px] text-[#64748B]">{rw.date}</div>
                </div>
                <span className="text-[12.5px] font-extrabold text-emerald-600">{rw.amount}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 4. Marketer Income Statement Modal                                         */
/* -------------------------------------------------------------------------- */
export function MarketerStatementModal({ isVisible, userProfile, onClose, onShare }) {
  if (!isVisible) return null;
  return (
    <div onClick={onClose} className="absolute inset-0 z-50 bg-black/50 flex items-end">
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full bg-white text-[#111827] rounded-t-[24px] p-4 space-y-3.5 max-h-[85%] overflow-y-auto"
      >
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h4 className="font-bold text-[15px]">Marketer Income Statement</h4>
            <div className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600 mt-0.5">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Official Verified · Jikeleza SA</span>
            </div>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 rounded-full hover:bg-slate-100">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="rounded-2xl bg-[#F8F9FB] border border-[#E2E8F0] p-3.5 space-y-2 text-[12px]">
          <div className="flex justify-between">
            <span className="text-[#64748B]">Account Holder</span>
            <span className="font-bold">
              {userProfile?.firstName} {userProfile?.lastName}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#64748B]">Marketer Code</span>
            <span className="font-mono font-bold text-[#2F50C1]">JIKELEZA-SA25</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#64748B]">Qualified Referrals</span>
            <span className="font-bold">8 Riders</span>
          </div>
          <div className="flex justify-between pt-2 border-t border-slate-200">
            <span className="font-bold">Total Verified Earnings</span>
            <span className="text-[15px] font-extrabold text-[#2F50C1]">R200.00</span>
          </div>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={onShare}
            className="flex-1 py-2.5 rounded-xl bg-[#2F50C1] text-white font-bold text-[12.5px] flex items-center justify-center gap-1.5"
          >
            <Share2 className="w-3.5 h-3.5" /> Share Verify Link
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl bg-slate-100 text-[#111827] font-semibold text-[12.5px]"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 5. Payment Methods (matches PaymentMethodsScreen.tsx)                      */
/* -------------------------------------------------------------------------- */
export function PaymentMethodsSubScreen({ store, onBack, dark }) {
  const [addOpen, setAddOpen] = useState(false);
  const [brand, setBrand] = useState("Visa");
  const [lastFour, setLastFour] = useState("5123");
  const [bank, setBank] = useState("Capitec Bank");

  return (
    <div className={`relative flex-1 min-h-0 flex flex-col ${dark ? "bg-slate-950 text-white" : "bg-[#F8F9FB] text-[#111827]"}`}>
      <SubHeader
        title="Payment Methods"
        onBack={onBack}
        dark={dark}
        rightSlot={
          <button
            type="button"
            onClick={() => setAddOpen(true)}
            aria-label="Add card"
            className="w-8 h-8 rounded-full flex items-center justify-center text-[#2F50C1] hover:bg-[#2F50C1]/10"
          >
            <Plus className="w-5 h-5" />
          </button>
        }
      />

      <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-3">
        <div className={`rounded-[14px] border p-3 flex items-center gap-2.5 ${dark ? "bg-slate-900 border-slate-800" : "bg-[#F0F4FF] border-[#DBEAFE]"}`}>
          <Lock className="w-4 h-4 text-[#2F50C1] shrink-0" />
          <span className="text-[11.5px] text-[#64748B]">
            Demo cards tokenized for preview only — no real charges.
          </span>
        </div>

        {(store.savedCards || []).map((card) => (
          <div
            key={card.id}
            className={`rounded-[16px] border p-4 space-y-3 ${
              card.isDefault
                ? "border-[#2F50C1] bg-[#2F50C1]/[0.03]"
                : dark
                  ? "bg-slate-900 border-slate-800"
                  : "bg-white border-[#E2E8F0]"
            }`}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CreditCard className="w-5 h-5 text-[#2F50C1]" />
                <span className="font-extrabold text-[13.5px] uppercase">{card.cardBrand}</span>
              </div>
              {card.isDefault ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10.5px] font-bold">
                  <CheckCircle2 className="w-3 h-3" /> Default Card
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => store.setDefaultCard(card.id)}
                  className="text-[11.5px] font-bold text-[#2F50C1]"
                >
                  Set as Default
                </button>
              )}
            </div>

            <div className="font-mono text-[15px] font-bold tracking-wider">
              •••• •••• •••• {card.lastFour}
            </div>

            <div className="flex items-center justify-between text-[11px] text-[#64748B]">
              <div>
                <div>EXPIRES</div>
                <div className={`font-bold ${dark ? "text-white" : "text-[#111827]"}`}>
                  {String(card.expiryMonth).padStart(2, "0")}/{String(card.expiryYear).slice(-2)}
                </div>
              </div>
              <div>
                <div>BANK</div>
                <div className={`font-bold ${dark ? "text-white" : "text-[#111827]"}`}>
                  {card.bankName}
                </div>
              </div>
              <button
                type="button"
                aria-label={`Remove card ${card.lastFour}`}
                onClick={() => store.removeSavedCard(card.id)}
                className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}

        <button
          type="button"
          onClick={() => setAddOpen(true)}
          className="w-full py-3 rounded-[14px] border border-dashed border-[#2F50C1] text-[#2F50C1] font-bold text-[13px] flex items-center justify-center gap-1.5"
        >
          <Plus className="w-4 h-4" />
          <span>Add New Card (Demo)</span>
        </button>
      </div>

      {addOpen && (
        <div onClick={() => setAddOpen(false)} className="absolute inset-0 z-50 bg-black/45 flex items-end">
          <div onClick={(e) => e.stopPropagation()} className="w-full bg-white text-[#111827] rounded-t-[24px] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-[14.5px]">Add Demo Card</h4>
              <button type="button" onClick={() => setAddOpen(false)}>
                <X className="w-4 h-4 text-slate-400" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {["Visa", "Mastercard"].map((b) => (
                <button
                  key={b}
                  type="button"
                  onClick={() => setBrand(b)}
                  className={`py-2 rounded-xl font-bold text-[12px] border ${
                    brand === b ? "bg-[#2F50C1] text-white border-[#2F50C1]" : "bg-slate-50 border-slate-200"
                  }`}
                >
                  {b}
                </button>
              ))}
            </div>
            <Field label="Last 4 Digits" value={lastFour} onChange={(v) => setLastFour(v.replace(/\D/g, "").slice(0, 4))} dark={false} />
            <Field label="Issuing Bank" value={bank} onChange={setBank} dark={false} />
            <button
              type="button"
              onClick={() => {
                store.addSavedCard({
                  cardBrand: brand,
                  lastFour: lastFour.padEnd(4, "0"),
                  expiryMonth: 11,
                  expiryYear: 2029,
                  bankName: bank || "Demo Bank",
                });
                setAddOpen(false);
              }}
              className="w-full py-3 rounded-xl bg-[#2F50C1] text-white font-bold text-[13.5px]"
            >
              Save Card
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 6. Payment History (matches PaymentScreen.tsx)                             */
/* -------------------------------------------------------------------------- */
export function PaymentHistorySubScreen({ store, onBack, dark }) {
  const [filter, setFilter] = useState("all"); // 'all' | 'card' | 'wallet' | 'cash'

  const filtered = (store.rideHistory || []).filter((trip) => {
    if (filter === "all") return true;
    const pm = (trip.paymentMethod || "").toLowerCase();
    return pm.includes(filter);
  });

  return (
    <div className={`flex-1 min-h-0 flex flex-col ${dark ? "bg-slate-950 text-white" : "bg-[#F8F9FB] text-[#111827]"}`}>
      <SubHeader title="Payment History" onBack={onBack} dark={dark} />

      <div className="px-4 pt-3 pb-2 flex gap-2 shrink-0">
        {[
          { id: "all", label: "All" },
          { id: "wallet", label: "Wallet" },
          { id: "card", label: "Card" },
          { id: "cash", label: "Cash" },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={`px-3.5 py-1.5 rounded-full text-[12px] font-bold transition-colors ${
              filter === tab.id
                ? "bg-[#2F50C1] text-white"
                : dark
                  ? "bg-slate-900 text-slate-300 border border-slate-800"
                  : "bg-white text-[#64748B] border border-[#E2E8F0]"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-2.5">
        {filtered.map((trip) => (
          <button
            key={trip.id}
            type="button"
            onClick={() => store.navigate("ride-detail", { selectedTripId: trip.id })}
            className={`w-full rounded-[16px] border p-3.5 text-left space-y-2 ${
              dark ? "bg-slate-900 border-slate-800" : "bg-white border-[#E2E8F0]"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] text-[#64748B]">{trip.date}</span>
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-bold">
                  {(trip.paymentMethod || "").toLowerCase().includes("wallet") ? (
                    <Wallet className="w-3 h-3" />
                  ) : (trip.paymentMethod || "").toLowerCase().includes("card") ? (
                    <CreditCard className="w-3 h-3" />
                  ) : (
                    <Banknote className="w-3 h-3" />
                  )}
                  {trip.paymentMethod}
                </span>
                <span className="text-[14px] font-extrabold">R{trip.fare}</span>
              </div>
            </div>
            <div className="text-[12.5px] font-bold truncate">
              {trip.pickup} → {trip.dropoff}
            </div>
          </button>
        ))}
        {filtered.length === 0 && (
          <div className="text-center py-10 text-[12.5px] text-[#64748B]">
            No {filter} transactions yet.
          </div>
        )}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 7. Help Centre (matches HelpCentreScreen.tsx)                              */
/* -------------------------------------------------------------------------- */
export function HelpCentreSubScreen({ store, onBack, dark }) {
  const [query, setQuery] = useState("");
  const [openKey, setOpenKey] = useState(null);

  const filtered = FAQS.map((cat) => ({
    ...cat,
    questions: cat.questions.filter(
      (item) =>
        item.q.toLowerCase().includes(query.toLowerCase()) ||
        item.a.toLowerCase().includes(query.toLowerCase())
    ),
  })).filter((cat) => cat.questions.length > 0);

  return (
    <div className={`flex-1 min-h-0 flex flex-col ${dark ? "bg-slate-950 text-white" : "bg-[#F8F9FB] text-[#111827]"}`}>
      <SubHeader title="Help & Support" onBack={onBack} dark={dark} />

      <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-4">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search help topics, fares, safety..."
          className={`w-full px-3.5 py-2.5 rounded-[14px] border text-[12.5px] outline-none focus:border-[#2F50C1] ${
            dark ? "bg-slate-900 border-slate-800 text-white" : "bg-white border-[#E2E8F0]"
          }`}
        />

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => store.navigate("support")}
            className={`p-3 rounded-[14px] border text-left space-y-1 ${
              dark ? "bg-slate-900 border-slate-800" : "bg-white border-[#E2E8F0]"
            }`}
          >
            <MessageCircle className="w-5 h-5 text-[#2F50C1]" />
            <div className="text-[13px] font-bold">Live Chat</div>
            <div className="text-[10.5px] text-[#64748B]">24/7 Demo Support</div>
          </button>
          <button
            type="button"
            onClick={() => store.showNotice("Support helpline: 084 887 0539")}
            className={`p-3 rounded-[14px] border text-left space-y-1 ${
              dark ? "bg-slate-900 border-slate-800" : "bg-white border-[#E2E8F0]"
            }`}
          >
            <Phone className="w-5 h-5 text-emerald-600" />
            <div className="text-[13px] font-bold">Call Helpline</div>
            <div className="text-[10.5px] text-[#64748B]">084 887 0539</div>
          </button>
        </div>

        {filtered.map((cat) => (
          <div key={cat.category} className="space-y-2">
            <div className="text-[11.5px] font-bold uppercase tracking-wider text-[#64748B]">
              {cat.category}
            </div>
            <div className={`rounded-[14px] border divide-y ${dark ? "bg-slate-900 border-slate-800 divide-slate-800" : "bg-white border-[#E2E8F0] divide-[#E2E8F0]"}`}>
              {cat.questions.map((item) => {
                const k = `${cat.category}-${item.q}`;
                const isOpen = openKey === k;
                return (
                  <div key={k} className="p-3.5">
                    <button
                      type="button"
                      onClick={() => setOpenKey(isOpen ? null : k)}
                      className="w-full flex items-center justify-between gap-2 text-left font-semibold text-[12.5px]"
                    >
                      <span>{item.q}</span>
                      {isOpen ? (
                        <ChevronUp className="w-4 h-4 text-[#2F50C1] shrink-0" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-[#64748B] shrink-0" />
                      )}
                    </button>
                    {isOpen && (
                      <p className="mt-2 text-[11.5px] text-[#64748B] leading-relaxed">
                        {item.a}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 8. Legal Screens (Privacy Policy & Terms)                                  */
/* -------------------------------------------------------------------------- */
export function LegalDocSubScreen({ kind = "privacy", onBack, dark }) {
  const isPrivacy = kind === "privacy";
  const sections = isPrivacy ? PRIVACY_SECTIONS : TERMS_SECTIONS;

  return (
    <div className={`flex-1 min-h-0 flex flex-col ${dark ? "bg-slate-950 text-white" : "bg-[#F8F9FB] text-[#111827]"}`}>
      <SubHeader
        title={isPrivacy ? "Privacy Policy" : "Terms & Conditions"}
        onBack={onBack}
        dark={dark}
      />
      <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-3.5">
        <div className="flex flex-col items-center text-center py-2">
          <span className="w-14 h-14 rounded-full bg-[#2F50C1]/10 text-[#2F50C1] flex items-center justify-center mb-2">
            {isPrivacy ? <ShieldCheck className="w-7 h-7" /> : <HelpCircle className="w-7 h-7" />}
          </span>
          <h4 className="text-[16px] font-extrabold">
            {isPrivacy ? "Your Privacy Matters" : "Jikeleza Platform Terms"}
          </h4>
          <p className="text-[11.5px] text-[#64748B] mt-0.5">
            {isPrivacy
              ? "Protection of Personal Information Act 4 of 2013 (POPIA)"
              : "Effective 1 October 2026 · Jikeleza Mobility (Pty) Ltd"}
          </p>
        </div>

        <div className={`rounded-[16px] border p-4 space-y-3.5 ${dark ? "bg-slate-900 border-slate-800" : "bg-white border-[#E2E8F0]"}`}>
          {sections.map((sec) => (
            <div key={sec.num} className="space-y-1">
              <div className="text-[13px] font-bold">
                {sec.num}. {sec.title}
              </div>
              <p className="text-[12px] text-[#64748B] leading-relaxed">{sec.content}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
