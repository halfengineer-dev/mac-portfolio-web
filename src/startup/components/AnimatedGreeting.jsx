export default function AnimatedGreeting({ item, slotRef }) {
  const maskId = `liquid-mask-${item.id}`;
  const maskGradId = `liquid-mask-grad-${item.id}`;
  const bodyGradId = `liquid-body-grad-${item.id}`;
  const rimGradId = `liquid-rim-grad-${item.id}`;
  const shadowFilterId = `liquid-shadow-${item.id}`;
  const bevelFilterId = `liquid-bevel-${item.id}`;

  const isRtl = item.dir === "rtl";
  const fontSize = item.fontSize || 96;
  const isCursive = item.fontClass === "startup-font-cursive";

  const sharedTextProps = {
    x: 480,
    y: 112,
    textAnchor: "middle",
    dominantBaseline: "central",
    dir: item.dir,
    lang: item.lang,
    fontSize,
    className: `${item.fontClass} select-none`,
    style: isCursive ? { letterSpacing: "0.01em" } : undefined,
  };

  return (
    <div
      ref={slotRef}
      aria-label={`${item.word} (${item.language})`}
      className="absolute inset-0 flex items-center justify-center px-3 sm:px-8"
    >
      <svg
        viewBox="0 0 960 220"
        className="w-full max-w-[94vw] sm:max-w-[780px] md:max-w-[900px] h-auto overflow-visible"
      >
        <defs>
          {/* Directional feathered handwriting reveal mask (LTR or RTL) */}
          <linearGradient
            id={maskGradId}
            x1={isRtl ? "100%" : "0%"}
            y1="0%"
            x2={isRtl ? "0%" : "100%"}
            y2="0%"
          >
            <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
            <stop offset="86%" stopColor="#ffffff" stopOpacity="1" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
          </linearGradient>

          <mask id={maskId}>
            <rect
              data-script-mask-rect="true"
              x={isRtl ? 960 : -960}
              y="0"
              width="960"
              height="220"
              fill={`url(#${maskGradId})`}
            />
          </mask>

          {/* Translucent frosted Liquid Glass fill matching macOS Tahoe reference */}
          <linearGradient id={bodyGradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.48" />
            <stop offset="38%" stopColor="#dff3ff" stopOpacity="0.28" />
            <stop offset="68%" stopColor="#7ed0ff" stopOpacity="0.24" />
            <stop offset="100%" stopColor="#e8f7ff" stopOpacity="0.44" />
          </linearGradient>

          {/* Specular glass rim gradient (bright top-left & bottom-right edge catch) */}
          <linearGradient id={rimGradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.96" />
            <stop offset="35%" stopColor="#e0f4ff" stopOpacity="0.58" />
            <stop offset="70%" stopColor="#99daff" stopOpacity="0.46" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0.88" />
          </linearGradient>

          {/* Soft blue depth shadow lifting the glass letters off the silk background */}
          <filter id={shadowFilterId} x="-15%" y="-20%" width="130%" height="150%">
            <feDropShadow
              dx="0"
              dy="5"
              stdDeviation="6"
              floodColor="#002b88"
              floodOpacity="0.34"
            />
          </filter>

          {/* 3D Specular Glass Bevel Highlight Filter */}
          <filter id={bevelFilterId} x="-10%" y="-15%" width="120%" height="130%">
            <feGaussianBlur in="SourceAlpha" stdDeviation="2.2" result="blur" />
            <feSpecularLighting
              in="blur"
              surfaceScale="4.5"
              specularConstant="0.9"
              specularExponent="22"
              lightingColor="#ffffff"
              result="specOut"
            >
              <fePointLight x="-260" y="-220" z="240" />
            </feSpecularLighting>
            <feComposite
              in="specOut"
              in2="SourceAlpha"
              operator="in"
              result="specMasked"
            />
            <feMerge>
              <feMergeNode in="SourceGraphic" />
              <feMergeNode in="specMasked" />
            </feMerge>
          </filter>
        </defs>

        {/* Layer 1-3: 3D Liquid Glass Word (revealed progressively behind the pen stroke) */}
        <g
          data-glass-group="true"
          mask={`url(#${maskId})`}
          filter={`url(#${shadowFilterId})`}
        >
          {/* Plump Translucent Glass Core */}
          <text
            {...sharedTextProps}
            fill={`url(#${bodyGradId})`}
            stroke="rgba(255, 255, 255, 0.34)"
            strokeWidth={isCursive ? "3.8" : "2.6"}
            strokeLinejoin="round"
            strokeLinecap="round"
            style={{
              ...sharedTextProps.style,
              paintOrder: "stroke fill",
            }}
            filter={`url(#${bevelFilterId})`}
          >
            {item.word}
          </text>

          {/* Top-Left Specular Edge Catch */}
          <text
            {...sharedTextProps}
            transform="translate(-0.75, -0.9)"
            fill="none"
            stroke={`url(#${rimGradId})`}
            strokeWidth={isCursive ? "1.6" : "1.25"}
            strokeLinejoin="round"
            strokeLinecap="round"
          >
            {item.word}
          </text>
        </g>

        {/* Layer 4: Progressive Handwriting Pen-Trace Outline */}
        <text
          data-script-stroke="true"
          {...sharedTextProps}
          fill="none"
          stroke="rgba(255, 255, 255, 0.94)"
          strokeWidth={isCursive ? "2.1" : "1.6"}
          strokeLinejoin="round"
          strokeLinecap="round"
        >
          {item.word}
        </text>
      </svg>
    </div>
  );
}
