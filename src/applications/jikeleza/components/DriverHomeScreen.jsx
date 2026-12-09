import { useState } from "react";
import {
  Bell,
  Briefcase,
  CalendarClock,
  Car,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Flame,
  IndianRupee,
  List,
  LocateFixed,
  Navigation,
  Power,
  Shield,
  ShieldCheck,
  TrendingUp,
  Wallet,
} from "lucide-react";
import {
  INCOMING_DRIVER_OFFERS,
  SA_LANDMARKS,
} from "../data/jikelezaDemoData";
import InteractiveMap from "./InteractiveMap";

const PERIOD_CYCLE = ["month", "week", "today"];
const PERIOD_LABELS = {
  month: "This Month",
  week: "This Week",
  today: "Today",
};

function formatCurrency(amount = 0) {
  const num = Number(amount) || 0;
  return `R${num % 1 !== 0 ? num.toFixed(2) : num}`;
}

export default function DriverHomeScreen({ store }) {
  const [selectedPeriod, setSelectedPeriod] = useState("month");
  const [showHotspots, setShowHotspots] = useState(true);
  const [recenterTrigger, setRecenterTrigger] = useState(0);
  const [isMapInteracting, setIsMapInteracting] = useState(false);

  const profile = store.driverProfile || {};
  const driverName = `${profile.firstName || "GooglePlay"} ${profile.lastName || "Driver"}`.trim();
  const initials = driverName
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || "")
    .join("") || "GD";

  const offer = INCOMING_DRIVER_OFFERS[store.driverOfferIndex] || INCOMING_DRIVER_OFFERS[0];
  const driverLocation = store.userCurrentLocation || store.pickup || SA_LANDMARKS[0];
  const unreadNotifsCount = (store.notifications || []).filter((n) => !n.isRead).length;

  const cyclePeriod = () => {
    setSelectedPeriod((prev) => {
      const idx = PERIOD_CYCLE.indexOf(prev);
      return PERIOD_CYCLE[(idx + 1) % PERIOD_CYCLE.length];
    });
  };

  // OFF-DUTY DASHBOARD VIEW (matches Jikeleza DashboardView / Off-Duty screenshot)
  if (!store.driverOnline && store.driverRidePhase === "idle") {
    const periodEarnings = store.driverEarningsToday;
    const todayHours = Number(store.driverOnlineHoursToday || 0).toFixed(1);
    const weekHours = Number(store.driverOnlineHoursWeek || 0).toFixed(1);
    const recentTrips = store.driverRecentTrips || [];

    return (
      <div className="flex-1 min-h-0 flex flex-col bg-[#FFFFFF] text-[#0F172A] overflow-hidden">
        <div className="flex-1 min-h-0 overflow-y-auto px-4 pt-3 pb-7">
          {/* Header: Avatar + Welcome + Bell */}
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => store.navigate("profile")}
                aria-label="Open driver profile"
                className="relative w-12 h-12 rounded-full bg-[#8B5CF6] text-white flex items-center justify-center shrink-0 shadow-sm hover:opacity-95 transition-opacity"
              >
                <span className="text-[16px] font-bold tracking-tight">
                  {initials}
                </span>
                <span className="absolute bottom-0 right-0 w-3.5 h-3.5 rounded-full bg-[#10B981] border-2 border-white" />
              </button>

              <div className="min-w-0">
                <p className="text-[12px] text-[#64748B] font-normal leading-tight">
                  Welcome back,
                </p>
                <h2 className="text-[16px] font-extrabold text-[#0F172A] tracking-tight truncate mt-0.5">
                  {driverName}
                </h2>
              </div>
            </div>

            <button
              type="button"
              onClick={() => store.navigate("notifications")}
              aria-label="Open notifications"
              className="relative w-10 h-10 rounded-full bg-white border border-slate-100 shadow-[0_2px_10px_rgba(15,23,42,0.06)] flex items-center justify-center shrink-0 hover:bg-slate-50 transition-colors"
            >
              <Bell className="w-[18px] h-[18px] text-[#2563EB]" />
              <span
                className={`absolute top-2.5 right-2.5 w-2 h-2 rounded-full bg-[#EF4444] ${
                  unreadNotifsCount > 0 ? "ring-2 ring-white" : ""
                }`}
              />
            </button>
          </div>

          {/* Segmented Duty Toggle (Off-Duty / On-Duty) */}
          <div className="bg-white rounded-full p-1 border border-slate-200/80 shadow-[0_3px_12px_rgba(15,23,42,0.06)] flex items-center mb-6">
            <button
              type="button"
              onClick={() => store.toggleDriverOnline(false)}
              className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-full bg-[#2F4BC5] text-white text-[13px] font-bold shadow-sm transition-all"
            >
              <Briefcase className="w-4 h-4 fill-white text-white" />
              <span>Off-Duty</span>
            </button>
            <button
              type="button"
              onClick={() => store.toggleDriverOnline(true)}
              className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-full text-[#64748B] hover:text-[#0F172A] text-[13px] font-semibold transition-all"
            >
              <Briefcase className="w-4 h-4 fill-current" />
              <span>On-Duty</span>
            </button>
          </div>

          {/* Earnings Summary */}
          <div className="mb-6">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-[14.5px] font-bold text-[#0F172A]">
                Earnings Summary
              </h3>
              <button
                type="button"
                onClick={cyclePeriod}
                className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#2F50C1] hover:opacity-80"
              >
                <span>{PERIOD_LABELS[selectedPeriod]}</span>
                <ChevronDown className="w-3.5 h-3.5" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => store.navigate("earnings")}
              className="w-full text-left rounded-[18px] p-4.5 text-white relative overflow-hidden shadow-[0_10px_24px_rgba(47,75,197,0.28)] transition-transform active:scale-[0.99]"
              style={{
                background:
                  "linear-gradient(135deg, #2F4BC5 0%, #3E63EB 55%, #5687FF 100%)",
              }}
            >
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-[11.5px] text-white/90 font-medium">
                    Today&apos;s Net Earnings
                  </p>
                  <p className="text-[28px] font-extrabold tracking-tight leading-tight mt-1">
                    {formatCurrency(store.driverEarningsToday)}
                  </p>
                </div>
                <div className="pt-2 pr-1 opacity-25">
                  <Wallet className="w-10 h-10 text-white" strokeWidth={1.75} />
                </div>
              </div>

              <div className="h-px bg-white/20 my-3.5" />

              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-[11.5px] font-medium text-white/95">
                    {PERIOD_LABELS[selectedPeriod]} Net Earnings
                  </p>
                  <p className="text-[10.5px] text-white/75 mt-0.5">
                    Available Payout: {formatCurrency(store.driverAvailablePayout)}
                  </p>
                </div>
                <span className="text-[14px] font-bold">
                  {formatCurrency(periodEarnings)}
                </span>
              </div>
            </button>
          </div>

          {/* Work Summary */}
          <div className="mb-6">
            <h3 className="text-[14.5px] font-bold text-[#0F172A] mb-3">
              Work Summary
            </h3>
            <div className="grid grid-cols-2 gap-3">
              {/* Time Today */}
              <div className="bg-white rounded-[16px] border border-slate-100 shadow-[0_3px_12px_rgba(15,23,42,0.04)] p-3.5">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-full bg-[#EEF2FF] text-[#2F50C1] flex items-center justify-center shrink-0">
                    <Clock className="w-[18px] h-[18px]" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[10.5px] text-[#64748B] font-medium truncate">
                      Time Today
                    </p>
                    <p className="text-[15.5px] font-extrabold text-[#0F172A] leading-tight mt-0.5">
                      {todayHours}{" "}
                      <span className="text-[11px] font-semibold">hrs</span>
                    </p>
                  </div>
                </div>
                <div className="mt-4 h-[2px] w-full bg-[#2F50C1] rounded-full" />
              </div>

              {/* Last 7 Days */}
              <div className="bg-white rounded-[16px] border border-slate-100 shadow-[0_3px_12px_rgba(15,23,42,0.04)] p-3.5">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-full bg-[#ECFDF5] text-[#10B981] flex items-center justify-center shrink-0">
                    <CalendarClock className="w-[18px] h-[18px]" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[10.5px] text-[#64748B] font-medium truncate">
                      Last 7 Days
                    </p>
                    <p className="text-[15.5px] font-extrabold text-[#10B981] leading-tight mt-0.5">
                      {weekHours}{" "}
                      <span className="text-[11px] font-semibold">hrs</span>
                    </p>
                  </div>
                </div>
                <div className="mt-4 h-[2px] w-full bg-[#10B981] rounded-full" />
              </div>
            </div>
          </div>

          {/* Recent Activity */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-[14.5px] font-bold text-[#0F172A]">
                Recent Activity
              </h3>
              <button
                type="button"
                onClick={() => store.navigate("history")}
                className="inline-flex items-center gap-0.5 text-[12px] font-semibold text-[#2F50C1] hover:opacity-80"
              >
                <span>See All</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {recentTrips.length === 0 ? (
              <div className="space-y-3">
                <div className="bg-white rounded-[18px] border border-slate-100 shadow-[0_3px_12px_rgba(15,23,42,0.04)] px-5 py-6 text-center">
                  <img
                    src="/images/apps/jikeleza/empty_activity.webp"
                    alt="No recent activity"
                    className="w-32 h-24 object-contain mx-auto mb-3"
                  />
                  <h4 className="text-[14.5px] font-bold text-[#0F172A]">
                    No Recent Activity
                  </h4>
                  <p className="text-[11.5px] text-[#64748B] mt-1.5 leading-relaxed max-w-[230px] mx-auto">
                    You haven&apos;t completed any trips yet. Your earnings will
                    show up here once you start driving.
                  </p>
                </div>

                {/* Start Driving Banner (matches RecentActivityList.tsx scroll footer) */}
                <div className="bg-white rounded-[14px] border border-slate-100 shadow-[0_2px_8px_rgba(15,23,42,0.03)] p-3.5 flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-[#2F50C1] text-white flex items-center justify-center shrink-0">
                    <TrendingUp className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-[12.5px] font-bold text-[#0F172A]">
                      Start driving to earn!
                    </p>
                    <p className="text-[10.5px] text-[#64748B] leading-snug">
                      Go online and accept trips to see your earnings here.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => store.toggleDriverOnline(true)}
                    className="px-3 py-1.5 rounded-lg border border-[#2F50C1] text-[#2F50C1] text-[12px] font-semibold shrink-0 hover:bg-[#EEF2FF] transition-colors"
                  >
                    Go Online
                  </button>
                </div>
              </div>
            ) : (
              <div className="bg-white rounded-[18px] border border-slate-100 shadow-[0_3px_12px_rgba(15,23,42,0.04)] divide-y divide-slate-100">
                {recentTrips.slice(0, 3).map((trip) => (
                  <button
                    key={trip.id}
                    type="button"
                    onClick={() => store.navigate("history")}
                    className="w-full px-4 py-3 flex items-center gap-3 text-left hover:bg-slate-50/70 transition-colors"
                  >
                    <div className="w-9 h-9 rounded-full bg-[#ECFDF5] text-[#10B981] flex items-center justify-center shrink-0">
                      <CheckCircle2 className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[13px] font-bold text-[#0F172A] truncate">
                        {trip.dropoff}
                      </p>
                      <p className="text-[11px] text-[#64748B] mt-0.5">
                        {trip.date} • {trip.time} • {trip.paymentMethod}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-[13.5px] font-bold text-[#10B981]">
                        +{formatCurrency(trip.netEarnings)}
                      </p>
                      <p className="text-[10px] text-[#64748B]">Net earned</p>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ON-DUTY / ACTIVE RIDE MAP VIEW (matches Jikeleza RiderHomeScreen + OnDutyHeader + OnDutyBottomBar)
  const onlineHoursFormatted = Number(store.driverOnlineHoursToday || 0).toFixed(1);

  return (
    <div className="relative flex-1 min-h-0 flex flex-col overflow-hidden bg-[#eaeef5]">
      {/* Full-screen Map Layer */}
      <div className="absolute inset-0">
        <InteractiveMap
          pickup={
            store.driverRidePhase !== "idle"
              ? { ...SA_LANDMARKS[0], ...offer.pickupPoint, name: offer.pickup }
              : driverLocation
          }
          dropoff={
            store.driverRidePhase !== "idle"
              ? { ...SA_LANDMARKS[4], ...offer.dropoffPoint, name: offer.dropoff }
              : null
          }
          showRoute={store.driverRidePhase !== "idle"}
          isDriverMode
          driverOnline={store.driverOnline}
          showHotspots={showHotspots}
          showYouMarker={store.driverRidePhase === "idle"}
          hideControls
          recenterTrigger={recenterTrigger}
          onInteractionChange={setIsMapInteracting}
        />
      </div>

      {/* Layer 2: Floating OnDutyHeader */}
      <div className="absolute top-3 inset-x-3 z-20 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => store.navigate("profile")}
          aria-label="Open driver menu"
          className="relative w-11 h-11 rounded-full bg-white border border-slate-100 shadow-[0_4px_12px_rgba(0,0,0,0.12)] flex items-center justify-center shrink-0 hover:bg-slate-50 transition-colors"
        >
          <List className="w-5 h-5 text-[#0F172A]" />
          <span className="absolute top-2.5 right-2.5 w-2 h-2 rounded-full bg-[#2F50C1] border border-white" />
        </button>

        {/* Center You're Online Pill */}
        <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-white border border-slate-100 shadow-[0_4px_12px_rgba(0,0,0,0.12)]">
          <span className="relative flex h-2.5 w-2.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#10B981] opacity-65" />
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#10B981]" />
          </span>
          <span className="text-[12.5px] font-bold text-[#0F172A] whitespace-nowrap">
            You&apos;re Online
          </span>
        </div>

        {/* Right Go Offline Pill */}
        <button
          type="button"
          onClick={() => store.toggleDriverOnline(false)}
          className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-full bg-[#DC2626] hover:bg-[#B91C1C] text-white text-[12px] font-bold shadow-[0_4px_12px_rgba(220,38,38,0.3)] shrink-0 transition-colors"
        >
          <Power className="w-3.5 h-3.5" />
          <span>Go Offline</span>
        </button>
      </div>

      {/* Layer 2.25: On-Duty Right Floating Map Controls */}
      {store.driverRidePhase === "idle" && (
        <div className="absolute top-[68px] right-3 z-20 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={() => {
              const next = !showHotspots;
              setShowHotspots(next);
              store.showNotice(
                next ? "Demand hotspots enabled" : "Demand hotspots hidden"
              );
            }}
            aria-label="Toggle demand hotspots"
            className={`w-11 h-11 rounded-full border border-slate-100 shadow-[0_4px_12px_rgba(0,0,0,0.12)] flex items-center justify-center transition-colors ${
              showHotspots
                ? "bg-[#FEF3C7] text-[#F59E0B]"
                : "bg-white text-[#0F172A]"
            }`}
          >
            <Flame className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={() => store.triggerDemoDriverOffer()}
            aria-label="Simulate incoming ride request"
            className="w-11 h-11 rounded-full bg-white border border-slate-100 shadow-[0_4px_12px_rgba(0,0,0,0.12)] flex items-center justify-center text-[#2F50C1] hover:bg-slate-50 transition-colors"
          >
            <Navigation className="w-[18px] h-[18px]" />
          </button>

          <button
            type="button"
            onClick={() => {
              setRecenterTrigger((n) => n + 1);
              store.showNotice("Centered on your location");
            }}
            aria-label="Recenter map on driver"
            className="w-11 h-11 rounded-full bg-white border border-slate-100 shadow-[0_4px_12px_rgba(0,0,0,0.12)] flex items-center justify-center text-[#0F172A] hover:bg-slate-50 transition-colors"
          >
            <LocateFixed className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={() => store.navigate("safety")}
            aria-label="Open safety center"
            className="w-11 h-11 rounded-full bg-white border border-slate-100 shadow-[0_4px_12px_rgba(0,0,0,0.12)] flex items-center justify-center text-[#0F172A] hover:bg-slate-50 transition-colors"
          >
            <ShieldCheck className="w-5 h-5" />
          </button>
        </div>
      )}

      {/* Layer 2.5: Bottom Sheet (Default Waiting Bar OR Incoming Offer OR Active Ride) */}
      <div className="mt-auto relative z-20">
        {store.driverRidePhase !== "idle" ? (
          <div className="bg-white rounded-t-[28px] shadow-[0_-8px_28px_rgba(0,0,0,0.14)] border-t border-slate-100 px-4 pt-3 pb-5 space-y-3">
            <div className="w-9 h-1 rounded-full bg-slate-200 mx-auto" />
            <div className="flex items-center justify-between">
              <span className="px-2.5 py-1 rounded-full bg-[#EEF2FF] text-[#2F50C1] text-[10.5px] font-extrabold uppercase tracking-wide">
                {store.driverRidePhase === "to_pickup"
                  ? "Navigate to Pickup"
                  : store.driverRidePhase === "otp_verify"
                    ? "Verify Rider PIN (4821)"
                    : store.driverRidePhase === "on_trip"
                      ? "Trip in Progress"
                      : "Trip Completed"}
              </span>
              <span className="text-[16px] font-extrabold text-[#10B981]">
                {formatCurrency(offer.fare)}
              </span>
            </div>
            <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100 space-y-1">
              <p className="text-[12.5px] font-bold text-[#0F172A]">
                {offer.passengerName} ({offer.passengerRating}★) · {offer.tripType}
              </p>
              <p className="text-[11.5px] text-[#64748B]">
                {offer.pickup} → {offer.dropoff} ({offer.distanceKm} km)
              </p>
            </div>
            <button
              type="button"
              onClick={store.advanceDriverPhase}
              className="w-full py-3 rounded-xl bg-[#2F50C1] hover:bg-[#243F99] text-white font-bold text-[13px] shadow-sm transition-colors"
            >
              {store.driverRidePhase === "to_pickup"
                ? "Mark Arrived at Pickup"
                : store.driverRidePhase === "otp_verify"
                  ? "Confirm PIN & Start Trip"
                  : store.driverRidePhase === "on_trip"
                    ? "Complete Dropoff"
                    : `Collect R${offer.fare} & Back Online`}
            </button>
          </div>
        ) : store.driverIncomingVisible ? (
          <div className="bg-white rounded-t-[28px] shadow-[0_-8px_28px_rgba(0,0,0,0.14)] border-t border-slate-100 px-4 pt-3 pb-5 space-y-3">
            <div className="w-9 h-1 rounded-full bg-slate-200 mx-auto" />
            <div className="flex items-center justify-between">
              <span className="px-2.5 py-0.5 rounded-full bg-[#FEF3C7] text-[#B45309] text-[10px] font-extrabold uppercase">
                Incoming Request · {offer.tripType}
              </span>
              <span className="text-[17px] font-extrabold text-[#10B981]">
                {formatCurrency(offer.fare)}
              </span>
            </div>
            <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100 space-y-1">
              <div className="text-[13px] font-bold text-[#0F172A]">
                {offer.passengerName} ({offer.passengerRating}★)
              </div>
              <div className="text-[11.5px] text-[#475569]">
                Pickup: <span className="font-semibold text-[#0F172A]">{offer.pickup}</span>
              </div>
              <div className="text-[11.5px] text-[#475569]">
                Dropoff: <span className="font-semibold text-[#0F172A]">{offer.dropoff}</span> ·{" "}
                {offer.distanceKm} km
              </div>
            </div>
            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={store.declineDriverOffer}
                className="flex-1 py-2.5 rounded-xl bg-slate-100 text-[#0F172A] font-semibold text-[12.5px] hover:bg-slate-200 transition-colors"
              >
                Decline
              </button>
              <button
                type="button"
                onClick={store.acceptDriverOffer}
                className="flex-1 py-2.5 rounded-xl bg-[#10B981] hover:bg-[#059669] text-white font-extrabold text-[12.5px] shadow-sm transition-colors"
              >
                Accept Trip
              </button>
            </div>
          </div>
        ) : (
          <div
            className={`bg-white rounded-t-[28px] shadow-[0_-8px_28px_rgba(0,0,0,0.12)] border-t border-slate-100 px-4 pt-2.5 pb-4 transition-all duration-300 ${
              isMapInteracting ? "translate-y-4 opacity-90" : "translate-y-0 opacity-100"
            }`}
          >
            {/* Drag Handle */}
            <div className="w-9 h-1 rounded-full bg-slate-200 mx-auto mb-3.5" />

            {/* 3 Stat Cards Row */}
            <div className="grid grid-cols-3 gap-2.5 mb-3">
              {/* Earnings */}
              <div className="bg-white rounded-[16px] border border-slate-100 shadow-[0_3px_10px_rgba(15,23,42,0.04)] py-3 px-2 flex flex-col items-center">
                <div className="w-9 h-9 rounded-full bg-[#ECFDF5] text-[#10B981] flex items-center justify-center mb-2">
                  <IndianRupee className="w-4 h-4" />
                </div>
                <span className="text-[16px] font-extrabold text-[#0F172A] leading-tight">
                  {formatCurrency(store.driverEarningsToday)}
                </span>
                <span className="text-[10.5px] text-[#64748B] font-medium mt-0.5">
                  Earnings
                </span>
              </div>

              {/* Trips */}
              <div className="bg-white rounded-[16px] border border-slate-100 shadow-[0_3px_10px_rgba(15,23,42,0.04)] py-3 px-2 flex flex-col items-center">
                <div className="w-9 h-9 rounded-full bg-[#EEF2FF] text-[#4F46E5] flex items-center justify-center mb-2">
                  <Car className="w-4 h-4" />
                </div>
                <span className="text-[16px] font-extrabold text-[#0F172A] leading-tight">
                  {store.driverTripsToday}
                </span>
                <span className="text-[10.5px] text-[#64748B] font-medium mt-0.5">
                  Trips
                </span>
              </div>

              {/* Online */}
              <div className="bg-white rounded-[16px] border border-slate-100 shadow-[0_3px_10px_rgba(15,23,42,0.04)] py-3 px-2 flex flex-col items-center">
                <div className="w-9 h-9 rounded-full bg-[#FFFBEB] text-[#F59E0B] flex items-center justify-center mb-2">
                  <Clock className="w-4 h-4" />
                </div>
                <span className="text-[16px] font-extrabold text-[#0F172A] leading-tight">
                  {onlineHoursFormatted}h
                </span>
                <span className="text-[10.5px] text-[#64748B] font-medium mt-0.5">
                  Online
                </span>
              </div>
            </div>

            {/* Looking for ride requests nearby... */}
            <button
              type="button"
              onClick={() => store.triggerDemoDriverOffer()}
              className="w-full text-left bg-white rounded-[16px] border border-slate-100 shadow-[0_2px_10px_rgba(15,23,42,0.04)] p-3 flex items-center gap-3 mb-3 hover:bg-slate-50/70 transition-colors"
            >
              <div className="w-9 h-9 rounded-full bg-[#EEF2FF] text-[#4338CA] flex items-center justify-center shrink-0">
                <Shield className="w-[17px] h-[17px]" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-[12.5px] font-bold text-[#0F172A] leading-snug">
                  Looking for ride requests{" "}
                  <span className="text-[#2F50C1]">nearby...</span>
                </p>
                <p className="text-[10.5px] text-[#64748B] mt-0.5 leading-snug">
                  You will be notified when a new request arrives.
                </p>
              </div>
              <ChevronRight className="w-4 h-4 text-[#4338CA] shrink-0" />
            </button>

            {/* Stay Safe on Every Ride Banner */}
            <button
              type="button"
              onClick={() => store.navigate("safety")}
              className="w-full text-left bg-white rounded-[18px] border border-slate-100 shadow-[0_2px_10px_rgba(15,23,42,0.04)] p-3.5 relative overflow-hidden flex items-center min-h-[104px] hover:bg-slate-50/50 transition-colors"
            >
              {/* Bottom-Left City & Car Illustration */}
              <svg
                viewBox="0 0 110 92"
                className="absolute left-0 bottom-0 w-[96px] h-[82px] pointer-events-none"
                aria-hidden="true"
              >
                {/* Muted Skyline */}
                <rect x="4" y="42" width="16" height="50" rx="2" fill="#B4B8D8" opacity="0.65" />
                <rect x="22" y="22" width="20" height="70" rx="2" fill="#9FA6D0" opacity="0.7" />
                <rect x="44" y="34" width="18" height="58" rx="2" fill="#B4B8D8" opacity="0.65" />
                <rect x="64" y="54" width="14" height="38" rx="2" fill="#C7CCE6" opacity="0.6" />
                {/* Blue Car Silhouette */}
                <path
                  d="M16 74 L24 58 C26 54 30 52 36 52 L54 52 C60 52 64 55 68 62 L76 64 C80 65 82 68 82 72 L82 78 L14 78 Z"
                  fill="#818CF8"
                />
                <circle cx="29" cy="79" r="6" fill="#C7D2FE" stroke="#6366F1" strokeWidth="2.5" />
                <circle cx="67" cy="79" r="6" fill="#C7D2FE" stroke="#6366F1" strokeWidth="2.5" />
                {/* Red Map Pin */}
                <path
                  d="M65 8 C59.5 8 55 12.5 55 18 C55 25.5 65 34 65 34 C65 34 75 25.5 75 18 C75 12.5 70.5 8 65 8 Z"
                  fill="#DC2626"
                />
                <circle cx="65" cy="18" r="3.5" fill="#FFFFFF" />
              </svg>

              <div className="ml-[98px] flex-1 min-w-0">
                <h4 className="text-[13px] font-bold text-[#0F172A] leading-snug">
                  Stay Safe on Every Ride
                </h4>
                <p className="text-[10.5px] text-[#64748B] leading-snug mt-1">
                  Follow safety guidelines and help us keep the community safe.
                </p>
                <span className="mt-2.5 inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#F8FAFC] border border-slate-200 text-[11px] font-bold text-[#0F172A]">
                  <span>Safety Tips</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
