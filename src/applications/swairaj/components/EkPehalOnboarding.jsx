import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  BadgeCheck,
  ChevronRight,
  Handshake,
  Scale,
  ShieldCheck,
  Users,
} from "lucide-react";
import { SWAIRAJ_ONBOARDING_SLIDES } from "../data/swairajDemoData";
import { useSwairajPreviewStore } from "../store/swairajPreviewStore";

function clamp(val, min, max) {
  return Math.min(max, Math.max(min, val));
}

/**
 * Mirrors Ek Pehal's React Native OnboardingScreen.tsx:
 * - Full-bleed sky-blue gradient illustration area with organic white wave transition
 * - Floating top-left "Ek Pehal" shield pill badge
 * - 3 distinct swipeable slides with custom SVG sparks/underlines and feature cards
 * - Bottom pale-blue organic wave with animated pagination dots and pill CTA button
 */
export default function EkPehalOnboarding({ deviceProfile = "iphone" }) {
  const activeIndex = useSwairajPreviewStore((s) => s.onboardingIndex);
  const setOnboardingIndex = useSwairajPreviewStore((s) => s.setOnboardingIndex);
  const completeOnboarding = useSwairajPreviewStore((s) => s.completeOnboarding);

  const [progress, setProgress] = useState(activeIndex);
  const progressRef = useRef(activeIndex);
  const animFrameRef = useRef(null);
  const containerRef = useRef(null);
  const dragStateRef = useRef({
    active: false,
    startX: 0,
    startIndex: 0,
    lastX: 0,
    lastTime: 0,
    velocityX: 0,
    moved: false,
  });

  const totalSlides = SWAIRAJ_ONBOARDING_SLIDES.length;
  const isLastSlide = activeIndex === totalSlides - 1;

  const animateTo = (targetIndex, durationMs = 420) => {
    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }
    const startVal = progressRef.current;
    if (Math.abs(targetIndex - startVal) < 0.001) {
      progressRef.current = targetIndex;
      setProgress(targetIndex);
      return;
    }

    const startTime = performance.now();
    const tick = (now) => {
      const elapsed = now - startTime;
      const t = clamp(elapsed / durationMs, 0, 1);
      const eased = 1 - Math.pow(1 - t, 3);
      const next = startVal + (targetIndex - startVal) * eased;
      progressRef.current = next;
      setProgress(next);

      if (t < 1) {
        animFrameRef.current = requestAnimationFrame(tick);
      } else {
        progressRef.current = targetIndex;
        setProgress(targetIndex);
        animFrameRef.current = null;
      }
    };

    animFrameRef.current = requestAnimationFrame(tick);
  };

  useEffect(() => {
    if (!dragStateRef.current.active) {
      animateTo(activeIndex, 420);
    }
  }, [activeIndex]);

  useEffect(() => {
    return () => {
      if (animFrameRef.current) {
        cancelAnimationFrame(animFrameRef.current);
      }
    };
  }, []);

  const handleNext = () => {
    if (isLastSlide) {
      completeOnboarding();
    } else {
      setOnboardingIndex(activeIndex + 1);
    }
  };

  const handlePointerDown = (e) => {
    if (e.button !== undefined && e.button !== 0) return;
    if (e.target.closest("button")) return;
    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }
    dragStateRef.current = {
      active: true,
      startX: e.clientX,
      startIndex: activeIndex,
      lastX: e.clientX,
      lastTime: performance.now(),
      velocityX: 0,
      moved: false,
    };
  };

  const handlePointerMove = (e) => {
    const drag = dragStateRef.current;
    if (!drag.active) return;

    const width = containerRef.current?.clientWidth || 360;
    const dx = e.clientX - drag.startX;
    if (Math.abs(dx) > 6) {
      drag.moved = true;
    }

    const now = performance.now();
    const dt = Math.max(1, now - drag.lastTime);
    drag.velocityX = ((e.clientX - drag.lastX) / dt) * 1000;
    drag.lastX = e.clientX;
    drag.lastTime = now;

    const nextProgress = clamp(drag.startIndex - dx / width, 0, totalSlides - 1);
    progressRef.current = nextProgress;
    setProgress(nextProgress);
  };

  const finishDrag = (e) => {
    const drag = dragStateRef.current;
    if (!drag.active) return;
    drag.active = false;

    const width = containerRef.current?.clientWidth || 360;
    const dx = e.clientX - drag.startX;
    const threshold = width * 0.2;
    const velocityThreshold = 450;

    let nextIndex = drag.startIndex;
    if (dx < -threshold || drag.velocityX < -velocityThreshold) {
      nextIndex = Math.min(totalSlides - 1, drag.startIndex + 1);
    } else if (dx > threshold || drag.velocityX > velocityThreshold) {
      nextIndex = Math.max(0, drag.startIndex - 1);
    }

    if (nextIndex !== activeIndex) {
      setOnboardingIndex(nextIndex);
    } else {
      animateTo(nextIndex, 340);
    }
  };

  const isAndroid = deviceProfile === "android";
  const badgeTopClass = isAndroid
    ? "top-[36px] max-sm:top-3.5"
    : "top-[44px] max-sm:top-3.5";
  const imagePaddingTopClass = isAndroid
    ? "pt-[34px] max-sm:pt-4"
    : "pt-[42px] max-sm:pt-4";
  const bottomPadClass = isAndroid
    ? "pb-[18px] max-sm:pb-5"
    : "pb-[24px] max-sm:pb-5";

  const buttonText = isLastSlide ? "Get Started" : "Next";
  const buttonGradient =
    activeIndex === 0
      ? "linear-gradient(90deg, #1863DF 0%, #0A42B8 100%)"
      : "linear-gradient(90deg, #0A1D37 0%, #08172C 100%)";

  return (
    <div
      ref={containerRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={finishDrag}
      onPointerCancel={finishDrag}
      className="relative flex-1 min-h-0 flex flex-col bg-white overflow-hidden select-none touch-pan-y"
    >
      {/* Top Floating Brand Pill ("Ek Pehal") */}
      <div
        className={`pointer-events-none absolute left-4 ${badgeTopClass} z-20 inline-flex items-center gap-1.5 rounded-full bg-white/92 backdrop-blur-sm px-3 py-1.5 border border-[#D7E4F5]/80 shadow-[0_2px_6px_rgba(10,30,59,0.06)]`}
      >
        <ShieldCheck className="w-[15px] h-[15px] text-[#1664F5] shrink-0" />
        <span className="text-[12.5px] font-bold text-[#0B203E] tracking-[0.01em] leading-none">
          Ek Pehal
        </span>
      </div>

      {/* Horizontal Sliding Viewport */}
      <div className="relative flex-1 min-h-0 overflow-hidden">
        <div
          style={{
            transform: `translate3d(-${progress * 100}%, 0, 0)`,
          }}
          className="flex h-full w-full will-change-transform"
        >
          {SWAIRAJ_ONBOARDING_SLIDES.map((slide) => (
            <div
              key={slide.id}
              className="w-full h-full shrink-0 flex flex-col bg-white"
            >
              {/* Upper Illustration Area with Sky Gradient & White Wave Transition */}
              <div
                style={{
                  background:
                    "linear-gradient(180deg, #D8EAFD 0%, #EBF4FD 58%, #F8FAFE 100%)",
                }}
                className={`relative h-[43%] min-h-[250px] max-h-[320px] w-full overflow-hidden shrink-0 ${imagePaddingTopClass}`}
              >
                <img
                  src={slide.image}
                  alt={`${slide.titleLine1} ${slide.titleLine2}`}
                  draggable={false}
                  className="w-full h-full object-contain object-bottom"
                />

                {/* Organic White Wave at Bottom of Illustration */}
                <div className="pointer-events-none absolute inset-x-0 bottom-[-1px] h-[36px] z-10">
                  <svg
                    viewBox="0 0 375 48"
                    preserveAspectRatio="none"
                    className="w-full h-full block"
                  >
                    <path d={slide.wavePath} fill="#FFFFFF" />
                  </svg>
                </div>
              </div>

              {/* White Content Area */}
              <div className="flex-1 min-h-0 bg-white px-4 pt-1 pb-2 flex flex-col items-center justify-between text-center">
                {/* Eyebrow Pill Chip (Slide 2) */}
                {slide.eyebrow ? (
                  <div className="inline-flex items-center rounded-full bg-[#E2EEFB] px-3.5 py-1 mb-1">
                    <span className="text-[11px] font-bold text-[#1750A0] tracking-[0.01em]">
                      {slide.eyebrow}
                    </span>
                  </div>
                ) : (
                  <div className="h-0.5" />
                )}

                {/* Headline + SVG Accents */}
                <div className="flex flex-col items-center">
                  <div className="text-[24px] font-extrabold text-[#0B2240] leading-[1.15] tracking-[-0.02em]">
                    {slide.titleLine1}
                  </div>
                  <div className="relative inline-flex items-center justify-center">
                    <span
                      style={{ color: slide.accentColor }}
                      className="text-[35px] font-extrabold leading-[1.08] tracking-[-0.03em]"
                    >
                      {slide.titleLine2}
                    </span>

                    {/* Slide 1: Parallel blue spark dashes next to "Voice" */}
                    {slide.type === "screen1" && (
                      <svg
                        width="22"
                        height="18"
                        viewBox="0 0 24 20"
                        className="absolute -right-[24px] top-[3px]"
                        aria-hidden="true"
                      >
                        <path
                          d="M 2 16 L 9 8"
                          stroke="#1664F5"
                          strokeWidth="3.2"
                          strokeLinecap="round"
                        />
                        <path
                          d="M 14 10 L 21 2"
                          stroke="#1664F5"
                          strokeWidth="3.2"
                          strokeLinecap="round"
                        />
                      </svg>
                    )}

                    {/* Slide 3: 3 radiating saffron sparks next to "Change" */}
                    {slide.type === "screen3" && (
                      <svg
                        width="26"
                        height="24"
                        viewBox="0 0 30 28"
                        className="absolute -right-[28px] top-[0px]"
                        aria-hidden="true"
                      >
                        <path
                          d="M 6 18 L 13 6"
                          stroke="#F58A1F"
                          strokeWidth="3.2"
                          strokeLinecap="round"
                        />
                        <path
                          d="M 12 18 L 24 10"
                          stroke="#F58A1F"
                          strokeWidth="3.2"
                          strokeLinecap="round"
                        />
                        <path
                          d="M 14 24 L 26 21"
                          stroke="#F58A1F"
                          strokeWidth="3.2"
                          strokeLinecap="round"
                        />
                      </svg>
                    )}

                    {/* Slide 2: Warm amber curved underline under "Dialogue" */}
                    {slide.type === "screen2" && (
                      <svg
                        width="112"
                        height="12"
                        viewBox="0 0 124 14"
                        className="absolute -bottom-[6px] left-1/2 -translate-x-1/2"
                        aria-hidden="true"
                      >
                        <path
                          d="M 3 9 C 38 13 85 9 121 4"
                          stroke="#F5A228"
                          strokeWidth="4"
                          strokeLinecap="round"
                          fill="none"
                        />
                      </svg>
                    )}

                    {/* Slide 3: Saffron curved underline under "Change" */}
                    {slide.type === "screen3" && (
                      <svg
                        width="124"
                        height="11"
                        viewBox="0 0 140 12"
                        className="absolute -bottom-[6px] left-1/2 -translate-x-1/2"
                        aria-hidden="true"
                      >
                        <path
                          d="M 4 8 C 45 12 100 8 136 3"
                          stroke="#F58A1F"
                          strokeWidth="4"
                          strokeLinecap="round"
                          fill="none"
                        />
                      </svg>
                    )}
                  </div>
                </div>

                {/* Subtitle Description */}
                <p className="text-[12.5px] text-[#4B5565] leading-[1.45] max-w-[300px] px-1">
                  {slide.description}
                </p>

                {/* Screen-Specific Feature / Trust Card */}
                <OnboardingFeatureCard type={slide.type} />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Fixed Bottom Controls with Pale-Blue Organic Wave */}
      <div
        className={`relative w-full px-4 pt-2 ${bottomPadClass} bg-white shrink-0 overflow-hidden`}
      >
        {/* Organic Pale Blue Bottom Wave */}
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[84px] z-0"
          aria-hidden="true"
        >
          <svg
            viewBox="0 0 375 100"
            preserveAspectRatio="none"
            className="w-full h-full block"
          >
            <path
              d="M 0,35 C 65,32 125,66 185,70 C 255,74 305,24 375,14 L 375,100 L 0,100 Z"
              fill="#E3EFFE"
            />
          </svg>
        </div>

        {/* 3 Animated Pagination Dots */}
        <div className="relative z-10 flex items-center justify-center gap-1.5 pb-3">
          {SWAIRAJ_ONBOARDING_SLIDES.map((s, index) => {
            const dist = clamp(1 - Math.abs(progress - index), 0, 1);
            const dotW = 7 + dist * 17;
            const opacity = 0.45 + dist * 0.55;
            return (
              <button
                key={s.id}
                type="button"
                aria-label={`Go to onboarding slide ${index + 1}`}
                onClick={() => setOnboardingIndex(index)}
                className="py-1 px-0.5 cursor-pointer"
              >
                <span
                  style={{
                    width: `${dotW}px`,
                    opacity,
                    backgroundColor: dist > 0.5 ? "#1664F5" : "#B8D0F4",
                  }}
                  className="block h-[6.5px] rounded-full transition-colors duration-150"
                />
              </button>
            );
          })}
        </div>

        {/* Primary Pill Action Button */}
        <button
          type="button"
          onClick={handleNext}
          style={{ background: buttonGradient }}
          className="relative z-10 w-full h-[46px] rounded-full text-white font-bold text-[15px] tracking-[0.02em] flex items-center justify-center gap-2 shadow-[0_8px_18px_rgba(10,37,85,0.22)] active:scale-[0.985] transition-transform cursor-pointer"
        >
          <span>{buttonText}</span>
          <ArrowRight className="w-[17px] h-[17px]" />
        </button>
      </div>
    </div>
  );
}

function OnboardingFeatureCard({ type }) {
  if (type === "screen1") {
    return (
      <div className="w-full rounded-[20px] bg-white border border-[#E8EFF8] shadow-[0_6px_16px_rgba(10,32,68,0.06)] px-3.5 py-3.5 grid grid-cols-2 gap-3 text-left">
        <div className="flex flex-col items-start">
          <div className="w-9 h-9 rounded-full bg-[#EBF3FE] flex items-center justify-center mb-2">
            <ShieldCheck className="w-[18px] h-[18px] text-[#1664F5]" />
          </div>
          <div className="text-[12px] font-bold text-[#0B203E] leading-[1.25]">
            Verified
            <br />
            Identity Options
          </div>
          <div className="text-[10.5px] text-[#66768A] leading-[1.3] mt-1">
            Build trust and
            <br />
            be heard
          </div>
        </div>

        <div className="flex flex-col items-start">
          <div className="w-9 h-9 rounded-full bg-[#EBF3FE] flex items-center justify-center mb-2">
            <Users className="w-[18px] h-[18px] text-[#1664F5]" />
          </div>
          <div className="text-[12px] font-bold text-[#0B203E] leading-[1.25]">
            Respectful
            <br />
            Public Participation
          </div>
          <div className="text-[10.5px] text-[#66768A] leading-[1.3] mt-1">
            Share ideas, discuss
            <br />
            and create change
          </div>
        </div>
      </div>
    );
  }

  if (type === "screen2") {
    return (
      <div className="w-full rounded-[20px] bg-white border border-[#E8EFF8] shadow-[0_6px_16px_rgba(10,32,68,0.06)] px-4 py-3.5 flex items-center text-left">
        <div className="w-10 h-10 rounded-full bg-[#EBF3FE] flex items-center justify-center shrink-0">
          <Scale className="w-5 h-5 text-[#1664F5]" />
        </div>
        <div className="w-[1px] h-8 bg-[#E8EFF8] mx-3.5 shrink-0" />
        <div className="flex-1 min-w-0">
          <div className="text-[13.5px] font-bold text-[#0B203E] leading-tight">
            Civic-first experience
          </div>
          <div className="text-[11.5px] text-[#66768A] mt-0.5">
            Be heard. Make a difference.
          </div>
        </div>
        <ChevronRight className="w-4 h-4 text-[#9AA7B6] shrink-0" />
      </div>
    );
  }

  return (
    <div className="w-full rounded-[18px] bg-white border border-[#E8EFF8] shadow-[0_4px_12px_rgba(10,32,68,0.05)] px-4 py-2.5 text-left">
      <div className="flex items-center py-1.5">
        <div className="w-8 h-8 rounded-full bg-[#1652AC] flex items-center justify-center shrink-0">
          <BadgeCheck className="w-[17px] h-[17px] text-white" />
        </div>
        <span className="ml-3 text-[13px] font-bold text-[#0B203E]">
          Clear next steps
        </span>
      </div>
      <div className="h-[1px] bg-[#F0F4F8] my-1" />
      <div className="flex items-center py-1.5">
        <div className="w-8 h-8 rounded-full bg-[#EBF3FE] flex items-center justify-center shrink-0">
          <Handshake className="w-[17px] h-[17px] text-[#1652AC]" />
        </div>
        <span className="ml-3 text-[13px] font-bold text-[#0B203E]">
          Designed for long-term trust
        </span>
      </div>
    </div>
  );
}
