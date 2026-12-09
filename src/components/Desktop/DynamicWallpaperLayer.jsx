import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { prefersReducedMotion } from "../../animations/motionPrefs";

const CROSSFADE_DURATION_SEC = 2.8;
const FALLBACK_GRADIENT = "linear-gradient(145deg, #1b2a4a 0%, #3d2c56 52%, #7c3f4c 100%)";

const FIT_TO_SIZE = {
  fill: "cover",
  fit: "contain",
  stretch: "100% 100%",
  center: "auto",
};

function applyImageLayerStyle(el, { src, fit, bgColor }) {
  if (!el) return;
  el.style.backgroundColor = bgColor || "#0b1020";
  el.style.backgroundImage = src ? `url('${encodeURI(src)}')` : FALLBACK_GRADIENT;
  el.style.backgroundSize = src ? FIT_TO_SIZE[fit] || "cover" : "cover";
  el.style.backgroundPosition = "center";
  el.style.backgroundRepeat = "no-repeat";
}

/**
 * Renders the desktop wallpaper behind all OS layers, supporting solid colors,
 * adaptive gradients, static images, and preloaded zero-flash GSAP crossfades
 * between dynamic HEIC scene assets.
 */
export default function DynamicWallpaperLayer({
  activeWallpaper,
  scene,
  src,
  wallpaperFit = "fill",
  wallpaperBgColor = "#0b1020",
  resolvedTheme = "light",
  wallpaperBrightness = 100,
  trueTone = false,
  reduceMotion = false,
}) {
  const layerARef = useRef(null);
  const layerBRef = useRef(null);
  const activeSlotRef = useRef("A");
  const displayedSrcRef = useRef(null);
  const activeTweenRef = useRef(null);
  const [imageFailed, setImageFailed] = useState(false);

  const isVisualImageType =
    activeWallpaper?.type === "image" || activeWallpaper?.type === "dynamic-heic";
  const targetSrc = isVisualImageType ? src || activeWallpaper?.src || null : null;

  // Apply non-src style properties (fit, background color) synchronously to active layer
  useEffect(() => {
    if (!isVisualImageType || !displayedSrcRef.current) return;
    const currentEl = activeSlotRef.current === "A" ? layerARef.current : layerBRef.current;
    applyImageLayerStyle(currentEl, {
      src: displayedSrcRef.current,
      fit: wallpaperFit,
      bgColor: wallpaperBgColor,
    });
  }, [isVisualImageType, wallpaperFit, wallpaperBgColor]);

  // Preload targetSrc and crossfade smoothly once decoded
  useEffect(() => {
    if (!isVisualImageType) {
      if (activeTweenRef.current) {
        activeTweenRef.current.kill();
        activeTweenRef.current = null;
      }
      displayedSrcRef.current = null;
      return undefined;
    }

    if (!targetSrc) {
      return undefined;
    }

    const elA = layerARef.current;
    const elB = layerBRef.current;
    if (!elA || !elB) return undefined;

    // Initial paint: set Layer A directly without waiting so first render is immediate
    if (!displayedSrcRef.current) {
      displayedSrcRef.current = targetSrc;
      activeSlotRef.current = "A";
      applyImageLayerStyle(elA, {
        src: targetSrc,
        fit: wallpaperFit,
        bgColor: wallpaperBgColor,
      });
      elA.style.opacity = "1";
      elA.style.zIndex = "1";
      elB.style.opacity = "0";
      elB.style.zIndex = "0";
    }

    let cancelled = false;
    const loader = new Image();
    loader.decoding = "async";

    const commitTransition = () => {
      if (cancelled) return;
      setImageFailed(false);

      if (displayedSrcRef.current === targetSrc) {
        return;
      }

      const outgoingEl = activeSlotRef.current === "A" ? elA : elB;
      const incomingEl = activeSlotRef.current === "A" ? elB : elA;
      const nextSlot = activeSlotRef.current === "A" ? "B" : "A";

      applyImageLayerStyle(incomingEl, {
        src: targetSrc,
        fit: wallpaperFit,
        bgColor: wallpaperBgColor,
      });

      if (activeTweenRef.current) {
        activeTweenRef.current.kill();
        activeTweenRef.current = null;
      }

      const skipAnimation = reduceMotion || prefersReducedMotion();
      if (skipAnimation) {
        incomingEl.style.zIndex = "2";
        incomingEl.style.opacity = "1";
        outgoingEl.style.zIndex = "1";
        outgoingEl.style.opacity = "0";
        activeSlotRef.current = nextSlot;
        displayedSrcRef.current = targetSrc;
        return;
      }

      outgoingEl.style.zIndex = "1";
      outgoingEl.style.opacity = "1";
      incomingEl.style.zIndex = "2";
      incomingEl.style.opacity = "0";
      incomingEl.style.willChange = "opacity";

      activeTweenRef.current = gsap.to(incomingEl, {
        opacity: 1,
        duration: CROSSFADE_DURATION_SEC,
        ease: "power2.inOut",
        onComplete: () => {
          incomingEl.style.willChange = "auto";
          outgoingEl.style.opacity = "0";
          outgoingEl.style.zIndex = "0";
          incomingEl.style.zIndex = "1";
          activeSlotRef.current = nextSlot;
          displayedSrcRef.current = targetSrc;
          activeTweenRef.current = null;
        },
      });
    };

    loader.onload = () => {
      if (typeof loader.decode === "function") {
        loader
          .decode()
          .then(commitTransition)
          .catch(commitTransition);
      } else {
        commitTransition();
      }
    };

    loader.onerror = () => {
      if (cancelled) return;
      if (import.meta.env?.DEV) {
        console.warn(`[DynamicWallpaper] Failed to load wallpaper asset: ${targetSrc}`);
      }
      // Keep the previously loaded scene visible if available; only fall back to gradient if none loaded
      if (!displayedSrcRef.current || displayedSrcRef.current === targetSrc) {
        setImageFailed(true);
      }
    };

    loader.src = encodeURI(targetSrc);

    return () => {
      cancelled = true;
    };
  }, [isVisualImageType, targetSrc, wallpaperFit, wallpaperBgColor, reduceMotion]);

  useEffect(() => {
    return () => {
      if (activeTweenRef.current) {
        activeTweenRef.current.kill();
        activeTweenRef.current = null;
      }
    };
  }, []);

  const effectiveBrightness =
    resolvedTheme === "dark"
      ? (wallpaperBrightness / 100) * 0.78
      : wallpaperBrightness / 100;

  const filterString = [
    `brightness(${effectiveBrightness})`,
    trueTone ? "sepia(0.08) saturate(0.96)" : "",
  ]
    .filter(Boolean)
    .join(" ");

  const isBrightScene =
    activeWallpaper?.type === "dynamic-heic"
      ? scene?.appearance === "light" || (typeof scene?.luma === "number" && scene.luma >= 0.48)
      : resolvedTheme === "light";

  const nonImageStyle =
    activeWallpaper?.type === "solid"
      ? { backgroundColor: activeWallpaper.color }
      : activeWallpaper?.type === "dynamic"
      ? {
          backgroundColor: wallpaperBgColor || "#0b1020",
          backgroundImage:
            resolvedTheme === "dark"
              ? activeWallpaper.darkGradient
              : activeWallpaper.lightGradient,
          backgroundSize: "cover",
          backgroundPosition: "center",
        }
      : {
          backgroundColor: wallpaperBgColor || "#0b1020",
          backgroundImage: FALLBACK_GRADIENT,
          backgroundSize: "cover",
          backgroundPosition: "center",
        };

  return (
    <div
      data-desktop-wallpaper
      data-wallpaper-id={activeWallpaper?.id || ""}
      data-wallpaper-scene={scene?.id || ""}
      aria-hidden="true"
      className="os-theme-transition pointer-events-none absolute inset-0 overflow-hidden"
      style={{
        backgroundColor: wallpaperBgColor || "#0b1020",
        filter: filterString,
      }}
    >
      {isVisualImageType ? (
        <>
          <div ref={layerARef} className="absolute inset-0" />
          <div ref={layerBRef} className="absolute inset-0" style={{ opacity: 0 }} />
          {imageFailed && (
            <div
              className="os-theme-transition absolute inset-0"
              style={{ backgroundImage: FALLBACK_GRADIENT, backgroundSize: "cover" }}
            />
          )}
        </>
      ) : (
        <div className="os-theme-transition absolute inset-0" style={nonImageStyle} />
      )}

      {/* Subtle Adaptive Contrast Overlay for Menu Bar, Hero & Desktop Icon Legibility */}
      <div
        className="os-theme-transition pointer-events-none absolute inset-0"
        style={{
          background: isBrightScene
            ? "linear-gradient(180deg, rgba(8,12,24,0.24) 0%, rgba(8,12,24,0.06) 14%, rgba(8,12,24,0.05) 75%, rgba(8,12,24,0.22) 100%)"
            : "linear-gradient(180deg, rgba(4,6,14,0.16) 0%, transparent 14%, transparent 82%, rgba(4,6,14,0.18) 100%)",
        }}
      />

      {/* Subtle Dark Mode Ambient Scrim */}
      <div
        className={`os-theme-transition pointer-events-none absolute inset-0 ${
          resolvedTheme === "dark" ? "bg-black/18" : "bg-transparent"
        }`}
      />

      {import.meta.env?.DEV && imageFailed && (
        <div className="absolute bottom-24 left-4 z-10 rounded-md bg-black/75 px-2.5 py-1 text-[11px] text-amber-300 border border-amber-400/30">
          Dynamic wallpaper fallback active (failed to load {targetSrc})
        </div>
      )}
    </div>
  );
}
