import { useMemo, useState } from "react";
import {
  ArrowLeft,
  BadgeCheck,
  Briefcase,
  Calendar,
  CheckCircle2,
  ChevronRight,
  Heart,
  ListChecks,
  Mail,
  Megaphone,
  Pencil,
  Settings,
  Share2,
  ShieldAlert,
  ShieldCheck,
  Star,
  TrendingUp,
  Trophy,
  User,
  Users,
} from "lucide-react";
import { useSwairajPreviewStore } from "../store/swairajPreviewStore";
import { DEMO_PROFILES } from "../data/swairajDemoData";
import { EkPehalFeedPostCard } from "./EkPehalFeed";

function formatCompactCount(n) {
  const num = Number(n || 0);
  if (num >= 1000000) return `${(num / 1000000).toFixed(1).replace(/\.0$/, "")}M`;
  if (num >= 1000) return `${(num / 1000).toFixed(1).replace(/\.0$/, "")}k`;
  return String(num);
}

const REACH_BARS = [10, 16, 22, 28, 35, 42, 48];

export default function EkPehalProfileScreen() {
  const store = useSwairajPreviewStore();
  const isDark = store.scheme === "dark";

  const isOwnProfile =
    !store.isGuestMode &&
    (!store.selectedProfileId || store.selectedProfileId === "self");

  const profile = useMemo(() => {
    if (isOwnProfile) {
      const name = store.demoUser?.name || "Demo Citizen";
      const cleanHandle = name
        .toLowerCase()
        .replace(/[^a-z0-9]/g, "")
        .slice(0, 14) || "citizen";
      const roleLabel =
        store.demoUser?.role === "leader" ? "Civic Leader" : "Citizen Volunteer";

      return {
        id: "self",
        name,
        username: `@${cleanHandle}`,
        email: store.demoUser?.email || "demo@ekpehal.org",
        role: roleLabel,
        userType: store.demoUser?.role || "volunteer",
        constituency: "Ludhiana West · Ward 14",
        joinedLabel: "Joined Dec 2025",
        verified: true,
        impactPoints: store.impactPoints || 340,
        followers: 128,
        following: store.followingIds.length,
        issuesRaised: 3,
        issuesResolved: 2,
        totalSupport: 94 + store.posts.filter((p) => p.isSupported).length,
        totalReach: 1840,
        bio: "Active citizen participating in local civic discussions, reporting issues, and supporting community initiatives.",
        badges: ["Verified Citizen", "Active Contributor"],
      };
    }

    const demoMatch = DEMO_PROFILES[store.selectedProfileId];
    if (demoMatch) {
      return {
        ...demoMatch,
        joinedLabel: "Joined Oct 2025",
        issuesRaised: 6,
        issuesResolved: 4,
        totalSupport: Math.round((demoMatch.impactPoints || 400) * 0.65),
        totalReach: (demoMatch.followers || 200) * 14,
      };
    }

    const liveAuthor = store.posts.find(
      (p) =>
        p.author?.id === store.selectedProfileId ||
        p.authorId === store.selectedProfileId
    )?.author;

    if (liveAuthor) {
      return {
        id: liveAuthor.id,
        name: liveAuthor.name || "Citizen",
        username: liveAuthor.username || "@citizen",
        avatar: liveAuthor.avatar,
        role: liveAuthor.role || "Citizen",
        userType: liveAuthor.userType || "volunteer",
        constituency: liveAuthor.constituency || "Punjab",
        joinedLabel: "Active Member",
        verified: Boolean(liveAuthor.verified),
        impactPoints: 520,
        followers: 186,
        following: 42,
        issuesRaised: 4,
        issuesResolved: 2,
        totalSupport: 245,
        totalReach: 3420,
        bio: liveAuthor.constituency
          ? `Active civic contributor in ${liveAuthor.constituency}.`
          : "Active citizen contributor on Ek Pehal.",
        badges: ["Community Contributor"],
      };
    }

    return {
      ...DEMO_PROFILES["user-meera"],
      joinedLabel: "Joined Oct 2025",
      issuesRaised: 8,
      issuesResolved: 5,
      totalSupport: 960,
      totalReach: 8940,
    };
  }, [isOwnProfile, store.demoUser, store.impactPoints, store.followingIds.length, store.posts, store.selectedProfileId]);

  const isLeader = profile.userType === "leader";
  const tabs = isLeader
    ? [
        { id: "work", label: "Work", icon: Briefcase },
        { id: "posts", label: "Posts", icon: Megaphone },
        { id: "active", label: "Active", icon: Star },
        { id: "supported", label: "Supported", icon: Heart },
        { id: "badges", label: "Badges", icon: BadgeCheck },
      ]
    : [
        { id: "issues", label: "Issues", icon: ListChecks },
        { id: "posts", label: "Posts", icon: Megaphone },
        { id: "active", label: "Active", icon: Star },
        { id: "supported", label: "Supported", icon: Heart },
        { id: "badges", label: "Badges", icon: BadgeCheck },
      ];

  const [activeTab, setActiveTab] = useState(isOwnProfile ? "posts" : "issues");

  const profilePosts = useMemo(() => {
    if (isOwnProfile) {
      return store.posts.filter(
        (p) => p.authorId === "self" || p.isUserCreated || p.author?.id === "self"
      );
    }
    return store.posts.filter(
      (p) => p.authorId === profile.id || p.author?.id === profile.id
    );
  }, [isOwnProfile, store.posts, profile.id]);

  const supportedPosts = useMemo(
    () => store.posts.filter((p) => p.isSupported).slice(0, 6),
    [store.posts]
  );

  const tabItems =
    activeTab === "supported"
      ? supportedPosts
      : activeTab === "issues"
        ? profilePosts.filter((p) => p.type === "issue" || p.originalType === "report")
        : profilePosts;

  const isFollowing = store.followingIds.includes(profile.id);
  const contributionScore = Number(profile.impactPoints || 0);
  const scorePct = Math.min(100, Math.max(8, Math.round((contributionScore / 2000) * 100)));
  const scoreLevel =
    contributionScore >= 1400 ? "Leader" : contributionScore >= 500 ? "Active" : "Beginner";

  const surfaceBg = isDark ? "#0F172A" : "#F2F6FC";
  const cardBg = isDark ? "#1E293B" : "#FFFFFF";
  const cardBorder = isDark ? "rgba(148,163,184,0.18)" : "#E2E8F0";
  const headingColor = isDark ? "#FFFFFF" : "#0B1B48";
  const mutedColor = isDark ? "#94A3B8" : "#64748B";

  return (
    <div
      style={{ backgroundColor: surfaceBg }}
      className="relative flex-1 min-h-0 flex flex-col overflow-hidden"
    >
      {/* Top Cultural Scenic Background matching ProfileScreen.tsx */}
      <div className="pointer-events-none absolute top-0 inset-x-0 h-[155px] overflow-hidden">
        <img
          src="/images/apps/swairaj/achievements-background.webp"
          alt=""
          className={`w-full h-full object-cover ${isDark ? "opacity-15" : "opacity-95"}`}
        />
        <div
          style={{
            background: isDark
              ? "linear-gradient(to bottom, rgba(15,23,42,0.15), #0F172A)"
              : "linear-gradient(to bottom, rgba(242,246,252,0.08), #F2F6FC)",
          }}
          className="absolute inset-x-0 bottom-0 h-16"
        />
      </div>

      {/* Transparent Brand Header matching ProfileScreen.tsx */}
      <header className="relative z-10 flex items-center justify-between px-3.5 pt-2.5 pb-1.5 shrink-0">
        <button
          type="button"
          onClick={store.goBack}
          aria-label="Go back"
          style={{
            backgroundColor: isDark ? "rgba(255,255,255,0.12)" : "rgba(255,255,255,0.92)",
            borderColor: isDark ? "rgba(255,255,255,0.16)" : "rgba(203,213,225,0.75)",
          }}
          className="w-9 h-9 rounded-full border flex items-center justify-center shadow-xs cursor-pointer"
        >
          <ArrowLeft style={{ color: headingColor }} className="w-[18px] h-[18px]" />
        </button>

        <div className="flex items-center gap-2">
          <img
            src="/images/apps/swairaj/feed-logo.webp"
            alt="Ek Pehal"
            className="w-7 h-7 object-contain"
          />
          <div>
            <div
              style={{ color: headingColor }}
              className="text-[14.5px] font-extrabold leading-tight"
            >
              Ek Pehal
            </div>
            <div className="flex items-center gap-1">
              <span className="w-2 h-[1.5px] rounded-full bg-[#FF9933]" />
              <span
                style={{ color: isDark ? "#CBD5E1" : "#64748B" }}
                className="text-[9px] font-semibold"
              >
                Voice of Nation
              </span>
              <span className="w-2 h-[1.5px] rounded-full bg-[#138808]" />
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => store.navigate("settings")}
          aria-label="Settings"
          style={{
            backgroundColor: isDark ? "rgba(255,255,255,0.12)" : "rgba(255,255,255,0.92)",
            borderColor: isDark ? "rgba(255,255,255,0.16)" : "rgba(203,213,225,0.75)",
          }}
          className="w-9 h-9 rounded-full border flex items-center justify-center shadow-xs cursor-pointer"
        >
          <Settings style={{ color: headingColor }} className="w-[17px] h-[17px]" />
        </button>
      </header>

      {/* Scrollable Body */}
      <div className="relative z-10 flex-1 overflow-y-auto px-3.5 pb-14 space-y-3">
        {/* Identity Hero Block */}
        <div className="flex flex-col items-center text-center pt-1">
          <div className="relative">
            <div
              style={{
                borderColor: isDark ? "rgba(96,165,250,0.35)" : "rgba(147,197,253,0.75)",
                backgroundColor: isDark ? "#1E293B" : "#FFFFFF",
              }}
              className="w-20 h-20 rounded-full p-1 border-[2.5px] shadow-md flex items-center justify-center overflow-hidden"
            >
              {profile.avatar ? (
                <img
                  src={profile.avatar}
                  alt={profile.name}
                  className="w-full h-full rounded-full object-cover"
                />
              ) : (
                <div
                  style={{ backgroundColor: isDark ? "#0F172A" : "#EAF2FD" }}
                  className="w-full h-full rounded-full flex items-center justify-center"
                >
                  <User className={`w-9 h-9 ${isDark ? "text-sky-400" : "text-[#123E8A]"}`} />
                </div>
              )}
            </div>

            {profile.verified && (
              <span className="absolute -top-0.5 -right-0.5 w-6 h-6 rounded-full bg-white flex items-center justify-center shadow-xs">
                <CheckCircle2 className="w-4 h-4 text-[#165AD3]" />
              </span>
            )}

            {isOwnProfile && (
              <button
                type="button"
                onClick={() => store.showNotice("Profile photo editing disabled in preview")}
                aria-label="Edit avatar"
                className="absolute bottom-0 right-0 w-6 h-6 rounded-full bg-[#1254D3] text-white border-2 border-white flex items-center justify-center shadow-sm cursor-pointer"
              >
                <Pencil className="w-3 h-3" />
              </button>
            )}
          </div>

          <h2 style={{ color: headingColor }} className="mt-2.5 text-[18px] font-extrabold tracking-tight">
            {profile.name}
          </h2>

          {/* Role Chip Pill */}
          <div
            style={{
              backgroundColor: isDark ? "rgba(59,130,246,0.2)" : "#DCEAFB",
              color: isDark ? "#93C5FD" : "#1254D3",
            }}
            className="mt-1 inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold"
          >
            <BadgeCheck className="w-3.5 h-3.5" />
            <span>{profile.role}</span>
          </div>

          {/* Meta Info Row */}
          <div
            style={{ color: isDark ? "#CBD5E1" : "#475569" }}
            className="mt-2 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-[10.5px] font-medium"
          >
            <span className="inline-flex items-center gap-1">
              <Calendar className="w-3 h-3 opacity-75" />
              {profile.joinedLabel || "Joined Dec 2025"}
            </span>
            <span className="opacity-40">|</span>
            <span className="inline-flex items-center gap-1 truncate max-w-[170px]">
              <Mail className="w-3 h-3 opacity-75 shrink-0" />
              <span className="truncate">{profile.email || profile.username}</span>
            </span>
          </div>

          {/* Action Row: Edit Profile / Follow + Share */}
          <div className="w-full flex items-center gap-2 mt-3">
            {isOwnProfile ? (
              <button
                type="button"
                onClick={() => store.showNotice("Profile edit is read-only in preview")}
                style={{
                  background: "linear-gradient(to right, #1657CF, #09327D)",
                }}
                className="flex-1 h-9.5 rounded-xl text-white text-[12.5px] font-bold flex items-center justify-center gap-1.5 shadow-sm cursor-pointer"
              >
                <Pencil className="w-3.5 h-3.5" />
                <span>Edit Profile</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => store.toggleFollowProfile(profile.id)}
                style={
                  isFollowing
                    ? { backgroundColor: cardBg, borderColor: cardBorder, color: headingColor }
                    : { background: "linear-gradient(to right, #1657CF, #09327D)", color: "#FFFFFF" }
                }
                className={`flex-1 h-9.5 rounded-xl text-[12.5px] font-bold flex items-center justify-center gap-1.5 shadow-sm cursor-pointer ${
                  isFollowing ? "border" : ""
                }`}
              >
                <span>{isFollowing ? "Following" : "Follow Citizen"}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => store.showNotice(`Share link copied: ekpehal://profile/${profile.id}`)}
              aria-label="Share profile"
              style={{ backgroundColor: cardBg, borderColor: cardBorder, color: headingColor }}
              className="w-9.5 h-9.5 rounded-xl border flex items-center justify-center shadow-xs cursor-pointer"
            >
              <Share2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Identity Verification Card */}
        <div
          style={{
            backgroundColor: isDark ? cardBg : profile.verified ? "#F0FDF4" : "#FFFFFF",
            borderColor: profile.verified ? "#86EFAC" : cardBorder,
          }}
          className="rounded-2xl border p-3 flex items-center gap-2.5 shadow-xs"
        >
          <div
            style={{
              backgroundColor: isDark
                ? "#0F172A"
                : profile.verified
                  ? "#DCFCE7"
                  : "#EEF4FE",
            }}
            className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
          >
            {profile.verified ? (
              <ShieldCheck className="w-4.5 h-4.5 text-[#138808]" />
            ) : (
              <ShieldAlert className="w-4.5 h-4.5 text-[#165AD3]" />
            )}
          </div>
          <div className="flex-1 min-w-0">
            <div style={{ color: headingColor }} className="text-[12px] font-bold">
              Identity Verification{" "}
              <span className={profile.verified ? "text-[#138808]" : "text-[#F59E0B]"}>
                • {profile.verified ? "Verified" : "Pending"}
              </span>
            </div>
            <div style={{ color: mutedColor }} className="text-[10.5px] leading-snug mt-0.5">
              {profile.verified
                ? "Verified citizen identity (Demo preview lock)"
                : "Get your verified badge to increase authority."}
            </div>
          </div>
          {profile.verified && (
            <div
              style={{ backgroundColor: isDark ? "rgba(19,136,8,0.2)" : "#DCFCE7" }}
              className="w-7 h-7 rounded-full flex items-center justify-center shrink-0"
            >
              <CheckCircle2 className="w-3.5 h-3.5 text-[#138808]" />
            </div>
          )}
        </div>

        {/* Compact Social Strip (Followers • Posts • Following) */}
        <div
          style={{ backgroundColor: cardBg, borderColor: cardBorder }}
          className="rounded-2xl border py-2.5 grid grid-cols-3 divide-x divide-slate-200/70 shadow-xs"
        >
          {[
            { label: "Followers", value: formatCompactCount(profile.followers) },
            { label: "Posts", value: String(profilePosts.length) },
            { label: "Following", value: formatCompactCount(profile.following) },
          ].map((stat) => (
            <div key={stat.label} className="text-center px-2">
              <div style={{ color: headingColor }} className="text-[15px] font-extrabold tabular-nums">
                {stat.value}
              </div>
              <div style={{ color: mutedColor }} className="text-[10px] font-medium">
                {stat.label}
              </div>
            </div>
          ))}
        </div>

        {/* 3 Metric Cards */}
        <div className="grid grid-cols-3 gap-2">
          {[
            {
              label: "Issues Raised",
              value: profile.issuesRaised ?? 3,
              icon: Users,
              color: "#165AD3",
            },
            {
              label: "Resolved",
              value: profile.issuesResolved ?? 2,
              icon: CheckCircle2,
              color: "#16A34A",
            },
            {
              label: "Total Support",
              value: formatCompactCount(profile.totalSupport ?? 94),
              icon: Star,
              color: "#F59E0B",
            },
          ].map((m) => {
            const IconComp = m.icon;
            return (
              <div
                key={m.label}
                style={{ backgroundColor: cardBg, borderColor: cardBorder }}
                className="rounded-2xl border p-2.5 flex flex-col items-center text-center shadow-xs"
              >
                <IconComp style={{ color: m.color }} className="w-4.5 h-4.5 mb-1" />
                <div style={{ color: headingColor }} className="text-[14.5px] font-extrabold tabular-nums">
                  {m.value}
                </div>
                <div style={{ color: mutedColor }} className="text-[9.5px] font-semibold leading-tight mt-0.5">
                  {m.label}
                </div>
              </div>
            );
          })}
        </div>

        {/* Total Reach Card */}
        <button
          type="button"
          onClick={() => store.navigate("civic-activity")}
          style={{
            background: isDark
              ? "linear-gradient(135deg, #152344, #1B2D56)"
              : "linear-gradient(135deg, #EEF5FE, #FAFCFF)",
            borderColor: isDark ? cardBorder : "rgba(186,215,248,0.8)",
          }}
          className="w-full rounded-2xl border p-3 text-left shadow-xs cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <TrendingUp className={`w-4 h-4 ${isDark ? "text-sky-400" : "text-[#0B2D6B]"}`} />
              <span style={{ color: headingColor }} className="text-[12.5px] font-extrabold">
                Total Reach
              </span>
            </div>
            <ChevronRight style={{ color: mutedColor }} className="w-4 h-4" />
          </div>
          <div className="mt-2 flex items-end justify-between gap-3">
            <div style={{ color: headingColor }} className="text-[22px] font-extrabold tabular-nums leading-none">
              {formatCompactCount(profile.totalReach ?? 1840)}
            </div>
            <div className="flex items-end gap-1.5 h-10">
              {REACH_BARS.map((h, i) => (
                <span
                  key={h}
                  style={{
                    height: `${Math.round(h * 0.78)}px`,
                    backgroundColor: isDark
                      ? `rgba(96,165,250,${0.25 + i * 0.11})`
                      : ["#E2EEFD", "#CEE2FC", "#B4D3FA", "#94BFF8", "#6BA5F4", "#3E87EF", "#1D64D8"][i],
                  }}
                  className="w-2.5 rounded-t-sm"
                />
              ))}
            </div>
          </div>
        </button>

        {/* Civic Contribution Score Card */}
        <div
          style={{ backgroundColor: cardBg, borderColor: cardBorder }}
          className="rounded-2xl border p-3 space-y-2 shadow-xs"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <Trophy className={`w-4 h-4 ${isDark ? "text-sky-400" : "text-[#165AD3]"}`} />
              <span style={{ color: headingColor }} className="text-[12px] font-extrabold">
                Civic Contribution Score
              </span>
            </div>
            <span
              style={{
                backgroundColor: isDark ? "rgba(59,130,246,0.2)" : "#DCEAFB",
                color: isDark ? "#93C5FD" : "#1254D3",
              }}
              className="px-2 py-0.5 rounded-full text-[10px] font-bold"
            >
              {scoreLevel}
            </span>
          </div>

          <div style={{ color: headingColor }} className="text-[18px] font-extrabold tabular-nums">
            {contributionScore.toLocaleString()} <span className="text-[11px] font-semibold opacity-65">PTS</span>
          </div>

          <div
            style={{ backgroundColor: isDark ? "#334155" : "#E5ECF5" }}
            className="h-2 rounded-full overflow-hidden"
          >
            <div
              style={{ width: `${scorePct}%` }}
              className="h-full rounded-full bg-[#1661E5]"
            />
          </div>

          <div className="flex items-center justify-between text-[10px]">
            {["Beginner", "Active", "Leader"].map((lvl) => (
              <span
                key={lvl}
                style={{
                  color:
                    scoreLevel === lvl
                      ? isDark
                        ? "#60A5FA"
                        : "#1661E5"
                      : mutedColor,
                }}
                className={scoreLevel === lvl ? "font-bold" : "font-medium"}
              >
                {lvl}
              </span>
            ))}
          </div>
        </div>

        {/* Pill Filter Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            const TabIcon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                style={{
                  backgroundColor: active ? "#0F52BA" : cardBg,
                  borderColor: active ? "#0F52BA" : cardBorder,
                  color: active ? "#FFFFFF" : headingColor,
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-[11.5px] font-bold shrink-0 cursor-pointer shadow-2xs"
              >
                <TabIcon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Tab Content */}
        {activeTab === "badges" ? (
          <div className="grid grid-cols-2 gap-2">
            {(profile.badges || ["Active Citizen", "Civic Voice"]).map((b) => (
              <div
                key={b}
                style={{ backgroundColor: cardBg, borderColor: cardBorder }}
                className="rounded-2xl border p-3 flex items-center gap-2 shadow-xs"
              >
                <span className="w-8 h-8 rounded-xl bg-[#EEF4FE] text-[#1254D3] flex items-center justify-center shrink-0">
                  <BadgeCheck className="w-4 h-4" />
                </span>
                <span style={{ color: headingColor }} className="text-[11.5px] font-bold leading-tight">
                  {b}
                </span>
              </div>
            ))}
          </div>
        ) : tabItems.length > 0 ? (
          <div className="space-y-2.5">
            {tabItems.map((p) => (
              <EkPehalFeedPostCard key={p.id} post={p} />
            ))}
          </div>
        ) : (
          <div
            style={{ backgroundColor: cardBg, borderColor: cardBorder }}
            className="rounded-2xl border p-5 flex flex-col items-center text-center shadow-xs"
          >
            <img
              src="/images/apps/swairaj/civicactivity-nodata.webp"
              alt="No posts yet"
              className="w-24 h-20 object-contain mb-2"
            />
            <div style={{ color: headingColor }} className="text-[13px] font-bold">
              No {activeTab} yet
            </div>
            <p style={{ color: mutedColor }} className="text-[11px] mt-1">
              Updates shared in this category will appear here.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
