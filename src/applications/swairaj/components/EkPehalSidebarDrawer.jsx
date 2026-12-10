import {
  BarChart2,
  BarChart3,
  Bookmark,
  ChevronRight,
  Compass,
  Gavel,
  Headset,
  Info,
  LogIn,
  LogOut,
  Settings,
  ShieldCheck,
  Sparkles,
  Trophy,
  User,
  X,
} from "lucide-react";
import { useSwairajPreviewStore } from "../store/swairajPreviewStore";

/**
 * Mirrors Ek Pehal's React Native SidebarContent.tsx:
 * - achievements-background.webp top cultural backdrop + welcome-bottom.webp skyline footer
 * - Ek Pehal / Voice of Nation tricolor header
 * - Floating profile card (or Welcome, Citizen guest prompt)
 * - Primary & Secondary grouped menu cards + Logout pill
 */
export default function EkPehalSidebarDrawer({ open, onClose }) {
  const store = useSwairajPreviewStore();
  if (!open) return null;

  const isDark = store.scheme === "dark";
  const isGuest = store.isGuestMode;
  const userName = store.demoUser?.name || "Rajkumar Singh";
  const userHandle = `@${userName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "")
    .slice(0, 18) || "citizen"}`;
  const userInitial = userName.trim().charAt(0).toUpperCase() || "C";

  const surfaceBg = isDark ? "#0A1128" : "#F2F6FC";
  const cardBg = isDark ? "#131F37" : "#FFFFFF";
  const cardBorder = isDark
    ? "rgba(255, 255, 255, 0.1)"
    : "rgba(203, 213, 225, 0.7)";
  const dividerColor = isDark
    ? "rgba(255, 255, 255, 0.08)"
    : "rgba(226, 232, 240, 0.75)";

  const navigateFromSidebar = (screen) => {
    onClose();
    store.navigate(screen);
  };

  const handleLogout = () => {
    onClose();
    store.enterGuestFeed();
    store.showNotice("Signed out — browsing in Guest Mode");
  };

  const primaryItems = isGuest
    ? [
        {
          id: "login",
          label: "Sign In / Register",
          icon: LogIn,
          iconColor: "#EA580C",
          screen: "guest-auth",
          highlighted: true,
        },
        {
          id: "activity-disabled",
          label: "Sign in to view activity",
          icon: BarChart2,
          iconColor: "#9CA3AF",
          disabled: true,
        },
        {
          id: "explore-communities",
          label: "Explore Communities",
          icon: Compass,
          iconColor: "#2563EB",
          screen: "explore-communities",
        },
        {
          id: "leaderboard",
          label: "National Leaderboard",
          icon: BarChart3,
          iconColor: "#16A34A",
          screen: "leaderboard",
        },
      ]
    : [
        {
          id: "civic-activity",
          label: "My Civic Activity",
          icon: BarChart2,
          iconColor: "#F97316",
          screen: "civic-activity",
        },
        {
          id: "explore-communities",
          label: "Explore Communities",
          icon: Compass,
          iconColor: "#2563EB",
          screen: "explore-communities",
        },
        {
          id: "leaderboard",
          label: "National Leaderboard",
          icon: BarChart3,
          iconColor: "#16A34A",
          screen: "leaderboard",
        },
        {
          id: "achievements",
          label: "Achievements",
          icon: Trophy,
          iconColor: "#F59E0B",
          screen: "achievements",
        },
        {
          id: "impact-points",
          label: "Impact Points",
          icon: Sparkles,
          iconColor: "#6366F1",
          screen: "impact-points",
          ptsBadge: `${store.impactPoints} PTS`,
        },
        {
          id: "saved-posts",
          label: "Saved Posts",
          icon: Bookmark,
          iconColor: "#138808",
          screen: "saved-posts",
        },
      ];

  const secondaryItems = [
    {
      id: "values",
      label: "Platform Values & Ethics",
      icon: Gavel,
      iconColor: "#475569",
      screen: "platform-values",
    },
    {
      id: "help",
      label: "Help & Support",
      icon: Headset,
      iconColor: "#2563EB",
      screen: "help-support",
    },
    {
      id: "settings",
      label: "Settings",
      icon: Settings,
      iconColor: "#475569",
      screen: "settings",
    },
    {
      id: "about",
      label: "About Ek Pehal",
      icon: Info,
      iconColor: "#1E40AF",
      screen: "about",
    },
  ];

  return (
    <div className="absolute inset-0 z-40 flex bg-black/40 backdrop-blur-[1px]">
      <aside
        style={{ backgroundColor: surfaceBg }}
        className="relative w-[78%] max-w-[288px] h-full flex flex-col overflow-hidden shadow-2xl"
      >
        {/* Top Cultural Backdrop */}
        <div className="pointer-events-none absolute top-0 inset-x-0 h-[112px] overflow-hidden">
          <img
            src="/images/apps/swairaj/achievements-background.webp"
            alt=""
            className={`w-full h-full object-cover object-top ${
              isDark ? "opacity-15" : "opacity-95"
            }`}
          />
          <div
            style={{
              background: `linear-gradient(180deg, transparent 0%, ${surfaceBg} 100%)`,
            }}
            className="absolute inset-x-0 bottom-0 h-8"
          />
        </div>

        {/* Header */}
        <div className="relative z-10 flex items-center justify-between px-3.5 pt-3 pb-2 shrink-0">
          <div className="flex items-center gap-2">
            <img
              src="/images/apps/swairaj/feed-logo.webp"
              alt="Ek Pehal"
              className="w-8 h-8 object-contain"
            />
            <div>
              <div
                className={`text-[15.5px] font-extrabold leading-[1.15] ${
                  isDark ? "text-white" : "text-[#0B1B48]"
                }`}
              >
                Ek Pehal
              </div>
              <div className="flex items-center gap-1 mt-0.5">
                <span className="w-2 h-[1.5px] rounded-full bg-[#FF9933]" />
                <span
                  className={`text-[9px] font-semibold ${
                    isDark ? "text-slate-300" : "text-[#64748B]"
                  }`}
                >
                  Voice of Nation
                </span>
                <span className="w-2 h-[1.5px] rounded-full bg-[#138808]" />
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close menu"
            className={`p-1.5 rounded-full transition-colors cursor-pointer ${
              isDark ? "text-slate-200 hover:bg-white/10" : "text-[#0B1B48] hover:bg-black/5"
            }`}
          >
            <X className="w-[18px] h-[18px]" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="relative z-10 flex-1 overflow-y-auto px-3 pb-14 space-y-2.5">
          {/* Profile Card */}
          <button
            type="button"
            onClick={() => {
              onClose?.();
              store.navigate(isGuest ? "guest-auth" : "profile", {
                selectedProfileId: "self",
              });
            }}
            style={{ backgroundColor: cardBg, borderColor: cardBorder }}
            className="w-full flex items-center gap-2.5 p-2.5 rounded-[18px] border shadow-[0_3px_8px_rgba(15,23,42,0.05)] text-left cursor-pointer active:scale-[0.99] transition-transform"
          >
            {isGuest ? (
              <div
                className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 ${
                  isDark ? "bg-blue-500/20" : "bg-[#E5EEFD]"
                }`}
              >
                <User className="w-5 h-5 text-[#1254D3]" />
              </div>
            ) : (
              <div
                className={`p-[2px] rounded-full border-2 shrink-0 ${
                  isDark ? "border-sky-400/40" : "border-[#DCEAFE]"
                }`}
              >
                <div
                  className={`w-10 h-10 rounded-full flex items-center justify-center text-[16px] font-extrabold text-[#1254D3] ${
                    isDark ? "bg-blue-500/20 text-sky-300" : "bg-[#E5EEFD]"
                  }`}
                >
                  {userInitial}
                </div>
              </div>
            )}

            <div className="flex-1 min-w-0">
              {isGuest ? (
                <>
                  <div
                    className={`text-[13.5px] font-extrabold truncate ${
                      isDark ? "text-white" : "text-[#0B1B48]"
                    }`}
                  >
                    Welcome, Citizen
                  </div>
                  <div
                    className={`text-[10.5px] leading-snug mt-0.5 ${
                      isDark ? "text-slate-400" : "text-[#64748B]"
                    }`}
                  >
                    Sign in to raise issues &amp; track your impact
                  </div>
                </>
              ) : (
                <>
                  <div
                    className={`text-[13.5px] font-extrabold truncate ${
                      isDark ? "text-white" : "text-[#0B1B48]"
                    }`}
                  >
                    {userName}
                  </div>
                  <div
                    className={`text-[10.5px] truncate ${
                      isDark ? "text-slate-400" : "text-[#64748B]"
                    }`}
                  >
                    {userHandle}
                  </div>
                  <div
                    className={`inline-flex items-center gap-1 mt-1 px-2 py-0.5 rounded-full text-[9.5px] font-bold ${
                      isDark
                        ? "bg-emerald-500/20 text-emerald-300"
                        : "bg-[#DCFCE7] text-[#15803D]"
                    }`}
                  >
                    <ShieldCheck className="w-2.5 h-2.5" />
                    <span>Verified Demo</span>
                  </div>
                </>
              )}
            </div>

            <ChevronRight
              className={`w-4 h-4 shrink-0 ${
                isDark ? "text-slate-400" : "text-[#475569]"
              }`}
            />
          </button>

          {/* Primary Menu Group Card */}
          <div
            style={{ backgroundColor: cardBg, borderColor: cardBorder }}
            className="rounded-[18px] border overflow-hidden shadow-[0_2px_8px_rgba(15,23,42,0.04)]"
          >
            {primaryItems.map((item, idx) => (
              <SidebarMenuRow
                key={item.id}
                item={item}
                isDark={isDark}
                isLast={idx === primaryItems.length - 1}
                dividerColor={dividerColor}
                onSelect={() => navigateFromSidebar(item.screen)}
              />
            ))}
          </div>

          {/* Secondary Menu Group Card */}
          <div
            style={{ backgroundColor: cardBg, borderColor: cardBorder }}
            className="rounded-[18px] border overflow-hidden shadow-[0_2px_8px_rgba(15,23,42,0.04)]"
          >
            {secondaryItems.map((item, idx) => (
              <SidebarMenuRow
                key={item.id}
                item={item}
                isDark={isDark}
                isLast={idx === secondaryItems.length - 1}
                dividerColor={dividerColor}
                onSelect={() => navigateFromSidebar(item.screen)}
              />
            ))}
          </div>

          {/* Logout Pill Button (when signed in) */}
          {!isGuest && (
            <button
              type="button"
              onClick={handleLogout}
              style={{ backgroundColor: cardBg, borderColor: cardBorder }}
              className="w-full h-[40px] rounded-full border flex items-center justify-center gap-2 text-[13px] font-bold shadow-xs hover:opacity-90 cursor-pointer"
            >
              <LogOut
                className={`w-4 h-4 ${
                  isDark ? "text-white" : "text-[#0B1B48]"
                }`}
              />
              <span className={isDark ? "text-white" : "text-[#0B1B48]"}>
                Logout
              </span>
            </button>
          )}
        </div>

        {/* Bottom Cultural Skyline + Tagline */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[52px] flex flex-col justify-end">
          <img
            src="/images/apps/swairaj/welcome-bottom.webp"
            alt=""
            className={`absolute inset-x-0 bottom-2 w-full h-[42px] object-cover ${
              isDark ? "opacity-15" : "opacity-45"
            }`}
          />
          <div className="relative z-10 flex items-center justify-center gap-2 px-4 pb-1.5">
            <span className="flex-1 h-[0.5px] bg-slate-400/50" />
            <span
              className={`text-[9.5px] font-semibold whitespace-nowrap ${
                isDark ? "text-slate-400" : "text-[#0B2D6B]"
              }`}
            >
              Together for a Better India
            </span>
            <span className="flex-1 h-[0.5px] bg-slate-400/50" />
          </div>
        </div>
      </aside>

      <div className="flex-1" onClick={onClose} />
    </div>
  );
}

function SidebarMenuRow({ item, isDark, isLast, dividerColor, onSelect }) {
  const Icon = item.icon;
  const disabled = Boolean(item.disabled);
  const highlighted = Boolean(item.highlighted);

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={disabled ? undefined : onSelect}
      style={{
        borderBottomWidth: isLast ? 0 : "1px",
        borderBottomColor: dividerColor,
        backgroundColor: highlighted
          ? isDark
            ? "rgba(255,153,51,0.12)"
            : "rgba(255,153,51,0.08)"
          : "transparent",
      }}
      className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 text-left transition-opacity ${
        disabled
          ? "opacity-55 cursor-default"
          : "hover:opacity-80 cursor-pointer"
      }`}
    >
      <Icon
        className="w-[17px] h-[17px] shrink-0"
        style={{ color: highlighted ? "#EA580C" : item.iconColor }}
      />
      <span
        className={`flex-1 text-[12.5px] font-semibold truncate ${
          highlighted
            ? "text-[#EA580C] font-bold"
            : disabled
              ? "italic text-slate-400"
              : isDark
                ? "text-slate-100"
                : "text-[#0B1B48]"
        }`}
      >
        {item.label}
      </span>
      {item.ptsBadge && (
        <span
          className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
            isDark
              ? "bg-indigo-500/25 text-indigo-300"
              : "bg-[#EDE9FE] text-[#4F46E5]"
          }`}
        >
          {item.ptsBadge}
        </span>
      )}
      {!disabled && (
        <ChevronRight
          className={`w-3.5 h-3.5 shrink-0 ${
            isDark ? "text-slate-500" : "text-slate-400"
          }`}
        />
      )}
    </button>
  );
}
