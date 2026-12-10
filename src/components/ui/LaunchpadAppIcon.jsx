import { useId } from "react";

/**
 * macOS Tahoe 26 inspired Launchpad icon.
 * Features a sculpted squircle glass shell containing a 3×3 colorful Tahoe app grid
 * with depth, gradients, and crisp specular edge highlights.
 */
export default function LaunchpadAppIcon({ size = "md", className = "" }) {
  const uid = useId().replace(/:/g, "");

  const sizeClass =
    size === "xs"
      ? "w-full h-full rounded-[4px]"
      : size === "sm"
      ? "w-5 h-5 rounded-[5px]"
      : size === "lg"
      ? "w-12 h-12 rounded-[12px]"
      : size === "xl"
      ? "w-full h-full rounded-[22%]"
      : "w-full h-full rounded-[22%]";

  return (
    <div
      aria-hidden="true"
      className={`${sizeClass} relative overflow-hidden select-none shrink-0 drop-shadow-[0_6px_12px_rgba(0,0,0,0.32)] ${className}`}
    >
      <svg viewBox="0 0 120 120" className="w-full h-full block">
        <defs>
          <linearGradient id={`lp-bg-${uid}`} x1="15%" y1="0%" x2="85%" y2="100%">
            <stop offset="0%" stopColor="#f5f8ff" />
            <stop offset="48%" stopColor="#e2e8f7" />
            <stop offset="100%" stopColor="#c7d2eb" />
          </linearGradient>
          <linearGradient id={`lp-rim-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#8fa0c7" stopOpacity="0.45" />
          </linearGradient>
          {/* 9 distinct Tahoe-inspired colorful app tiles */}
          <linearGradient id={`lp-t1-${uid}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#ff6b5b" />
            <stop offset="100%" stopColor="#ff2d55" />
          </linearGradient>
          <linearGradient id={`lp-t2-${uid}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#ffb340" />
            <stop offset="100%" stopColor="#ff7a00" />
          </linearGradient>
          <linearGradient id={`lp-t3-${uid}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#ffe159" />
            <stop offset="100%" stopColor="#f5a600" />
          </linearGradient>
          <linearGradient id={`lp-t4-${uid}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#5de47a" />
            <stop offset="100%" stopColor="#28bd4f" />
          </linearGradient>
          <linearGradient id={`lp-t5-${uid}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#5cd9ff" />
            <stop offset="100%" stopColor="#0a84ff" />
          </linearGradient>
          <linearGradient id={`lp-t6-${uid}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#4f9fff" />
            <stop offset="100%" stopColor="#1e56e8" />
          </linearGradient>
          <linearGradient id={`lp-t7-${uid}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#8a7dff" />
            <stop offset="100%" stopColor="#5856d6" />
          </linearGradient>
          <linearGradient id={`lp-t8-${uid}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#d96bff" />
            <stop offset="100%" stopColor="#af52de" />
          </linearGradient>
          <linearGradient id={`lp-t9-${uid}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#52f2d0" />
            <stop offset="100%" stopColor="#00b39b" />
          </linearGradient>
          <filter id={`lp-tile-shadow-${uid}`} x="-20%" y="-20%" width="140%" height="150%">
            <feDropShadow dx="0" dy="1.8" stdDeviation="1.6" floodColor="#0f172a" floodOpacity="0.24" />
          </filter>
        </defs>

        {/* Outer squircle body */}
        <rect
          x="2"
          y="2"
          width="116"
          height="116"
          rx="27"
          fill={`url(#lp-bg-${uid})`}
          stroke={`url(#lp-rim-${uid})`}
          strokeWidth="2"
        />

        {/* Subtle inner glass sheen */}
        <rect
          x="6"
          y="6"
          width="108"
          height="54"
          rx="23"
          fill="#ffffff"
          opacity="0.34"
        />

        {/* 3x3 Colorful Application Grid */}
        <g filter={`url(#lp-tile-shadow-${uid})`}>
          {/* Row 1 */}
          <rect x="21" y="21" width="22" height="22" rx="6.5" fill={`url(#lp-t1-${uid})`} />
          <rect x="49" y="21" width="22" height="22" rx="6.5" fill={`url(#lp-t2-${uid})`} />
          <rect x="77" y="21" width="22" height="22" rx="6.5" fill={`url(#lp-t3-${uid})`} />

          {/* Row 2 */}
          <rect x="21" y="49" width="22" height="22" rx="6.5" fill={`url(#lp-t4-${uid})`} />
          <rect x="49" y="49" width="22" height="22" rx="6.5" fill={`url(#lp-t5-${uid})`} />
          <rect x="77" y="49" width="22" height="22" rx="6.5" fill={`url(#lp-t6-${uid})`} />

          {/* Row 3 */}
          <rect x="21" y="77" width="22" height="22" rx="6.5" fill={`url(#lp-t7-${uid})`} />
          <rect x="49" y="77" width="22" height="22" rx="6.5" fill={`url(#lp-t8-${uid})`} />
          <rect x="77" y="77" width="22" height="22" rx="6.5" fill={`url(#lp-t9-${uid})`} />
        </g>

        {/* Crisp top specular highlights on tiles */}
        <g fill="#ffffff" opacity="0.28">
          <rect x="22.5" y="22.5" width="19" height="4" rx="2" />
          <rect x="50.5" y="22.5" width="19" height="4" rx="2" />
          <rect x="78.5" y="22.5" width="19" height="4" rx="2" />
          <rect x="22.5" y="50.5" width="19" height="4" rx="2" />
          <rect x="50.5" y="50.5" width="19" height="4" rx="2" />
          <rect x="78.5" y="50.5" width="19" height="4" rx="2" />
          <rect x="22.5" y="78.5" width="19" height="4" rx="2" />
          <rect x="50.5" y="78.5" width="19" height="4" rx="2" />
          <rect x="78.5" y="78.5" width="19" height="4" rx="2" />
        </g>
      </svg>
    </div>
  );
}
