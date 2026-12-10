import { useEffect, useState } from "react";
import {
  Bell,
  Bookmark,
  CheckCircle2,
  Compass,
  Flag,
  Flame,
  Heart,
  Home,
  Landmark,
  LogIn,
  MapPin,
  Menu,
  MessageSquare,
  MessageSquareText,
  MoreHorizontal,
  PenLine,
  RefreshCw,
  Repeat2,
  Search,
  Share,
  Star,
  X,
} from "lucide-react";
import { DEMO_PROFILES, FEED_CATEGORIES } from "../data/swairajDemoData";
import { useSwairajPreviewStore } from "../store/swairajPreviewStore";
import EkPehalSidebarDrawer from "./EkPehalSidebarDrawer";

const AVATAR_PALETTES = [
  { bg: "#FDE8D7", bgDark: "rgba(234, 88, 12, 0.25)", text: "#9A3412", textDark: "#FDBA74" },
  { bg: "#E0ECFF", bgDark: "rgba(29, 100, 216, 0.25)", text: "#0D3B82", textDark: "#93C5FD" },
  { bg: "#DCFCE7", bgDark: "rgba(22, 163, 74, 0.25)", text: "#166534", textDark: "#86EFAC" },
  { bg: "#EDE9FE", bgDark: "rgba(124, 58, 237, 0.25)", text: "#5B21B6", textDark: "#C4B5FD" },
];

const CATEGORY_ICONS = {
  "for-you": Star,
  trending: Flame,
  issues: Flag,
  local: MapPin,
};

function getAvatarPalette(name = "C", isDark = false) {
  const idx = name.charCodeAt(0) % AVATAR_PALETTES.length;
  const p = AVATAR_PALETTES[idx];
  return {
    bg: isDark ? p.bgDark : p.bg,
    text: isDark ? p.textDark : p.text,
  };
}

function getInitials(name = "Citizen") {
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
}

export function EkPehalFeedScreen() {
  const store = useSwairajPreviewStore();
  const fetchLiveFeed = useSwairajPreviewStore((s) => s.fetchLiveFeed);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const isDark = store.scheme === "dark";
  const unreadCount = store.notifications.filter((n) => n.unread).length;

  // Guest users only see For You and Trending tabs (matching FeedScreen.tsx)
  const visibleCategories = store.isGuestMode
    ? FEED_CATEGORIES.filter((c) => c.id === "for-you" || c.id === "trending")
    : FEED_CATEGORIES;

  const activeCategory = visibleCategories.some((c) => c.id === store.activeCategory)
    ? store.activeCategory
    : "for-you";

  useEffect(() => {
    fetchLiveFeed(activeCategory);
  }, [activeCategory, fetchLiveFeed]);

  const categoryLivePosts = store.liveFeedByCategory[activeCategory];
  const localReports = store.posts.filter((p) => p.isLocalDemoReport);

  const visiblePosts =
    store.activeTab === "goodwork"
      ? store.posts.filter((p) => p.type === "good_work" || p.type === "leader")
      : Array.isArray(categoryLivePosts) && categoryLivePosts.length > 0
        ? [
            ...(activeCategory === "issues" ? localReports : []),
            ...categoryLivePosts,
          ]
        : store.posts.filter((p) => {
            if (activeCategory === "for-you") return true;
            return p.category === activeCategory || p.type === activeCategory;
          });

  const showHeroBanner =
    store.activeTab === "home" &&
    activeCategory === "for-you" &&
    !store.heroBannerDismissed;

  return (
    <div
      style={{
        background: isDark
          ? "linear-gradient(180deg, #0A1128 0%, #0F172A 55%, #111C44 100%)"
          : "linear-gradient(180deg, #EAF2FB 0%, #F2F7FD 50%, #EBF3FC 100%)",
      }}
      className="relative flex-1 min-h-0 flex flex-col overflow-hidden"
    >
      {/* Top Header matching FeedHeader.tsx + CategoryTabs.tsx */}
      <header
        style={{
          backgroundColor: isDark
            ? "rgba(10, 17, 40, 0.96)"
            : "rgba(234, 242, 251, 0.96)",
        }}
        className="shrink-0 z-20 backdrop-blur-md"
      >
        <div className="flex items-center justify-between px-3.5 pt-2 pb-1.5">
          {/* Left: Menu */}
          <div className="w-[74px] flex items-center justify-start">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open civic menu"
              className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                isDark ? "hover:bg-white/10" : "hover:bg-black/5"
              }`}
            >
              <Menu
                className={`w-[22px] h-[22px] ${
                  isDark ? "text-slate-100" : "text-[#0B1B48]"
                }`}
              />
            </button>
          </div>

          {/* Center: Emblem + Ek Pehal + Voice of Nation */}
          <div className="flex items-center gap-2">
            <img
              src="/images/apps/swairaj/feed-logo.webp"
              alt="Ek Pehal"
              className="w-8 h-8 object-contain shrink-0"
            />
            <div className="flex flex-col items-start">
              <span
                className={`text-[16px] font-extrabold tracking-[-0.02em] leading-[1.15] ${
                  isDark ? "text-white" : "text-[#0B1B48]"
                }`}
              >
                {store.activeTab === "goodwork" ? "Explore" : "Ek Pehal"}
              </span>
              <span
                className={`text-[10px] font-medium leading-[1.2] ${
                  isDark ? "text-slate-400" : "text-[#475569]"
                }`}
              >
                {store.activeTab === "goodwork" ? "Good Work" : "Voice of Nation"}
              </span>
            </div>
          </div>

          {/* Right: Sign In pill (Guest) or Search + Bell (Signed-in Demo Citizen) */}
          <div className="w-[74px] flex items-center justify-end">
            {store.isGuestMode ? (
              <button
                type="button"
                onClick={() => store.navigate("guest-auth")}
                className={`px-3 py-1.5 rounded-full text-[11.5px] font-bold text-white shadow-sm transition-opacity hover:opacity-90 cursor-pointer ${
                  isDark ? "bg-[#2563EB]" : "bg-[#0D3B82]"
                }`}
              >
                Sign In
              </button>
            ) : (
              <div className="flex items-center gap-0.5">
                <button
                  type="button"
                  onClick={() => store.navigate("search")}
                  aria-label="Search civic feed"
                  className={`p-1.5 rounded-full cursor-pointer ${
                    isDark ? "hover:bg-white/10" : "hover:bg-black/5"
                  }`}
                >
                  <Search
                    className={`w-[18px] h-[18px] ${
                      isDark ? "text-slate-100" : "text-[#0B1B48]"
                    }`}
                  />
                </button>
                <button
                  type="button"
                  onClick={() => store.navigate("notifications")}
                  aria-label="Notifications"
                  className={`relative p-1.5 rounded-full cursor-pointer ${
                    isDark ? "hover:bg-white/10" : "hover:bg-black/5"
                  }`}
                >
                  <Bell
                    className={`w-[18px] h-[18px] ${
                      isDark ? "text-slate-100" : "text-[#0B1B48]"
                    }`}
                  />
                  {unreadCount > 0 && (
                    <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-red-500 ring-1 ring-white" />
                  )}
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Category Tabs */}
        {store.activeTab === "home" && (
          <div
            className={`px-3.5 pt-1 pb-2 ${
              store.isGuestMode
                ? "grid grid-cols-2 gap-2"
                : "flex items-center gap-1.5 overflow-x-auto"
            }`}
          >
            {visibleCategories.map((cat) => {
              const active = activeCategory === cat.id;
              const CatIcon = CATEGORY_ICONS[cat.id] || Star;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => store.setActiveCategory(cat.id)}
                  className={`flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-full text-[12px] border transition-all shrink-0 cursor-pointer ${
                    active
                      ? isDark
                        ? "bg-[#1D64D8] text-white border-[#3B82F6] font-bold shadow-[0_3px_8px_rgba(29,100,216,0.28)]"
                        : "bg-[#0D3B82] text-white border-[#0D3B82] font-bold shadow-[0_3px_8px_rgba(13,59,130,0.22)]"
                      : isDark
                        ? "bg-white/[0.08] text-slate-200 border-white/12 font-semibold"
                        : "bg-white/92 text-[#1E293B] border-slate-300/70 font-semibold shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
                  }`}
                >
                  <CatIcon className="w-[13px] h-[13px] shrink-0" />
                  <span>{cat.label}</span>
                </button>
              );
            })}

            {!store.isGuestMode && (
              <button
                type="button"
                onClick={() => store.navigate("governance")}
                className="flex items-center gap-1 px-3 py-1.5 rounded-full text-[11.5px] font-bold shrink-0 bg-[#FF9933]/15 text-[#E85D04] border border-[#FF9933]/35 cursor-pointer"
              >
                <Landmark className="w-3 h-3" />
                <span>Governance</span>
              </button>
            )}
          </div>
        )}
      </header>

      {/* Scrollable Feed */}
      <div
        className={`flex-1 overflow-y-auto space-y-3 ${
          store.isGuestMode ? "pb-[138px]" : "pb-[86px]"
        }`}
      >
        {/* Edge-to-Edge Hero Banner ("Together for a Better India") */}
        {showHeroBanner && (
          <div className="relative w-full h-[130px] overflow-hidden">
            <img
              src="/images/apps/swairaj/feed-top.webp"
              alt="Together for a Better India — Share, Discuss, Create Change"
              className="w-full h-full object-cover object-center scale-[1.06]"
            />
            <button
              type="button"
              onClick={store.dismissHeroBanner}
              aria-label="Dismiss banner"
              className="absolute top-2 right-2.5 w-6 h-6 rounded-full bg-slate-900/35 hover:bg-slate-900/55 text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        <div className="px-3.5 space-y-3 pt-0.5">
          {store.feedLoading && visiblePosts.length === 0 ? (
            <FeedLoadingSkeleton isDark={isDark} />
          ) : (
            <>
              {store.feedLoading && (
                <div
                  className={`flex items-center justify-center gap-1.5 py-1 text-[11px] font-medium ${
                    isDark ? "text-sky-400" : "text-[#1D64D8]"
                  }`}
                >
                  <RefreshCw className="w-3 h-3 animate-spin" />
                  <span>Syncing live Ek Pehal feed...</span>
                </div>
              )}
              {visiblePosts.map((post) => (
                <EkPehalFeedPostCard key={post.id} post={post} />
              ))}
            </>
          )}
        </div>
      </div>

      {/* Bottom Overlay Stack: Guest Sign-In Banner / Compose FAB + Floating Pill Bottom Nav */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-30 flex flex-col">
        {store.isGuestMode ? (
          <div className="pointer-events-auto mx-3.5 mb-2 rounded-[12px] bg-[#16346B] px-3.5 py-2.5 flex items-center justify-between gap-2.5 shadow-[0_6px_18px_rgba(11,27,72,0.28)]">
            <div className="flex items-center gap-2.5 min-w-0">
              <LogIn className="w-[17px] h-[17px] text-white/90 shrink-0" />
              <span className="text-[11.5px] font-medium text-white leading-tight">
                Sign in to support and report issues
              </span>
            </div>
            <button
              type="button"
              onClick={() => store.navigate("signup")}
              className="px-3 py-1.5 rounded-[8px] bg-[#F7A633] hover:bg-[#F59E0B] text-white text-[11.5px] font-bold shrink-0 shadow-xs transition-colors cursor-pointer"
            >
              Join Now
            </button>
          </div>
        ) : (
          <div className="flex justify-end px-4 mb-2.5">
            <button
              type="button"
              onClick={() => store.navigate("report")}
              aria-label="Create Civic Report"
              style={{
                background: "linear-gradient(135deg, #1D64D8 0%, #0D47A1 100%)",
              }}
              className="pointer-events-auto w-12 h-12 rounded-full text-white shadow-[0_6px_16px_rgba(13,71,161,0.35)] flex items-center justify-center active:scale-95 transition-transform cursor-pointer"
            >
              <PenLine className="w-5 h-5" />
            </button>
          </div>
        )}

        <EkPehalBottomNav />
      </div>

      {/* Sidebar Drawer matching SidebarContent.tsx */}
      <EkPehalSidebarDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
      />
    </div>
  );
}

function FeedLoadingSkeleton({ isDark }) {
  return (
    <div className="space-y-3">
      {[1, 2].map((i) => (
        <div
          key={i}
          className={`rounded-[20px] border p-4 space-y-3 animate-pulse ${
            isDark ? "bg-[#131F37] border-white/10" : "bg-white border-slate-200"
          }`}
        >
          <div className="flex items-center gap-2.5">
            <div className={`w-10 h-10 rounded-full ${isDark ? "bg-slate-700" : "bg-slate-200"}`} />
            <div className="space-y-1.5 flex-1">
              <div className={`h-3 w-32 rounded ${isDark ? "bg-slate-700" : "bg-slate-200"}`} />
              <div className={`h-2.5 w-24 rounded ${isDark ? "bg-slate-700" : "bg-slate-200"}`} />
            </div>
          </div>
          <div className={`h-3 w-3/4 rounded ${isDark ? "bg-slate-700" : "bg-slate-200"}`} />
          <div className={`h-32 w-full rounded-[14px] ${isDark ? "bg-slate-700" : "bg-slate-200"}`} />
        </div>
      ))}
    </div>
  );
}

export function EkPehalFeedPostCard({ post }) {
  const store = useSwairajPreviewStore();
  const isDark = store.scheme === "dark";
  const author =
    post.author || DEMO_PROFILES[post.authorId] || DEMO_PROFILES["user-meera"];
  const isSaved = store.savedPostIds.includes(post.id);
  const avatarPalette = getAvatarPalette(author.name, isDark);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  const metaLine = [author.role, post.location || author.constituency, post.timeAgo]
    .filter(Boolean)
    .join(" • ");

  return (
    <article
      className={`rounded-[20px] border overflow-hidden shadow-[0_2px_8px_rgba(15,23,42,0.04)] ${
        isDark
          ? "bg-[#131F37] border-white/[0.08]"
          : "bg-white border-slate-300/55"
      }`}
    >
      {/* Card Header matching FeedCardPrimitives.tsx */}
      <div className="flex items-center justify-between gap-2 px-4 pt-3.5 pb-2">
        <button
          type="button"
          onClick={() =>
            store.navigate("profile", { selectedProfileId: author.id })
          }
          className="flex items-center gap-2.5 text-left min-w-0 cursor-pointer"
        >
          {author.avatar && !avatarFailed ? (
            <img
              src={author.avatar}
              alt={author.name}
              onError={() => setAvatarFailed(true)}
              className="w-10 h-10 rounded-full object-cover shrink-0 bg-slate-200"
            />
          ) : (
            <div
              style={{
                backgroundColor: avatarPalette.bg,
                color: avatarPalette.text,
              }}
              className="w-10 h-10 rounded-full text-[13px] font-bold flex items-center justify-center shrink-0"
            >
              {getInitials(author.name)}
            </div>
          )}
          <div className="min-w-0">
            <div className="flex items-center gap-1">
              <span
                className={`font-bold text-[14px] truncate ${
                  isDark ? "text-slate-50" : "text-[#0B1B48]"
                }`}
              >
                {author.name}
              </span>
              {author.verified && (
                <CheckCircle2 className="w-3.5 h-3.5 text-[#1D9BF0] shrink-0" />
              )}
            </div>
            <div
              className={`text-[11px] truncate ${
                isDark ? "text-slate-400" : "text-[#64748B]"
              }`}
            >
              {metaLine}
            </div>
          </div>
        </button>

        <div className="flex items-center gap-1.5 shrink-0">
          {post.badge && (
            <span
              className={`px-2 py-0.5 rounded-full bg-red-500/12 text-[10px] font-bold ${
                isDark ? "text-red-300" : "text-red-600"
              }`}
            >
              {post.badge}
            </span>
          )}
          <button
            type="button"
            onClick={() => store.navigate("post-detail", { selectedPostId: post.id })}
            aria-label="Post options"
            className={`p-1 rounded-full cursor-pointer ${
              isDark ? "hover:bg-white/10" : "hover:bg-black/5"
            }`}
          >
            <MoreHorizontal
              className={`w-[18px] h-[18px] ${
                isDark ? "text-slate-400" : "text-[#1E3A8A]"
              }`}
            />
          </button>
        </div>
      </div>

      {/* Content */}
      <div
        onClick={() => store.navigate("post-detail", { selectedPostId: post.id })}
        className="px-4 pb-2.5 space-y-1.5 cursor-pointer"
      >
        {post.title && (
          <h4
            className={`font-bold text-[14px] leading-[1.35] ${
              isDark ? "text-white" : "text-[#0B1B48]"
            }`}
          >
            {post.title}
          </h4>
        )}
        {post.quote && (
          <blockquote
            className={`border-l-[3px] border-[#1D64D8] pl-2.5 py-1 rounded-r-lg italic text-[12px] ${
              isDark ? "bg-blue-500/10 text-slate-300" : "bg-slate-50 text-slate-700"
            }`}
          >
            "{post.quote}"
          </blockquote>
        )}
        {post.description && (
          <p
            className={`text-[12.5px] leading-[1.45] ${
              isDark ? "text-slate-200" : "text-[#0F172A]"
            }`}
          >
            {post.description}
          </p>
        )}
      </div>

      {post.image && !imgFailed && (
        <div
          onClick={() => store.navigate("post-detail", { selectedPostId: post.id })}
          className="px-4 pb-2.5 cursor-pointer"
        >
          <img
            src={post.image}
            alt={post.title || "Civic update"}
            onError={() => setImgFailed(true)}
            className={`w-full h-[148px] object-cover rounded-[14px] ${
              isDark ? "bg-slate-800" : "bg-slate-100"
            }`}
          />
        </div>
      )}

      {/* Interactive Poll */}
      {post.poll && (
        <div className="px-4 pb-2.5 space-y-1.5">
          <div
            className={`font-bold text-[12.5px] ${
              isDark ? "text-slate-100" : "text-[#0B1B48]"
            }`}
          >
            {post.poll.question}
          </div>
          {post.poll.options.map((opt) => {
            const voted = Boolean(post.poll.userVotedOptionId);
            const isChoice = post.poll.userVotedOptionId === opt.id;
            const pct = post.poll.totalVotes
              ? Math.round((opt.votes / post.poll.totalVotes) * 100)
              : 0;
            return (
              <button
                key={opt.id}
                type="button"
                disabled={voted}
                onClick={() => store.voteInPoll(post.id, opt.id)}
                className={`relative w-full text-left px-3 py-2 rounded-xl border text-[11.5px] overflow-hidden cursor-pointer ${
                  isChoice
                    ? "border-[#1D64D8] font-bold"
                    : isDark
                      ? "border-white/10"
                      : "border-slate-200"
                }`}
              >
                {voted && (
                  <span
                    style={{ width: `${pct}%` }}
                    className={`absolute inset-y-0 left-0 ${
                      isDark ? "bg-sky-500/20" : "bg-[#1D64D8]/15"
                    }`}
                  />
                )}
                <span className="relative flex items-center justify-between gap-2">
                  <span>{opt.text}</span>
                  {voted && <span className="font-bold tabular-nums">{pct}%</span>}
                </span>
              </button>
            );
          })}
          <div className="text-[10.5px] opacity-60">{post.poll.totalVotes} total votes</div>
        </div>
      )}

      {/* Footer matching FeedCardFooter */}
      <div
        className={`flex items-center justify-between px-4 py-2.5 border-t text-[12px] ${
          isDark ? "border-white/[0.06]" : "border-slate-200/65"
        }`}
      >
        <div className="flex items-center gap-5">
          <button
            type="button"
            onClick={() => store.toggleSupport(post.id)}
            className={`flex items-center gap-1.5 font-semibold cursor-pointer ${
              post.isSupported
                ? "text-[#EF4444]"
                : isDark
                  ? "text-slate-400 hover:text-slate-200"
                  : "text-[#334155] hover:text-[#0B1B48]"
            }`}
          >
            <Heart
              className={`w-[16px] h-[16px] ${
                post.isSupported ? "fill-[#EF4444]" : ""
              }`}
            />
            <span className="tabular-nums">{post.supportsCount}</span>
          </button>

          <button
            type="button"
            onClick={() => store.navigate("post-detail", { selectedPostId: post.id })}
            className={`flex items-center gap-1.5 font-semibold cursor-pointer ${
              isDark
                ? "text-slate-400 hover:text-slate-200"
                : "text-[#334155] hover:text-[#0B1B48]"
            }`}
          >
            <MessageSquare className="w-[16px] h-[16px]" />
            <span className="tabular-nums">{post.commentsCount}</span>
          </button>

          <button
            type="button"
            onClick={() => store.showNotice("Repost available for signed-in citizens")}
            className={`flex items-center gap-1.5 font-semibold cursor-pointer ${
              isDark
                ? "text-slate-400 hover:text-slate-200"
                : "text-[#334155] hover:text-[#0B1B48]"
            }`}
          >
            <Repeat2 className="w-[17px] h-[17px]" />
            <span className="tabular-nums">{post.repostsCount || 0}</span>
          </button>
        </div>

        <div className="flex items-center gap-3.5">
          <button
            type="button"
            onClick={() => store.toggleSavePost(post.id)}
            aria-label="Bookmark post"
            className={`cursor-pointer ${
              isSaved
                ? isDark
                  ? "text-sky-400"
                  : "text-[#0D47A1]"
                : isDark
                  ? "text-slate-400"
                  : "text-[#475569]"
            }`}
          >
            <Bookmark
              className={`w-[16px] h-[16px] ${isSaved ? "fill-current" : ""}`}
            />
          </button>
          <button
            type="button"
            onClick={() => store.showNotice("Share link copied (Demo)")}
            aria-label="Share post"
            className={`cursor-pointer ${
              isDark ? "text-slate-400" : "text-[#475569]"
            }`}
          >
            <Share className="w-[15px] h-[15px]" />
          </button>
        </div>
      </div>
    </article>
  );
}

export function EkPehalBottomNav() {
  const store = useSwairajPreviewStore();
  const isDark = store.scheme === "dark";
  const unreadCount = store.notifications.filter((n) => n.unread).length;

  const tabs = [
    { id: "home", label: "Home", icon: Home },
    { id: "goodwork", label: "Explore", icon: Compass },
    { id: "notifications", label: "Notifications", icon: Bell, badge: unreadCount },
    { id: "chats", label: "Messages", icon: MessageSquareText },
  ];

  return (
    <div className="pointer-events-auto mx-3.5 mb-2.5">
      <div
        className={`w-full rounded-[30px] border px-2 py-1.5 shadow-[0_6px_16px_rgba(15,23,42,0.1)] grid grid-cols-4 backdrop-blur-md ${
          isDark
            ? "bg-slate-900/95 border-white/10"
            : "bg-white/95 border-slate-300/65"
        }`}
      >
        {tabs.map((tab) => {
          const active = store.activeTab === tab.id;
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => store.setActiveTab(tab.id)}
              className={`relative flex flex-col items-center justify-center py-0.5 text-[10px] cursor-pointer transition-colors ${
                active
                  ? isDark
                    ? "text-[#60A5FA] font-bold"
                    : "text-[#0B57D0] font-bold"
                  : isDark
                    ? "text-slate-400 font-medium"
                    : "text-[#475569] font-medium"
              }`}
            >
              <div className="relative">
                <Icon className="w-[19px] h-[19px]" />
                {tab.badge > 0 && (
                  <span className="absolute -top-1 -right-2 min-w-[14px] h-[14px] px-0.5 rounded-full bg-red-500 text-white text-[8.5px] font-extrabold flex items-center justify-center border border-white">
                    {tab.badge > 9 ? "9+" : tab.badge}
                  </span>
                )}
              </div>
              <span className="mt-0.5 truncate max-w-full">{tab.label}</span>
              <span
                className={`mt-0.5 w-1 h-1 rounded-full ${
                  active
                    ? isDark
                      ? "bg-[#60A5FA]"
                      : "bg-[#0B57D0]"
                    : "bg-transparent"
                }`}
              />
            </button>
          );
        })}
      </div>
    </div>
  );
}
