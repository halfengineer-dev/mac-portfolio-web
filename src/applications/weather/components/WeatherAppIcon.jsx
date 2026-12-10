import { useId } from "react";

/**
 * Native-looking macOS Tahoe Weather application icon for Dock & Window title.
 */
export default function WeatherAppIcon({ size = "md", className = "" }) {
  const uid = useId().replace(/:/g, "");
  const sizeClass =
    size === "xs" || size === "full"
      ? "w-full h-full rounded-[22%]"
      : size === "sm"
      ? "w-5 h-5 rounded-[5px]"
      : size === "lg"
      ? "w-12 h-12 rounded-[12px]"
      : "w-9 h-9 sm:w-11 sm:h-11 rounded-[10px] sm:rounded-[11px]";

  return (
    <div
      aria-hidden="true"
      className={`${sizeClass} relative overflow-hidden shadow-[0_6px_12px_rgba(0,0,0,0.3)] border border-white/25 select-none shrink-0 ${className}`}
      style={{
        background: "linear-gradient(180deg, #1b6ff3 0%, #3aa3ff 58%, #74c7ff 100%)",
      }}
    >
      <svg viewBox="0 0 64 64" className="w-full h-full">
        <defs>
          <radialGradient id={`sun-${uid}`} cx="50%" cy="45%" r="50%">
            <stop offset="0%" stopColor="#fff7b8" />
            <stop offset="55%" stopColor="#ffd426" />
            <stop offset="100%" stopColor="#ff9f0a" />
          </radialGradient>
          <linearGradient id={`cloud-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.98" />
            <stop offset="100%" stopColor="#dceeff" stopOpacity="0.92" />
          </linearGradient>
        </defs>
        {/* Warm Glowing Sun */}
        <circle cx="42" cy="23" r="12" fill={`url(#sun-${uid})`} />
        {/* Translucent Cloud */}
        <path
          d="M19 46h25.5a9.5 9.5 0 0 0 1.4-18.9A13.5 13.5 0 0 0 19.7 25a10.5 10.5 0 0 0-.7 21Z"
          fill={`url(#cloud-${uid})`}
        />
      </svg>
    </div>
  );
}
