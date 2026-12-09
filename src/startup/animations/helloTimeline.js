import gsap from "gsap";
import { prefersReducedMotion } from "../../animations/motionPrefs";

/**
 * Coordinates the Stage 2 macOS Tahoe multilingual Hello handwriting sequence
 * using a single master GSAP timeline with SVG stroke-dashoffset tracing and
 * directional 3D Liquid Glass pen-sweep reveal.
 */
export function createHelloMasterTimeline({
  containerEl,
  backgroundEl,
  greetingRefs,
  greetings,
  onStartTransition,
  onComplete,
}) {
  const reduced = prefersReducedMotion();
  const tl = gsap.timeline({ paused: true });

  if (!containerEl) {
    onComplete?.();
    return tl;
  }

  // Hide all greeting slots initially
  greetingRefs.forEach((node) => {
    if (node) {
      gsap.set(node, { opacity: 0, display: "none" });
    }
  });

  if (backgroundEl) {
    gsap.set(backgroundEl, {
      opacity: 0,
      scale: reduced ? 1 : 1.035,
    });
  }

  // Smooth fade-in of the Tahoe silk-wave Hello background
  tl.to(containerEl, { opacity: 1, duration: 0.25, ease: "power1.out" }, 0);
  if (backgroundEl) {
    tl.to(
      backgroundEl,
      {
        opacity: 1,
        scale: 1,
        duration: reduced ? 0.3 : 0.72,
        ease: "power2.out",
      },
      0
    );
  }

  // Reduced-motion path: elegant crossfades across representative greetings
  if (reduced) {
    const subset = greetings.filter(
      (g, i) => i === 0 || g.id === "hi" || g.id === "ar" || g.isFinale
    );
    subset.forEach((item) => {
      const idx = greetings.findIndex((g) => g.id === item.id);
      const node = greetingRefs[idx];
      if (!node) return;
      const maskRect = node.querySelector("[data-script-mask-rect]");
      if (maskRect) gsap.set(maskRect, { attr: { x: 0 } });
      tl.set(node, { display: "flex" })
        .fromTo(node, { opacity: 0 }, { opacity: 1, duration: 0.28 })
        .to(node, { opacity: 0, duration: 0.24 }, "+=0.6")
        .set(node, { display: "none" });
    });
    tl.add(() => onStartTransition?.());
    tl.to(containerEl, {
      opacity: 0,
      duration: 0.4,
      ease: "power2.out",
      onComplete,
    });
    return tl;
  }

  // Full 3D Liquid Glass handwriting sequence
  greetings.forEach((item, idx) => {
    const node = greetingRefs[idx];
    if (!node) return;

    const label = `greeting_${item.id}`;
    tl.addLabel(label, idx === 0 ? "+=0.18" : ">-0.06");
    tl.set(node, { display: "flex", opacity: 1, scale: 1, y: 0 }, label);

    const strokeText = node.querySelector("[data-script-stroke]");
    const glassGroup = node.querySelector("[data-glass-group]");
    const maskRect = node.querySelector("[data-script-mask-rect]");
    const isRtl = item.dir === "rtl";

    if (strokeText) {
      gsap.set(strokeText, {
        strokeDasharray: 860,
        strokeDashoffset: 860,
        opacity: 0.92,
      });
    }
    if (glassGroup) {
      gsap.set(glassGroup, { opacity: 0 });
    }
    if (maskRect) {
      gsap.set(maskRect, {
        attr: isRtl ? { x: 960, width: 960 } : { x: -960, width: 960 },
      });
    }

    // 1. Trace letter contours progressively along paths
    if (strokeText) {
      tl.to(
        strokeText,
        {
          strokeDashoffset: 0,
          duration: item.writeDuration,
          ease: "power1.inOut",
        },
        label
      );
    }

    // 2. Simultaneously sweep directional pen mask to materialize 3D Liquid Glass body
    if (maskRect) {
      tl.to(
        maskRect,
        {
          attr: { x: 0 },
          duration: item.writeDuration * 0.94,
          ease: "power1.inOut",
        },
        label
      );
    }
    if (glassGroup) {
      tl.to(
        glassGroup,
        {
          opacity: 1,
          duration: Math.min(0.42, item.writeDuration * 0.4),
          ease: "power2.out",
        },
        label
      );
    }

    // 3. Soften initial pen outline into subtle glass rim once word completes
    if (strokeText) {
      tl.to(
        strokeText,
        {
          opacity: 0.32,
          duration: 0.32,
          ease: "power1.out",
        },
        `${label}+=${(item.writeDuration * 0.72).toFixed(3)}`
      );
    }

    // 4. Hold completed Liquid Glass greeting, then transition smoothly out
    tl.to(
      node,
      {
        opacity: 0,
        scale: item.isFinale ? 1.03 : 0.985,
        y: item.isFinale ? -4 : -8,
        duration: item.exitDuration,
        ease: "power2.inOut",
      },
      `+=${item.holdDuration}`
    );

    if (!item.isFinale) {
      tl.set(node, { display: "none" });
    }
  });

  // Transition into desktop reveal
  tl.addLabel("transitionOut");
  tl.add(() => onStartTransition?.(), "transitionOut");

  if (backgroundEl) {
    tl.to(
      backgroundEl,
      {
        scale: 1.045,
        opacity: 0,
        duration: 0.72,
        ease: "power2.inOut",
      },
      "transitionOut"
    );
  }

  tl.to(
    containerEl,
    {
      opacity: 0,
      duration: 0.65,
      ease: "power2.out",
      onComplete,
    },
    "transitionOut+=0.15"
  );

  return tl;
}
