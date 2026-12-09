import { useState } from "react";
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  ChevronRight,
  Clock,
  MapPin,
  RotateCw,
  Ticket,
  XCircle,
} from "lucide-react";

const TABS = [
  { id: "all", label: "All" },
  { id: "completed", label: "Completed" },
  { id: "cancelled", label: "Cancelled" },
];

/**
 * Redesigned Ride History ("My Rides") screen matching RideHistoryScreen.tsx
 * and the attached screenshot:
 * - Circular back button + centered "My Rides" title
 * - All / Completed / Cancelled pill tabs with count badges
 * - Scalloped ticket cards with left status bar, PICKUP/DROP timeline,
 *   distance/date/fare summary row, perforated divider, and Book Again / View Details
 */
export default function RideHistoryScreen({ store }) {
  const [activeTab, setActiveTab] = useState("all");
  const rides = store.rideHistory || [];

  const isRideCompleted = (status = "") => {
    const s = status.toLowerCase();
    return s === "completed" || s === "reached";
  };

  const completedCount = rides.filter((r) => isRideCompleted(r.status)).length;
  const cancelledCount = rides.filter((r) =>
    (r.status || "").toLowerCase().includes("cancelled")
  ).length;

  const filteredRides = rides.filter((r) => {
    if (activeTab === "all") return true;
    if (activeTab === "completed") return isRideCompleted(r.status);
    if (activeTab === "cancelled")
      return (r.status || "").toLowerCase().includes("cancelled");
    return true;
  });

  const getTabCount = (id) => {
    if (id === "all") return rides.length;
    if (id === "completed") return completedCount;
    return cancelledCount;
  };

  const getShortAddress = (adrs = "Unknown") => {
    const parts = adrs.split(",").map((p) => p.trim());
    return parts.slice(0, Math.min(2, parts.length)).join(", ") || adrs;
  };

  const getTicketId = (id = "") => {
    const clean = id.replace(/[^a-zA-Z0-9]/g, "").slice(-8).toUpperCase();
    return `#${clean || "55933B88"}`;
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-[#F8F9FB] text-[#111827] overflow-hidden">
      {/* Header */}
      <div className="px-4 pt-3 pb-3 flex items-center justify-between bg-white border-b border-slate-100 shrink-0">
        <button
          type="button"
          onClick={() => store.goBack()}
          aria-label="Back"
          className="w-9 h-9 rounded-full bg-white border border-[#E2E8F0] shadow-[0_2px_6px_rgba(0,0,0,0.06)] flex items-center justify-center text-[#111827] hover:bg-slate-50"
        >
          <ArrowLeft className="w-[18px] h-[18px]" />
        </button>
        <h2 className="text-[17px] font-bold tracking-tight">My Rides</h2>
        <div className="w-9" />
      </div>

      {/* Filter Tabs */}
      <div className="px-4 py-3 flex items-center gap-2 bg-white shrink-0">
        {TABS.map((tab) => {
          const isActive = activeTab === tab.id;
          const count = getTabCount(tab.id);
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[12.5px] font-semibold transition-all ${
                isActive
                  ? "bg-[#2F50C1] text-white shadow-xs"
                  : "bg-white border border-[#E2E8F0] text-[#64748B] hover:bg-slate-50"
              }`}
            >
              <span>{tab.label}</span>
              {count > 0 && (
                <span
                  className={`min-w-[18px] h-[18px] px-1 rounded-full text-[10.5px] font-bold flex items-center justify-center ${
                    isActive
                      ? "bg-white/25 text-white"
                      : "bg-slate-100 text-[#64748B]"
                  }`}
                >
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Rides Ticket List */}
      <div className="flex-1 min-h-0 overflow-y-auto px-4 py-3 space-y-3.5">
        {filteredRides.length > 0 ? (
          filteredRides.map((trip) => {
            const completed = isRideCompleted(trip.status);
            const accentColor = completed ? "#10B981" : "#EF4444";

            return (
              <div
                key={trip.id}
                onClick={() => store.navigate("ride-detail", { selectedTripId: trip.id })}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    store.navigate("ride-detail", { selectedTripId: trip.id });
                  }
                }}
                style={{ borderLeftColor: accentColor }}
                className="relative bg-white rounded-[16px] border border-[#E2E8F0] border-l-[3.5px] shadow-[0_4px_14px_rgba(0,0,0,0.06)] pt-3.5 pb-1 px-4 cursor-pointer hover:shadow-md transition-shadow"
              >
                {/* Scallop Ticket Cutouts (Left & Right) */}
                <span className="pointer-events-none absolute -left-[7px] top-[76px] w-3 h-3 rounded-full bg-[#F8F9FB] border-r border-[#E2E8F0]" />
                <span className="pointer-events-none absolute -right-[7px] top-[76px] w-3 h-3 rounded-full bg-[#F8F9FB] border-l border-[#E2E8F0]" />
                <span className="pointer-events-none absolute -left-[7px] bottom-[44px] w-3 h-3 rounded-full bg-[#F8F9FB] border-r border-[#E2E8F0]" />
                <span className="pointer-events-none absolute -right-[7px] bottom-[44px] w-3 h-3 rounded-full bg-[#F8F9FB] border-l border-[#E2E8F0]" />

                {/* Ticket Header */}
                <div className="flex items-center justify-between mb-3">
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold ${
                      completed
                        ? "bg-emerald-500/12 text-emerald-600"
                        : "bg-red-500/12 text-red-500"
                    }`}
                  >
                    {completed ? (
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    ) : (
                      <XCircle className="w-3.5 h-3.5" />
                    )}
                    <span>{completed ? "Completed" : "Cancelled"}</span>
                  </span>
                  <span className="font-mono text-[11px] text-[#64748B] font-medium">
                    {getTicketId(trip.id)}
                  </span>
                </div>

                {/* Pickup & Drop Route Timeline */}
                <div className="space-y-1.5 mb-3">
                  {/* Pickup */}
                  <div className="flex items-start gap-2.5">
                    <div className="flex flex-col items-center pt-1 shrink-0">
                      <span className="w-2 h-2 rounded-full bg-[#10B981]" />
                      <span className="w-[1px] h-5 border-l border-dashed border-slate-300 my-0.5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-[9.5px] font-bold uppercase tracking-wider text-[#64748B]">
                        PICKUP
                      </div>
                      <div className="text-[12.5px] font-bold text-[#111827] truncate">
                        {getShortAddress(trip.pickup)}
                      </div>
                    </div>
                    <span className="text-[11px] font-semibold text-[#111827] pt-2 shrink-0 tabular-nums">
                      {trip.pickupTime || "11:20"}
                    </span>
                  </div>

                  {/* Duration */}
                  <div className="flex items-center gap-2.5 -mt-1">
                    <div className="w-2 flex justify-center shrink-0">
                      <span className="w-[1px] h-3 border-l border-dashed border-slate-300" />
                    </div>
                    <div className="inline-flex items-center gap-1 text-[10.5px] text-[#64748B]">
                      <Clock className="w-3 h-3" />
                      <span>
                        {trip.durationMin ? `~${Math.round(trip.durationMin)} min` : "~25 min"}
                      </span>
                    </div>
                  </div>

                  {/* Drop */}
                  <div className="flex items-start gap-2.5">
                    <div className="flex flex-col items-center pt-1 shrink-0">
                      <span className="w-2 h-2 rounded-full bg-[#2F50C1]" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-[9.5px] font-bold uppercase tracking-wider text-[#64748B]">
                        DROP
                      </div>
                      <div className="text-[12.5px] font-bold text-[#111827] truncate">
                        {getShortAddress(trip.dropoff)}
                      </div>
                    </div>
                    <span className="text-[11px] font-semibold text-[#64748B] pt-2 shrink-0 tabular-nums">
                      {completed ? trip.dropTime || "11:42" : "--:--"}
                    </span>
                  </div>
                </div>

                {/* Distance | Date | Fare Bar */}
                <div className="rounded-[10px] bg-[#F8F9FB] px-2.5 py-2 flex items-center justify-between text-[11px]">
                  <div className="flex-1 flex items-center justify-center gap-1 text-[#64748B]">
                    <MapPin className="w-3 h-3 shrink-0" />
                    <span>
                      {completed && trip.distanceKm ? `${trip.distanceKm} km` : "-- km"}
                    </span>
                  </div>
                  <span className="w-[1px] h-3.5 bg-[#E2E8F0]" />
                  <div className="flex-[1.3] flex items-center justify-center gap-1 text-[#64748B] truncate px-1">
                    <Calendar className="w-3 h-3 shrink-0" />
                    <span className="truncate">{trip.date}</span>
                  </div>
                  <span className="w-[1px] h-3.5 bg-[#E2E8F0]" />
                  <div className="flex-1 text-center font-extrabold text-[13.5px] text-[#111827]">
                    R{trip.fare}
                  </div>
                </div>

                {/* Perforated Divider */}
                <div className="my-2.5 border-t border-dashed border-[#E2E8F0]" />

                {/* Action Row */}
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="flex items-center justify-center pb-2"
                >
                  {completed && (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          store.startRideSelection();
                          store.navigate("home");
                        }}
                        className="flex-1 py-1.5 flex items-center justify-center gap-1.5 text-[12px] font-bold text-[#2F50C1] hover:bg-[#2F50C1]/5 rounded-lg transition-colors"
                      >
                        <RotateCw className="w-3.5 h-3.5" />
                        <span>Book Again</span>
                      </button>
                      <span className="w-[1px] h-4 bg-[#E2E8F0]" />
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      store.navigate("ride-detail", { selectedTripId: trip.id })
                    }
                    className="flex-1 py-1.5 flex items-center justify-center gap-1 text-[12px] font-bold text-[#2F50C1] hover:bg-[#2F50C1]/5 rounded-lg transition-colors"
                  >
                    <span>View Details</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })
        ) : (
          <div className="h-full flex flex-col items-center justify-center text-center py-14 px-6">
            <div className="w-16 h-16 rounded-full bg-[#2F50C1]/10 text-[#2F50C1] flex items-center justify-center mb-3">
              <Ticket className="w-8 h-8" />
            </div>
            <h3 className="text-[16px] font-bold text-[#111827]">No rides found</h3>
            <p className="text-[12.5px] text-[#64748B] mt-1">
              {activeTab === "all"
                ? "Your ride history will appear here"
                : `No ${activeTab} rides yet`}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
