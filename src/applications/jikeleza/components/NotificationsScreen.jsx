import { useState } from "react";
import {
  ArrowLeft,
  Bell,
  Car,
  ChevronRight,
  Settings,
  ShieldCheck,
  Tag,
  Wallet,
  X,
} from "lucide-react";

const FILTER_TABS = ["All", "Trips", "Offers", "Promotions", "Account"];

/**
 * Redesigned Notifications screen matching NotificationsScreen.tsx and the attached screenshot:
 * - Circular back button, centered "Notifications" title, circular settings gear button
 * - Horizontal filter pills: All (with red dot), Trips, Offers, Promotions, Account
 * - Empty state with empty_notifications.webp 3D bell illustration + "You'll be notified" button
 * - Live grouped notifications + Notification Detail view when notifications exist
 * - Bottom "Stay updated" shield info card
 */
export default function NotificationsScreen({ store }) {
  const [activeTab, setActiveTab] = useState("All");
  const [selectedNotif, setSelectedNotif] = useState(null);
  const [optionsOpen, setOptionsOpen] = useState(false);

  const notifications = store.notifications || [];
  const hasUnread = notifications.some((n) => n.isUnread);

  const filtered = notifications.filter((item) => {
    if (activeTab === "All") return true;
    if (activeTab === "Trips")
      return item.category === "Trips" || item.category === "Payment";
    if (activeTab === "Offers") return item.category === "Offers";
    if (activeTab === "Promotions") return item.category === "Promotions";
    if (activeTab === "Account") return item.category === "Account";
    return true;
  });

  const getIconMeta = (category) => {
    if (category === "Trips")
      return { Icon: Car, bg: "bg-emerald-100", fg: "text-emerald-600" };
    if (category === "Payment")
      return { Icon: Wallet, bg: "bg-amber-100", fg: "text-amber-600" };
    if (category === "Account")
      return { Icon: ShieldCheck, bg: "bg-indigo-100", fg: "text-indigo-600" };
    return { Icon: Tag, bg: "bg-pink-100", fg: "text-pink-600" };
  };

  if (selectedNotif) {
    const meta = getIconMeta(selectedNotif.category);
    const IconComp = meta.Icon;
    return (
      <div className="flex-1 min-h-0 flex flex-col bg-white text-[#111827] overflow-hidden">
        <div className="px-4 pt-3 pb-3 flex items-center justify-between border-b border-slate-100 shrink-0">
          <button
            type="button"
            onClick={() => setSelectedNotif(null)}
            aria-label="Back to notifications"
            className="w-9 h-9 rounded-full bg-white border border-[#E2E8F0] flex items-center justify-center"
          >
            <ArrowLeft className="w-[18px] h-[18px]" />
          </button>
          <h2 className="text-[16px] font-bold">Notification Details</h2>
          <div className="w-9" />
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto p-5 space-y-4">
          <div className="flex flex-col items-center text-center pt-2">
            <span className={`w-16 h-16 rounded-full ${meta.bg} ${meta.fg} flex items-center justify-center mb-3`}>
              <IconComp className="w-7 h-7" />
            </span>
            <h3 className="text-[17px] font-bold">{selectedNotif.title}</h3>
            <span className="text-[11.5px] text-[#64748B] mt-0.5">{selectedNotif.time}</span>
          </div>

          <div className="rounded-[16px] bg-[#F8F9FB] border border-[#E2E8F0] p-4 text-[13px] text-[#111827] leading-relaxed">
            {selectedNotif.message}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative flex-1 min-h-0 flex flex-col bg-white text-[#111827] overflow-hidden">
      {/* Header */}
      <div className="px-4 pt-3 pb-2.5 flex items-center justify-between shrink-0">
        <button
          type="button"
          onClick={() => store.goBack()}
          aria-label="Back"
          className="w-9 h-9 rounded-full bg-white border border-[#E2E8F0] shadow-[0_2px_6px_rgba(0,0,0,0.06)] flex items-center justify-center text-[#111827] hover:bg-slate-50"
        >
          <ArrowLeft className="w-[18px] h-[18px]" />
        </button>

        <h2 className="text-[17px] font-bold tracking-tight">Notifications</h2>

        <button
          type="button"
          onClick={() => setOptionsOpen(true)}
          aria-label="Notification options"
          className="w-9 h-9 rounded-full bg-white border border-[#E2E8F0] shadow-[0_2px_6px_rgba(0,0,0,0.06)] flex items-center justify-center text-[#111827] hover:bg-slate-50"
        >
          <Settings className="w-[18px] h-[18px]" />
        </button>
      </div>

      {/* Filter Tabs */}
      <div className="px-4 py-2 flex items-center gap-2 overflow-x-auto shrink-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {FILTER_TABS.map((tab) => {
          const isActive = activeTab === tab.id || activeTab === tab;
          return (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className={`relative shrink-0 px-4 py-1.5 rounded-full text-[12.5px] font-semibold transition-all ${
                isActive
                  ? "bg-[#3B68F6] text-white shadow-xs"
                  : "bg-[#F8F9FB] border border-[#E2E8F0] text-[#475569] hover:bg-slate-100"
              }`}
            >
              <span>{tab}</span>
              {tab === "All" && (
                <span className="absolute top-1 right-1.5 w-[7px] h-[7px] rounded-full bg-[#EF4444] ring-1 ring-white" />
              )}
            </button>
          );
        })}
      </div>

      {/* Main Content */}
      <div className="flex-1 min-h-0 flex flex-col justify-between overflow-y-auto px-4 pb-4">
        {filtered.length > 0 ? (
          <div className="pt-2 space-y-2.5">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#64748B] px-1">
              Recent
            </div>
            {filtered.map((item) => {
              const meta = getIconMeta(item.category);
              const IconComp = meta.Icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    store.markNotificationRead?.(item.id);
                    setSelectedNotif(item);
                  }}
                  className="w-full p-3 rounded-[16px] bg-white border border-[#E2E8F0] flex items-center gap-2.5 text-left hover:bg-slate-50 transition-colors"
                >
                  <div className="w-2 flex justify-center shrink-0">
                    {item.isUnread && (
                      <span className="w-2 h-2 rounded-full bg-[#3B68F6]" />
                    )}
                  </div>
                  <span
                    className={`w-10 h-10 rounded-full ${meta.bg} ${meta.fg} flex items-center justify-center shrink-0`}
                  >
                    <IconComp className="w-5 h-5" />
                  </span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[13px] font-bold text-[#111827] truncate">
                        {item.title}
                      </span>
                      <span className="text-[10px] text-[#94A3B8] shrink-0">
                        {item.time}
                      </span>
                    </div>
                    <div className="text-[11.5px] text-[#64748B] line-clamp-2 mt-0.5">
                      {item.message}
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-[#94A3B8] shrink-0" />
                </button>
              );
            })}
          </div>
        ) : (
          /* Empty State matching Screenshot 2 */
          <div className="flex-1 flex flex-col items-center justify-center text-center px-4 py-6">
            <img
              src="/images/apps/jikeleza/empty_notifications.webp"
              alt="No notifications yet"
              className="w-[168px] h-[168px] object-contain mb-3"
            />
            <h3 className="text-[18px] font-bold text-[#111827]">
              No notifications yet
            </h3>
            <p className="text-[12.5px] text-[#64748B] leading-relaxed mt-1.5 max-w-[250px]">
              You&apos;re all caught up! When there&apos;s something important, you&apos;ll see it here.
            </p>
            <button
              type="button"
              onClick={() =>
                store.showNotice(
                  "Notifications active — you'll get ride & offer alerts here"
                )
              }
              className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 rounded-[12px] border border-[#3B68F6] bg-white text-[#3B68F6] text-[13px] font-semibold hover:bg-[#EFF6FF] active:scale-[0.98] transition-all"
            >
              <Bell className="w-4 h-4" />
              <span>You&apos;ll be notified</span>
            </button>
          </div>
        )}

        {/* Bottom "Stay updated" Card matching Screenshot 2 */}
        <div className="mt-4 rounded-[16px] bg-[#F8F9FB] border border-[#E2E8F0]/70 p-3.5 flex items-center gap-3 shrink-0">
          <span className="w-10 h-10 rounded-full bg-[#EFF6FF] text-[#3B68F6] flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </span>
          <div className="min-w-0">
            <div className="text-[13.5px] font-bold text-[#111827]">Stay updated</div>
            <div className="text-[11.5px] text-[#64748B] leading-snug mt-0.5">
              We&apos;ll notify you about ride updates, offers, promotions and more.
            </div>
          </div>
        </div>
      </div>

      {/* Settings / Options Sheet */}
      {optionsOpen && (
        <div
          onClick={() => setOptionsOpen(false)}
          className="absolute inset-0 z-50 bg-black/45 flex items-end"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full bg-white rounded-t-[24px] p-4 space-y-2 shadow-2xl"
          >
            <div className="flex items-center justify-between pb-1">
              <h4 className="font-bold text-[14.5px]">Notification Options</h4>
              <button type="button" onClick={() => setOptionsOpen(false)}>
                <X className="w-4 h-4 text-slate-400" />
              </button>
            </div>

            {hasUnread && (
              <button
                type="button"
                onClick={() => {
                  store.markAllNotificationsRead?.();
                  setOptionsOpen(false);
                }}
                className="w-full py-2.5 px-3 rounded-xl bg-[#F8F9FB] hover:bg-slate-100 text-left font-semibold text-[13px]"
              >
                Mark all as read
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                store.seedSampleNotifications?.();
                setOptionsOpen(false);
              }}
              className="w-full py-2.5 px-3 rounded-xl bg-[#EFF6FF] text-[#2F50C1] text-left font-semibold text-[13px]"
            >
              Load Sample Notifications (Demo)
            </button>

            {notifications.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  store.clearNotifications?.();
                  setOptionsOpen(false);
                }}
                className="w-full py-2.5 px-3 rounded-xl bg-red-50 text-red-600 text-left font-semibold text-[13px]"
              >
                Clear all notifications
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
