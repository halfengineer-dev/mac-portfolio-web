import { useEffect, useRef, useState } from "react";
import {
  BarChart3,
  Briefcase,
  Dumbbell,
  Home,
  PlusCircle,
  Search,
  Share2,
  Users,
  X,
} from "lucide-react";
import { SA_LANDMARKS } from "../data/jikelezaDemoData";

const SAVED_TYPES = [
  { id: "HOME", label: "Home", icon: Home, defaultLandmarkId: "rosebank" },
  { id: "OFFICE", label: "Office", icon: Briefcase, defaultLandmarkId: "sandton" },
  { id: "GYM", label: "Gym", icon: Dumbbell, defaultLandmarkId: "melrose" },
];

const PROMO_SLIDES = [
  {
    id: "invite",
    src: "/images/apps/jikeleza/invite-banner.webp",
    alt: "Rides are nothing without friends — Invite Friends",
    fitClass: "object-contain bg-[#FAFAFA]",
  },
  {
    id: "safety",
    src: "/images/apps/jikeleza/sos-banner.webp",
    alt: "24/7 Safety Protection & SOS",
    fitClass: "object-cover bg-slate-900",
  },
];

/**
 * Expandable passenger HomeBottomSheet matching jikeleza/src/features/customer/home/components/HomeBottomSheet.tsx
 * Supports drag-to-expand / drag-to-collapse between collapsed (~49%) and expanded (~86%) snap points.
 */
export default function HomeBottomSheet({
  isIdle,
  isHidden = false,
  savedFavourites = [],
  onSaveFavourite,
  onSearchPress,
  onSelectSavedLocation,
  onOpenSafety,
  onShowNotice,
  activeRideContent,
}) {
  const sheetRef = useRef(null);
  const contentScrollRef = useRef(null);
  const dragState = useRef({
    active: false,
    startY: 0,
    startHeight: 0,
    moved: false,
  });
  const carouselSwipe = useRef({ active: false, startX: 0 });

  const [expanded, setExpanded] = useState(false);
  const [dragHeightPx, setDragHeightPx] = useState(null);
  const [promoIndex, setPromoIndex] = useState(0);
  const [pickerType, setPickerType] = useState(null);
  const [statsModalOpen, setStatsModalOpen] = useState(false);
  const [inviteModalOpen, setInviteModalOpen] = useState(false);

  const getSavedByType = (type) => savedFavourites.find((f) => f.type === type);

  // Auto-advance promo carousel every 4s while idle
  useEffect(() => {
    if (!isIdle) return undefined;
    const id = setInterval(() => {
      setPromoIndex((i) => (i + 1) % PROMO_SLIDES.length);
    }, 4000);
    return () => clearInterval(id);
  }, [isIdle]);

  const getSnapHeights = () => {
    const parentH = sheetRef.current?.parentElement?.clientHeight || 726;
    const collapsedH = Math.round(parentH * 0.49);
    const expandedH = Math.round(parentH * 0.86);
    return { collapsedH, expandedH };
  };

  const startSheetDrag = (clientY) => {
    if (!isIdle) return;
    const { collapsedH, expandedH } = getSnapHeights();
    const currentH = sheetRef.current?.getBoundingClientRect().height || (expanded ? expandedH : collapsedH);
    dragState.current = {
      active: true,
      startY: clientY,
      startHeight: currentH,
      moved: false,
    };

    const onMove = (ev) => {
      if (!dragState.current.active) return;
      const dy = ev.clientY - dragState.current.startY;
      if (Math.abs(dy) > 4) dragState.current.moved = true;
      const { collapsedH: minH, expandedH: maxH } = getSnapHeights();
      const nextH = Math.max(minH - 18, Math.min(maxH + 14, dragState.current.startHeight - dy));
      setDragHeightPx(nextH);
    };

    const onUp = (ev) => {
      if (!dragState.current.active) return;
      const dy = ev.clientY - dragState.current.startY;
      const { collapsedH: minH, expandedH: maxH } = getSnapHeights();
      const finalH = dragState.current.startHeight - dy;
      const midpoint = (minH + maxH) / 2;

      if (Math.abs(dy) > 28) {
        setExpanded(dy < 0);
      } else if (dragState.current.moved) {
        setExpanded(finalH >= midpoint);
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

  const handleHandlePointerDown = (e) => {
    if (!isIdle) return;
    e.stopPropagation();
    startSheetDrag(e.clientY);
  };

  const handleHandleClick = () => {
    if (!isIdle || dragState.current.moved) return;
    setExpanded((v) => !v);
  };

  const handleBodyPointerDown = (e) => {
    if (!isIdle) return;
    if (e.target.closest("button") || e.target.closest("[data-carousel]")) return;
    const scrollTop = contentScrollRef.current?.scrollTop ?? 0;
    if (!expanded || scrollTop <= 0) {
      startSheetDrag(e.clientY);
    }
  };

  const handleSavedTap = (item) => {
    const existing = getSavedByType(item.id);
    if (existing) {
      onSelectSavedLocation?.(existing);
      return;
    }
    setPickerType(item);
  };

  const handleSaveLandmark = (landmark) => {
    if (!pickerType) return;
    onSaveFavourite?.(pickerType.id, {
      ...landmark,
      label: pickerType.label,
      address: `${landmark.name}, ${landmark.suburb}`,
    });
    onShowNotice?.(`${pickerType.label} saved: ${landmark.name}`);
    setPickerType(null);
  };

  const handlePromoPress = (slide) => {
    if (slide.id === "invite") {
      setInviteModalOpen(true);
    } else {
      onOpenSafety?.();
    }
  };

  // Non-idle ride flow (fare selection, searching, live tracking, completed)
  if (!isIdle) {
    return (
      <div className="relative z-20 bg-[#F8F9FB] rounded-t-[24px] -mt-4 shadow-[0_-8px_28px_rgba(15,23,42,0.14)] border-t border-slate-100 p-4 max-h-[66%] overflow-y-auto">
        <div className="w-9 h-[3.5px] rounded-full bg-slate-300 mx-auto mb-3" />
        {activeRideContent}
      </div>
    );
  }

  const sheetHeightStyle =
    dragHeightPx !== null
      ? { height: `${dragHeightPx}px`, transition: "none" }
      : {
          height: expanded ? "86%" : "49%",
          transition: "height 320ms cubic-bezier(0.22, 1, 0.36, 1)",
        };

  return (
    <>
      <div
        ref={sheetRef}
        style={{
          ...sheetHeightStyle,
          transform: isHidden ? "translateY(110%)" : "translateY(0)",
          opacity: isHidden ? 0 : 1,
        }}
        className="absolute bottom-0 inset-x-0 z-20 bg-[#F8F9FB] rounded-t-[24px] shadow-[0_-6px_26px_rgba(15,23,42,0.12)] border-t border-black/[0.04] flex flex-col overflow-hidden transition-[transform,opacity] duration-250"
      >
        {/* Drag Handle Area (Click or Drag Up/Down to Expand/Collapse) */}
        <button
          type="button"
          aria-label={expanded ? "Collapse home sheet" : "Expand home sheet"}
          onPointerDown={handleHandlePointerDown}
          onClick={handleHandleClick}
          className="w-full pt-2.5 pb-2 flex items-center justify-center shrink-0 cursor-grab active:cursor-grabbing touch-none"
        >
          <span className="w-9 h-[3.5px] rounded-full bg-[#E2E8F0]" />
        </button>

        {/* Scrollable Sheet Content */}
        <div
          ref={contentScrollRef}
          onPointerDown={handleBodyPointerDown}
          className={`flex-1 min-h-0 px-4 ${
            expanded ? "overflow-y-auto" : "overflow-hidden"
          } flex flex-col items-center`}
        >
          {/* Search Input Card ("Where to?" / "Search for destination") */}
          <button
            type="button"
            onClick={onSearchPress}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-[22px] bg-white border border-[#2F50C1] shadow-[0_4px_12px_rgba(0,0,0,0.07)] text-left hover:brightness-[0.99] active:scale-[0.99] transition-all shrink-0"
          >
            {/* Pulsing Royal Blue Origin Dot */}
            <div className="relative w-7 h-7 flex items-center justify-center shrink-0">
              <span className="absolute w-5 h-5 rounded-full bg-[#2F50C1]/25 animate-ping" />
              <span className="relative w-3 h-3 rounded-full bg-[#2F50C1] ring-2 ring-white shadow-[0_1px_4px_rgba(47,80,193,0.45)]" />
            </div>

            <div className="flex-1 min-w-0">
              <div className="text-[15.5px] font-bold text-[#111827] leading-tight">
                Where to?
              </div>
              <div className="text-[11.5px] text-[#64748B] truncate mt-0.5">
                Search for destination
              </div>
            </div>

            <span className="w-9 h-9 rounded-full bg-[#2F50C1] text-white flex items-center justify-center shadow-[0_3px_8px_rgba(47,80,193,0.38)] shrink-0">
              <Search className="w-[17px] h-[17px]" />
            </span>
          </button>

          {/* Saved Locations Bar (+ Home, + Office, + Gym, +) */}
          <div className="w-full flex items-center gap-2 overflow-x-auto pt-3 pb-1 shrink-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {SAVED_TYPES.map((item) => {
              const saved = getSavedByType(item.id);
              const SavedIcon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSavedTap(item)}
                  className="shrink-0 flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white border border-[#E2E8F0] shadow-[0_1px_3px_rgba(0,0,0,0.04)] hover:border-[#2F50C1]/50 active:scale-[0.98] transition-all"
                >
                  {saved ? (
                    <SavedIcon className="w-4 h-4 text-[#2F50C1] fill-[#2F50C1]/15 shrink-0" />
                  ) : (
                    <PlusCircle className="w-4 h-4 text-[#2F50C1] stroke-[2.2] shrink-0" />
                  )}
                  <span className="text-[13px] font-semibold text-[#111827] whitespace-nowrap">
                    {item.label}
                  </span>
                </button>
              );
            })}

            <button
              type="button"
              aria-label="Add saved place"
              onClick={() => {
                const nextUnsaved =
                  SAVED_TYPES.find((t) => !getSavedByType(t.id)) || SAVED_TYPES[0];
                setPickerType(nextUnsaved);
              }}
              className="shrink-0 w-9 h-9 rounded-full bg-white border border-[#E2E8F0] shadow-[0_1px_3px_rgba(0,0,0,0.04)] flex items-center justify-center hover:border-[#2F50C1]/50"
            >
              <PlusCircle className="w-4 h-4 text-[#2F50C1] stroke-[2.4]" />
            </button>
          </div>

          {/* Promo Banner Carousel (Invite Friends & SOS Safety) */}
          <div
            data-carousel="true"
            onPointerDown={(e) => {
              carouselSwipe.current = { active: true, startX: e.clientX };
            }}
            onPointerUp={(e) => {
              if (!carouselSwipe.current.active) return;
              const dx = e.clientX - carouselSwipe.current.startX;
              carouselSwipe.current.active = false;
              if (Math.abs(dx) > 35) {
                setPromoIndex((i) =>
                  dx < 0
                    ? (i + 1) % PROMO_SLIDES.length
                    : (i - 1 + PROMO_SLIDES.length) % PROMO_SLIDES.length
                );
              }
            }}
            className="w-full mt-2.5 overflow-hidden rounded-[16px] shrink-0"
          >
            <div
              style={{ transform: `translateX(-${promoIndex * 100}%)` }}
              className="flex transition-transform duration-350 ease-out"
            >
              {PROMO_SLIDES.map((slide) => (
                <button
                  key={slide.id}
                  type="button"
                  onClick={() => handlePromoPress(slide)}
                  className="w-full shrink-0 h-[142px] rounded-[16px] overflow-hidden border border-slate-200/70 focus:outline-none"
                >
                  <img
                    src={slide.src}
                    alt={slide.alt}
                    draggable={false}
                    className={`w-full h-full ${slide.fitClass}`}
                  />
                </button>
              ))}
            </div>
          </div>

          {/* Pagination Dots */}
          <div className="flex items-center justify-center gap-2 mt-3 mb-3 shrink-0">
            {PROMO_SLIDES.map((slide, idx) => (
              <button
                key={slide.id}
                type="button"
                aria-label={`Promo slide ${idx + 1}`}
                onClick={() => setPromoIndex(idx)}
                className={`w-[7px] h-[7px] rounded-full transition-colors ${
                  promoIndex === idx ? "bg-[#111827]" : "bg-[#E2E8F0]"
                }`}
              />
            ))}
          </div>

          {/* Tagline */}
          <h3 className="text-[17.5px] font-bold text-[#111827] text-center leading-[1.25] tracking-tight shrink-0">
            Book your Jikeleza,
            <br />
            ride with ease
          </h3>

          {/* Live Stats CTA Button */}
          <button
            type="button"
            onClick={() => setStatsModalOpen(true)}
            className="mt-3.5 inline-flex items-center gap-2 px-5 py-2 rounded-full border-[1.5px] border-[#2F50C1] bg-white text-[#2F50C1] text-[12.5px] font-semibold hover:bg-[#2F50C1]/5 active:scale-[0.98] transition-all shrink-0"
          >
            <BarChart3 className="w-4 h-4 text-[#2F50C1]" />
            <span>Checkout our Live Stats</span>
          </button>

          {/* Footer Tag */}
          <p className="mt-4 text-[12.5px] text-[#64748B] font-medium shrink-0">
            Your trusted ride in SA 🇿🇦
          </p>
          <p className="mt-0.5 pb-4 text-[11.5px] text-[#64748B] shrink-0">
            #Jikeleza #RideSA
          </p>
        </div>
      </div>

      {/* Save Location Modal */}
      {pickerType && (
        <div
          onClick={() => setPickerType(null)}
          className="absolute inset-0 z-50 bg-black/45 flex items-end justify-center p-3"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full rounded-2xl bg-white p-4 shadow-2xl space-y-2.5"
          >
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-[14.5px] text-[#111827]">
                Set {pickerType.label} Address (Demo)
              </h4>
              <button type="button" onClick={() => setPickerType(null)}>
                <X className="w-4 h-4 text-slate-400" />
              </button>
            </div>
            <div className="space-y-1.5 max-h-[210px] overflow-y-auto">
              {SA_LANDMARKS.map((lm) => (
                <button
                  key={lm.id}
                  type="button"
                  onClick={() => handleSaveLandmark(lm)}
                  className="w-full p-2.5 rounded-xl bg-slate-50 hover:bg-[#2F50C1]/8 border border-slate-200/80 text-left flex items-center justify-between"
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-[12.5px] text-[#111827] truncate">
                      {lm.name}
                    </div>
                    <div className="text-[10.5px] text-[#64748B] truncate">
                      {lm.suburb}
                    </div>
                  </div>
                  <span className="text-[10.5px] font-bold text-[#2F50C1] shrink-0 ml-2">
                    Save
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Live Stats Modal */}
      {statsModalOpen && (
        <div
          onClick={() => setStatsModalOpen(false)}
          className="absolute inset-0 z-50 bg-black/45 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full rounded-2xl bg-white p-4 shadow-2xl space-y-3"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-full bg-[#2F50C1]/10 text-[#2F50C1] flex items-center justify-center">
                  <BarChart3 className="w-4 h-4" />
                </span>
                <div>
                  <h4 className="font-bold text-[14px] text-[#111827]">
                    Jikeleza Live Stats
                  </h4>
                  <p className="text-[10.5px] text-[#64748B]">
                    South Africa Mobility Snapshot (Demo)
                  </p>
                </div>
              </div>
              <button type="button" onClick={() => setStatsModalOpen(false)}>
                <X className="w-4 h-4 text-slate-400" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {[
                { label: "Active Drivers", value: "1,240+" },
                { label: "Avg Pickup ETA", value: "3.2 min" },
                { label: "Safety Rating", value: "99.8%" },
                { label: "Cities Active", value: "JHB · CPT · PTA" },
              ].map((s) => (
                <div
                  key={s.label}
                  className="p-2.5 rounded-xl bg-[#F8F9FB] border border-slate-200/80"
                >
                  <div className="text-[10px] text-[#64748B] font-medium">{s.label}</div>
                  <div className="text-[14px] font-extrabold text-[#2F50C1] mt-0.5">
                    {s.value}
                  </div>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setStatsModalOpen(false)}
              className="w-full py-2.5 rounded-xl bg-[#2F50C1] text-white font-bold text-[12.5px]"
            >
              Back to Map
            </button>
          </div>
        </div>
      )}

      {/* Invite Friends Modal */}
      {inviteModalOpen && (
        <div
          onClick={() => setInviteModalOpen(false)}
          className="absolute inset-0 z-50 bg-black/45 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full rounded-2xl bg-white p-4 shadow-2xl space-y-3 text-center"
          >
            <div className="w-11 h-11 rounded-full bg-emerald-50 text-emerald-700 flex items-center justify-center mx-auto">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-bold text-[15px] text-[#111827]">
                Invite Friends, Ride Together
              </h4>
              <p className="text-[11.5px] text-[#64748B] mt-1">
                Share your demo referral code with friends in South Africa for R25 off their first ride.
              </p>
            </div>
            <div className="py-2 px-3 rounded-xl bg-[#F8F9FB] border border-dashed border-[#2F50C1]/40 font-mono font-bold text-[13px] text-[#2F50C1]">
              JIKELEZA-SA25
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setInviteModalOpen(false)}
                className="flex-1 py-2.5 rounded-xl bg-slate-100 text-slate-700 font-semibold text-[12px]"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  setInviteModalOpen(false);
                  onShowNotice?.("Referral code JIKELEZA-SA25 copied (Demo)");
                }}
                className="flex-1 py-2.5 rounded-xl bg-[#2F50C1] text-white font-semibold text-[12px] flex items-center justify-center gap-1.5"
              >
                <Share2 className="w-3.5 h-3.5" />
                Copy Code
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
