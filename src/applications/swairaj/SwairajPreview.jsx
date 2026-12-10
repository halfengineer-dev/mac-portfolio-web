import { useEffect, useState } from "react";
import {
  ArrowLeft,
  BarChart3,
  Landmark,
  Share2,
  ShieldAlert,
} from "lucide-react";
import { useSwairajPreviewStore } from "./store/swairajPreviewStore";
import {
  DEMO_WINGS,
  GOVERNANCE_AREA_DATA,
} from "./data/swairajDemoData";
import { useEmulatorStore } from "../../stores/emulatorStore";
import { mediaPickerAdapter } from "../../services/emulator/nativeAdapters";
import EkPehalOnboarding from "./components/EkPehalOnboarding";
import {
  EkPehalLoginScreen,
  EkPehalOtpScreen,
  EkPehalSignupScreen,
} from "./components/EkPehalAuth";
import {
  EkPehalBottomNav,
  EkPehalFeedPostCard,
  EkPehalFeedScreen,
} from "./components/EkPehalFeed";
import EkPehalSearchScreen from "./components/EkPehalSearchScreen";
import EkPehalNotificationsScreen from "./components/EkPehalNotificationsScreen";
import EkPehalProfileScreen from "./components/EkPehalProfileScreen";
import {
  AchievementsView,
  CivicActivityView,
  ExploreCommunitiesView,
  ImpactPointsView,
  LeaderboardView,
} from "./components/EkPehalEngagementScreens";
import {
  AboutEkPehalView,
  EkPehalSettingsView,
  HelpSupportView,
  PlatformValuesView,
  SavedPostsView,
} from "./components/EkPehalInfoScreens";

const SCREEN_TITLES = {
  splash: "Launch",
  onboarding: "Onboarding",
  "guest-auth": "Sign In",
  signup: "Sign Up",
  otp: "Verify OTP",
  feed: "Civic Feed",
  "post-detail": "Post Detail",
  search: "Search",
  governance: "Governance",
  report: "Civic Report",
  notifications: "Notifications",
  wings: "Messages",
  profile: "Profile",
  settings: "Settings",
  "civic-activity": "Civic Activity",
  "explore-communities": "Communities",
  leaderboard: "Leaderboard",
  achievements: "Achievements",
  "impact-points": "Impact Points",
  "saved-posts": "Saved Posts",
  "platform-values": "Values & Ethics",
  "help-support": "Help & Support",
  about: "About Ek Pehal",
};

export default function SwairajPreview({
  deviceProfile = "iphone",
  resetNonce,
  registerControls,
}) {
  const store = useSwairajPreviewStore();
  const setNavigationMeta = useEmulatorStore((s) => s.setNavigationMeta);

  useEffect(() => {
    registerControls?.({
      goBack: () => store.goBack(),
      goHome: () => store.goHome(),
      reload: () => {
        store.fetchLiveFeed(store.activeCategory, { force: true });
        store.showNotice("Ek Pehal live feed refreshed");
      },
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
      {store.screen === "onboarding" && (
        <EkPehalOnboarding deviceProfile={deviceProfile} />
      )}
      {store.screen === "guest-auth" && (
        <EkPehalLoginScreen deviceProfile={deviceProfile} />
      )}
      {store.screen === "signup" && (
        <EkPehalSignupScreen deviceProfile={deviceProfile} />
      )}
      {store.screen === "otp" && (
        <EkPehalOtpScreen deviceProfile={deviceProfile} />
      )}
      {store.screen === "feed" && <EkPehalFeedScreen />}
      {store.screen === "post-detail" && <PostDetailView />}
      {store.screen === "search" && <EkPehalSearchScreen />}
      {store.screen === "governance" && <GovernanceView />}
      {store.screen === "report" && <ReportWizardView />}
      {store.screen === "notifications" && <EkPehalNotificationsScreen />}
      {store.screen === "wings" && <WingsView />}
      {store.screen === "profile" && <EkPehalProfileScreen />}
      {store.screen === "settings" && <EkPehalSettingsView />}
      {store.screen === "civic-activity" && <CivicActivityView />}
      {store.screen === "explore-communities" && <ExploreCommunitiesView />}
      {store.screen === "leaderboard" && <LeaderboardView />}
      {store.screen === "achievements" && <AchievementsView />}
      {store.screen === "impact-points" && <ImpactPointsView />}
      {store.screen === "saved-posts" && <SavedPostsView />}
      {store.screen === "platform-values" && <PlatformValuesView />}
      {store.screen === "help-support" && <HelpSupportView />}
      {store.screen === "about" && <AboutEkPehalView />}
    </div>
  );
}

function SplashScreenView() {
  const navigate = useSwairajPreviewStore((s) => s.navigate);
  return (
    <div
      onClick={() => navigate("onboarding")}
      className="relative flex-1 flex flex-col items-center justify-center bg-white text-[#0B203E] px-6 cursor-pointer overflow-hidden"
    >
      <img
        src="/images/apps/swairaj/splash-screen.png"
        alt=""
        className="pointer-events-none absolute inset-0 w-full h-full object-cover opacity-85"
      />
      <div className="relative z-10 flex flex-col items-center">
        <img
          src="/images/apps/swairaj/feed-logo.webp"
          alt="Ek Pehal"
          className="w-24 h-24 object-contain animate-pulse drop-shadow-md"
        />
        <h2 className="mt-3 text-[24px] font-extrabold tracking-tight text-[#0B203E]">
          Ek Pehal
        </h2>
        <p className="text-[12px] font-semibold text-[#475569] mt-0.5">
          Voice of Nation
        </p>
        <div className="mt-3 w-24 h-1 rounded-full overflow-hidden flex shadow-xs">
          <span className="flex-1 bg-[#FF9933]" />
          <span className="flex-1 bg-white" />
          <span className="flex-1 bg-[#138808]" />
        </div>
      </div>
    </div>
  );
}

function PostDetailView() {
  const store = useSwairajPreviewStore();
  const isDark = store.scheme === "dark";
  const [comment, setComment] = useState("");
  const allPosts = [
    ...store.posts,
    ...Object.values(store.liveFeedByCategory || {}).flat(),
  ];
  const post = allPosts.find((p) => p.id === store.selectedPostId) || store.posts[0];

  const surfaceBg = isDark ? "#0F172A" : "#F2F6FC";
  const headingColor = isDark ? "#FFFFFF" : "#0B1B48";
  const mutedColor = isDark ? "#94A3B8" : "#64748B";
  const cardBg = isDark ? "#1E293B" : "#FFFFFF";
  const cardBorder = isDark ? "rgba(148,163,184,0.18)" : "#E2E8F0";

  return (
    <div
      style={{ backgroundColor: surfaceBg }}
      className="relative flex-1 min-h-0 flex flex-col overflow-hidden"
    >
      {/* Subtle Ambient Diagonal Pattern matching PostDetailScreen.tsx */}
      <div
        style={{
          background: isDark
            ? "linear-gradient(180deg, rgba(30,58,138,0.28) 0%, rgba(15,23,42,0) 100%)"
            : "linear-gradient(180deg, rgba(214,231,253,0.78) 0%, rgba(242,246,252,0) 100%)",
        }}
        className="pointer-events-none absolute top-0 inset-x-0 h-32"
      />

      {/* Transparent Top Bar matching PostDetailScreen.tsx */}
      <header className="relative z-10 flex items-center gap-3 px-3.5 pt-2.5 pb-2.5 shrink-0">
        <button
          type="button"
          onClick={store.goBack}
          aria-label="Go back"
          style={{
            backgroundColor: isDark ? "rgba(255,255,255,0.12)" : "rgba(255,255,255,0.92)",
            borderColor: isDark ? "rgba(255,255,255,0.16)" : "rgba(203,213,225,0.75)",
          }}
          className="w-9 h-9 rounded-full border flex items-center justify-center shadow-xs cursor-pointer shrink-0"
        >
          <ArrowLeft style={{ color: headingColor }} className="w-[18px] h-[18px]" />
        </button>

        <h3
          style={{ color: headingColor }}
          className="flex-1 text-[17.5px] font-extrabold tracking-tight"
        >
          Post
        </h3>

        <button
          type="button"
          onClick={() => store.showNotice(`Share link copied: ${post.title || "Post"}`)}
          aria-label="Share post"
          style={{
            backgroundColor: isDark ? "rgba(255,255,255,0.12)" : "rgba(255,255,255,0.92)",
            borderColor: isDark ? "rgba(255,255,255,0.16)" : "rgba(203,213,225,0.75)",
          }}
          className="w-9 h-9 rounded-full border flex items-center justify-center shadow-xs cursor-pointer shrink-0"
        >
          <Share2 style={{ color: headingColor }} className="w-4 h-4" />
        </button>
      </header>

      <div className="relative z-10 flex-1 overflow-y-auto px-3.5 pb-4 space-y-3">
        <EkPehalFeedPostCard post={post} />

        <div
          style={{ color: mutedColor }}
          className="text-[11px] font-bold uppercase tracking-wider pt-1"
        >
          Citizen Comments ({post.comments?.length || 0})
        </div>

        {(post.comments || []).length === 0 ? (
          <div
            style={{ backgroundColor: cardBg, borderColor: cardBorder, color: mutedColor }}
            className="rounded-2xl border p-4 text-center text-[11.5px]"
          >
            No replies yet. Be the first citizen to share a constructive view.
          </div>
        ) : (
          <div className="space-y-2">
            {(post.comments || []).map((c) => (
              <div
                key={c.id}
                style={{ backgroundColor: cardBg, borderColor: cardBorder }}
                className="p-3 rounded-2xl border space-y-1 shadow-2xs"
              >
                <div className="flex items-center justify-between text-[11px]">
                  <span style={{ color: headingColor }} className="font-bold">
                    {c.author}
                  </span>
                  <span style={{ color: mutedColor }}>{c.timeAgo}</span>
                </div>
                <p
                  style={{ color: isDark ? "#CBD5E1" : "#334155" }}
                  className="text-[12px] leading-relaxed"
                >
                  {c.text}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Reply Input Bar matching PostDetailScreen.tsx */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!comment.trim()) return;
          store.addDemoComment(post.id, comment);
          setComment("");
        }}
        style={{
          backgroundColor: isDark ? "rgba(15, 23, 42, 0.96)" : "rgba(255, 255, 255, 0.96)",
          borderColor: cardBorder,
        }}
        className="relative z-10 px-3 py-2.5 border-t flex items-center gap-2 shrink-0"
      >
        <input
          type="text"
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder="Post your reply..."
          style={{
            backgroundColor: isDark ? "rgba(255,255,255,0.08)" : "#F1F5FA",
            color: headingColor,
          }}
          className="flex-1 px-3.5 py-2 rounded-full text-[12px] outline-none placeholder:text-[#64748B]"
        />
        <button
          type="submit"
          disabled={!comment.trim()}
          className={`px-4 py-2 rounded-full text-[12px] font-bold text-white transition-opacity ${
            comment.trim()
              ? "bg-[#1254D3] opacity-100 cursor-pointer"
              : "bg-[#94A3B8] opacity-60 cursor-not-allowed"
          }`}
        >
          Reply
        </button>
      </form>
    </div>
  );
}

function GovernanceView() {
  const store = useSwairajPreviewStore();
  const isDark = store.scheme === "dark";
  const cardBg = isDark ? "#1E293B" : "#FFFFFF";
  const cardBorder = isDark ? "rgba(148,163,184,0.18)" : "#E2E8F0";
  const headingColor = isDark ? "#FFFFFF" : "#0B1B48";
  const mutedColor = isDark ? "#94A3B8" : "#64748B";

  return (
    <div
      style={{ backgroundColor: isDark ? "#0F172A" : "#F3F7FD" }}
      className="flex-1 flex flex-col overflow-hidden"
    >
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

        <div
          style={{ backgroundColor: cardBg, borderColor: cardBorder, color: headingColor }}
          className="p-3.5 rounded-2xl border space-y-2.5"
        >
          <div className="font-extrabold text-[13px] flex items-center gap-1.5">
            <Landmark className={`w-4 h-4 ${isDark ? "text-sky-400" : "text-[#1B365D]"}`} />
            <span>Political Power Structure</span>
          </div>
          {GOVERNANCE_AREA_DATA.representatives.map((rep) => (
            <div
              key={rep.level}
              style={{
                backgroundColor: isDark ? "rgba(255,255,255,0.04)" : "rgba(15,23,42,0.03)",
              }}
              className="p-2.5 rounded-xl flex items-center justify-between gap-2"
            >
              <div>
                <div className="text-[10px] font-bold uppercase text-[#FF9933]">{rep.level}</div>
                <div style={{ color: headingColor }} className="font-bold text-[12.5px]">
                  {rep.name}
                </div>
                <div style={{ color: mutedColor }} className="text-[11px]">
                  {rep.title}
                </div>
              </div>
              <span
                className={`text-[10.5px] px-2 py-0.5 rounded-full bg-[#1B365D]/10 font-semibold ${
                  isDark ? "text-sky-300" : "text-[#1B365D]"
                }`}
              >
                {rep.party}
              </span>
            </div>
          ))}
        </div>

        <div
          style={{ backgroundColor: cardBg, borderColor: cardBorder, color: headingColor }}
          className="p-3.5 rounded-2xl border space-y-2.5"
        >
          <div className="font-extrabold text-[13px] flex items-center gap-1.5">
            <BarChart3 className="w-4 h-4 text-[#138808]" />
            <span>Election Turnout &amp; Vote Share (Demo)</span>
          </div>
          {GOVERNANCE_AREA_DATA.electionResults.map((r) => (
            <div key={r.candidate} className="space-y-1">
              <div className="flex justify-between text-[11.5px]">
                <span className="font-semibold">{r.candidate}</span>
                <span className="font-bold">{r.share}% ({r.votes})</span>
              </div>
              <div
                style={{ backgroundColor: isDark ? "#334155" : "#E2E8F0" }}
                className="h-2 rounded-full overflow-hidden"
              >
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
  const isDark = store.scheme === "dark";
  const [reportType, setReportType] = useState("issue");
  const [title, setTitle] = useState("");
  const [location, setLocation] = useState("Sarabha Nagar, Ward 14");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState("high");
  const [sampleAttached, setSampleAttached] = useState(false);
  const samples = mediaPickerAdapter.getDemoSampleAttachments("swairaj");

  const cardBg = isDark ? "#1E293B" : "#FFFFFF";
  const borderCol = isDark ? "rgba(148,163,184,0.22)" : "#CBD5E1";
  const headingColor = isDark ? "#FFFFFF" : "#0B1B48";

  return (
    <div
      style={{ backgroundColor: isDark ? "#0F172A" : "#F3F7FD" }}
      className="flex-1 flex flex-col overflow-hidden"
    >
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
          <span style={{ color: headingColor }}>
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
              style={{
                backgroundColor: reportType === t.id ? "#1B365D" : cardBg,
                borderColor: reportType === t.id ? "#1B365D" : borderCol,
                color: reportType === t.id ? "#FFFFFF" : headingColor,
              }}
              className="py-2 rounded-xl font-bold text-[12px] border cursor-pointer"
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
          style={{ backgroundColor: cardBg, borderColor: borderCol, color: headingColor }}
          className="w-full px-3 py-2.5 rounded-xl border text-[12.5px] outline-none placeholder:text-[#94A3B8]"
        />

        <input
          type="text"
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          placeholder="Ward / Locality"
          style={{ backgroundColor: cardBg, borderColor: borderCol, color: headingColor }}
          className="w-full px-3 py-2.5 rounded-xl border text-[12.5px] outline-none placeholder:text-[#94A3B8]"
        />

        <textarea
          rows={3}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Describe ground reality..."
          style={{ backgroundColor: cardBg, borderColor: borderCol, color: headingColor }}
          className="w-full px-3 py-2.5 rounded-xl border text-[12.5px] outline-none resize-none placeholder:text-[#94A3B8]"
        />

        <div className="flex items-center justify-between gap-2">
          <span style={{ color: headingColor }} className="text-[11.5px] font-semibold">
            Priority:
          </span>
          <div className="flex gap-1.5">
            {["low", "medium", "high"].map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPriority(p)}
                style={{
                  backgroundColor:
                    priority === p
                      ? "#FF9933"
                      : isDark
                        ? "rgba(255,255,255,0.1)"
                        : "rgba(15,23,42,0.06)",
                  color: priority === p ? "#0F172A" : headingColor,
                }}
                className="px-2.5 py-1 rounded-full text-[11px] font-bold capitalize cursor-pointer"
              >
                {p}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={() => setSampleAttached((v) => !v)}
          style={{ backgroundColor: cardBg, borderColor: borderCol, color: headingColor }}
          className="w-full py-2 px-3 rounded-xl border border-dashed text-[11.5px] font-semibold cursor-pointer"
        >
          {sampleAttached
            ? `✓ Attached: ${samples[0].label}`
            : "+ Attach Demo Evidence Photo (Camera Disabled)"}
        </button>

        <button
          type="submit"
          className="w-full py-3 rounded-2xl bg-[#138808] text-white font-bold text-[13.5px] shadow-md cursor-pointer"
        >
          Publish to Local Demo Feed
        </button>
      </form>
    </div>
  );
}

function WingsView() {
  const store = useSwairajPreviewStore();
  const isDark = store.scheme === "dark";
  const cardBg = isDark ? "#1E293B" : "#FFFFFF";
  const cardBorder = isDark ? "rgba(148,163,184,0.18)" : "#E2E8F0";
  const headingColor = isDark ? "#FFFFFF" : "#0B1B48";
  const mutedColor = isDark ? "#94A3B8" : "#64748B";

  return (
    <div
      style={{ backgroundColor: isDark ? "#0F172A" : "#F3F7FD" }}
      className="flex-1 flex flex-col overflow-hidden"
    >
      <SwairajHeader title="Civic Wings & Groups" onBack={store.goHome} />
      <div className="flex-1 overflow-y-auto p-3.5 space-y-2.5 pb-20">
        {DEMO_WINGS.map((w) => (
          <div
            key={w.id}
            onClick={() => store.showNotice(`Joined ${w.name} preview`)}
            style={{ backgroundColor: cardBg, borderColor: cardBorder }}
            className="p-3.5 rounded-2xl border space-y-1 cursor-pointer shadow-xs"
          >
            <div className="flex items-center justify-between">
              <span style={{ color: headingColor }} className="font-bold text-[13px]">
                {w.name}
              </span>
              <span style={{ color: mutedColor }} className="text-[10.5px]">
                {w.time}
              </span>
            </div>
            <div style={{ color: isDark ? "#CBD5E1" : "#475569" }} className="text-[11.5px]">
              {w.lastMessage}
            </div>
            <div className="text-[10.5px] text-[#138808] font-semibold">
              {w.members} citizens
            </div>
          </div>
        ))}
      </div>
      <EkPehalBottomNav />
    </div>
  );
}

function SwairajHeader({ title, onBack }) {
  const isDark = useSwairajPreviewStore((s) => s.scheme === "dark");
  const headingColor = isDark ? "#FFFFFF" : "#0B1B48";

  return (
    <header
      style={{
        backgroundColor: isDark ? "#0F172A" : "#FFFFFF",
        borderColor: isDark ? "#1E293B" : "#E2E8F0",
      }}
      className="h-12 px-3 border-b flex items-center gap-2 shrink-0"
    >
      <button
        type="button"
        onClick={onBack}
        aria-label="Go back"
        className={`p-1.5 rounded-full cursor-pointer ${
          isDark ? "hover:bg-white/10" : "hover:bg-black/5"
        }`}
      >
        <ArrowLeft style={{ color: headingColor }} className="w-4 h-4" />
      </button>
      <h3 style={{ color: headingColor }} className="font-extrabold text-[14.5px] truncate">
        {title}
      </h3>
    </header>
  );
}
