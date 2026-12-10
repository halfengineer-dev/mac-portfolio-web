import { useState } from "react";
import {
  Award,
  Bell,
  Bookmark,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Cog,
  Flame,
  Globe,
  Headset,
  Info,
  Link2,
  Medal,
  Moon,
  RefreshCw,
  Search,
  Send,
  Share2,
  Shield,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  UserCheck,
  Users,
  XCircle,
} from "lucide-react";
import EkPehalScreenShell from "./EkPehalScreenShell";
import { EkPehalFeedPostCard } from "./EkPehalFeed";
import {
  ABOUT_PILLARS,
  PLATFORM_VALUES,
  SUPPORT_CATEGORIES,
} from "../data/ekPehalSidebarData";
import { useSwairajPreviewStore } from "../store/swairajPreviewStore";

// ─────────────────────────────────────────────────────────────────────────────
// 6. Saved Posts
// ─────────────────────────────────────────────────────────────────────────────
export function SavedPostsView() {
  const store = useSwairajPreviewStore();
  const isDark = store.scheme === "dark";
  const savedPosts = store.posts.filter((p) =>
    store.savedPostIds.includes(p.id)
  );

  return (
    <EkPehalScreenShell
      title="Saved Posts"
      subtitle={`${savedPosts.length} bookmarked civic updates`}
    >
      {savedPosts.length === 0 ? (
        <div className="py-12 flex flex-col items-center text-center space-y-2">
          <div className="w-14 h-14 rounded-full bg-[#E5EEFD] flex items-center justify-center">
            <Bookmark className="w-6 h-6 text-[#1254D3]" />
          </div>
          <div
            className={`text-[14px] font-bold ${
              isDark ? "text-white" : "text-[#0B1B48]"
            }`}
          >
            No saved posts yet
          </div>
          <p className="text-[11.5px] text-slate-500 max-w-[230px]">
            Tap the bookmark icon on any post in the feed to save it for later reference.
          </p>
        </div>
      ) : (
        <div className="space-y-3 pt-1">
          {savedPosts.map((post) => (
            <EkPehalFeedPostCard key={post.id} post={post} />
          ))}
        </div>
      )}
    </EkPehalScreenShell>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 7. Platform Values & Ethics (PlatformValuesScreen.tsx)
// ─────────────────────────────────────────────────────────────────────────────
export function PlatformValuesView() {
  const store = useSwairajPreviewStore();
  const isDark = store.scheme === "dark";
  const [pledged, setPledged] = useState(false);

  const iconMap = {
    users: Users,
    shield: ShieldCheck,
    trending: TrendingUp,
  };

  return (
    <EkPehalScreenShell
      title="Values & Ethics"
      subtitle="Principles guiding Ek Pehal"
    >
      <div className="space-y-3 pt-1">
        {/* Brand Identity Card */}
        <div
          className={`rounded-[22px] p-4 border text-center flex flex-col items-center shadow-xs ${
            isDark
              ? "bg-[#131F37]/95 border-white/10 text-white"
              : "bg-white/95 border-[#DAE4F4] text-[#0B1B48]"
          }`}
        >
          <img
            src="/images/apps/swairaj/feed-logo.webp"
            alt="Ek Pehal"
            className="w-12 h-11 object-contain mb-1.5"
          />
          <div className="text-[18px] font-black tracking-[0.22em]">
            EK PEHAL
          </div>
          <div className="flex items-center gap-1.5 my-2">
            <span className="w-5 h-1 rounded-full bg-[#FF9933]" />
            <span className="w-5 h-1 rounded-full bg-white border border-slate-300" />
            <span className="w-5 h-1 rounded-full bg-[#138808]" />
          </div>
          <div className="text-[9.5px] font-bold tracking-[0.18em] text-slate-500">
            THE VOICE OF THE NATION
          </div>
        </div>

        {/* Core Values Cards */}
        {PLATFORM_VALUES.map((val) => {
          const VIcon = iconMap[val.icon] || ShieldCheck;
          return (
            <div
              key={val.id}
              className={`rounded-[20px] p-3.5 border shadow-xs space-y-2 ${
                isDark
                  ? "bg-[#131F37]/95 border-white/10 text-white"
                  : "bg-white/95 border-[#DAE4F4] text-[#0B1B48]"
              }`}
            >
              <div className="flex items-center gap-2.5">
                <div
                  style={{
                    backgroundColor: isDark ? "rgba(59,130,246,0.2)" : val.iconBg,
                  }}
                  className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                >
                  <VIcon className="w-5 h-5" style={{ color: val.iconColor }} />
                </div>
                <div className="min-w-0">
                  <div className="text-[14.5px] font-extrabold leading-tight">
                    {val.title}
                  </div>
                  <div
                    style={{ color: val.subtitleColor }}
                    className="text-[11px] font-semibold"
                  >
                    {val.subtitle}
                  </div>
                </div>
              </div>
              <p
                className={`text-[12px] leading-relaxed ${
                  isDark ? "text-slate-300" : "text-slate-600"
                }`}
              >
                {val.description}
              </p>
            </div>
          );
        })}

        {/* Community Pledge Card */}
        <div
          className={`rounded-[20px] p-4 border shadow-xs space-y-2.5 ${
            isDark
              ? "bg-[#131F37]/95 border-white/10 text-white"
              : "bg-white/95 border-[#DAE4F4] text-[#0B1B48]"
          }`}
        >
          <div className="flex items-center gap-2">
            <Medal className="w-5 h-5 text-[#FF9933]" />
            <span className="text-[14.5px] font-extrabold">Community Pledge</span>
          </div>
          <p
            className={`text-[12px] italic leading-relaxed ${
              isDark ? "text-slate-300" : "text-slate-600"
            }`}
          >
            &ldquo;I solemnly pledge to use Ek Pehal responsibly, to uphold the
            dignity of my fellow citizens, to value truth above all, and to
            contribute constructively towards the unity and progress of our
            great nation.&rdquo;
          </p>
          <button
            type="button"
            onClick={() => {
              setPledged(true);
              store.showNotice("Community Pledge reaffirmed!");
            }}
            className={`w-full py-2.5 rounded-xl text-white font-bold text-[12.5px] flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
              pledged ? "bg-[#138808]" : "bg-[#0A2558]"
            }`}
          >
            {pledged ? (
              <CheckCircle2 className="w-4 h-4" />
            ) : (
              <Sparkles className="w-4 h-4" />
            )}
            <span>
              {pledged ? "Commitment Reaffirmed" : "Reaffirm Commitment"}
            </span>
          </button>
        </div>

        <div
          className={`text-center pt-1 pb-2 text-[11px] font-extrabold tracking-[0.2em] ${
            isDark ? "text-sky-300" : "text-[#0B2D6B]"
          }`}
        >
          JAI HIND
        </div>
      </div>
    </EkPehalScreenShell>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 8. Help & Support (HelpSupportScreen.tsx)
// ─────────────────────────────────────────────────────────────────────────────
export function HelpSupportView() {
  const store = useSwairajPreviewStore();
  const isDark = store.scheme === "dark";
  const [query, setQuery] = useState("");
  const [showAllTopics, setShowAllTopics] = useState(false);
  const [ticketOpen, setTicketOpen] = useState(false);
  const [ticketTopic, setTicketTopic] = useState("Account & Verification");
  const [ticketNote, setTicketNote] = useState("");
  const [submittedTickets, setSubmittedTickets] = useState([]);

  const filteredTopics = SUPPORT_CATEGORIES.filter((c) => {
    if (!query.trim()) return true;
    const q = query.trim().toLowerCase();
    return `${c.title} ${c.description}`.toLowerCase().includes(q);
  });
  const visibleTopics =
    showAllTopics || query.trim() ? filteredTopics : filteredTopics.slice(0, 4);

  const handleTicketSubmit = (e) => {
    e.preventDefault();
    if (!ticketNote.trim()) {
      store.showNotice("Please enter your question or issue");
      return;
    }
    setSubmittedTickets((prev) => [
      {
        id: `TKT-${1040 + prev.length}`,
        topic: ticketTopic,
        note: ticketNote.trim(),
        status: "Demo Logged",
      },
      ...prev,
    ]);
    setTicketNote("");
    setTicketOpen(false);
    store.showNotice("Support ticket logged in local preview");
  };

  return (
    <EkPehalScreenShell
      title="Help & Support"
      headerRight={
        <button
          type="button"
          onClick={() => setTicketOpen((v) => !v)}
          aria-label="Raise support ticket"
          className={`w-9 h-9 rounded-full border flex items-center justify-center cursor-pointer ${
            isDark
              ? "bg-white/10 border-white/15 text-white"
              : "bg-white/92 border-slate-300/70 text-[#0B1B48]"
          }`}
        >
          <Headset className="w-4 h-4" />
        </button>
      }
    >
      <div className="space-y-3 pt-1">
        {/* Hero Card ("We're here to help!") with girl.webp */}
        <div
          style={{
            background: isDark
              ? "linear-gradient(135deg, #16264B 0%, #14203E 60%, #111B33 100%)"
              : "linear-gradient(135deg, #DCE9FE 0%, #EDF4FE 60%, #F9FBFF 100%)",
          }}
          className={`relative rounded-[20px] p-3.5 border flex items-center justify-between overflow-hidden shadow-xs min-h-[112px] ${
            isDark ? "border-blue-400/20" : "border-white/90"
          }`}
        >
          <div className="flex-1 pr-2">
            <div
              className={`text-[16px] font-extrabold leading-tight ${
                isDark ? "text-white" : "text-[#0B1B48]"
              }`}
            >
              We&apos;re here to help!
            </div>
            <p
              className={`text-[11px] mt-1 leading-snug ${
                isDark ? "text-slate-300" : "text-slate-500"
              }`}
            >
              Find answers, resolve issues, or get in touch with our support team.
            </p>
          </div>
          <img
            src="/images/apps/swairaj/girl.webp"
            alt=""
            className="w-24 h-24 object-contain shrink-0 -mb-3"
          />
        </div>

        {/* Search Input */}
        <div
          className={`flex items-center gap-2 px-3 py-2 rounded-full border ${
            isDark
              ? "bg-[#141F3A]/95 border-white/15 text-white"
              : "bg-white/95 border-slate-200 text-[#0B1B48]"
          }`}
        >
          <Search className="w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search for help..."
            className="flex-1 bg-transparent text-[12.5px] outline-none"
          />
        </div>

        {/* Popular Help Topics */}
        <div className="flex items-center justify-between">
          <span
            className={`text-[13.5px] font-extrabold ${
              isDark ? "text-white" : "text-[#0B1B48]"
            }`}
          >
            Popular Help Topics
          </span>
          <button
            type="button"
            onClick={() => setShowAllTopics((v) => !v)}
            className={`text-[11.5px] font-bold cursor-pointer ${
              isDark ? "text-sky-400" : "text-[#143B86]"
            }`}
          >
            {showAllTopics ? "Show Less" : "View All"}
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          {visibleTopics.map((topic) => (
            <button
              key={topic.id}
              type="button"
              onClick={() => {
                setTicketTopic(topic.title);
                setTicketOpen(true);
              }}
              className={`rounded-[18px] p-3 border text-left flex flex-col justify-between cursor-pointer ${
                isDark
                  ? "bg-[#141F3A]/95 border-white/10 text-white"
                  : "bg-white/95 border-slate-200/80 text-[#0B1B48]"
              }`}
            >
              <div className="text-[12px] font-bold leading-snug">
                {topic.title}
              </div>
              <div className="text-[10px] text-slate-500 mt-1 line-clamp-2">
                {topic.description}
              </div>
              <div
                className={`text-[10px] font-bold mt-2 ${
                  isDark ? "text-sky-400" : "text-[#1D64D8]"
                }`}
              >
                Get Help →
              </div>
            </button>
          ))}
        </div>

        {/* Raise Ticket Form */}
        {ticketOpen && (
          <form
            onSubmit={handleTicketSubmit}
            className={`rounded-[18px] p-3.5 border space-y-2.5 ${
              isDark
                ? "bg-[#141F3A] border-white/15 text-white"
                : "bg-white border-slate-200 text-[#0B1B48]"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[12.5px] font-extrabold">
                Raise Support Ticket (Demo)
              </span>
              <span className="text-[10px] font-semibold text-[#1D64D8]">
                {ticketTopic}
              </span>
            </div>
            <textarea
              rows={2}
              value={ticketNote}
              onChange={(e) => setTicketNote(e.target.value)}
              placeholder="Describe how we can help..."
              className={`w-full p-2.5 rounded-xl border bg-transparent text-[12px] outline-none resize-none ${
                isDark ? "border-white/15" : "border-slate-200"
              }`}
            />
            <button
              type="submit"
              className="w-full py-2 rounded-xl bg-[#0B2D6B] text-white font-bold text-[12px] flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Submit Demo Ticket</span>
            </button>
          </form>
        )}

        {submittedTickets.length > 0 && (
          <div className="space-y-2">
            <div className="text-[12px] font-extrabold">Recent Demo Tickets</div>
            {submittedTickets.map((t) => (
              <div
                key={t.id}
                className={`rounded-xl p-2.5 border text-[11.5px] ${
                  isDark
                    ? "bg-[#141F3A] border-white/10"
                    : "bg-white border-slate-200"
                }`}
              >
                <div className="flex items-center justify-between font-bold">
                  <span>{t.topic}</span>
                  <span className="text-[10px] text-amber-600">{t.status}</span>
                </div>
                <div className="text-slate-500 mt-0.5">{t.note}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </EkPehalScreenShell>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 9. About Ek Pehal (AboutScreen.tsx)
// ─────────────────────────────────────────────────────────────────────────────
export function AboutEkPehalView() {
  const store = useSwairajPreviewStore();
  const isDark = store.scheme === "dark";

  return (
    <EkPehalScreenShell
      title="About Ek Pehal"
      subtitle="India's Civic Social Platform"
      headerRight={
        <button
          type="button"
          onClick={() => store.showNotice("Shared Ek Pehal overview (Demo)")}
          aria-label="Share About Ek Pehal"
          className={`w-9 h-9 rounded-full border flex items-center justify-center cursor-pointer ${
            isDark
              ? "bg-white/10 border-white/15 text-white"
              : "bg-white/92 border-slate-300/70 text-[#0B1B48]"
          }`}
        >
          <Share2 className="w-4 h-4" />
        </button>
      }
    >
      <div className="space-y-3 pt-1">
        {/* Intro Brand Card */}
        <div
          className={`rounded-[20px] p-4 border text-center space-y-2.5 shadow-xs ${
            isDark
              ? "bg-[#131F37]/95 border-white/10 text-white"
              : "bg-white/95 border-[#DAE4F4] text-[#0B1B48]"
          }`}
        >
          <img
            src="/images/apps/swairaj/feed-logo.webp"
            alt="Ek Pehal"
            className="w-12 h-12 object-contain mx-auto"
          />
          <div>
            <div className="text-[18px] font-extrabold">Ek Pehal</div>
            <div className="text-[9.5px] font-bold tracking-[0.16em] text-slate-500">
              EMPOWERING BHARAT&apos;S VOICE
            </div>
          </div>
          <p className="text-[12px] font-semibold leading-relaxed">
            India&apos;s first civic social platform connecting citizens and
            leaders to build an informed, transparent democracy.
          </p>

          <div className="text-left space-y-2 pt-1">
            <div
              className={`rounded-xl p-2.5 border-l-[3px] border-[#138808] ${
                isDark ? "bg-slate-800/70" : "bg-[#F3F7FD]"
              }`}
            >
              <div className="flex items-center gap-1.5 text-[12px] font-bold">
                <Users className="w-3.5 h-3.5 text-[#138808]" />
                <span>As a Volunteer</span>
              </div>
              <p
                className={`text-[11px] mt-0.5 ${
                  isDark ? "text-slate-300" : "text-slate-600"
                }`}
              >
                Promote civic responsibility, report local issues, and participate in community drives.
              </p>
            </div>
            <div
              className={`rounded-xl p-2.5 border-l-[3px] border-[#FF9933] ${
                isDark ? "bg-slate-800/70" : "bg-[#F3F7FD]"
              }`}
            >
              <div className="flex items-center gap-1.5 text-[12px] font-bold">
                <UserCheck className="w-3.5 h-3.5 text-[#FF9933]" />
                <span>As a Leader</span>
              </div>
              <p
                className={`text-[11px] mt-0.5 ${
                  isDark ? "text-slate-300" : "text-slate-600"
                }`}
              >
                Showcase verified public works, track projects, and provide fund transparency.
              </p>
            </div>
          </div>
        </div>

        {/* Deep Navy USP Card */}
        <div className="rounded-[18px] p-3.5 bg-[#0A2558] text-white flex items-start gap-2.5 shadow-sm">
          <Flame className="w-5 h-5 text-[#FF9933] shrink-0 mt-0.5" />
          <p className="text-[12px] font-bold leading-snug">
            Ek Pehal turns democracy from an election-day event into a daily,
            transparent experience.
          </p>
        </div>

        {/* Why Different */}
        <div
          className={`rounded-[18px] p-3.5 border space-y-2 ${
            isDark
              ? "bg-[#131F37]/95 border-white/10 text-white"
              : "bg-white/95 border-[#DAE4F4] text-[#0B1B48]"
          }`}
        >
          <div className="text-[13px] font-extrabold">Why This is Different</div>
          <div className="space-y-1.5 text-[11.5px]">
            <div
              className={`flex items-center gap-2 ${
                isDark ? "text-slate-300" : "text-slate-600"
              }`}
            >
              <XCircle className="w-4 h-4 text-red-500 shrink-0" />
              <span>Social media → opinions, noise</span>
            </div>
            <div
              className={`flex items-center gap-2 ${
                isDark ? "text-slate-300" : "text-slate-600"
              }`}
            >
              <XCircle className="w-4 h-4 text-red-500 shrink-0" />
              <span>News apps → headlines, no accountability</span>
            </div>
            <div className="flex items-center gap-2 font-bold text-[#138808]">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>Ek Pehal → proof, locality &amp; civic action</span>
            </div>
          </div>
        </div>

        {/* 4 Core Pillars */}
        <div className="space-y-2">
          {ABOUT_PILLARS.map((pillar) => (
            <div
              key={pillar.id}
              className={`rounded-[18px] p-3 border space-y-1 ${
                isDark
                  ? "bg-[#131F37]/95 border-white/10 text-white"
                  : "bg-white/95 border-[#DAE4F4] text-[#0B1B48]"
              }`}
            >
              <div className="text-[12.5px] font-extrabold">{pillar.title}</div>
              <p
                className={`text-[11px] ${
                  isDark ? "text-slate-300" : "text-slate-600"
                }`}
              >
                {pillar.description}
              </p>
              <div
                className={`text-[10.5px] font-semibold ${
                  isDark ? "text-sky-400" : "text-[#1D64D8]"
                }`}
              >
                {pillar.uspAngle}
              </div>
            </div>
          ))}
        </div>
      </div>
    </EkPehalScreenShell>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 10. Settings & Values (SettingsScreen.tsx)
// ─────────────────────────────────────────────────────────────────────────────
export function EkPehalSettingsView() {
  const store = useSwairajPreviewStore();
  const isDark = store.scheme === "dark";
  const [dataSaver, setDataSaver] = useState(false);

  const cardClass = `rounded-[18px] border overflow-hidden shadow-xs ${
    isDark
      ? "bg-[#121D38]/95 border-white/10 text-white"
      : "bg-white/95 border-white text-[#0B1B48]"
  }`;

  return (
    <EkPehalScreenShell
      title="Settings & Values"
      subtitle="Manage your account and preferences"
      headerRight={
        <button
          type="button"
          onClick={() => store.navigate("about")}
          aria-label="About Ek Pehal"
          className={`w-9 h-9 rounded-full border flex items-center justify-center cursor-pointer ${
            isDark
              ? "bg-white/10 border-white/15 text-white"
              : "bg-white/92 border-slate-300/70 text-[#0B1B48]"
          }`}
        >
          <Cog className="w-4 h-4" />
        </button>
      }
    >
      <div className="space-y-3 pt-1">
        {/* Account Section */}
        {!store.isGuestMode && (
          <div className={cardClass}>
            <div
              className={`flex items-center gap-2 px-3.5 py-2.5 border-b ${
                isDark ? "border-white/10" : "border-slate-200/70"
              }`}
            >
              <span
                className={`w-6 h-6 rounded-lg flex items-center justify-center ${
                  isDark ? "bg-blue-500/20" : "bg-[#E0EAFF]"
                }`}
              >
                <UserCheck
                  className={`w-3.5 h-3.5 ${
                    isDark ? "text-sky-300" : "text-[#0B2D6B]"
                  }`}
                />
              </span>
              <span className="text-[12.5px] font-extrabold">Account</span>
            </div>

            <div
              className={`flex items-center justify-between px-3.5 py-2.5 border-b ${
                isDark ? "border-white/10" : "border-slate-200/60"
              }`}
            >
              <div className="flex items-center gap-2.5">
                <span
                  className={`w-8 h-8 rounded-full flex items-center justify-center ${
                    isDark ? "bg-white/10" : "bg-[#EEF2FA]"
                  }`}
                >
                  <ShieldCheck
                    className={`w-4 h-4 ${
                      isDark ? "text-sky-300" : "text-[#0B2D6B]"
                    }`}
                  />
                </span>
                <div>
                  <div className="text-[12.5px] font-bold">Verification Status</div>
                  <div className="text-[10.5px] text-slate-500">
                    Demo verified citizen session
                  </div>
                </div>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-[#DCFCE7] text-[#15803D] text-[10px] font-bold">
                Verified
              </span>
            </div>

            <div className="flex items-center justify-between px-3.5 py-2.5">
              <div className="flex items-center gap-2.5">
                <span
                  className={`w-8 h-8 rounded-full flex items-center justify-center ${
                    isDark ? "bg-white/10" : "bg-[#EEF2FA]"
                  }`}
                >
                  <Link2
                    className={`w-4 h-4 ${
                      isDark ? "text-sky-300" : "text-[#0B2D6B]"
                    }`}
                  />
                </span>
                <div>
                  <div className="text-[12.5px] font-bold">Linked Accounts</div>
                  <div className="text-[10.5px] text-slate-500">
                    Phone, Email &amp; Google
                  </div>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400" />
            </div>
          </div>
        )}

        {/* Preferences Section */}
        <div className={cardClass}>
          <div
            className={`flex items-center gap-2 px-3.5 py-2.5 border-b ${
              isDark ? "border-white/10" : "border-slate-200/70"
            }`}
          >
            <span
              className={`w-6 h-6 rounded-lg flex items-center justify-center ${
                isDark ? "bg-blue-500/20" : "bg-[#E0EAFF]"
              }`}
            >
              <Cog
                className={`w-3.5 h-3.5 ${
                  isDark ? "text-sky-300" : "text-[#0B2D6B]"
                }`}
              />
            </span>
            <span className="text-[12.5px] font-extrabold">Preferences</span>
          </div>

          <button
            type="button"
            onClick={store.toggleScheme}
            className={`w-full flex items-center justify-between px-3.5 py-2.5 border-b text-left cursor-pointer ${
              isDark ? "border-white/10" : "border-slate-200/60"
            }`}
          >
            <div className="flex items-center gap-2.5">
              <span
                className={`w-8 h-8 rounded-full flex items-center justify-center ${
                  isDark ? "bg-white/10" : "bg-[#EEF2FA]"
                }`}
              >
                <Moon
                  className={`w-4 h-4 ${
                    isDark ? "text-sky-300" : "text-[#0B2D6B]"
                  }`}
                />
              </span>
              <span className="text-[12.5px] font-bold">Appearance Theme</span>
            </div>
            <span className="text-[11.5px] font-bold capitalize text-[#FF9933]">
              {store.scheme}
            </span>
          </button>

          <button
            type="button"
            onClick={() => store.setLanguage(store.language === "en" ? "hi" : "en")}
            className={`w-full flex items-center justify-between px-3.5 py-2.5 border-b text-left cursor-pointer ${
              isDark ? "border-white/10" : "border-slate-200/60"
            }`}
          >
            <div className="flex items-center gap-2.5">
              <span
                className={`w-8 h-8 rounded-full flex items-center justify-center ${
                  isDark ? "bg-white/10" : "bg-[#EEF2FA]"
                }`}
              >
                <Globe
                  className={`w-4 h-4 ${
                    isDark ? "text-sky-300" : "text-[#0B2D6B]"
                  }`}
                />
              </span>
              <span className="text-[12.5px] font-bold">Language</span>
            </div>
            <span className="text-[11.5px] font-semibold text-slate-500">
              {store.language === "en" ? "English" : "हिन्दी"}
            </span>
          </button>

          <div
            className={`flex items-center justify-between px-3.5 py-2.5 border-b ${
              isDark ? "border-white/10" : "border-slate-200/60"
            }`}
          >
            <div className="flex items-center gap-2.5">
              <span
                className={`w-8 h-8 rounded-full flex items-center justify-center ${
                  isDark ? "bg-white/10" : "bg-[#EEF2FA]"
                }`}
              >
                <RefreshCw
                  className={`w-4 h-4 ${
                    isDark ? "text-sky-300" : "text-[#0B2D6B]"
                  }`}
                />
              </span>
              <div>
                <div className="text-[12.5px] font-bold">Data Saver</div>
                <div className="text-[10.5px] text-slate-500">
                  Save data and reduce load
                </div>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={dataSaver}
              onClick={() => setDataSaver((v) => !v)}
              className={`w-10 h-5 rounded-full p-0.5 transition-colors cursor-pointer ${
                dataSaver
                  ? "bg-[#0B2D6B]"
                  : isDark
                    ? "bg-slate-600"
                    : "bg-slate-300"
              }`}
            >
              <span
                className={`block w-4 h-4 rounded-full bg-white transition-transform ${
                  dataSaver ? "translate-x-5" : "translate-x-0"
                }`}
              />
            </button>
          </div>

          <div className="flex items-center justify-between px-3.5 py-2.5">
            <div className="flex items-center gap-2.5">
              <span
                className={`w-8 h-8 rounded-full flex items-center justify-center ${
                  isDark ? "bg-white/10" : "bg-[#EEF2FA]"
                }`}
              >
                <Shield
                  className={`w-4 h-4 ${
                    isDark ? "text-sky-300" : "text-[#0B2D6B]"
                  }`}
                />
              </span>
              <div>
                <div className="text-[12.5px] font-bold">Privacy &amp; Security</div>
                <div className="text-[10.5px] text-slate-500">
                  Demo sandbox — no real KYC writes
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Community & Values Section */}
        <div className={cardClass}>
          <div
            className={`flex items-center gap-2 px-3.5 py-2.5 border-b ${
              isDark ? "border-white/10" : "border-slate-200/70"
            }`}
          >
            <span
              className={`w-6 h-6 rounded-lg flex items-center justify-center ${
                isDark ? "bg-blue-500/20" : "bg-[#E0EAFF]"
              }`}
            >
              <Users
                className={`w-3.5 h-3.5 ${
                  isDark ? "text-sky-300" : "text-[#0B2D6B]"
                }`}
              />
            </span>
            <span className="text-[12.5px] font-extrabold">Community &amp; Values</span>
          </div>

          <button
            type="button"
            onClick={() => store.navigate("platform-values")}
            className={`w-full flex items-center justify-between px-3.5 py-2.5 border-b text-left cursor-pointer ${
              isDark ? "border-white/10" : "border-slate-200/60"
            }`}
          >
            <div className="flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-full bg-[#FEF3C7] flex items-center justify-center">
                <Award className="w-4 h-4 text-[#EA580C]" />
              </span>
              <div>
                <div className="text-[12.5px] font-bold">Platform Values</div>
                <div className="text-[10.5px] text-slate-500">
                  Unity, Integrity &amp; Progress
                </div>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </button>

          <button
            type="button"
            onClick={() => store.navigate("about")}
            className="w-full flex items-center justify-between px-3.5 py-2.5 text-left cursor-pointer"
          >
            <div className="flex items-center gap-2.5">
              <span
                className={`w-8 h-8 rounded-full flex items-center justify-center ${
                  isDark ? "bg-white/10" : "bg-[#EEF2FA]"
                }`}
              >
                <BookOpen
                  className={`w-4 h-4 ${
                    isDark ? "text-sky-300" : "text-[#0B2D6B]"
                  }`}
                />
              </span>
              <div>
                <div className="text-[12.5px] font-bold">About Ek Pehal</div>
                <div className="text-[10.5px] text-slate-500">
                  Our mission &amp; civic pillars
                </div>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </button>
        </div>

        {/* Civic Pride Banner ("Together for a Better India") */}
        <div
          className={`relative rounded-[18px] p-3 border overflow-hidden flex items-center gap-2.5 ${
            isDark
              ? "bg-[#141F3A] border-blue-400/20 text-white"
              : "bg-white/95 border-white text-[#0B1B48]"
          }`}
        >
          <img
            src="/images/apps/swairaj/feed-top.webp"
            alt=""
            className="pointer-events-none absolute right-0 top-0 h-full w-1/2 object-cover opacity-35"
          />
          <span className="relative z-10 w-7 h-7 rounded-full bg-[#0B2D6B] text-white flex items-center justify-center shrink-0">
            <Info className="w-3.5 h-3.5" />
          </span>
          <div className="relative z-10 pr-8">
            <div className="text-[12px] font-extrabold">
              Together for a Better India
            </div>
            <div
              className={`text-[10px] ${
                isDark ? "text-slate-300" : "text-slate-500"
              }`}
            >
              Your participation builds a stronger, safer India.
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={store.resetAll}
          className={`w-full py-2.5 rounded-xl bg-red-500/12 font-bold text-[12px] cursor-pointer ${
            isDark ? "text-red-400" : "text-red-600"
          }`}
        >
          Reset Ek Pehal Demo Session
        </button>
      </div>
    </EkPehalScreenShell>
  );
}
