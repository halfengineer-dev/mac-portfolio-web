import { useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BarChart3,
  Bell,
  Bookmark,
  CheckCircle2,
  Compass,
  Flag,
  Heart,
  Home,
  Landmark,
  Menu,
  MessageSquare,
  Moon,
  Plus,
  Search,
  Send,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Sun,
  User,
  Users,
  X,
} from "lucide-react";
import { useSwairajPreviewStore } from "./store/swairajPreviewStore";
import {
  DEMO_PROFILES,
  DEMO_WINGS,
  FEED_CATEGORIES,
  GOVERNANCE_AREA_DATA,
  SWAIRAJ_ONBOARDING_SLIDES,
} from "./data/swairajDemoData";
import { useEmulatorStore } from "../../stores/emulatorStore";
import { mediaPickerAdapter } from "../../services/emulator/nativeAdapters";

const SCREEN_TITLES = {
  splash: "Launch",
  onboarding: "Onboarding",
  "guest-auth": "Welcome",
  feed: "Civic Feed",
  "post-detail": "Post Detail",
  search: "Search",
  governance: "Governance",
  report: "Civic Report",
  notifications: "Notifications",
  wings: "Civic Wings",
  profile: "Profile",
  settings: "Settings",
};

export default function SwairajPreview({ resetNonce, registerControls }) {
  const store = useSwairajPreviewStore();
  const setNavigationMeta = useEmulatorStore((s) => s.setNavigationMeta);

  useEffect(() => {
    registerControls?.({
      goBack: () => store.goBack(),
      goHome: () => store.goHome(),
      reload: () => store.showNotice("Swairaj preview refreshed"),
    });
  }, [registerControls, store]);

  useEffect(() => {
    if (resetNonce > 0) {
      useSwairajPreviewStore.getState().resetAll();
    }
  }, [resetNonce]);

  useEffect(() => {
    setNavigationMeta("swairaj", {
      canGoBack: store.historyStack.length > 0,
      currentRouteLabel: SCREEN_TITLES[store.screen] || "Preview",
    });
  }, [store.screen, store.historyStack.length, setNavigationMeta]);

  useEffect(() => {
    if (store.screen !== "splash") return undefined;
    const t = setTimeout(() => {
      useSwairajPreviewStore.getState().navigate("onboarding");
    }, 950);
    return () => clearTimeout(t);
  }, [store.screen]);

  const isDark = store.scheme === "dark";

  return (
    <div
      className={`relative flex-1 min-h-0 flex flex-col overflow-hidden text-[13px] transition-colors ${
        isDark ? "bg-slate-900 text-slate-100" : "bg-[#f8f9fa] text-slate-900"
      }`}
    >
      {store.toastNotice && (
        <div className="pointer-events-none absolute top-2 inset-x-3 z-50 flex justify-center">
          <div className="px-3 py-1.5 rounded-full bg-[#1B365D] text-white text-[11px] font-medium shadow-lg">
            {store.toastNotice}
          </div>
        </div>
      )}

      {store.screen === "splash" && <SplashScreenView />}
      {store.screen === "onboarding" && <OnboardingView />}
      {store.screen === "guest-auth" && <GuestWelcomeView />}
      {store.screen === "feed" && <FeedScreenView />}
      {store.screen === "post-detail" && <PostDetailView />}
      {store.screen === "search" && <SearchView />}
      {store.screen === "governance" && <GovernanceView />}
      {store.screen === "report" && <ReportWizardView />}
      {store.screen === "notifications" && <NotificationsView />}
      {store.screen === "wings" && <WingsView />}
      {store.screen === "profile" && <ProfileView />}
      {store.screen === "settings" && <SettingsView />}
    </div>
  );
}

function SplashScreenView() {
  const navigate = useSwairajPreviewStore((s) => s.navigate);
  return (
    <div
      onClick={() => navigate("onboarding")}
      className="flex-1 flex flex-col items-center justify-center bg-white text-[#1B365D] px-6 cursor-pointer"
    >
      <img
        src="/images/apps/swairaj/feed-logo.webp"
        alt="Ek Pehal"
        className="w-28 h-28 object-contain animate-pulse"
      />
      <h2 className="mt-3 text-[22px] font-extrabold tracking-tight">Swairaj · Ek Pehal</h2>
      <div className="mt-2 w-24 h-1 rounded-full overflow-hidden flex">
        <span className="flex-1 bg-[#FF9933]" />
        <span className="flex-1 bg-slate-200" />
        <span className="flex-1 bg-[#138808]" />
      </div>
    </div>
  );
}

function OnboardingView() {
  const idx = useSwairajPreviewStore((s) => s.onboardingIndex);
  const setIdx = useSwairajPreviewStore((s) => s.setOnboardingIndex);
  const complete = useSwairajPreviewStore((s) => s.completeOnboarding);
  const slide = SWAIRAJ_ONBOARDING_SLIDES[idx] || SWAIRAJ_ONBOARDING_SLIDES[0];
  const isLast = idx === SWAIRAJ_ONBOARDING_SLIDES.length - 1;

  return (
    <div className="flex-1 flex flex-col justify-between bg-white text-slate-900 p-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <img src="/images/apps/swairaj/feed-logo.webp" alt="" className="w-7 h-7 object-contain" />
          <span className="font-extrabold text-[14px] text-[#1B365D]">Ek Pehal</span>
        </div>
        {!isLast && (
          <button
            type="button"
            onClick={complete}
            className="text-[12px] font-semibold text-slate-500 hover:text-slate-900"
          >
            Skip
          </button>
        )}
      </div>

      <div className="flex-1 flex flex-col items-center justify-center text-center">
        <img
          src={slide.image}
          alt={slide.titleLine2}
          className="w-52 h-44 object-contain mb-4"
        />
        {slide.eyebrow && (
          <div className="text-[10.5px] font-semibold text-[#FF9933] uppercase tracking-wider mb-1">
            {slide.eyebrow}
          </div>
        )}
        <h2 className="text-[26px] font-extrabold leading-tight text-slate-900">
          {slide.titleLine1}{" "}
          <span style={{ color: slide.accentColor }}>{slide.titleLine2}</span>
        </h2>
        <p className="mt-2.5 text-[12.5px] text-slate-600 leading-relaxed max-w-[280px]">
          {slide.description}
        </p>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-center gap-1.5">
          {SWAIRAJ_ONBOARDING_SLIDES.map((s, i) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setIdx(i)}
              className={`h-2 rounded-full transition-all ${
                i === idx ? "w-6 bg-[#1B365D]" : "w-2 bg-slate-300"
              }`}
            />
          ))}
        </div>
        <button
          type="button"
          onClick={() => (isLast ? complete() : setIdx(idx + 1))}
          className="w-full py-3 rounded-2xl bg-[#1B365D] text-white font-bold text-[13.5px] flex items-center justify-center gap-2 shadow-md"
        >
          <span>{isLast ? "Explore Platform" : "Continue"}</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

function GuestWelcomeView() {
  const { enterGuestFeed, enterDemoCitizen } = useSwairajPreviewStore();
  return (
    <div className="flex-1 flex flex-col justify-between bg-white text-slate-900 p-5">
      <div className="flex items-center justify-between">
        <span className="font-extrabold text-[15px] text-[#1B365D]">Swairaj · Ek Pehal</span>
        <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold">
          DEMO SANDBOX
        </span>
      </div>

      <div className="space-y-4">
        <img
          src="/images/apps/swairaj/feed-logo.webp"
          alt="Ek Pehal"
          className="w-20 h-20 object-contain mx-auto"
        />
        <div className="text-center">
          <h2 className="text-[21px] font-extrabold text-[#1B365D]">
            Citizen Engagement & Accountability
          </h2>
          <p className="mt-1.5 text-[12px] text-slate-500">
            Browse the civic feed as a guest or use a demo citizen profile. Real Aadhaar/Voter ID checks and public submissions are disabled.
          </p>
        </div>

        <div className="space-y-2.5 pt-2">
          <button
            type="button"
            onClick={enterGuestFeed}
            className="w-full py-3.5 px-4 rounded-2xl bg-[#1B365D] text-white font-bold text-[13.5px] flex items-center justify-center gap-2 shadow-md"
          >
            <Compass className="w-4 h-4" />
            <span>Continue as Guest Citizen</span>
          </button>

          <button
            type="button"
            onClick={enterDemoCitizen}
            className="w-full py-3 px-4 rounded-2xl border-2 border-[#FF9933] bg-[#FF9933]/10 text-slate-900 font-bold text-[13px] flex items-center justify-center gap-2"
          >
            <ShieldCheck className="w-4 h-4 text-[#138808]" />
            <span>Enter as Verified Demo Citizen</span>
          </button>
        </div>
      </div>

      <p className="text-[10.5px] text-center text-slate-400">
        Ek Pehal v1.0.3 · Read-Safe Civic Preview
      </p>
    </div>
  );
}

function FeedScreenView() {
  const store = useSwairajPreviewStore();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const isDark = store.scheme === "dark";
  const unreadCount = store.notifications.filter((n) => n.unread).length;

  const visiblePosts = store.posts.filter((p) => {
    if (store.activeTab === "goodwork") return p.type === "good_work" || p.type === "leader";
    if (store.activeCategory === "for-you") return true;
    return p.category === store.activeCategory || p.type === store.activeCategory;
  });

  return (
    <div className="relative flex-1 min-h-0 flex flex-col overflow-hidden">
      {/* Header matching FeedHeader.tsx */}
      <header
        className={`px-3.5 pt-2.5 pb-2 border-b shrink-0 ${
          isDark ? "bg-slate-900 border-slate-800" : "bg-white border-slate-200"
        }`}
      >
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label="Open civic menu"
            className="p-1.5 rounded-xl hover:bg-black/5 dark:hover:bg-white/10"
          >
            <Menu className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-1.5">
            <img src="/images/apps/swairaj/feed-logo.webp" alt="" className="w-6 h-6 object-contain" />
            <span className="font-extrabold text-[15px] tracking-tight">
              {store.activeTab === "goodwork" ? "Explore Good Work" : "Ek Pehal"}
            </span>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => store.navigate("search")}
              aria-label="Search civic feed"
              className="p-1.5 rounded-xl hover:bg-black/5 dark:hover:bg-white/10"
            >
              <Search className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => store.navigate("notifications")}
              aria-label="Notifications"
              className="relative p-1.5 rounded-xl hover:bg-black/5 dark:hover:bg-white/10"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-[#FF9933]" />
              )}
            </button>
          </div>
        </div>

        {/* Category Tabs matching CategoryTabs.tsx */}
        {store.activeTab === "home" && (
          <div className="flex items-center gap-1.5 mt-2.5 overflow-x-auto pb-0.5">
            {FEED_CATEGORIES.map((cat) => {
              const active = store.activeCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => store.setActiveCategory(cat.id)}
                  className={`px-3 py-1 rounded-full text-[11.5px] font-bold shrink-0 border transition-colors ${
                    active
                      ? "bg-[#0D3B82] text-white border-[#0D3B82]"
                      : isDark
                      ? "bg-white/5 text-slate-300 border-white/10"
                      : "bg-white text-slate-700 border-slate-200"
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => store.navigate("governance")}
              className="px-3 py-1 rounded-full text-[11.5px] font-bold shrink-0 bg-[#FF9933]/15 text-[#E85D04] border border-[#FF9933]/30 flex items-center gap-1"
            >
              <Landmark className="w-3 h-3" />
              Governance
            </button>
          </div>
        )}
      </header>

      {/* Scrollable Feed */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3 pb-20">
        {visiblePosts.map((post) => (
          <FeedPostCard key={post.id} post={post} />
        ))}
      </div>

      {/* Floating Pill Bottom Navigation matching BottomNavigation.tsx */}
      <SwairajBottomNav />

      {/* Sidebar Drawer */}
      {drawerOpen && (
        <div className="absolute inset-0 z-40 bg-black/45 flex">
          <div
            className={`w-[248px] h-full p-4 flex flex-col justify-between shadow-2xl ${
              isDark ? "bg-slate-900 text-slate-100" : "bg-white text-slate-900"
            }`}
          >
            <div className="space-y-3.5">
              <div className="flex items-center justify-between">
                <span className="font-extrabold text-[15px] text-[#1B365D] dark:text-white">
                  Citizen Menu
                </span>
                <button type="button" onClick={() => setDrawerOpen(false)}>
                  <X className="w-4 h-4 opacity-70" />
                </button>
              </div>

              <div className="p-3 rounded-2xl bg-[#1B365D] text-white space-y-1">
                <div className="font-bold text-[13.5px]">
                  {store.isGuestMode ? "Guest Visitor" : "Sourav (Demo Citizen)"}
                </div>
                <div className="text-[11px] opacity-80 flex items-center gap-1">
                  <Award className="w-3.5 h-3.5 text-[#FF9933]" />
                  <span>{store.impactPoints} Impact Points</span>
                </div>
              </div>

              <nav className="space-y-1">
                {[
                  { label: "Governance & Area", icon: Landmark, screen: "governance" },
                  { label: "Raise Civic Issue (Demo)", icon: Flag, screen: "report" },
                  { label: "Citizen Profile", icon: User, screen: "profile" },
                  { label: "Civic Wings & Chats", icon: Users, screen: "wings" },
                  { label: "Settings & Theme", icon: Settings, screen: "settings" },
                ].map((item) => (
                  <button
                    key={item.screen}
                    type="button"
                    onClick={() => {
                      setDrawerOpen(false);
                      store.navigate(item.screen);
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl hover:bg-black/5 dark:hover:bg-white/10 text-left font-semibold text-[12.5px]"
                  >
                    <item.icon className="w-4 h-4 text-[#FF9933]" />
                    <span>{item.label}</span>
                  </button>
                ))}
              </nav>
            </div>

            <button
              type="button"
              onClick={() => {
                setDrawerOpen(false);
                store.toggleScheme();
              }}
              className="w-full py-2.5 px-3 rounded-xl border border-slate-200 dark:border-slate-700 font-bold text-[12px] flex items-center justify-center gap-2"
            >
              {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
              <span>{isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}</span>
            </button>
          </div>
          <div className="flex-1" onClick={() => setDrawerOpen(false)} />
        </div>
      )}
    </div>
  );
}

function FeedPostCard({ post }) {
  const store = useSwairajPreviewStore();
  const isDark = store.scheme === "dark";
  const author = DEMO_PROFILES[post.authorId] || DEMO_PROFILES["user-meera"];
  const isSaved = store.savedPostIds.includes(post.id);

  return (
    <article
      className={`rounded-2xl border p-3.5 space-y-2.5 shadow-sm ${
        isDark ? "bg-slate-800/80 border-slate-700" : "bg-white border-slate-200/80"
      }`}
    >
      {/* Author Row */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() =>
            store.navigate("profile", { selectedProfileId: author.id })
          }
          className="flex items-center gap-2 text-left min-w-0"
        >
          <div className="w-8 h-8 rounded-full bg-[#1B365D] text-white text-[11px] font-extrabold flex items-center justify-center shrink-0">
            {author.name
              .split(" ")
              .map((n) => n[0])
              .join("")}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1 font-bold text-[12.5px] truncate">
              <span className="truncate">{author.name}</span>
              {author.verified && <CheckCircle2 className="w-3 h-3 text-sky-500 shrink-0" />}
            </div>
            <div className="text-[10.5px] opacity-60 truncate">
              {author.role} · {post.timeAgo}
            </div>
          </div>
        </button>

        {post.badge && (
          <span className="px-2 py-0.5 rounded-full bg-red-500/12 text-red-600 dark:text-red-300 text-[10px] font-bold shrink-0">
            {post.badge}
          </span>
        )}
        {post.priority && (
          <span className="px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 text-[10px] font-bold uppercase shrink-0">
            {post.issueStatus || post.priority}
          </span>
        )}
      </div>

      {/* Content */}
      <div
        onClick={() => store.navigate("post-detail", { selectedPostId: post.id })}
        className="cursor-pointer space-y-1.5"
      >
        {post.title && <h4 className="font-extrabold text-[14px] leading-snug">{post.title}</h4>}
        {post.quote && (
          <blockquote className="border-l-2 border-[#FF9933] pl-2.5 italic text-[12px] opacity-90">
            "{post.quote}"
          </blockquote>
        )}
        {post.description && (
          <p className="text-[12.5px] opacity-80 leading-relaxed">{post.description}</p>
        )}
        {post.image && (
          <img
            src={post.image}
            alt={post.title || "Civic update"}
            className="w-full h-32 object-cover rounded-xl bg-slate-100"
          />
        )}
      </div>

      {/* Interactive Poll */}
      {post.poll && (
        <div className="rounded-xl bg-black/[0.03] dark:bg-white/[0.04] p-2.5 space-y-1.5">
          <div className="font-bold text-[12px]">{post.poll.question}</div>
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
                className={`relative w-full text-left px-2.5 py-2 rounded-lg border text-[11.5px] overflow-hidden ${
                  isChoice
                    ? "border-[#1B365D] font-bold"
                    : "border-slate-200 dark:border-slate-700"
                }`}
              >
                {voted && (
                  <span
                    style={{ width: `${pct}%` }}
                    className="absolute inset-y-0 left-0 bg-[#1B365D]/15 dark:bg-sky-500/20"
                  />
                )}
                <span className="relative flex items-center justify-between gap-2">
                  <span>{opt.text}</span>
                  {voted && <span className="font-bold tabular-nums">{pct}%</span>}
                </span>
              </button>
            );
          })}
          <div className="text-[10px] opacity-60">{post.poll.totalVotes} total votes</div>
        </div>
      )}

      {/* Actions */}
      <div className="flex items-center justify-between pt-1 border-t border-black/5 dark:border-white/10 text-[11.5px]">
        <button
          type="button"
          onClick={() => store.toggleSupport(post.id)}
          className={`flex items-center gap-1 font-semibold ${
            post.isSupported ? "text-[#138808]" : "opacity-70 hover:opacity-100"
          }`}
        >
          <Heart className={`w-3.5 h-3.5 ${post.isSupported ? "fill-[#138808]" : ""}`} />
          <span>{post.supportsCount} Support</span>
        </button>

        <button
          type="button"
          onClick={() => store.navigate("post-detail", { selectedPostId: post.id })}
          className="flex items-center gap-1 opacity-70 hover:opacity-100 font-semibold"
        >
          <MessageSquare className="w-3.5 h-3.5" />
          <span>{post.commentsCount}</span>
        </button>

        <button
          type="button"
          onClick={() => store.toggleSavePost(post.id)}
          className={`flex items-center gap-1 font-semibold ${
            isSaved ? "text-[#FF9933]" : "opacity-70 hover:opacity-100"
          }`}
        >
          <Bookmark className={`w-3.5 h-3.5 ${isSaved ? "fill-[#FF9933]" : ""}`} />
          <span>{isSaved ? "Saved" : "Save"}</span>
        </button>
      </div>
    </article>
  );
}

function PostDetailView() {
  const store = useSwairajPreviewStore();
  const [comment, setComment] = useState("");
  const post = store.posts.find((p) => p.id === store.selectedPostId) || store.posts[0];

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      <SwairajHeader title="Post Discussion" onBack={store.goBack} />
      <div className="flex-1 overflow-y-auto p-3.5 space-y-3">
        <FeedPostCard post={post} />
        <div className="text-[11.5px] font-bold uppercase tracking-wider opacity-55 pt-1">
          Citizen Comments ({post.comments?.length || 0})
        </div>
        <div className="space-y-2">
          {(post.comments || []).map((c) => (
            <div
              key={c.id}
              className="p-3 rounded-xl bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 space-y-1"
            >
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-bold">{c.author}</span>
                <span className="opacity-55">{c.timeAgo}</span>
              </div>
              <p className="text-[12px] opacity-85">{c.text}</p>
            </div>
          ))}
        </div>
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          store.addDemoComment(post.id, comment);
          setComment("");
        }}
        className="p-2.5 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center gap-2"
      >
        <input
          type="text"
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder="Add civic comment (Demo)..."
          className="flex-1 px-3 py-2 rounded-xl bg-black/5 dark:bg-white/10 text-[12px] outline-none"
        />
        <button
          type="submit"
          aria-label="Post comment"
          className="p-2 rounded-xl bg-[#1B365D] text-white"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
}

function SearchView() {
  const store = useSwairajPreviewStore();
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const matchingPosts = store.posts.filter(
    (p) =>
      !q ||
      p.title?.toLowerCase().includes(q) ||
      p.description?.toLowerCase().includes(q) ||
      p.location?.toLowerCase().includes(q)
  );

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      <SwairajHeader title="Search Ek Pehal" onBack={store.goBack} />
      <div className="p-3 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-black/5 dark:bg-white/10">
          <Search className="w-4 h-4 opacity-50" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search issues, wards, polls..."
            className="flex-1 bg-transparent text-[12.5px] outline-none"
          />
        </div>
      </div>
      <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
        {matchingPosts.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => store.navigate("post-detail", { selectedPostId: p.id })}
            className="w-full p-3 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-left space-y-1"
          >
            <div className="font-bold text-[13px]">{p.title}</div>
            <div className="text-[11px] opacity-60">{p.location} · {p.timeAgo}</div>
          </button>
        ))}
      </div>
    </div>
  );
}

function GovernanceView() {
  const store = useSwairajPreviewStore();
  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      <SwairajHeader title="Governance & Accountability" onBack={store.goBack} />
      {/* Tricolor Bar matching GovernanceScreen.tsx */}
      <div className="h-1 flex shrink-0">
        <span className="flex-1 bg-[#FF9933]" />
        <span className="flex-1 bg-white" />
        <span className="flex-1 bg-[#138808]" />
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-3.5">
        <div className="p-4 rounded-2xl bg-[#1B365D] text-white space-y-1">
          <div className="text-[10.5px] uppercase tracking-wider text-[#FF9933] font-bold">
            Know Your Area
          </div>
          <div className="text-[16px] font-extrabold">{GOVERNANCE_AREA_DATA.constituency}</div>
          <div className="text-[11.5px] opacity-80">
            {GOVERNANCE_AREA_DATA.ward} · {GOVERNANCE_AREA_DATA.population}
          </div>
        </div>

        <div className="p-3.5 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 space-y-2.5">
          <div className="font-extrabold text-[13px] flex items-center gap-1.5">
            <Landmark className="w-4 h-4 text-[#1B365D] dark:text-sky-400" />
            <span>Political Power Structure</span>
          </div>
          {GOVERNANCE_AREA_DATA.representatives.map((rep) => (
            <div
              key={rep.level}
              className="p-2.5 rounded-xl bg-black/[0.03] dark:bg-white/[0.04] flex items-center justify-between gap-2"
            >
              <div>
                <div className="text-[10px] font-bold uppercase text-[#FF9933]">{rep.level}</div>
                <div className="font-bold text-[12.5px]">{rep.name}</div>
                <div className="text-[11px] opacity-65">{rep.title}</div>
              </div>
              <span className="text-[10.5px] px-2 py-0.5 rounded-full bg-[#1B365D]/10 text-[#1B365D] dark:text-sky-300 font-semibold">
                {rep.party}
              </span>
            </div>
          ))}
        </div>

        <div className="p-3.5 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 space-y-2.5">
          <div className="font-extrabold text-[13px] flex items-center gap-1.5">
            <BarChart3 className="w-4 h-4 text-[#138808]" />
            <span>Election Turnout & Vote Share (Demo)</span>
          </div>
          {GOVERNANCE_AREA_DATA.electionResults.map((r) => (
            <div key={r.candidate} className="space-y-1">
              <div className="flex justify-between text-[11.5px]">
                <span className="font-semibold">{r.candidate}</span>
                <span className="font-bold">{r.share}% ({r.votes})</span>
              </div>
              <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                <div
                  style={{ width: `${r.share}%`, backgroundColor: r.color }}
                  className="h-full rounded-full"
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function ReportWizardView() {
  const store = useSwairajPreviewStore();
  const [reportType, setReportType] = useState("issue");
  const [title, setTitle] = useState("");
  const [location, setLocation] = useState("Sarabha Nagar, Ward 14");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState("high");
  const [sampleAttached, setSampleAttached] = useState(false);
  const samples = mediaPickerAdapter.getDemoSampleAttachments("swairaj");

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      <SwairajHeader title="Civic Report (Demo Only)" onBack={store.goBack} />
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!title.trim()) {
            store.showNotice("Please enter an issue headline");
            return;
          }
          store.submitDemoReport({
            title: title.trim(),
            description: description.trim() || "Logged via interactive portfolio preview.",
            location,
            category: "CivicIssue",
            priority,
            reportType,
          });
        }}
        className="flex-1 overflow-y-auto p-4 space-y-3"
      >
        <div className="p-2.5 rounded-xl bg-amber-500/12 border border-amber-500/25 text-[11px] flex items-start gap-2">
          <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <span>
            Preview Isolation: Reports appear only in your local browser feed and are never submitted to public authorities.
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2">
          {[
            { id: "issue", label: "Civic Issue" },
            { id: "corruption", label: "Integrity Alert" },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setReportType(t.id)}
              className={`py-2 rounded-xl font-bold text-[12px] border ${
                reportType === t.id
                  ? "bg-[#1B365D] text-white border-[#1B365D]"
                  : "border-slate-200 dark:border-slate-700"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Issue headline (e.g., Streetlight outage on Lane 4)"
          className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent text-[12.5px] outline-none"
        />

        <input
          type="text"
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          placeholder="Ward / Locality"
          className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent text-[12.5px] outline-none"
        />

        <textarea
          rows={3}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Describe ground reality..."
          className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent text-[12.5px] outline-none resize-none"
        />

        <div className="flex items-center justify-between gap-2">
          <span className="text-[11.5px] font-semibold">Priority:</span>
          <div className="flex gap-1.5">
            {["low", "medium", "high"].map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPriority(p)}
                className={`px-2.5 py-1 rounded-full text-[11px] font-bold capitalize ${
                  priority === p
                    ? "bg-[#FF9933] text-slate-950"
                    : "bg-black/5 dark:bg-white/10"
                }`}
              >
                {p}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={() => setSampleAttached((v) => !v)}
          className="w-full py-2 px-3 rounded-xl border border-dashed border-slate-300 dark:border-slate-600 text-[11.5px] font-semibold"
        >
          {sampleAttached
            ? `✓ Attached: ${samples[0].label}`
            : "+ Attach Demo Evidence Photo (Camera Disabled)"}
        </button>

        <button
          type="submit"
          className="w-full py-3 rounded-2xl bg-[#138808] text-white font-bold text-[13.5px] shadow-md"
        >
          Publish to Local Demo Feed
        </button>
      </form>
    </div>
  );
}

function NotificationsView() {
  const store = useSwairajPreviewStore();
  const markNotificationsRead = useSwairajPreviewStore(
    (s) => s.markNotificationsRead
  );
  useEffect(() => {
    markNotificationsRead();
  }, [markNotificationsRead]);
  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      <SwairajHeader title="Civic Notifications" onBack={store.goHome} />
      <div className="flex-1 overflow-y-auto p-3.5 space-y-2.5 pb-20">
        {store.notifications.map((n) => (
          <button
            key={n.id}
            type="button"
            onClick={() => store.navigate("post-detail", { selectedPostId: n.postId })}
            className="w-full p-3.5 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-left space-y-1"
          >
            <div className="flex items-center justify-between">
              <span className="font-bold text-[12.5px]">{n.title}</span>
              <span className="text-[10px] opacity-55">{n.time}</span>
            </div>
            <div className="text-[11.5px] opacity-70">{n.subtitle}</div>
          </button>
        ))}
      </div>
      <SwairajBottomNav />
    </div>
  );
}

function WingsView() {
  const store = useSwairajPreviewStore();
  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      <SwairajHeader title="Civic Wings & Groups" onBack={store.goHome} />
      <div className="flex-1 overflow-y-auto p-3.5 space-y-2.5 pb-20">
        {DEMO_WINGS.map((w) => (
          <div
            key={w.id}
            onClick={() => store.showNotice(`Joined ${w.name} preview`)}
            className="p-3.5 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 space-y-1 cursor-pointer"
          >
            <div className="flex items-center justify-between">
              <span className="font-bold text-[13px]">{w.name}</span>
              <span className="text-[10.5px] opacity-60">{w.time}</span>
            </div>
            <div className="text-[11.5px] opacity-75">{w.lastMessage}</div>
            <div className="text-[10.5px] text-[#138808] font-semibold">{w.members} citizens</div>
          </div>
        ))}
      </div>
      <SwairajBottomNav />
    </div>
  );
}

function ProfileView() {
  const store = useSwairajPreviewStore();
  const profile = DEMO_PROFILES[store.selectedProfileId] || DEMO_PROFILES["user-meera"];
  const isFollowing = store.followingIds.includes(profile.id);
  const userPosts = store.posts.filter((p) => p.authorId === profile.id);

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      <SwairajHeader title="Citizen Profile" onBack={store.goBack} />
      <div className="flex-1 overflow-y-auto p-4 space-y-3.5">
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-[#1B365D] text-white font-extrabold flex items-center justify-center">
                {profile.name
                  .split(" ")
                  .map((n) => n[0])
                  .join("")}
              </div>
              <div>
                <div className="font-extrabold text-[14.5px] flex items-center gap-1">
                  {profile.name}
                  {profile.verified && <CheckCircle2 className="w-3.5 h-3.5 text-sky-500" />}
                </div>
                <div className="text-[11px] opacity-65">
                  {profile.username} · {profile.role}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => store.toggleFollowProfile(profile.id)}
              className={`px-3 py-1.5 rounded-full text-[11.5px] font-bold ${
                isFollowing
                  ? "bg-slate-200 dark:bg-slate-700"
                  : "bg-[#1B365D] text-white"
              }`}
            >
              {isFollowing ? "Following" : "Follow"}
            </button>
          </div>
          <p className="text-[12px] opacity-80">{profile.bio}</p>
          <div className="flex items-center gap-4 text-[11.5px] pt-1">
            <span><strong>{profile.impactPoints}</strong> Impact</span>
            <span><strong>{profile.followers}</strong> Followers</span>
            <span><strong>{profile.following}</strong> Following</span>
          </div>
        </div>

        <div className="space-y-2">
          <div className="text-[11px] font-bold uppercase tracking-wider opacity-55">
            Recent Posts ({userPosts.length})
          </div>
          {userPosts.map((p) => (
            <FeedPostCard key={p.id} post={p} />
          ))}
        </div>
      </div>
    </div>
  );
}

function SettingsView() {
  const store = useSwairajPreviewStore();
  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      <SwairajHeader title="Settings & Preferences" onBack={store.goBack} />
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        <button
          type="button"
          onClick={store.toggleScheme}
          className="w-full p-3.5 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-between font-bold text-[13px]"
        >
          <span>Appearance Theme</span>
          <span className="capitalize text-[#FF9933]">{store.scheme}</span>
        </button>

        <button
          type="button"
          onClick={() => store.setLanguage(store.language === "en" ? "hi" : "en")}
          className="w-full p-3.5 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-between font-bold text-[13px]"
        >
          <span>Display Language</span>
          <span className="text-[#1B365D] dark:text-sky-400">
            {store.language === "en" ? "English" : "हिन्दी (Demo)"}
          </span>
        </button>

        <div className="p-3.5 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 space-y-1">
          <div className="font-bold text-[13px]">Verification & KYC</div>
          <div className="text-[11.5px] opacity-65">
            Aadhaar & Voter ID verification are disabled in public portfolio preview mode.
          </div>
        </div>

        <button
          type="button"
          onClick={store.resetAll}
          className="w-full py-2.5 rounded-xl bg-red-500/10 text-red-600 font-bold text-[12.5px]"
        >
          Reset Swairaj Demo Session
        </button>
      </div>
    </div>
  );
}

function SwairajBottomNav() {
  const store = useSwairajPreviewStore();
  const isDark = store.scheme === "dark";
  const unreadCount = store.notifications.filter((n) => n.unread).length;

  return (
    <div className="pointer-events-none absolute bottom-2 inset-x-3 z-30 flex justify-center">
      <div
        className={`pointer-events-auto w-full rounded-[22px] border px-3 py-1.5 shadow-xl flex items-center justify-around backdrop-blur-md ${
          isDark
            ? "bg-slate-900/95 border-white/10 text-slate-300"
            : "bg-white/95 border-slate-200/80 text-slate-600"
        }`}
      >
        <NavTabBtn
          icon={Home}
          label="Home"
          active={store.activeTab === "home"}
          onClick={() => store.setActiveTab("home")}
        />
        <NavTabBtn
          icon={Compass}
          label="Explore"
          active={store.activeTab === "goodwork"}
          onClick={() => store.setActiveTab("goodwork")}
        />
        <button
          type="button"
          onClick={() => store.navigate("report")}
          aria-label="Create Civic Report"
          className="w-10 h-10 -mt-3 rounded-full bg-gradient-to-tr from-[#1B365D] to-[#2E5A91] text-white shadow-lg flex items-center justify-center ring-4 ring-white dark:ring-slate-900"
        >
          <Plus className="w-5 h-5" />
        </button>
        <NavTabBtn
          icon={Bell}
          label="Alerts"
          badge={unreadCount}
          active={store.activeTab === "notifications"}
          onClick={() => store.setActiveTab("notifications")}
        />
        <NavTabBtn
          icon={Users}
          label="Wings"
          active={store.activeTab === "chats"}
          onClick={() => store.setActiveTab("chats")}
        />
      </div>
    </div>
  );
}

function NavTabBtn({ icon: Icon, label, active, badge = 0, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`relative flex flex-col items-center gap-0.5 px-2 py-1 text-[10px] font-semibold ${
        active ? "text-[#0B57D0] dark:text-sky-400" : "opacity-75"
      }`}
    >
      <Icon className="w-4 h-4" />
      <span>{label}</span>
      {badge > 0 && (
        <span className="absolute top-0.5 right-1 w-2 h-2 rounded-full bg-[#FF9933]" />
      )}
    </button>
  );
}

function SwairajHeader({ title, onBack }) {
  return (
    <div className="h-12 px-3 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center gap-2 shrink-0">
      <button
        type="button"
        onClick={onBack}
        aria-label="Go back"
        className="p-1.5 rounded-full hover:bg-black/5 dark:hover:bg-white/10"
      >
        <ArrowLeft className="w-4 h-4" />
      </button>
      <h3 className="font-extrabold text-[14.5px] truncate">{title}</h3>
    </div>
  );
}
