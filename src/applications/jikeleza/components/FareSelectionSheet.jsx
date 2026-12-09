import { useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  MapPin,
  Minus,
  Plus,
  User,
  Users,
} from "lucide-react";

const VEHICLES = [
  {
    id: 1,
    name: "Bike Taxi",
    badge: "Express",
    subtitle: "Motorcycle · 1 passenger",
    image: "/images/apps/jikeleza/bike.webp",
    maxPassengers: 1,
    sharedFare: 15,
    soloFare: 15,
    perPassenger: false,
  },
  {
    id: 2,
    name: "Jikeleza Go",
    subtitle: "Toyota · Up to 4 passengers",
    image: "/images/apps/jikeleza/car.webp",
    maxPassengers: 4,
    sharedFare: 24,
    soloFare: 50,
    perPassenger: true,
  },
  {
    id: 4,
    name: "Cab Premium",
    subtitle: "Comfort Sedan · Up to 4 passengers",
    image: "/images/apps/jikeleza/cab-premium.webp",
    maxPassengers: 4,
    sharedFare: 35,
    soloFare: 70,
    perPassenger: true,
  },
];

/**
 * Redesigned Fare Negotiation & Vehicle Selection screen matching Screenshots 1 & 2,
 * SummaryTopBar.tsx, VehicleSelector.tsx, and FareNegotiation.tsx.
 */
export default function FareSelectionSheet({
  store,
  fareSummary,
  onOpenPayment,
}) {
  const sheetRef = useRef(null);
  const dragState = useRef({ active: false, startY: 0, startH: 0, moved: false });
  const [expanded, setExpanded] = useState(false);
  const [dragHeightPx, setDragHeightPx] = useState(null);

  const isSolo = store.tripType === "solo";
  const selectedVehicle =
    VEHICLES.find((v) => v.id === store.selectedVehicleId) || VEHICLES[1];
  const isBike = selectedVehicle.id === 1;
  const maxPax = selectedVehicle.maxPassengers;
  const paxCount = isSolo || isBike ? 1 : store.passengerCount;

  const unitFare = isSolo ? selectedVehicle.soloFare : selectedVehicle.sharedFare;
  const computedMinFare =
    !isSolo && selectedVehicle.perPassenger ? unitFare * paxCount : unitFare;
  const activeFare = Math.max(computedMinFare, fareSummary.activeFare);
  const isAtMinimum = activeFare <= computedMinFare;

  const getSnapHeights = () => {
    const parentH = sheetRef.current?.parentElement?.clientHeight || 726;
    return {
      collapsedH: Math.round(parentH * 0.56),
      expandedH: Math.round(parentH * 0.85),
    };
  };

  const startDrag = (clientY) => {
    const { collapsedH, expandedH } = getSnapHeights();
    const currentH =
      sheetRef.current?.getBoundingClientRect().height ||
      (expanded ? expandedH : collapsedH);
    dragState.current = { active: true, startY: clientY, startH: currentH, moved: false };

    const onMove = (ev) => {
      if (!dragState.current.active) return;
      const dy = ev.clientY - dragState.current.startY;
      if (Math.abs(dy) > 4) dragState.current.moved = true;
      const { collapsedH: minH, expandedH: maxH } = getSnapHeights();
      const nextH = Math.max(minH - 16, Math.min(maxH + 12, dragState.current.startH - dy));
      setDragHeightPx(nextH);
    };

    const onUp = (ev) => {
      if (!dragState.current.active) return;
      const dy = ev.clientY - dragState.current.startY;
      const { collapsedH: minH, expandedH: maxH } = getSnapHeights();
      const finalH = dragState.current.startH - dy;
      if (Math.abs(dy) > 26) {
        setExpanded(dy < 0);
      } else if (dragState.current.moved) {
        setExpanded(finalH >= (minH + maxH) / 2);
      }
      dragState.current.active = false;
      setDragHeightPx(null);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
  };

  const sheetHeightStyle =
    dragHeightPx !== null
      ? { height: `${dragHeightPx}px`, transition: "none" }
      : {
          height: expanded ? "85%" : "56%",
          transition: "height 320ms cubic-bezier(0.22, 1, 0.36, 1)",
        };

  return (
    <>
      {/* SummaryTopBar Card */}
      <div className="absolute top-2.5 inset-x-3 z-30 pointer-events-none">
        <div className="pointer-events-auto bg-white rounded-[16px] border border-[#E2E8F0] shadow-[0_4px_14px_rgba(0,0,0,0.12)] px-3 py-2.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 flex-1 min-w-0">
            <div className="flex flex-col items-center shrink-0">
              <span className="w-2 h-2 rounded-full bg-[#10B981]" />
              <span className="w-[1.5px] h-4 bg-[#E2E8F0] my-1" />
              <MapPin className="w-3.5 h-3.5 text-[#2F50C1]" />
            </div>
            <div className="flex-1 min-w-0 space-y-1.5">
              <div className="text-[12.5px] font-semibold text-[#111827] truncate">
                {store.pickup?.suburb || store.pickup?.name || "Current Location"}
              </div>
              <div className="text-[12.5px] font-semibold text-[#111827] truncate">
                {store.dropoff?.suburb || store.dropoff?.name || "Destination"}
              </div>
            </div>
          </div>

          <div className="shrink-0 bg-[#2F50C1]/10 px-2.5 py-1.5 rounded-[12px] text-right">
            <div className="text-[12.5px] font-bold text-[#2F50C1] leading-tight">
              {fareSummary.distanceKm} km
            </div>
            <div className="text-[10.5px] text-[#64748B] leading-tight mt-0.5">
              {fareSummary.durationMin} mins
            </div>
          </div>
        </div>
      </div>

      {/* Expandable Bottom Sheet */}
      <div
        ref={sheetRef}
        style={sheetHeightStyle}
        className="absolute bottom-0 inset-x-0 z-20 bg-white rounded-t-[24px] shadow-[0_-8px_28px_rgba(15,23,42,0.16)] border-t border-slate-100 flex flex-col"
      >
        {/* Circular Floating Back Button just above bottom sheet */}
        <button
          type="button"
          onClick={store.cancelRideSelection}
          aria-label="Back to home map"
          className="absolute -top-[52px] left-4 z-30 w-[38px] h-[38px] rounded-full bg-white border border-slate-200/90 shadow-[0_3px_10px_rgba(0,0,0,0.18)] flex items-center justify-center text-[#111827] hover:bg-slate-50 active:scale-95 transition-all"
        >
          <ArrowLeft className="w-[18px] h-[18px]" />
        </button>

        {/* Drag Handle */}
        <button
          type="button"
          aria-label={expanded ? "Collapse fare sheet" : "Expand fare sheet"}
          onPointerDown={(e) => {
            e.stopPropagation();
            startDrag(e.clientY);
          }}
          onClick={() => {
            if (!dragState.current.moved) setExpanded((v) => !v);
          }}
          className="w-full pt-2.5 pb-2 flex justify-center shrink-0 cursor-grab active:cursor-grabbing touch-none"
        >
          <span className="w-9 h-[3.5px] rounded-full bg-[#E2E8F0]" />
        </button>

        {/* Scrollable Mode + Passenger + Vehicle List */}
        <div className="flex-1 min-h-0 overflow-y-auto px-4 space-y-3 pb-3">
          {/* Shared / Solo Segmented Toggle */}
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-[12px] bg-[#F8F9FB] border border-[#E2E8F0]/80">
            <button
              type="button"
              onClick={() => store.setTripType("shared")}
              className={`py-2 rounded-[9px] text-[12.5px] font-bold flex items-center justify-center gap-1.5 transition-all ${
                !isSolo
                  ? "bg-[#2F50C1] text-white shadow-sm"
                  : "text-[#111827] hover:bg-white/60"
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>Shared</span>
            </button>
            <button
              type="button"
              onClick={() => {
                store.setTripType("solo");
                store.setPassengerCount(1);
              }}
              className={`py-2 rounded-[9px] text-[12.5px] font-bold flex items-center justify-center gap-1.5 transition-all ${
                isSolo
                  ? "bg-[#2F50C1] text-white shadow-sm"
                  : "text-[#111827] hover:bg-white/60"
              }`}
            >
              <User className="w-3.5 h-3.5" />
              <span>Solo Ride</span>
            </button>
          </div>

          {/* Number of Passengers (Shared & Capacity > 1) */}
          {!isSolo && maxPax > 1 && (
            <div className="rounded-[14px] border border-[#E2E8F0] bg-white px-3.5 py-2.5 space-y-2">
              <div className="flex items-center gap-2 text-[12.5px] font-bold text-[#111827]">
                <Users className="w-4 h-4 text-[#111827]" />
                <span>Number of passengers</span>
              </div>
              <div className="flex items-center justify-center gap-3">
                <button
                  type="button"
                  disabled={paxCount <= 1}
                  onClick={() =>
                    store.setPassengerCount(Math.max(1, store.passengerCount - 1))
                  }
                  aria-label="Decrease passengers"
                  className="w-7 h-7 rounded-full border border-[#E2E8F0] flex items-center justify-center text-[#111827] disabled:opacity-30"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <div className="px-4 py-1.5 rounded-full bg-[#2F50C1]/10 text-[#111827] text-[12.5px] font-bold flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-[#2F50C1]" />
                  <span>
                    {paxCount} {paxCount === 1 ? "passenger" : "passengers"}
                  </span>
                </div>
                <button
                  type="button"
                  disabled={paxCount >= maxPax}
                  onClick={() =>
                    store.setPassengerCount(Math.min(maxPax, store.passengerCount + 1))
                  }
                  aria-label="Increase passengers"
                  className="w-7 h-7 rounded-full border border-[#E2E8F0] flex items-center justify-center text-[#111827] disabled:opacity-30"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* Shared / Solo Fare Strip */}
          <div className="rounded-[12px] bg-[#2F50C1]/10 px-3.5 py-2.5 flex items-center justify-between">
            <span className="text-[12.5px] font-semibold text-[#111827]">
              {isSolo
                ? "Solo Ride Fare (Private)"
                : selectedVehicle.perPassenger
                  ? `Shared Fare (R ${unitFare} × ${paxCount} pax)`
                  : `${selectedVehicle.name} Flat Fare`}
            </span>
            <span className="text-[14px] font-extrabold text-[#2F50C1]">
              R {computedMinFare}
            </span>
          </div>

          {/* Vehicle Catalogue ("Select your Jikeleza") */}
          <div className="space-y-2">
            <div className="text-[12.5px] font-bold text-[#64748B]">
              Select your Jikeleza
            </div>
            <div className="space-y-2">
              {VEHICLES.map((veh) => {
                const isSelected = selectedVehicle.id === veh.id;
                const vUnit = isSolo ? veh.soloFare : veh.sharedFare;
                const vPrice =
                  !isSolo && veh.perPassenger
                    ? vUnit * Math.min(paxCount, veh.maxPassengers)
                    : vUnit;

                return (
                  <button
                    key={veh.id}
                    type="button"
                    onClick={() => {
                      store.setSelectedVehicleId(veh.id);
                      if (veh.maxPassengers === 1 && store.passengerCount > 1) {
                        store.setPassengerCount(1);
                      }
                    }}
                    className={`w-full p-2.5 rounded-[14px] border flex items-center gap-3 text-left transition-all ${
                      isSelected
                        ? "border-[1.8px] border-[#2F50C1] bg-[#2F50C1]/[0.03]"
                        : "border-[#E2E8F0] bg-white hover:bg-slate-50"
                    }`}
                  >
                    <div className="w-12 h-11 rounded-[10px] bg-[#F1F5F9] flex items-center justify-center shrink-0 p-1">
                      <img
                        src={veh.image}
                        alt={veh.name}
                        className="w-full h-full object-contain"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`text-[13.5px] font-bold truncate ${
                            isSelected ? "text-[#2F50C1]" : "text-[#111827]"
                          }`}
                        >
                          {veh.name}
                        </span>
                        {veh.badge && (
                          <span className="px-1.5 py-0.5 rounded-[6px] bg-amber-100 text-amber-700 text-[9.5px] font-bold">
                            {veh.badge}
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-[#64748B] truncate mt-0.5">
                        {veh.subtitle}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className={`text-[13.5px] font-extrabold ${
                          isSelected ? "text-[#2F50C1]" : "text-[#111827]"
                        }`}
                      >
                        R {vPrice}
                      </span>
                      {isSelected && (
                        <span className="w-5 h-5 rounded-full bg-[#2F50C1] text-white flex items-center justify-center">
                          <Check className="w-3 h-3 stroke-[3]" />
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Sticky Bottom Fare Negotiation Footer */}
        <div className="shrink-0 bg-white border-t border-[#E2E8F0] px-4 pt-2.5 pb-3.5 space-y-2.5 shadow-[0_-4px_12px_rgba(0,0,0,0.05)]">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[8px] bg-[#2F50C1]/10 text-[#2F50C1] text-[11px] font-semibold truncate">
              <Users className="w-3 h-3 shrink-0" />
              <span className="truncate">
                {selectedVehicle.name} ({isSolo ? "Solo" : "Shared"}) · {paxCount}{" "}
                {paxCount === 1 ? "passenger" : "passengers"}
              </span>
            </span>
            <span className="text-[11px] font-medium text-[#64748B] shrink-0">
              Min R {computedMinFare}
            </span>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-[13px] font-medium text-[#64748B]">Offer Price:</span>
            <div className="flex items-center gap-2.5 px-2 py-1 rounded-full bg-[#F8F9FB] border border-[#E2E8F0]/80">
              <button
                type="button"
                disabled={isAtMinimum}
                onClick={() =>
                  store.setOfferedFare(Math.max(computedMinFare, activeFare - 5))
                }
                aria-label="Decrease offered fare"
                className="w-7 h-7 rounded-full bg-white border border-[#E2E8F0] flex items-center justify-center text-[#111827] disabled:opacity-30"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <span className="text-[14px] font-extrabold text-[#111827] min-w-[44px] text-center">
                R {activeFare}
              </span>
              <button
                type="button"
                onClick={() => store.setOfferedFare(activeFare + 5)}
                aria-label="Increase offered fare"
                className="w-7 h-7 rounded-full bg-white border border-[#E2E8F0] flex items-center justify-center text-[#111827]"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              store.setOfferedFare(activeFare);
              onOpenPayment?.();
            }}
            className="w-full py-3 px-4 rounded-[14px] bg-[#2F50C1] hover:bg-[#243F99] text-white font-bold text-[14.5px] flex items-center justify-between shadow-[0_4px_14px_rgba(47,80,193,0.35)] active:scale-[0.99] transition-all"
          >
            <span>Confirm Jikeleza</span>
            <span className="flex items-center gap-1.5">
              <span>R {activeFare}</span>
              <ArrowRight className="w-4 h-4" />
            </span>
          </button>
        </div>
      </div>
    </>
  );
}
