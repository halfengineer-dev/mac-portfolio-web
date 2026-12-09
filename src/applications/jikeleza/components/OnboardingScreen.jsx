import { useEffect, useRef, useState } from "react";
import { ArrowRight } from "lucide-react";
import { ONBOARDING_SLIDES } from "../data/jikelezaDemoData";
import { useJikelezaPreviewStore } from "../store/jikelezaPreviewStore";

const PRIMARY_BLUE = "#2F50C1";
const INACTIVE_DOT = "#D8E2FF";

function clamp(val, min, max) {
  return Math.min(max, Math.max(min, val));
}

function lerp(a, b, t) {
  return a + (b - a) * clamp(t, 0, 1);
}

/**
 * Mirrors Jikeleza's React Native OnboardingScreen.tsx + OnboardingTransition.tsx:
 * - Full-bleed edge-to-edge background illustrations
 * - Floating frosted logo badge + translucent Skip pill
 * - Slide 1 top-left light gradient typography; Slides 2 & 3 bottom-center dark gradient typography
 * - Continuous drag & button progress interpolation (opacity, scale, parallax slide, animated dots)
 */
export default function OnboardingScreen({ deviceProfile = "iphone" }) {
  const activeIndex = useJikelezaPreviewStore((s) => s.onboardingIndex);
  const setOnboardingIndex = useJikelezaPreviewStore((s) => s.setOnboardingIndex);
  const completeOnboarding = useJikelezaPreviewStore((s) => s.completeOnboarding);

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

  const totalSlides = ONBOARDING_SLIDES.length;
  const isLastSlide = activeIndex === totalSlides - 1;

  const animateTo = (targetIndex, durationMs = 440) => {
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
      // Ease out cubic matching Reanimated withTiming feel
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
      animateTo(activeIndex, 460);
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
    const velocityThreshold = 500;

    let nextIndex = drag.startIndex;
    if (dx < -threshold || drag.velocityX < -velocityThreshold) {
      nextIndex = Math.min(totalSlides - 1, drag.startIndex + 1);
    } else if (dx > threshold || drag.velocityX > velocityThreshold) {
      nextIndex = Math.max(0, drag.startIndex - 1);
    }

    if (nextIndex !== activeIndex) {
      setOnboardingIndex(nextIndex);
    } else {
      animateTo(nextIndex, 360);
    }
  };

  const isAndroid = deviceProfile === "android";
  const headerTopClass = isAndroid
    ? "top-[36px] max-sm:top-4"
    : "top-[46px] max-sm:top-4";
  const slide1PaddingTopClass = isAndroid
    ? "pt-[96px] max-sm:pt-[76px]"
    : "pt-[108px] max-sm:pt-[76px]";
  const bottomSectionClass = isAndroid
    ? "bottom-[34px] max-sm:bottom-6"
    : "bottom-[28px] max-sm:bottom-6";

  return (
    <div
      ref={containerRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={finishDrag}
      onPointerCancel={finishDrag}
      style={{
        fontFamily: "'Urbanist', -apple-system, BlinkMacSystemFont, sans-serif",
      }}
      className="relative flex-1 min-h-0 bg-black overflow-hidden select-none touch-pan-y"
    >
      {/* Animated Full-Bleed Slides */}
      <div className="absolute inset-0">
        {ONBOARDING_SLIDES.map((slide, index) => {
          const dist = progress - index;
          const opacity = clamp(1 - Math.abs(dist), 0, 1);
          const scale =
            dist <= 0
              ? lerp(0.96, 1, 1 + dist)
              : lerp(1, 1.06, dist);
          const translateX = dist > 0 ? lerp(0, -40, dist) : 0;
          const translateY = dist < 0 ? lerp(25, 0, 1 + dist) : 0;
          const zIndex = progress >= index - 0.5 && progress <= index + 0.5 ? 1 : 0;

          return (
            <div
              key={slide.id}
              style={{ zIndex }}
              className="absolute inset-0 pointer-events-none"
            >
              {/* Full-bleed Background Illustration */}
              <img
                src={slide.image}
                alt={slide.titleBottom}
                draggable={false}
                style={{
                  opacity,
                  transform: `scale(${scale})`,
                }}
                className="absolute inset-0 w-full h-full object-cover will-change-transform"
              />

              {index === 0 ? (
                <div
                  style={{
                    opacity,
                    transform: `translate3d(${translateX}px, ${translateY}px, 0)`,
                  }}
                  className="relative h-full flex flex-col will-change-transform"
                >
                  {/* Top Light Gradient Overlay */}
                  <div
                    style={{
                      background:
                        "linear-gradient(to bottom, rgba(255,255,255,0.95) 0%, rgba(255,255,255,0.7) 55%, rgba(255,255,255,0) 100%)",
                    }}
                    className="absolute top-0 inset-x-0 h-[45%] pointer-events-none"
                  />
                  <div className={`relative z-10 flex-1 ${slide1PaddingTopClass}`}>
                    <div className="px-[22px] mt-[8px] mb-[18px]">
                      <h2
                        style={{
                          textShadow: "0 1px 4px rgba(255, 255, 255, 0.9)",
                        }}
                        className="text-[28px] leading-[1.15] font-semibold text-[#111827] text-left mb-[3px] tracking-[-0.015em]"
                      >
                        {slide.titleTop}
                      </h2>
                      <h3
                        style={{
                          color: PRIMARY_BLUE,
                          textShadow: "0 1px 4px rgba(255, 255, 255, 0.9)",
                        }}
                        className="text-[28px] leading-[1.15] font-extrabold text-left mb-[10px] tracking-[-0.02em]"
                      >
                        {slide.titleBottom}
                      </h3>
                      <p
                        style={{
                          textShadow: "0 1px 4px rgba(255, 255, 255, 0.9)",
                        }}
                        className="text-[14.5px] leading-[21px] font-normal text-[#64748B] text-left"
                      >
                        {slide.description}
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                <div
                  style={{
                    opacity,
                    transform: `translate3d(${translateX}px, ${translateY}px, 0)`,
                  }}
                  className="relative h-full flex flex-col justify-end will-change-transform"
                >
                  {/* Bottom Dark Gradient Overlay */}
                  <div
                    style={{
                      background:
                        "linear-gradient(to bottom, rgba(0,0,0,0) 0%, rgba(0,0,0,0.7) 52%, rgba(0,0,0,1) 100%)",
                    }}
                    className="absolute bottom-0 inset-x-0 h-[60%] pointer-events-none"
                  />
                  <div className="relative z-10 pb-[154px] max-sm:pb-[148px] px-[22px] flex flex-col items-center text-center">
                    <h2
                      style={{
                        textShadow: "0 2px 4px rgba(0, 0, 0, 0.75)",
                      }}
                      className="text-[28px] leading-[1.15] font-semibold text-white text-center mb-[3px] tracking-[-0.015em]"
                    >
                      {slide.titleTop}
                    </h2>
                    <h3
                      style={{
                        color: PRIMARY_BLUE,
                        textShadow: "0 2px 4px rgba(0, 0, 0, 0.75)",
                      }}
                      className="text-[28px] leading-[1.15] font-extrabold text-center mb-[12px] tracking-[-0.02em]"
                    >
                      {slide.titleBottom}
                    </h3>
                    <p
                      style={{
                        textShadow: "0 2px 4px rgba(0, 0, 0, 0.75)",
                      }}
                      className="text-[14.5px] leading-[21px] font-normal text-[#F3F4F6] text-center px-[8px]"
                    >
                      {slide.description}
                    </p>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Floating Header: Frosted Logo Badge + Skip Pill */}
      <div
        onPointerDown={(e) => e.stopPropagation()}
        className={`absolute ${headerTopClass} inset-x-0 h-[52px] px-[22px] flex items-center justify-between z-20`}
      >
        <div className="bg-white/88 backdrop-blur-md border border-white/95 rounded-[14px] px-[9px] py-[4px] shadow-[0_2px_6px_rgba(0,0,0,0.08)]">
          <img
            src="/images/apps/jikeleza/logo-header.webp"
            alt="Jikeleza"
            draggable={false}
            className="w-[108px] h-[38px] object-contain block"
          />
        </div>

        {!isLastSlide && (
          <button
            type="button"
            onClick={completeOnboarding}
            className="px-[14px] py-[7px] rounded-[20px] bg-white/70 backdrop-blur-sm text-[12px] font-medium text-[#64748B] hover:bg-white/90 hover:text-slate-900 transition-colors cursor-pointer"
          >
            Skip
          </button>
        )}
      </div>

      {/* Bottom Fixed Pagination + Primary CTA */}
      <div
        onPointerDown={(e) => e.stopPropagation()}
        className={`absolute ${bottomSectionClass} inset-x-0 px-[22px] flex flex-col items-center z-20`}
      >
        {/* Pagination Dots */}
        <div className="flex items-center justify-center mb-[20px]">
          {ONBOARDING_SLIDES.map((slide, i) => {
            const d = Math.abs(progress - i);
            const dotWidth = d < 1 ? lerp(24, 8, d) : 8;
            const isDotActive = Math.round(progress) === i;

            return (
              <button
                key={slide.id}
                type="button"
                aria-label={`Slide ${i + 1}`}
                onClick={() => setOnboardingIndex(i)}
                style={{
                  width: `${dotWidth}px`,
                  backgroundColor: isDotActive ? PRIMARY_BLUE : INACTIVE_DOT,
                }}
                className="h-[8px] rounded-[4px] mx-[4px] transition-colors cursor-pointer"
              />
            );
          })}
        </div>

        {/* Next / Get Started Button */}
        <button
          type="button"
          onClick={handleNext}
          style={{
            backgroundColor: PRIMARY_BLUE,
            boxShadow: "0 8px 18px rgba(25, 75, 253, 0.3)",
          }}
          className="w-full h-[52px] rounded-[28px] flex items-center justify-center text-white font-extrabold text-[16.5px] hover:brightness-110 active:scale-[0.985] transition-all cursor-pointer"
        >
          <span>{isLastSlide ? "Get Started" : "Next"}</span>
          {!isLastSlide && <ArrowRight className="w-[18px] h-[18px] ml-2 stroke-[2.5]" />}
        </button>
      </div>
    </div>
  );
}
