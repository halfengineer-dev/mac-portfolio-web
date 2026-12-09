import { useCallback, useEffect, useRef } from "react";
import gsap from "gsap";
import { ArrowRight } from "lucide-react";
import { prefersReducedMotion } from "../../animations/motionPrefs";
import welcomeVideoSrc from "../../animations/welcome.mp4";

export default function WelcomeVideoScreen({
  active,
  startupSoundEnabled = false,
  onStartTransition,
  onComplete,
}) {
  const containerRef = useRef(null);
  const videoRef = useRef(null);
  const finishedRef = useRef(false);

  const finishToDesktop = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    onStartTransition?.();

    const containerEl = containerRef.current;
    if (!containerEl || prefersReducedMotion()) {
      onComplete?.();
      return;
    }

    gsap.to(containerEl, {
      opacity: 0,
      scale: 1.025,
      duration: 0.55,
      ease: "power2.inOut",
      onComplete: () => onComplete?.(),
    });
  }, [onStartTransition, onComplete]);

  useEffect(() => {
    if (!active) return undefined;
    finishedRef.current = false;

    const containerEl = containerRef.current;
    const videoEl = videoRef.current;
    const reduced = prefersReducedMotion();

    if (containerEl) {
      gsap.fromTo(
        containerEl,
        { opacity: 0 },
        {
          opacity: 1,
          duration: reduced ? 0.25 : 0.45,
          ease: "power2.out",
        }
      );
    }

    const onKeyDown = (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        finishToDesktop();
      }
    };
    window.addEventListener("keydown", onKeyDown);

    if (!videoEl) {
      return () => window.removeEventListener("keydown", onKeyDown);
    }

    const onError = () => finishToDesktop();
    const onEnterPip = () => {
      if (document.pictureInPictureElement === videoEl) {
        document.exitPictureInPicture?.().catch(() => {});
      }
    };
    videoEl.disablePictureInPicture = true;
    videoEl.addEventListener("error", onError);
    videoEl.addEventListener("enterpictureinpicture", onEnterPip);

    try {
      videoEl.currentTime = 0;
    } catch {
      // Ignore seek error before metadata ready
    }

    const startPlayback = async () => {
      try {
        videoEl.muted = !startupSoundEnabled;
        await videoEl.play();
      } catch {
        // Fallback to muted autoplay if browser blocks unmuted playback
        try {
          videoEl.muted = true;
          await videoEl.play();
        } catch {
          // Even if video autoplay is restricted, user can click Continue
        }
      }
    };

    startPlayback();

    return () => {
      window.removeEventListener("keydown", onKeyDown);
      videoEl.removeEventListener("error", onError);
      videoEl.removeEventListener("enterpictureinpicture", onEnterPip);
      if (document.pictureInPictureElement === videoEl) {
        document.exitPictureInPicture?.().catch(() => {});
      }
      try {
        videoEl.pause();
      } catch {
        // Ignore
      }
    };
  }, [active, startupSoundEnabled, finishToDesktop]);

  return (
    <div
      ref={containerRef}
      className={`fixed inset-0 z-10 bg-black flex items-center justify-center overflow-hidden select-none ${active ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        }`}
    >
      <video
        ref={videoRef}
        src={welcomeVideoSrc}
        preload="auto"
        loop
        playsInline
        disablePictureInPicture
        disableRemotePlayback
        muted={!startupSoundEnabled}
        onContextMenu={(e) => e.preventDefault()}
        aria-label="macOS Welcome Video"
        className="w-full h-full object-cover pointer-events-none"
      />

      {/* Continue Button */}
      {active && (
        <div
          style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
          className="fixed inset-x-0 bottom-[calc(8%+20px)] sm:bottom-[calc(7%+20px)] z-20 flex items-center justify-center pointer-events-none"
        >
          <button
            type="button"
            onClick={finishToDesktop}
            aria-label="Continue to macOS desktop"
            className="relative pointer-events-auto group flex items-center gap-2.5 px-6 py-2.5 rounded-full bg-white/14 hover:bg-white/24 active:scale-[0.97] backdrop-blur-xl border border-white/25 shadow-[0_8px_24px_rgba(0,0,0,0.32)] text-white text-[14px] font-medium tracking-[-0.01em] transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-[#0a84ff]"
          >
            <span className="w-6 h-6 rounded-full bg-white/18 group-hover:bg-white/28 flex items-center justify-center transition-colors">
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
            </span>
            <span>Continue</span>
          </button>
        </div>
      )}
    </div>
  );
}
