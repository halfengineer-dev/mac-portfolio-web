import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Building2,
  CheckCircle2,
  FileText,
  Flame,
  GraduationCap,
  HeartPulse,
  Landmark,
  LayoutGrid,
  Leaf,
  MapPin,
  Search,
  ShieldCheck,
  TrendingUp,
  User,
  X,
} from "lucide-react";
import { useSwairajPreviewStore } from "../store/swairajPreviewStore";
import { DEMO_PROFILES } from "../data/swairajDemoData";
import { searchEkPehalPublic } from "../services/ekPehalApi";

const TRENDING_TOPICS = [
  { id: "1", tag: "#CleanIndia", trending: true },
  { id: "2", tag: "#RoadSafety" },
  { id: "3", tag: "#DigitalIndia" },
  { id: "4", tag: "#FarmerSupport" },
  { id: "5", tag: "#SmartCities" },
  { id: "6", tag: "#EducationReform" },
  { id: "7", tag: "#WomenSafety", trending: true },
  { id: "8", tag: "#WaterCrisis" },
  { id: "9", tag: "#PublicTransport" },
  { id: "10", tag: "#GreenEnergy" },
  { id: "11", tag: "#AntiCorruption" },
  { id: "12", tag: "#RuralDevelopment" },
];

const BROWSE_CATEGORIES = [
  {
    id: "infra",
    title: "Infrastructure",
    query: "road",
    icon: Building2,
    iconBg: "#FFF0D6",
    darkIconBg: "rgba(245, 158, 11, 0.18)",
    iconColor: "#F59E0B",
    activeIssues: "1.2k Active Issues",
  },
  {
    id: "health",
    title: "Healthcare",
    query: "dispensary",
    icon: HeartPulse,
    iconBg: "#DCFCE7",
    darkIconBg: "rgba(16, 185, 129, 0.18)",
    iconColor: "#10B981",
    activeIssues: "850 Active Issues",
  },
  {
    id: "edu",
    title: "Education",
    query: "school",
    icon: GraduationCap,
    iconBg: "#DBEAFE",
    darkIconBg: "rgba(59, 130, 246, 0.18)",
    iconColor: "#3B82F6",
    activeIssues: "920 Active Issues",
  },
  {
    id: "gov",
    title: "Governance",
    query: "ward",
    icon: Landmark,
    iconBg: "#EDE9FE",
    darkIconBg: "rgba(124, 58, 237, 0.18)",
    iconColor: "#6D28D9",
    activeIssues: "2.1k Active Issues",
  },
  {
    id: "safety",
    title: "Safety",
    query: "water",
    icon: ShieldCheck,
    iconBg: "#DBEAFE",
    darkIconBg: "rgba(37, 99, 235, 0.18)",
    iconColor: "#2563EB",
    activeIssues: "540 Active Issues",
  },
  {
    id: "env",
    title: "Environment",
    query: "tree",
    icon: Leaf,
    iconBg: "#DCFCE7",
    darkIconBg: "rgba(22, 163, 74, 0.18)",
    iconColor: "#16A34A",
    activeIssues: "600 Active Issues",
  },
];

const SEARCH_TABS = [
  { key: "all", label: "All" },
  { key: "users", label: "Users" },
  { key: "leaders", label: "Leaders" },
  { key: "posts", label: "Posts" },
  { key: "issues", label: "Issues" },
];

function HighlightText({ text, highlight }) {
  const safeText = String(text || "");
  const q = String(highlight || "").trim().replace(/^#/, "");
  if (!safeText || q.length < 2) return <>{safeText}</>;
  const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const regex = new RegExp(`(${escaped})`, "gi");
  const parts = safeText.split(regex);
  return (
    <>
      {parts.map((part, idx) =>
        part.toLowerCase() === q.toLowerCase() ? (
          <span key={idx} className="font-extrabold text-[#FF9933]">
            {part}
          </span>
        ) : (
          <span key={idx}>{part}</span>
        )
      )}
    </>
  );
}

export default function EkPehalSearchScreen() {
  const store = useSwairajPreviewStore();
  const isDark = store.scheme === "dark";

  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState("all");
  const [showAllTrending, setShowAllTrending] = useState(false);
  const [liveResultsState, setLiveResultsState] = useState(null);
  const [searchingKey, setSearchingKey] = useState(null);

  const normalizedQuery = searchQuery.trim().replace(/^#/, "").toLowerCase();
  const isActiveSearch = normalizedQuery.length >= 2;
  const requestKey = isActiveSearch ? `${normalizedQuery}::${activeTab}` : "";

  const liveResults =
    liveResultsState?.key === requestKey ? liveResultsState.data : null;
  const isSearching = isActiveSearch && searchingKey === requestKey;

  useEffect(() => {
    if (!isActiveSearch) {
      return undefined;
    }

    const controller = new AbortController();
    const key = `${normalizedQuery}::${activeTab}`;
    const timer = setTimeout(async () => {
      setSearchingKey(key);
      try {
        const res = await searchEkPehalPublic({
          query: searchQuery.trim().replace(/^#/, ""),
          type: activeTab,
          limit: 20,
          signal: controller.signal,
        });
        if (!controller.signal.aborted) {
          setLiveResultsState({ key, data: res });
          setSearchingKey(null);
        }
      } catch {
        if (!controller.signal.aborted) {
          setLiveResultsState({ key, data: null });
          setSearchingKey(null);
        }
      }
    }, 280);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [searchQuery, normalizedQuery, activeTab, isActiveSearch]);

  // Local instant index combining loaded live/demo feed posts & profiles
  const localMatches = useMemo(() => {
    if (!isActiveSearch) {
      return { users: [], leaders: [], posts: [], issues: [] };
    }

    const q = normalizedQuery;
    const allPosts = [
      ...store.posts,
      ...Object.values(store.liveFeedByCategory || {}).flat(),
    ];
    const seenIds = new Set();
    const uniquePosts = allPosts.filter((p) => {
      if (!p?.id || seenIds.has(p.id)) return false;
      seenIds.add(p.id);
      return true;
    });

    const postHits = uniquePosts.filter((p) => {
      const text = [
        p.title,
        p.description,
        p.location,
        p.author?.name,
        p.author?.username,
        ...(p.hashtags || []),
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return text.includes(q);
    });

    const issues = postHits.filter(
      (p) => p.type === "issue" || p.originalType === "report" || /issue|pothole|water|road/i.test(p.title || "")
    );
    const posts = postHits.filter((p) => !issues.includes(p));

    const people = [
      ...Object.values(DEMO_PROFILES),
      ...uniquePosts.map((p) => p.author).filter(Boolean),
    ];
    const seenPeople = new Set();
    const uniquePeople = people.filter((person) => {
      const key = person?.id || person?.username || person?.name;
      if (!key || seenPeople.has(key)) return false;
      seenPeople.add(key);
      return true;
    });

    const matchingPeople = uniquePeople.filter((person) => {
      const hay = [
        person.name,
        person.username,
        person.role,
        person.constituency,
        person.bio,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });

    return {
      users: matchingPeople.filter((p) => p.userType !== "leader"),
      leaders: matchingPeople.filter((p) => p.userType === "leader"),
      posts,
      issues,
    };
  }, [isActiveSearch, normalizedQuery, store.posts, store.liveFeedByCategory]);

  const mergedResults = useMemo(() => {
    const users =
      liveResults?.users?.length > 0 ? liveResults.users : localMatches.users;
    const leaders =
      liveResults?.leaders?.length > 0 ? liveResults.leaders : localMatches.leaders;
    const posts =
      liveResults?.posts?.length > 0 ? liveResults.posts : localMatches.posts;
    const issues =
      liveResults?.issues?.length > 0 ? liveResults.issues : localMatches.issues;

    return { users, leaders, posts, issues };
  }, [liveResults, localMatches]);

  const sections = useMemo(() => {
    const out = [];
    if ((activeTab === "all" || activeTab === "users") && mergedResults.users.length) {
      out.push({ key: "users", title: "Citizens", items: mergedResults.users });
    }
    if ((activeTab === "all" || activeTab === "leaders") && mergedResults.leaders.length) {
      out.push({ key: "leaders", title: "Public Representatives", items: mergedResults.leaders });
    }
    if ((activeTab === "all" || activeTab === "posts") && mergedResults.posts.length) {
      out.push({ key: "posts", title: "Civic Posts", items: mergedResults.posts });
    }
    if ((activeTab === "all" || activeTab === "issues") && mergedResults.issues.length) {
      out.push({ key: "issues", title: "Civic Issues", items: mergedResults.issues });
    }
    return out;
  }, [activeTab, mergedResults]);

  const surfaceBg = isDark ? "#0F172A" : "#EDF3FB";
  const headingColor = isDark ? "#FFFFFF" : "#0B1B48";
  const subtextColor = isDark ? "#94A3B8" : "#64748B";
  const linkColor = isDark ? "#60A5FA" : "#1D64D8";
  const cardBg = isDark ? "rgba(20, 31, 58, 0.94)" : "rgba(255, 255, 255, 0.96)";
  const cardBorder = isDark ? "rgba(148, 163, 184, 0.16)" : "rgba(226, 232, 240, 0.95)";

  const visibleTrending = showAllTrending
    ? TRENDING_TOPICS
    : TRENDING_TOPICS.slice(0, 6);

  return (
    <div
      style={{
        background: isDark
          ? "linear-gradient(180deg, #0A1128 0%, #0F172A 55%, #111C44 100%)"
          : "linear-gradient(180deg, #EDF3FB 0%, #F7FAFF 55%, #EEF4FC 100%)",
      }}
      className="relative flex-1 min-h-0 flex flex-col overflow-hidden"
    >
      {/* Top-Right Patriotic Wave & Ashoka Chakra Watermark matching SearchScreen.tsx */}
      <div className="pointer-events-none absolute top-0 inset-x-0 h-[150px] overflow-hidden">
        <img
          src="/images/apps/swairaj/achievements-background.webp"
          alt=""
          className={`w-full h-full object-cover -scale-x-100 ${
            isDark ? "opacity-20" : "opacity-90"
          }`}
        />
        <img
          src="/images/apps/swairaj/chakra.png"
          alt=""
          className={`absolute -top-2 -right-3 w-32 h-32 object-contain ${
            isDark ? "opacity-10" : "opacity-[0.07]"
          }`}
        />
        <div
          style={{
            background: `linear-gradient(to bottom, transparent, ${surfaceBg})`,
          }}
          className="absolute inset-x-0 bottom-0 h-12"
        />
      </div>

      {/* Bottom Monument Skyline */}
      <img
        src="/images/apps/swairaj/welcome-bottom.webp"
        alt=""
        className={`pointer-events-none absolute bottom-0 inset-x-0 w-full h-16 object-cover object-top ${
          isDark ? "opacity-15" : "opacity-30"
        }`}
      />

      {/* Header */}
      <header className="relative z-10 flex items-center gap-3 px-4 pt-3 pb-3 shrink-0">
        <button
          type="button"
          onClick={store.goBack}
          aria-label="Go back"
          style={{
            backgroundColor: isDark ? "rgba(255,255,255,0.12)" : "rgba(255,255,255,0.92)",
            borderColor: isDark ? "rgba(255,255,255,0.16)" : "rgba(203, 213, 225, 0.75)",
          }}
          className="w-10 h-10 rounded-full border flex items-center justify-center shadow-xs shrink-0 cursor-pointer"
        >
          <ArrowLeft style={{ color: headingColor }} className="w-[18px] h-[18px]" />
        </button>

        <div className="min-w-0 flex-1">
          <h2
            style={{ color: headingColor }}
            className="text-[19px] font-extrabold tracking-tight leading-tight"
          >
            Search &amp; Discover
          </h2>
          <p style={{ color: subtextColor }} className="text-[11.5px] font-medium mt-0.5">
            Find what you&apos;re looking for
          </p>
        </div>
      </header>

      {/* Pill Search Input matching SearchInput.tsx */}
      <div className="relative z-10 px-4 pb-3 shrink-0">
        <div
          style={{ backgroundColor: cardBg, borderColor: cardBorder }}
          className="h-11 rounded-full border px-4 flex items-center gap-2.5 shadow-[0_4px_10px_rgba(15,23,42,0.06)]"
        >
          <Search
            style={{ color: isDark ? "#94A3B8" : "#334155" }}
            className="w-[18px] h-[18px] shrink-0"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search users, leaders, posts..."
            style={{ color: headingColor }}
            className="flex-1 bg-transparent text-[13px] font-medium outline-none placeholder:text-[#94A3B8]"
          />
          {searchQuery.length > 0 && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              aria-label="Clear search"
              style={{ color: subtextColor }}
              className="p-0.5 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Main Content: Idle vs Active Search */}
      {!isActiveSearch ? (
        <div className="relative z-10 flex-1 overflow-y-auto px-4 pb-16 space-y-5">
          {/* Trending Topics */}
          <section>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-1.5">
                <Flame className="w-5 h-5 text-[#F97316]" />
                <h3 style={{ color: headingColor }} className="text-[15.5px] font-extrabold">
                  Trending Topics
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowAllTrending((v) => !v)}
                style={{ color: linkColor }}
                className="flex items-center gap-1 text-[12px] font-bold cursor-pointer"
              >
                <span>{showAllTrending ? "Show Less" : "View All"}</span>
                {showAllTrending ? (
                  <ArrowUp className="w-3.5 h-3.5" />
                ) : (
                  <ArrowRight className="w-3.5 h-3.5" />
                )}
              </button>
            </div>

            <div className="flex flex-wrap gap-2">
              {visibleTrending.map((topic) =>
                topic.trending ? (
                  <button
                    key={topic.id}
                    type="button"
                    onClick={() => setSearchQuery(topic.tag.replace(/^#/, ""))}
                    style={{
                      background: "linear-gradient(to right, #FFA338, #FF781A)",
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-white text-[12px] font-bold shadow-xs cursor-pointer"
                  >
                    <TrendingUp className="w-3.5 h-3.5" />
                    <span>{topic.tag}</span>
                  </button>
                ) : (
                  <button
                    key={topic.id}
                    type="button"
                    onClick={() => setSearchQuery(topic.tag.replace(/^#/, ""))}
                    style={{
                      backgroundColor: cardBg,
                      borderColor: cardBorder,
                      color: headingColor,
                    }}
                    className="px-3.5 py-2 rounded-full border text-[12px] font-semibold shadow-2xs cursor-pointer"
                  >
                    {topic.tag}
                  </button>
                )
              )}
            </div>
          </section>

          {/* Browse Categories */}
          <section>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-1.5">
                <LayoutGrid style={{ color: headingColor }} className="w-4.5 h-4.5" />
                <h3 style={{ color: headingColor }} className="text-[15.5px] font-extrabold">
                  Browse Categories
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("issue");
                  setActiveTab("issues");
                }}
                style={{ color: linkColor }}
                className="flex items-center gap-1 text-[12px] font-bold cursor-pointer"
              >
                <span>All Issues</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {BROWSE_CATEGORIES.map((cat) => {
                const CatIcon = cat.icon;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      setSearchQuery(cat.query);
                      setActiveTab("all");
                    }}
                    style={{ backgroundColor: cardBg, borderColor: cardBorder }}
                    className="rounded-2xl border p-3 text-left flex flex-col items-start gap-2 shadow-xs cursor-pointer active:scale-[0.98] transition-transform"
                  >
                    <span
                      style={{
                        backgroundColor: isDark ? cat.darkIconBg : cat.iconBg,
                        color: cat.iconColor,
                      }}
                      className="w-9 h-9 rounded-xl flex items-center justify-center"
                    >
                      <CatIcon className="w-4.5 h-4.5" />
                    </span>
                    <div>
                      <div style={{ color: headingColor }} className="text-[13px] font-extrabold">
                        {cat.title}
                      </div>
                      <div style={{ color: subtextColor }} className="text-[10.5px] font-medium mt-0.5">
                        {cat.activeIssues}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        </div>
      ) : (
        <div className="relative z-10 flex-1 min-h-0 flex flex-col">
          {/* Search Filter Tabs matching SearchTabs.tsx */}
          <div
            style={{
              backgroundColor: isDark
                ? "rgba(15, 23, 42, 0.72)"
                : "rgba(255, 255, 255, 0.8)",
              borderColor: isDark
                ? "rgba(148, 163, 184, 0.14)"
                : "rgba(203, 213, 225, 0.55)",
            }}
            className="border-b px-3 flex items-center gap-1 overflow-x-auto shrink-0"
          >
            {SEARCH_TABS.map((tab) => {
              const isActive = activeTab === tab.key;
              const activeColor = isDark ? "#60A5FA" : "#0B2D6B";
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveTab(tab.key)}
                  style={{ color: isActive ? activeColor : subtextColor }}
                  className={`relative px-3.5 py-2.5 text-[12px] shrink-0 cursor-pointer ${
                    isActive ? "font-bold" : "font-semibold"
                  }`}
                >
                  {tab.label}
                  {isActive && (
                    <span
                      style={{ backgroundColor: activeColor }}
                      className="absolute bottom-0 inset-x-2.5 h-[2.5px] rounded-t-full"
                    />
                  )}
                </button>
              );
            })}
          </div>

          {/* Search Results */}
          <div className="flex-1 overflow-y-auto px-3.5 py-3 pb-14 space-y-3">
            {isSearching && sections.length === 0 ? (
              <div className="space-y-2.5">
                {[0, 1, 2].map((i) => (
                  <div
                    key={i}
                    style={{ backgroundColor: cardBg, borderColor: cardBorder }}
                    className="rounded-2xl border p-3.5 animate-pulse space-y-2"
                  >
                    <div
                      style={{ backgroundColor: isDark ? "#334155" : "#E2E8F0" }}
                      className="h-3.5 w-3/4 rounded"
                    />
                    <div
                      style={{ backgroundColor: isDark ? "#334155" : "#E2E8F0" }}
                      className="h-2.5 w-1/2 rounded"
                    />
                  </div>
                ))}
              </div>
            ) : sections.length === 0 ? (
              <div className="flex flex-col items-center justify-center text-center py-10 px-6">
                <img
                  src="/images/apps/swairaj/no-result.png"
                  alt="No results"
                  className="w-28 h-28 object-contain mb-2"
                />
                <div style={{ color: headingColor }} className="text-[15px] font-bold">
                  No results found
                </div>
                <p style={{ color: subtextColor }} className="text-[12px] mt-1">
                  Try different keywords or check your spelling
                </p>
              </div>
            ) : (
              sections.map((section) => (
                <div key={section.key} className="space-y-2">
                  <div className="flex items-center justify-between px-1">
                    <span style={{ color: headingColor }} className="text-[13px] font-extrabold">
                      {section.title}
                    </span>
                    <span
                      style={{
                        backgroundColor: isDark ? "rgba(96,165,250,0.16)" : "#E2E8F0",
                        color: headingColor,
                      }}
                      className="px-2 py-0.5 rounded-full text-[10.5px] font-bold"
                    >
                      {section.items.length}
                    </span>
                  </div>

                  {section.key === "users" || section.key === "leaders"
                    ? section.items.map((person) => {
                        const isFollowing = store.followingIds.includes(String(person.id));
                        return (
                          <div
                            key={person.id}
                            onClick={() =>
                              store.navigate("profile", {
                                selectedProfileId: String(person.id),
                              })
                            }
                            style={{ backgroundColor: cardBg, borderColor: cardBorder }}
                            className="rounded-2xl border p-3 flex items-center gap-3 shadow-xs cursor-pointer"
                          >
                            <div
                              style={{ backgroundColor: isDark ? "#0F172A" : "#EAF2FD" }}
                              className="relative w-10 h-10 rounded-full flex items-center justify-center shrink-0 overflow-hidden"
                            >
                              {person.image || person.avatar ? (
                                <img
                                  src={person.image || person.avatar}
                                  alt={person.name}
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <User
                                  style={{ color: isDark ? "#60A5FA" : "#1254D3" }}
                                  className="w-5 h-5"
                                />
                              )}
                              {(person.isVerified || person.verified) && (
                                <CheckCircle2 className="w-3.5 h-3.5 text-[#10B981] bg-white rounded-full absolute bottom-0 right-0" />
                              )}
                            </div>

                            <div className="flex-1 min-w-0">
                              <div
                                style={{ color: headingColor }}
                                className="text-[13px] font-bold truncate"
                              >
                                <HighlightText
                                  text={person.name || person.username || "Citizen"}
                                  highlight={searchQuery}
                                />
                              </div>
                              {(person.location || person.constituency) && (
                                <div
                                  style={{ color: subtextColor }}
                                  className="flex items-center gap-1 text-[10.5px] truncate mt-0.5"
                                >
                                  <MapPin className="w-3 h-3 shrink-0" />
                                  <span className="truncate">
                                    {person.constituency || person.location}
                                  </span>
                                </div>
                              )}
                            </div>

                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                store.toggleFollowProfile(String(person.id));
                              }}
                              style={{
                                borderColor: isFollowing ? cardBorder : "#1D64D8",
                                backgroundColor: isFollowing
                                  ? isDark
                                    ? "#334155"
                                    : "#E2E8F0"
                                  : "transparent",
                                color: isFollowing ? headingColor : "#1D64D8",
                              }}
                              className="px-3 py-1 rounded-full border text-[11px] font-bold shrink-0 cursor-pointer"
                            >
                              {isFollowing ? "Following" : "Follow"}
                            </button>
                          </div>
                        );
                      })
                    : section.items.map((post) => {
                        const isIssue = section.key === "issues";
                        return (
                          <button
                            key={post.id}
                            type="button"
                            onClick={() =>
                              store.navigate("post-detail", {
                                selectedPostId: post.id,
                              })
                            }
                            style={{ backgroundColor: cardBg, borderColor: cardBorder }}
                            className="w-full rounded-2xl border p-3 text-left flex items-start gap-2.5 shadow-xs cursor-pointer"
                          >
                            <span
                              style={{
                                backgroundColor: isIssue
                                  ? isDark
                                    ? "rgba(239,68,68,0.16)"
                                    : "#FEE2E2"
                                  : isDark
                                    ? "rgba(59,130,246,0.18)"
                                    : "#EFF6FF",
                                color: isIssue ? "#EF4444" : "#1D64D8",
                              }}
                              className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-0.5"
                            >
                              {isIssue ? (
                                <AlertCircle className="w-4 h-4" />
                              ) : (
                                <FileText className="w-4 h-4" />
                              )}
                            </span>
                            <div className="flex-1 min-w-0">
                              <div
                                style={{ color: headingColor }}
                                className="text-[13px] font-bold leading-snug line-clamp-2"
                              >
                                <HighlightText
                                  text={post.title || post.description || "Civic Update"}
                                  highlight={searchQuery}
                                />
                              </div>
                              <div
                                style={{ color: subtextColor }}
                                className="text-[11px] mt-1 truncate"
                              >
                                {post.location || post.author?.constituency || "Punjab"} ·{" "}
                                {post.timeAgo || "Recently"}
                              </div>
                            </div>
                          </button>
                        );
                      })}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
