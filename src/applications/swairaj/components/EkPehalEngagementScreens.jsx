import { useState } from "react";
import {
  ArrowRight,
  Award,
  Bell,
  Bookmark,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Crown,
  FileText,
  Flame,
  Gift,
  HelpCircle,
  Infinity as InfinityIcon,
  IndianRupee,
  LayoutGrid,
  Lightbulb,
  Link2,
  Lock,
  Megaphone,
  Newspaper,
  PenLine,
  Search,
  Share2,
  ShieldCheck,
  Sparkles,
  Star,
  TrendingUp,
  Trophy,
  Users,
  Wrench,
  X,
} from "lucide-react";
import EkPehalScreenShell from "./EkPehalScreenShell";
import {
  ALL_BADGES,
  COMMUNITY_TOPICS,
  DEMO_CIVIC_ACTIVITIES,
  DEMO_COMMUNITIES,
  DEMO_LEADERBOARD_USERS,
  IMPACT_ACTION_SECTIONS,
  IMPACT_RANK_TIERS,
} from "../data/ekPehalSidebarData";
import { useSwairajPreviewStore } from "../store/swairajPreviewStore";

const BADGE_ICONS = {
  bullhorn: Megaphone,
  newspaper: Newspaper,
  lightbulb: Lightbulb,
  users: Users,
  sparkles: Sparkles,
  pen: PenLine,
  shield: ShieldCheck,
  trophy: Trophy,
  trending: TrendingUp,
  link: Link2,
  flame: Flame,
  crown: Crown,
};

// ─────────────────────────────────────────────────────────────────────────────
// 1. My Civic Activity (CivicActivityScreen.tsx)
// ─────────────────────────────────────────────────────────────────────────────
export function CivicActivityView() {
  const store = useSwairajPreviewStore();
  const isDark = store.scheme === "dark";
  const [activeFilter, setActiveFilter] = useState("all");
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");

  // Combine user-submitted local demo reports with baseline civic activities
  const localReports = store.posts
    .filter((p) => p.isLocalDemoReport)
    .map((p, i) => ({
      id: p.id,
      issueId: `#SW-${300 + i}`,
      category: p.badge || "Civic Issue",
      categoryColor: "#EA580C",
      categoryBg: "#FFEDD5",
      title: p.title,
      reportedDate: p.timeAgo || "Just now",
      status: "verification",
    }));

  const allActivities = [...localReports, ...DEMO_CIVIC_ACTIVITIES];
  const resolvedCount = allActivities.filter((a) => a.status === "resolved").length;
  const activeCount = allActivities.length - resolvedCount;

  const filtered = allActivities.filter((item) => {
    if (activeFilter !== "all") {
      if (activeFilter === "under-review" && item.status !== "verification") return false;
      if (activeFilter !== "under-review" && item.status !== activeFilter) return false;
    }
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      return (
        item.title.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.issueId.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const filters = [
    { id: "all", label: "All", icon: LayoutGrid },
    { id: "in-progress", label: "In Progress", icon: Clock },
    { id: "resolved", label: "Resolved", icon: CheckCircle2 },
    { id: "under-review", label: "Under Review", icon: Bookmark },
  ];

  return (
    <EkPehalScreenShell
      brandHeader
      headerRight={
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => {
              setSearchOpen((v) => !v);
              if (searchOpen) setQuery("");
            }}
            aria-label="Search civic activity"
            className={`w-8 h-8 rounded-full flex items-center justify-center cursor-pointer ${
              searchOpen
                ? "text-[#1D64D8]"
                : isDark
                  ? "text-white"
                  : "text-[#0B1B48]"
            }`}
          >
            {searchOpen ? <X className="w-4 h-4" /> : <Search className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={() => store.navigate("notifications")}
            aria-label="Notifications"
            className={`w-8 h-8 rounded-full flex items-center justify-center cursor-pointer ${
              isDark ? "text-white" : "text-[#0B1B48]"
            }`}
          >
            <Bell className="w-4 h-4" />
          </button>
        </div>
      }
    >
      <div className="space-y-3 pt-1">
        {searchOpen && (
          <div
            className={`flex items-center gap-2 px-3 py-2 rounded-2xl border ${
              isDark
                ? "bg-white/5 border-white/15 text-white"
                : "bg-white border-blue-200/75 text-[#0B1B48]"
            }`}
          >
            <Search className="w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search issues by title, category, ID..."
              className="flex-1 bg-transparent text-[12px] outline-none"
            />
          </div>
        )}

        {/* Impact Summary Hero Card */}
        <div
          style={{
            background: "linear-gradient(135deg, #0B3B8C 0%, #1458C2 55%, #1D74E2 100%)",
          }}
          className="relative rounded-[20px] p-3.5 text-white overflow-hidden shadow-md"
        >
          <img
            src="/images/apps/swairaj/civicactivity-banner.webp"
            alt=""
            className="pointer-events-none absolute right-0 top-0 h-full w-1/2 object-cover opacity-35 mix-blend-screen"
          />
          <div className="relative z-10">
            <div className="text-[15px] font-extrabold">Your Impact Summary</div>
            <div className="text-[11px] text-blue-100/90 mt-0.5">
              Together for a stronger India
            </div>

            <div className="h-[1px] bg-white/15 my-2.5" />

            <div className="grid grid-cols-3 divide-x divide-white/15 text-center">
              <div className="px-1">
                <div className="flex items-center justify-center gap-1.5">
                  <span className="w-6 h-6 rounded-full bg-[#DBEAFE] flex items-center justify-center">
                    <FileText className="w-3.5 h-3.5 text-[#1D64D8]" />
                  </span>
                  <span className="text-[16px] font-extrabold">{activeCount}</span>
                </div>
                <div className="text-[10px] text-blue-100 mt-1">Active Reports</div>
              </div>

              <div className="px-1">
                <div className="flex items-center justify-center gap-1.5">
                  <span className="w-6 h-6 rounded-full bg-[#22C55E] flex items-center justify-center">
                    <Check className="w-3.5 h-3.5 text-white" />
                  </span>
                  <span className="text-[16px] font-extrabold">{resolvedCount}</span>
                </div>
                <div className="text-[10px] text-blue-100 mt-1">Resolved</div>
              </div>

              <div className="px-1">
                <div className="flex items-center justify-center gap-1.5">
                  <span className="w-6 h-6 rounded-full bg-[#A855F7] flex items-center justify-center">
                    <Star className="w-3.5 h-3.5 text-white fill-white" />
                  </span>
                  <span className="text-[16px] font-extrabold">{store.impactPoints}</span>
                </div>
                <div className="text-[10px] text-blue-100 mt-1">Impact Points</div>
              </div>
            </div>
          </div>
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
          {filters.map((f) => {
            const active = activeFilter === f.id;
            const FIcon = f.icon;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setActiveFilter(f.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11.5px] font-semibold border shrink-0 cursor-pointer transition-colors ${
                  active
                    ? "bg-[#0D47A1] text-white border-[#0D47A1]"
                    : isDark
                      ? "bg-white/10 text-slate-200 border-white/15"
                      : "bg-white/95 text-[#1E293B] border-slate-300/70"
                }`}
              >
                <FIcon className="w-3.5 h-3.5" />
                <span>{f.label}</span>
              </button>
            );
          })}
        </div>

        {/* Issues List / Empty State */}
        {filtered.length === 0 ? (
          <div className="py-8 flex flex-col items-center text-center">
            <img
              src="/images/apps/swairaj/civicactivity-nodata.webp"
              alt="No reports"
              className="w-40 h-32 object-contain mb-2"
            />
            <div
              className={`text-[14px] font-bold ${
                isDark ? "text-white" : "text-[#0B1B48]"
              }`}
            >
              No matching reports
            </div>
            <button
              type="button"
              onClick={() => store.navigate("report")}
              className="mt-3 px-4 py-2 rounded-full bg-[#0D47A1] text-white text-[12px] font-bold cursor-pointer"
            >
              Raise Civic Report (Demo)
            </button>
          </div>
        ) : (
          <div className="space-y-2.5">
            {filtered.map((issue) => (
              <CivicIssueTimelineCard
                key={issue.id}
                issue={issue}
                isDark={isDark}
              />
            ))}
          </div>
        )}
      </div>
    </EkPehalScreenShell>
  );
}

function CivicIssueTimelineCard({ issue, isDark }) {
  const progressPct =
    issue.status === "resolved"
      ? "100%"
      : issue.status === "in-progress"
        ? "52%"
        : "8%";
  const progressColor =
    issue.status === "resolved"
      ? "#16A34A"
      : issue.status === "in-progress"
        ? "#1D64D8"
        : "#F97316";

  const step1 = true;
  const step2 = issue.status === "in-progress" || issue.status === "resolved";
  const step3 = issue.status === "resolved";

  return (
    <div
      className={`rounded-[18px] p-3.5 border shadow-xs space-y-2.5 ${
        isDark
          ? "bg-[#131F37]/95 border-white/10 text-white"
          : "bg-white/95 border-slate-200/80 text-[#0B1B48]"
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <span className="text-[11px] font-mono font-bold text-slate-500">
            {issue.issueId}
          </span>
          <span
            style={{
              backgroundColor: isDark ? `${issue.categoryColor}25` : issue.categoryBg,
              color: issue.categoryColor,
            }}
            className="px-2 py-0.5 rounded-full text-[10px] font-bold"
          >
            {issue.category}
          </span>
        </div>
        <span className="text-[10.5px] text-slate-400">{issue.reportedDate}</span>
      </div>

      <div className="text-[13.5px] font-bold leading-snug">{issue.title}</div>

      {/* 3-Step Timeline */}
      <div className="relative pt-1">
        <div
          className={`relative h-1.5 rounded-full overflow-hidden ${
            isDark ? "bg-slate-700" : "bg-slate-200"
          }`}
        >
          <div
            style={{ width: progressPct, backgroundColor: progressColor }}
            className="h-full rounded-full"
          />
        </div>
        <div className="flex items-center justify-between mt-1.5 text-[10px]">
          <span
            className={`flex items-center gap-1 ${
              step1 ? "font-bold text-[#EA580C]" : "text-slate-400"
            }`}
          >
            <Clock className="w-3 h-3" />
            Verification
          </span>
          <span
            className={`flex items-center gap-1 ${
              step2 ? "font-bold text-[#1D64D8]" : "text-slate-400"
            }`}
          >
            <Wrench className="w-3 h-3" />
            In Progress
          </span>
          <span
            className={`flex items-center gap-1 ${
              step3 ? "font-bold text-[#16A34A]" : "text-slate-400"
            }`}
          >
            <CheckCircle2 className="w-3 h-3" />
            Resolved
          </span>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 2. Explore Communities (ExploreCommunitiesScreen.tsx)
// ─────────────────────────────────────────────────────────────────────────────
export function ExploreCommunitiesView() {
  const store = useSwairajPreviewStore();
  const isDark = store.scheme === "dark";
  const [selectedTopic, setSelectedTopic] = useState(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [joinedSlugs, setJoinedSlugs] = useState(["ludhiana-clean-streets"]);

  const accents = [
    { bg: "#E0ECFF", fg: "#0D47A1" },
    { bg: "#DCFCE7", fg: "#15803D" },
    { bg: "#FFEDD5", fg: "#EA580C" },
    { bg: "#EDE9FE", fg: "#6D28D9" },
  ];

  const filtered = DEMO_COMMUNITIES.filter((c) => {
    if (selectedTopic) {
      const topic = COMMUNITY_TOPICS.find((t) => t.id === selectedTopic);
      const hay = `${c.name} ${c.description} ${c.tags.join(" ")}`.toLowerCase();
      if (!topic?.keywords.some((kw) => hay.includes(kw))) return false;
    }
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      return `${c.name} ${c.description}`.toLowerCase().includes(q);
    }
    return true;
  });

  const toggleJoin = (wing) => {
    const isJoined = joinedSlugs.includes(wing.slug);
    setJoinedSlugs((prev) =>
      isJoined ? prev.filter((s) => s !== wing.slug) : [...prev, wing.slug]
    );
    store.showNotice(
      isJoined ? `Left ${wing.name}` : `Joined ${wing.name} (Demo)`
    );
  };

  return (
    <EkPehalScreenShell
      title="Explore Communities"
      subtitle="Join local & national civic wings"
      headerRight={
        <button
          type="button"
          onClick={() => {
            setSearchOpen((v) => !v);
            if (searchOpen) setQuery("");
          }}
          aria-label="Search communities"
          className={`w-9 h-9 rounded-full border flex items-center justify-center cursor-pointer ${
            isDark
              ? "bg-white/10 border-white/15 text-white"
              : "bg-white/92 border-slate-300/70 text-[#0B1B48]"
          }`}
        >
          {searchOpen ? <X className="w-4 h-4" /> : <Search className="w-4 h-4" />}
        </button>
      }
    >
      <div className="space-y-3 pt-1">
        {searchOpen && (
          <div
            className={`flex items-center gap-2 px-3 py-2 rounded-2xl border ${
              isDark
                ? "bg-white/5 border-white/15 text-white"
                : "bg-white border-slate-200 text-[#0B1B48]"
            }`}
          >
            <Search className="w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search civic wings & communities..."
              className="flex-1 bg-transparent text-[12px] outline-none"
            />
          </div>
        )}

        {/* Community Banner */}
        <div className="rounded-[18px] overflow-hidden shadow-sm">
          <img
            src="/images/apps/swairaj/community-banner.webp"
            alt="Stronger Communities Stronger India"
            className="w-full h-[112px] object-cover scale-[1.04]"
          />
        </div>

        {/* Topic Chips */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
          {COMMUNITY_TOPICS.map((t) => {
            const active = selectedTopic === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() =>
                  setSelectedTopic((prev) => (prev === t.id ? null : t.id))
                }
                className={`px-3 py-1 rounded-full text-[11px] font-semibold border shrink-0 cursor-pointer ${
                  active
                    ? "bg-[#0B2D6B] text-white border-[#0B2D6B]"
                    : isDark
                      ? "bg-white/10 text-slate-200 border-white/15"
                      : "bg-white/95 text-[#1E293B] border-slate-300/70"
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>

        {/* Wing Cards */}
        <div className="space-y-2.5">
          {filtered.map((wing) => {
            const accent = accents[wing.accentIdx % accents.length];
            const isJoined = joinedSlugs.includes(wing.slug);
            return (
              <div
                key={wing.id}
                className={`rounded-[18px] p-3 border shadow-xs flex gap-3 ${
                  isDark
                    ? "bg-[#131F37]/95 border-white/10 text-white"
                    : "bg-white/95 border-slate-200/80 text-[#0B1B48]"
                }`}
              >
                <div
                  style={{
                    backgroundColor: isDark ? "rgba(29,100,216,0.22)" : accent.bg,
                  }}
                  className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0"
                >
                  <Users
                    className="w-5 h-5"
                    style={{ color: isDark ? "#93C5FD" : accent.fg }}
                  />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1">
                        <span className="text-[13px] font-bold truncate">
                          {wing.name}
                        </span>
                        {wing.verified && (
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#1D9BF0] shrink-0" />
                        )}
                      </div>
                      <div className="text-[10.5px] text-slate-500">
                        {wing.memberCount.toLocaleString()} citizens
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => toggleJoin(wing)}
                      className={`px-3 py-1 rounded-full text-[11px] font-bold shrink-0 cursor-pointer ${
                        isJoined
                          ? isDark
                            ? "bg-white/15 text-slate-200"
                            : "bg-slate-200 text-slate-700"
                          : "bg-[#0B2D6B] text-white"
                      }`}
                    >
                      {isJoined ? "Joined" : "Join"}
                    </button>
                  </div>

                  <p
                    className={`text-[11.5px] leading-snug mt-1.5 ${
                      isDark ? "text-slate-300" : "text-slate-600"
                    }`}
                  >
                    {wing.description}
                  </p>

                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {wing.tags.map((tag) => (
                      <span
                        key={tag}
                        className={`text-[10px] font-semibold ${
                          isDark ? "text-sky-400" : "text-[#1D64D8]"
                        }`}
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </EkPehalScreenShell>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 3. National Leaderboard (LeaderboardScreen.tsx)
// ─────────────────────────────────────────────────────────────────────────────
export function LeaderboardView() {
  const store = useSwairajPreviewStore();
  const isDark = store.scheme === "dark";
  const [period, setPeriod] = useState("this-month");
  const [sortBy, setSortBy] = useState("impact");
  const [showGuide, setShowGuide] = useState(false);

  const rankedUsers = [...DEMO_LEADERBOARD_USERS]
    .map((u) => ({
      ...u,
      points: period === "all-time" ? Math.round(u.points * 1.45) : u.points,
    }))
    .sort((a, b) => {
      if (sortBy === "active") return b.postsCount - a.postsCount;
      if (sortBy === "helpful") return b.likesCount - a.likesCount;
      return b.points - a.points;
    })
    .map((u, idx) => ({ ...u, rank: idx + 1 }));

  return (
    <EkPehalScreenShell
      brandHeader
      headerRight={
        <button
          type="button"
          onClick={() => setShowGuide(true)}
          aria-label="Impact Points Guide"
          className={`w-9 h-9 rounded-full border flex items-center justify-center cursor-pointer ${
            isDark
              ? "bg-white/10 border-white/15 text-white"
              : "bg-white/92 border-slate-300/70 text-[#0B1B48]"
          }`}
        >
          <HelpCircle className="w-[18px] h-[18px]" />
        </button>
      }
    >
      <div className="space-y-3 pt-1">
        <div className="flex items-center justify-between">
          <div>
            <h2
              className={`text-[18px] font-extrabold ${
                isDark ? "text-white" : "text-[#0B1B48]"
              }`}
            >
              National Leaderboard
            </h2>
            <p className="text-[11px] text-slate-500">
              Top civic contributors across India
            </p>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-[#FEF3C7] text-[#B45309] text-[10.5px] font-bold">
            Live Rankings
          </span>
        </div>

        {/* Period Switcher */}
        <div
          className={`grid grid-cols-2 rounded-full p-1 ${
            isDark ? "bg-white/10" : "bg-white/85 border border-slate-200"
          }`}
        >
          {[
            { id: "this-month", label: "This Month" },
            { id: "all-time", label: "All Time" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setPeriod(tab.id)}
              className={`py-1.5 rounded-full text-[11.5px] font-bold cursor-pointer transition-colors ${
                period === tab.id
                  ? "bg-[#0D47A1] text-white shadow-xs"
                  : isDark
                    ? "text-slate-300"
                    : "text-slate-600"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Sort Pills */}
        <div className="flex items-center gap-1.5">
          {[
            { id: "impact", label: "Impact" },
            { id: "active", label: "Most Active" },
            { id: "helpful", label: "Most Helpful" },
          ].map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setSortBy(s.id)}
              className={`px-3 py-1 rounded-full text-[11px] font-semibold border cursor-pointer ${
                sortBy === s.id
                  ? "bg-[#1D64D8]/15 text-[#1D64D8] border-[#1D64D8]/40 font-bold"
                  : isDark
                    ? "bg-white/5 text-slate-300 border-white/10"
                    : "bg-white/80 text-slate-600 border-slate-200"
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>

        {/* Current User Rank Strip */}
        <div className="rounded-[18px] p-3 bg-[#0B2D6B] text-white flex items-center justify-between shadow-sm">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-full bg-white/15 flex items-center justify-center font-extrabold text-[13px]">
              #18
            </div>
            <div>
              <div className="text-[13px] font-bold">
                {store.isGuestMode
                  ? "Guest Visitor"
                  : store.demoUser?.name || "You"}
              </div>
              <div className="text-[10.5px] text-blue-200">
                Your current civic standing
              </div>
            </div>
          </div>
          <div className="text-right">
            <div className="text-[14px] font-extrabold text-[#FBBF24] flex items-center justify-end gap-1">
              <Star className="w-3.5 h-3.5 fill-[#FBBF24]" />
              {store.impactPoints}
            </div>
            <div className="text-[10px] text-blue-200">PTS</div>
          </div>
        </div>

        {/* Citizen Cards */}
        <div className="space-y-2">
          {rankedUsers.map((u) => (
            <button
              key={u.id}
              type="button"
              onClick={() =>
                store.navigate("profile", { selectedProfileId: u.id })
              }
              className={`w-full rounded-[18px] p-3 border shadow-xs flex items-center gap-2.5 text-left cursor-pointer ${
                isDark
                  ? "bg-[#131F37]/95 border-white/10 text-white"
                  : "bg-white/95 border-slate-200/80 text-[#0B1B48]"
              }`}
            >
              <div
                className={`w-8 h-8 rounded-xl flex items-center justify-center font-extrabold text-[13px] shrink-0 ${
                  u.rank === 1
                    ? "bg-[#FEF3C7] text-[#B45309]"
                    : "bg-[#EFF6FF] text-[#0B1B48]"
                }`}
              >
                {u.rank}
              </div>

              <div className="w-9 h-9 rounded-full bg-[#E0ECFF] text-[#0D3B82] font-bold text-[12px] flex items-center justify-center shrink-0">
                {u.name
                  .split(" ")
                  .map((p) => p[0])
                  .slice(0, 2)
                  .join("")}
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1">
                  <span className="text-[13px] font-bold truncate">{u.name}</span>
                  {u.isVerified && (
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#1D9BF0] shrink-0" />
                  )}
                </div>
                <div className="text-[10.5px] text-slate-500 truncate">
                  {u.location} · {u.rank <= 2 ? "Top 1%" : "Top 5%"}
                </div>
              </div>

              <div className="text-right shrink-0">
                <div className="flex items-center justify-end gap-1 font-extrabold text-[13px]">
                  <Star className="w-3.5 h-3.5 text-[#F59E0B] fill-[#F59E0B]" />
                  <span>{u.points.toLocaleString()}</span>
                </div>
                <div className="text-[9.5px] text-slate-400">Impact Score</div>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Impact Points Guide Modal */}
      {showGuide && (
        <div className="absolute inset-0 z-50 bg-black/50 flex items-end justify-center p-3">
          <div
            className={`w-full rounded-[24px] overflow-hidden shadow-2xl border ${
              isDark
                ? "bg-slate-900 border-white/15 text-white"
                : "bg-white border-slate-200 text-slate-900"
            }`}
          >
            <div
              style={{
                background: "linear-gradient(90deg, #0B3B8C 0%, #1D64D8 100%)",
              }}
              className="px-4 py-3 text-white flex items-center justify-between"
            >
              <div>
                <div className="font-extrabold text-[15px]">Impact Points Guide</div>
                <div className="text-[11px] text-blue-100">
                  Your civic contributions matter
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="p-1 rounded-full bg-white/15 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 space-y-2.5 max-h-[320px] overflow-y-auto text-[12px]">
              {IMPACT_ACTION_SECTIONS.recurring.map((item) => (
                <div
                  key={item.action}
                  className={`flex items-center justify-between py-1.5 border-b ${
                    isDark ? "border-white/10" : "border-slate-200/60"
                  }`}
                >
                  <span className="font-semibold">{item.action}</span>
                  <span className="font-extrabold text-[#1D64D8]">
                    +{item.pts} PTS
                  </span>
                </div>
              ))}
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="w-full py-2.5 rounded-xl bg-[#0D47A1] text-white font-bold text-[12.5px] cursor-pointer"
              >
                Got It!
              </button>
            </div>
          </div>
        </div>
      )}
    </EkPehalScreenShell>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 4. Achievements (AchievementsScreen.tsx)
// ─────────────────────────────────────────────────────────────────────────────
export function AchievementsView() {
  const store = useSwairajPreviewStore();
  const isDark = store.scheme === "dark";
  const [selectedBadge, setSelectedBadge] = useState(null);

  const demoStats = {
    postsCount: store.posts.filter((p) => p.isLocalDemoReport).length + 3,
    issuesRaisedCount: 2,
    issuesResolvedCount: 1,
    totalLikesReceived: store.impactPoints,
    totalViewsReceived: 640,
    followersCount: 42,
    followingCount: store.followingIds.length,
  };

  const unlockedCount = ALL_BADGES.filter(
    (b) => (demoStats[b.statKey] || 0) >= b.threshold
  ).length;

  const rankText =
    store.impactPoints >= 2000
      ? "Elite Contributor"
      : store.impactPoints >= 1000
        ? "Dedicated Citizen"
        : "Active Citizen";

  return (
    <EkPehalScreenShell
      brandHeader
      topBackdrop={
        <img
          src="/images/apps/swairaj/achievements-background.webp"
          alt=""
          className={`pointer-events-none absolute top-0 inset-x-0 w-full h-[135px] object-cover z-0 ${
            isDark ? "opacity-15" : "opacity-95"
          }`}
        />
      }
      headerRight={
        <button
          type="button"
          onClick={() =>
            store.showNotice(`Shared ${unlockedCount} Ek Pehal badges (Demo)`)
          }
          aria-label="Share achievements"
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
        <div>
          <h2
            className={`text-[20px] font-extrabold ${
              isDark ? "text-white" : "text-[#0B1B48]"
            }`}
          >
            Achievements
          </h2>
          <p className="text-[11.5px] text-slate-500">
            Your contributions are creating a stronger and more aware India
          </p>
        </div>

        {/* Blue Rank & Trophy Hero Card */}
        <div
          style={{
            background: "linear-gradient(135deg, #2069F3 0%, #0D43AA 55%, #082E7A 100%)",
          }}
          className="relative rounded-[22px] p-4 text-white overflow-hidden shadow-lg"
        >
          <img
            src="/images/apps/swairaj/achievements-trophy.webp"
            alt=""
            className="pointer-events-none absolute -right-2 bottom-0 w-24 h-24 object-contain"
          />
          <div className="relative z-10 pr-20 space-y-2">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#FBBF24]">
              <Crown className="w-3.5 h-3.5" />
              <span>Current Rank</span>
            </div>
            <div className="text-[18px] font-extrabold leading-tight">
              {rankText}
            </div>
            <p className="text-[10.5px] text-blue-100">
              Keep contributing for a greater impact!
            </p>
            <div className="flex items-center gap-4 pt-1">
              <div>
                <div className="text-[15px] font-extrabold">
                  {store.impactPoints}
                </div>
                <div className="text-[9.5px] text-blue-200">Total Points</div>
              </div>
              <div className="w-[1px] h-6 bg-white/20" />
              <div>
                <div className="text-[15px] font-extrabold">Top 35%</div>
                <div className="text-[9.5px] text-blue-200">in community</div>
              </div>
            </div>
          </div>
        </div>

        {/* Section Header */}
        <div className="flex items-center justify-between pt-1">
          <div className="flex items-center gap-1.5">
            <Award className={`w-4 h-4 ${isDark ? "text-sky-400" : "text-[#0B3A8F]"}`} />
            <span
              className={`text-[14px] font-extrabold ${
                isDark ? "text-white" : "text-[#0B1B48]"
              }`}
            >
              All Badges
            </span>
          </div>
          <span
            className={`text-[11.5px] font-bold ${
              isDark ? "text-sky-400" : "text-[#1D64D8]"
            }`}
          >
            {unlockedCount} of {ALL_BADGES.length} Unlocked
          </span>
        </div>

        {/* 2-Column Badges Grid */}
        <div className="grid grid-cols-2 gap-2.5">
          {ALL_BADGES.map((badge) => {
            const currentVal = demoStats[badge.statKey] || 0;
            const unlocked = currentVal >= badge.threshold;
            const pct = Math.min(100, Math.round((currentVal / badge.threshold) * 100));
            const BIcon = BADGE_ICONS[badge.icon] || Award;
            return (
              <button
                key={badge.id}
                type="button"
                onClick={() => setSelectedBadge({ ...badge, unlocked, currentVal, pct })}
                className={`rounded-[18px] p-3 border text-center flex flex-col items-center cursor-pointer transition-transform active:scale-[0.98] ${
                  isDark
                    ? "bg-[#131F37]/95 border-white/10 text-white"
                    : "bg-white/95 border-slate-200/80 text-[#0B1B48]"
                }`}
              >
                <div className="relative mb-2">
                  <div
                    style={{
                      backgroundColor: unlocked
                        ? isDark
                          ? `${badge.color}28`
                          : badge.bgColor
                        : isDark
                          ? "rgba(59,130,246,0.16)"
                          : "#EBF2FD",
                    }}
                    className="w-12 h-12 rounded-full flex items-center justify-center"
                  >
                    <BIcon
                      className="w-6 h-6"
                      style={{ color: unlocked ? badge.color : "#165AD3" }}
                    />
                  </div>
                  <span
                    style={{ backgroundColor: unlocked ? badge.color : "#8A96AA" }}
                    className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full border-2 border-white flex items-center justify-center"
                  >
                    {unlocked ? (
                      <Check className="w-2.5 h-2.5 text-white" />
                    ) : (
                      <Lock className="w-2.5 h-2.5 text-white" />
                    )}
                  </span>
                </div>
                <div className="text-[12px] font-bold leading-tight truncate w-full">
                  {badge.name}
                </div>
                <div className="text-[10px] text-slate-500 mt-0.5 line-clamp-2">
                  {badge.description}
                </div>
                {unlocked ? (
                  <div
                    style={{ color: badge.color }}
                    className="text-[9.5px] font-bold mt-1.5"
                  >
                    Unlocked
                  </div>
                ) : (
                  <div className="w-full mt-2">
                    <div
                      className={`h-1.5 rounded-full overflow-hidden ${
                        isDark ? "bg-slate-700" : "bg-slate-200"
                      }`}
                    >
                      <div
                        style={{ width: `${pct}%` }}
                        className="h-full rounded-full bg-[#1661E5]"
                      />
                    </div>
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Badge Requirement Modal */}
      {selectedBadge && (
        <div
          onClick={() => setSelectedBadge(null)}
          className="absolute inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-[295px] rounded-[24px] p-4 border shadow-2xl text-center space-y-3 ${
              isDark
                ? "bg-slate-900 border-white/15 text-white"
                : "bg-white border-slate-200 text-[#0B1B48]"
            }`}
          >
            <div className="text-[16px] font-extrabold">{selectedBadge.name}</div>
            <p className="text-[12px] text-slate-500 leading-relaxed">
              {selectedBadge.requirement}
            </p>
            <div
              className={`rounded-xl p-2.5 text-[11.5px] ${
                isDark ? "bg-white/5" : "bg-[#F3F7FD]"
              }`}
            >
              {selectedBadge.unlocked ? (
                <span className="font-bold text-[#16A34A]">
                  Badge Unlocked!
                </span>
              ) : (
                <span>
                  Progress:{" "}
                  <strong className="text-[#1661E5]">
                    {selectedBadge.currentVal} / {selectedBadge.threshold}
                  </strong>{" "}
                  ({selectedBadge.pct}%)
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={() => setSelectedBadge(null)}
              style={{
                background: "linear-gradient(90deg, #1F6DF6 0%, #0A43B2 100%)",
              }}
              className="w-full py-2.5 rounded-full text-white font-bold text-[12.5px] cursor-pointer"
            >
              {selectedBadge.unlocked ? "Awesome!" : "Keep Going!"}
            </button>
          </div>
        </div>
      )}
    </EkPehalScreenShell>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 5. Impact Points (ImpactPointsScreen.tsx)
// ─────────────────────────────────────────────────────────────────────────────
export function ImpactPointsView() {
  const store = useSwairajPreviewStore();
  const isDark = store.scheme === "dark";
  const [onboardingOpen, setOnboardingOpen] = useState(true);

  return (
    <EkPehalScreenShell
      brandHeader
      headerRight={
        <button
          type="button"
          onClick={() => store.navigate("achievements")}
          aria-label="Achievements"
          className={`w-9 h-9 rounded-full border flex items-center justify-center cursor-pointer ${
            isDark
              ? "bg-white/10 border-white/15 text-sky-400"
              : "bg-white/92 border-slate-300/70 text-[#1254D3]"
          }`}
        >
          <Trophy className="w-4 h-4" />
        </button>
      }
    >
      <div className="space-y-3 pt-1">
        {/* Hero Card (impactpoint-card.webp) */}
        <div className="relative rounded-[20px] overflow-hidden shadow-md h-[142px] bg-[#0B2D6B]">
          <img
            src="/images/apps/swairaj/impactpoint-card.webp"
            alt=""
            className="w-full h-full object-cover scale-[1.06]"
          />
          <div className="absolute inset-y-0 right-0 w-[62%] p-3.5 flex flex-col justify-center text-white bg-gradient-to-l from-[#071F56]/95 via-[#071F56]/70 to-transparent">
            <div className="text-[10.5px] font-semibold text-blue-200">
              Your Impact Points
            </div>
            <div className="flex items-center gap-1.5 text-[20px] font-extrabold mt-0.5">
              <span>{store.impactPoints} Points</span>
              <Star className="w-4 h-4 text-[#FBBF24] fill-[#FBBF24]" />
            </div>
            <div className="text-[10px] text-blue-100 leading-snug mt-1">
              Earn more points by contributing to your community.
            </div>
          </div>
        </div>

        {/* 3-Column Stat Strip */}
        <div
          className={`grid grid-cols-3 divide-x rounded-[18px] p-3 border text-center ${
            isDark
              ? "bg-[#131F37]/95 border-white/10 divide-white/10 text-white"
              : "bg-white/95 border-slate-200/80 divide-slate-200 text-[#0B1B48]"
          }`}
        >
          <div className="px-1 flex flex-col items-center">
            <span className="w-7 h-7 rounded-full bg-[#EAF1FE] flex items-center justify-center mb-1">
              <IndianRupee className="w-3.5 h-3.5 text-[#165AD3]" />
            </span>
            <div className="text-[13.5px] font-extrabold">₹0</div>
            <div className="text-[9.5px] text-slate-500">No cost</div>
          </div>
          <div className="px-1 flex flex-col items-center">
            <span className="w-7 h-7 rounded-full bg-[#EAF1FE] flex items-center justify-center mb-1">
              <Gift className="w-3.5 h-3.5 text-[#165AD3]" />
            </span>
            <div className="text-[13.5px] font-extrabold">160</div>
            <div className="text-[9.5px] text-slate-500">Onboarding</div>
          </div>
          <div className="px-1 flex flex-col items-center">
            <span className="w-7 h-7 rounded-full bg-[#EAF1FE] flex items-center justify-center mb-1">
              <InfinityIcon className="w-3.5 h-3.5 text-[#165AD3]" />
            </span>
            <div className="text-[13.5px] font-extrabold">∞</div>
            <div className="text-[9.5px] text-slate-500">Unlimited</div>
          </div>
        </div>

        {/* Rank Tiers Strip */}
        <div className="space-y-1.5">
          <div
            className={`text-[12.5px] font-extrabold ${
              isDark ? "text-white" : "text-[#0B1B48]"
            }`}
          >
            Rank Tiers
          </div>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {IMPACT_RANK_TIERS.map((tier) => {
              const reached = store.impactPoints >= tier.ptsNum;
              return (
                <div
                  key={tier.name}
                  className={`shrink-0 rounded-2xl px-3 py-2 border min-w-[112px] ${
                    reached
                      ? isDark
                        ? "border-[#1D64D8] bg-blue-500/20"
                        : "border-[#1D64D8] bg-[#EFF6FF]"
                      : isDark
                        ? "bg-[#131F37] border-white/10"
                        : "bg-white border-slate-200"
                  }`}
                >
                  <div
                    style={{ color: tier.color }}
                    className="text-[11px] font-extrabold"
                  >
                    {tier.name}
                  </div>
                  <div className="text-[10px] text-slate-500 mt-0.5">
                    {tier.pts} pts
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Collapsible Onboarding Actions */}
        <div className="space-y-2">
          <button
            type="button"
            onClick={() => setOnboardingOpen((v) => !v)}
            className="w-full flex items-center justify-between text-left cursor-pointer"
          >
            <div>
              <div
                className={`text-[13px] font-extrabold ${
                  isDark ? "text-white" : "text-[#0B1B48]"
                }`}
              >
                Onboarding Actions
              </div>
              <div className="text-[10.5px] text-slate-500">
                One-time starter milestones
              </div>
            </div>
            {onboardingOpen ? (
              <ChevronUp className="w-4 h-4 text-slate-500" />
            ) : (
              <ChevronDown className="w-4 h-4 text-slate-500" />
            )}
          </button>

          {onboardingOpen &&
            IMPACT_ACTION_SECTIONS.onboarding.map((item) => (
              <ActionPointsRow key={item.action} item={item} isDark={isDark} />
            ))}
        </div>

        {/* Recurring Civic Actions */}
        <div className="space-y-2">
          <div>
            <div
              className={`text-[13px] font-extrabold ${
                isDark ? "text-white" : "text-[#0B1B48]"
              }`}
            >
              Daily &amp; Civic Actions
            </div>
            <div className="text-[10.5px] text-slate-500">
              Earn points every time you contribute
            </div>
          </div>
          {IMPACT_ACTION_SECTIONS.recurring.map((item) => (
            <ActionPointsRow key={item.action} item={item} isDark={isDark} />
          ))}
        </div>

        {/* Quick Link to Achievements */}
        <button
          type="button"
          onClick={() => store.navigate("achievements")}
          className="w-full py-2.5 rounded-2xl bg-[#0B2D6B] text-white font-bold text-[12.5px] flex items-center justify-center gap-2 cursor-pointer"
        >
          <span>View All Badges &amp; Milestones</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </EkPehalScreenShell>
  );
}

function ActionPointsRow({ item, isDark }) {
  return (
    <div
      className={`rounded-2xl p-2.5 border flex items-center justify-between gap-2.5 ${
        isDark
          ? "bg-[#131F37]/95 border-white/10 text-white"
          : "bg-white/95 border-slate-200/80 text-[#0B1B48]"
      }`}
    >
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <span className="text-[12px] font-bold truncate">{item.action}</span>
          {item.badge && (
            <span
              className={`px-1.5 py-0.5 rounded bg-amber-500/15 text-[9px] font-extrabold ${
                isDark ? "text-amber-300" : "text-amber-700"
              }`}
            >
              {item.badge}
            </span>
          )}
        </div>
        <div className="text-[10.5px] text-slate-500 truncate">{item.desc}</div>
      </div>
      <div
        className={`px-2.5 py-1 rounded-full text-[11px] font-extrabold flex items-center gap-1 shrink-0 ${
          isDark
            ? "bg-blue-500/20 text-sky-300"
            : "bg-[#EDF4FE] text-[#1254D3]"
        }`}
      >
        <span>+{item.pts}</span>
        <Star className="w-3 h-3 text-[#FBBF24] fill-[#FBBF24]" />
      </div>
    </div>
  );
}
