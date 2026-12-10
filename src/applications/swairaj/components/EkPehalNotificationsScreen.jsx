import { useEffect, useMemo, useState } from "react";
import {
  Bell,
  ChevronLeft,
  ChevronRight,
  Heart,
  Megaphone,
  MessageSquare,
  Settings,
  ShieldCheck,
  Trophy,
  Users,
} from "lucide-react";
import { useSwairajPreviewStore } from "../store/swairajPreviewStore";
import { EkPehalBottomNav } from "./EkPehalFeed";

const FILTERS = [
  { id: "all", label: "All" },
  { id: "civic", label: "Civic Issues" },
  { id: "discussions", label: "Discussions" },
  { id: "alerts", label: "Alerts" },
];

function classifyNotification(item) {
  const title = (item.title || "").toLowerCase();
  if (title.includes("point") || title.includes("badge") || title.includes("alert")) {
    return {
      category: "alerts",
      icon: Trophy,
      iconBg: "#FFEDD5",
      darkIconBg: "rgba(249, 115, 22, 0.2)",
      iconColor: "#EA580C",
      isHighlight: true,
    };
  }
  if (title.includes("councillor") || title.includes("ward") || title.includes("issue")) {
    return {
      category: "civic",
      icon: Megaphone,
      iconBg: "#EDE9FE",
      darkIconBg: "rgba(124, 58, 237, 0.2)",
      iconColor: "#7C3AED",
      isHighlight: false,
    };
  }
  if (title.includes("poll") || title.includes("reply") || title.includes("comment")) {
    return {
      category: "discussions",
      icon: MessageSquare,
      iconBg: "#E0F2FE",
      darkIconBg: "rgba(14, 165, 233, 0.2)",
      iconColor: "#0284C7",
      isHighlight: false,
    };
  }
  if (title.includes("verified")) {
    return {
      category: "alerts",
      icon: ShieldCheck,
      iconBg: "#DBEAFE",
      darkIconBg: "rgba(37, 99, 235, 0.2)",
      iconColor: "#2563EB",
      isHighlight: false,
    };
  }
  if (title.includes("follow")) {
    return {
      category: "discussions",
      icon: Users,
      iconBg: "#DCFCE7",
      darkIconBg: "rgba(22, 163, 74, 0.2)",
      iconColor: "#16A34A",
      isHighlight: false,
    };
  }
  return {
    category: "discussions",
    icon: Heart,
    iconBg: "#FCE7F3",
    darkIconBg: "rgba(236, 72, 153, 0.2)",
    iconColor: "#DB2777",
    isHighlight: false,
  };
}

export default function EkPehalNotificationsScreen() {
  const store = useSwairajPreviewStore();
  const isDark = store.scheme === "dark";
  const [activeFilter, setActiveFilter] = useState("all");

  const markNotificationsRead = useSwairajPreviewStore(
    (s) => s.markNotificationsRead
  );

  const unreadCount = store.notifications.filter((n) => n.unread).length;

  useEffect(() => {
    const t = setTimeout(() => {
      markNotificationsRead();
    }, 1200);
    return () => clearTimeout(t);
  }, [markNotificationsRead]);

  const enriched = useMemo(
    () =>
      store.notifications.map((item) => ({
        item,
        ...classifyNotification(item),
      })),
    [store.notifications]
  );

  const filtered = useMemo(() => {
    if (activeFilter === "all") return enriched;
    return enriched.filter((n) => n.category === activeFilter);
  }, [enriched, activeFilter]);

  const surfaceBg = isDark ? "#0F172A" : "#F3F7FD";
  const headingColor = isDark ? "#FFFFFF" : "#0B1B48";
  const subtextColor = isDark ? "#94A3B8" : "#64748B";
  const linkColor = isDark ? "#60A5FA" : "#143B86";
  const cardBg = isDark ? "rgba(20, 31, 58, 0.94)" : "rgba(255, 255, 255, 0.95)";
  const cardBorder = isDark ? "rgba(148, 163, 184, 0.16)" : "rgba(226, 232, 240, 0.9)";

  return (
    <div
      style={{
        background: isDark
          ? "linear-gradient(180deg, #0A1128 0%, #0F172A 55%, #111C44 100%)"
          : "linear-gradient(180deg, #EDF3FB 0%, #F7FAFF 55%, #EEF4FC 100%)",
        backgroundColor: surfaceBg,
      }}
      className="relative flex-1 min-h-0 flex flex-col overflow-hidden"
    >
      {/* Header matching NotificationsScreen.tsx */}
      <header className="relative z-10 flex items-center justify-between px-3.5 pt-3 pb-2.5 gap-2.5 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <button
            type="button"
            onClick={store.goHome}
            aria-label="Go back"
            style={{ color: headingColor }}
            className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>

          <div
            style={{
              background: "linear-gradient(135deg, #FFA63A 0%, #F97316 100%)",
            }}
            className="w-9.5 h-9.5 rounded-xl flex items-center justify-center shadow-[0_3px_6px_rgba(249,115,22,0.24)] shrink-0"
          >
            <Bell className="w-4.5 h-4.5 text-white" />
          </div>

          <div className="min-w-0">
            <h2
              style={{ color: headingColor }}
              className="text-[18px] font-extrabold tracking-tight leading-tight"
            >
              Notifications
            </h2>
            <p style={{ color: subtextColor }} className="text-[11px] font-medium mt-0.5">
              {unreadCount > 0
                ? `${unreadCount} unread update${unreadCount > 1 ? "s" : ""}`
                : "You are all caught up"}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => store.navigate("settings")}
          aria-label="Notification preferences"
          style={{ color: headingColor }}
          className="w-9 h-9 rounded-full flex items-center justify-center shrink-0 cursor-pointer"
        >
          <Settings className="w-5 h-5" />
        </button>
      </header>

      {/* Filter Pills */}
      <div className="relative z-10 px-4 pb-2 shrink-0">
        <div className="flex items-center gap-2 overflow-x-auto py-1">
          {FILTERS.map((filter) => {
            const isActive = activeFilter === filter.id;
            const showCount = filter.id === "all" && store.notifications.length > 0;
            return (
              <button
                key={filter.id}
                type="button"
                onClick={() => setActiveFilter(filter.id)}
                style={{
                  backgroundColor: isActive
                    ? isDark
                      ? "#2563EB"
                      : "#0B2D6B"
                    : cardBg,
                  borderColor: isActive
                    ? isDark
                      ? "#2563EB"
                      : "#0B2D6B"
                    : cardBorder,
                  color: isActive ? "#FFFFFF" : headingColor,
                }}
                className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border text-[11.5px] font-bold shrink-0 cursor-pointer shadow-2xs"
              >
                <span>{filter.label}</span>
                {showCount && (
                  <span
                    style={{
                      backgroundColor: isActive
                        ? "rgba(255,255,255,0.22)"
                        : isDark
                          ? "rgba(148,163,184,0.16)"
                          : "#E2E8F0",
                      color: isActive ? "#FFFFFF" : headingColor,
                    }}
                    className="px-1.5 py-0.5 rounded-full text-[10px] font-extrabold leading-none"
                  >
                    {store.notifications.length}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Notifications Body */}
      <div className="relative z-10 flex-1 overflow-y-auto px-3.5 pb-28 space-y-2.5">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center text-center py-10 px-6">
            <img
              src="/images/apps/swairaj/no-notification.png"
              alt="No notifications"
              className="w-28 h-28 object-contain mb-2"
            />
            <div style={{ color: headingColor }} className="text-[15px] font-bold">
              No notifications
            </div>
            <p style={{ color: subtextColor }} className="text-[12px] mt-1">
              You&apos;re all caught up! Check back later.
            </p>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between px-0.5 pt-1">
              <span style={{ color: headingColor }} className="text-[13px] font-extrabold">
                Recent Updates
              </span>
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={markNotificationsRead}
                  style={{ color: linkColor }}
                  className="text-[11.5px] font-bold cursor-pointer"
                >
                  Mark all as read
                </button>
              )}
            </div>

            <div className="space-y-2">
              {filtered.map((entry) => {
                const { item, icon: IconComp, iconBg, darkIconBg, iconColor, isHighlight } = entry;
                const itemBg = isHighlight
                  ? isDark
                    ? "rgba(249, 115, 22, 0.14)"
                    : "#FFF5EB"
                  : cardBg;
                const itemBorder = isHighlight
                  ? isDark
                    ? "rgba(249, 115, 22, 0.28)"
                    : "#FDE2C8"
                  : cardBorder;

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() =>
                      store.navigate("post-detail", { selectedPostId: item.postId })
                    }
                    style={{ backgroundColor: itemBg, borderColor: itemBorder }}
                    className="w-full rounded-[16px] border p-3 flex items-center gap-3 text-left shadow-xs cursor-pointer active:scale-[0.99] transition-transform"
                  >
                    <div
                      style={{ backgroundColor: isDark ? darkIconBg : iconBg }}
                      className="relative w-10 h-10 rounded-full flex items-center justify-center shrink-0"
                    >
                      <IconComp style={{ color: iconColor }} className="w-5 h-5" />
                      {item.unread && (
                        <span
                          style={{ borderColor: isDark ? "#0F172A" : "#FFFFFF" }}
                          className="absolute top-0 right-0 w-2.5 h-2.5 rounded-full bg-[#2563EB] border-2"
                        />
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div
                        style={{ color: headingColor }}
                        className="text-[12.5px] font-bold leading-snug"
                      >
                        {item.title}
                      </div>
                      {item.subtitle && (
                        <p
                          style={{ color: subtextColor }}
                          className="text-[11px] leading-snug line-clamp-2 mt-0.5"
                        >
                          {item.subtitle}
                        </p>
                      )}
                      <div style={{ color: subtextColor }} className="text-[10px] font-medium mt-1">
                        {item.time}
                      </div>
                    </div>

                    <ChevronRight style={{ color: subtextColor }} className="w-4 h-4 shrink-0" />
                  </button>
                );
              })}
            </div>
          </>
        )}
      </div>

      {/* Bottom Cultural Banner */}
      <div className="pointer-events-none absolute bottom-12 inset-x-3 z-0 flex justify-center">
        <img
          src="/images/apps/swairaj/notification-bottom.webp"
          alt=""
          className={`w-full h-16 object-contain object-bottom ${
            isDark ? "opacity-75" : "opacity-95"
          }`}
        />
      </div>

      <EkPehalBottomNav />
    </div>
  );
}
