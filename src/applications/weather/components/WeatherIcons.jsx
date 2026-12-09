import { useId } from "react";
import { mapWmoCode } from "../services/weatherMapper.js";

/**
 * Layered SVG weather icons with day/night variants and native macOS Weather aesthetics.
 */
export function WeatherConditionIcon({
  code = 0,
  iconKey,
  isDay = true,
  className = "w-6 h-6",
}) {
  const uid = useId().replace(/:/g, "");
  const resolved = iconKey || mapWmoCode(code).icon;

  if (resolved === "sunrise" || resolved === "sunset") {
    const isRise = resolved === "sunrise";
    return (
      <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
        <defs>
          <linearGradient id={`sr-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ffe066" />
            <stop offset="100%" stopColor="#ff9f0a" />
          </linearGradient>
        </defs>
        <path
          d="M16 5v4M13.5 7.5 16 5l2.5 2.5"
          stroke="#ffd60a"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
          transform={isRise ? undefined : "rotate(180 16 7)"}
        />
        <path d="M9 21a7 7 0 0 1 14 0" fill={`url(#sr-${uid})`} />
        <line x1="4" y1="22" x2="28" y2="22" stroke="rgba(255,255,255,0.75)" strokeWidth="1.8" strokeLinecap="round" />
        <line x1="8" y1="25.5" x2="24" y2="25.5" stroke="rgba(255,255,255,0.4)" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    );
  }

  if (resolved === "clear" || resolved === "mostly-clear") {
    if (!isDay) {
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <defs>
            <linearGradient id={`mn-${uid}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#f8fafc" />
              <stop offset="100%" stopColor="#cbd5e1" />
            </linearGradient>
          </defs>
          <path
            d="M21.8 19.6A8.5 8.5 0 0 1 12.4 7.2a8.5 8.5 0 1 0 11.4 11.4c-.6.4-1.3.7-2 1Z"
            fill={`url(#mn-${uid})`}
          />
          <circle cx="22.5" cy="9.5" r="1.1" fill="#e2e8f0" />
          {resolved === "mostly-clear" && (
            <path
              d="M15 24.5h9a3.5 3.5 0 0 0 .4-6.95 4.8 4.8 0 0 0-9.1-.7A3.8 3.8 0 0 0 15 24.5Z"
              fill="rgba(255,255,255,0.72)"
            />
          )}
        </svg>
      );
    }

    return (
      <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
        <defs>
          <radialGradient id={`sun-${uid}`} cx="45%" cy="40%" r="55%">
            <stop offset="0%" stopColor="#fff3a8" />
            <stop offset="65%" stopColor="#ffd426" />
            <stop offset="100%" stopColor="#ff9f0a" />
          </radialGradient>
        </defs>
        <circle cx="16" cy="16" r="7.2" fill={`url(#sun-${uid})`} />
        <g stroke="#ffd426" strokeWidth="1.9" strokeLinecap="round">
          <line x1="16" y1="3.5" x2="16" y2="6.2" />
          <line x1="16" y1="25.8" x2="16" y2="28.5" />
          <line x1="3.5" y1="16" x2="6.2" y2="16" />
          <line x1="25.8" y1="16" x2="28.5" y2="16" />
          <line x1="7.2" y1="7.2" x2="9.1" y2="9.1" />
          <line x1="22.9" y1="22.9" x2="24.8" y2="24.8" />
          <line x1="24.8" y1="7.2" x2="22.9" y2="9.1" />
          <line x1="9.1" y1="22.9" x2="7.2" y2="24.8" />
        </g>
        {resolved === "mostly-clear" && (
          <path
            d="M14 25h10a3.4 3.4 0 0 0 .4-6.75 4.7 4.7 0 0 0-8.9-.6A3.7 3.7 0 0 0 14 25Z"
            fill="rgba(255,255,255,0.88)"
          />
        )}
      </svg>
    );
  }

  if (resolved === "partly-cloudy") {
    return (
      <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
        <defs>
          <radialGradient id={`pcsun-${uid}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#fff3a8" />
            <stop offset="100%" stopColor="#ff9f0a" />
          </radialGradient>
          <linearGradient id={`pccloud-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="100%" stopColor="#cbd5e1" />
          </linearGradient>
        </defs>
        {isDay ? (
          <circle cx="20.5" cy="11.5" r="6" fill={`url(#pcsun-${uid})`} />
        ) : (
          <path
            d="M22.8 14.8a5.5 5.5 0 0 1-6.1-7.9 5.5 5.5 0 1 0 7.4 7.4c-.4.2-.8.4-1.3.5Z"
            fill="#e2e8f0"
          />
        )}
        <path
          d="M9.5 24.5h13.8a4.6 4.6 0 0 0 .7-9.15 6.4 6.4 0 0 0-12.3-1.1A5.2 5.2 0 0 0 9.5 24.5Z"
          fill={`url(#pccloud-${uid})`}
        />
      </svg>
    );
  }

  if (resolved === "overcast" || resolved === "cloudy") {
    return (
      <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
        <defs>
          <linearGradient id={`ov-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#f1f5f9" />
            <stop offset="100%" stopColor="#94a3b8" />
          </linearGradient>
        </defs>
        <path
          d="M11 19h12.5a4 4 0 0 0 .5-7.95 5.5 5.5 0 0 0-10.5-.9A4.4 4.4 0 0 0 11 19Z"
          fill="rgba(226,232,240,0.55)"
        />
        <path
          d="M8 24.5h14.5a4.8 4.8 0 0 0 .6-9.55 6.6 6.6 0 0 0-12.7-1.15A5.4 5.4 0 0 0 8 24.5Z"
          fill={`url(#ov-${uid})`}
        />
      </svg>
    );
  }

  if (resolved === "fog") {
    return (
      <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
        <path
          d="M8.5 17.5h14a4.2 4.2 0 0 0 .5-8.35 5.8 5.8 0 0 0-11.2-1A4.8 4.8 0 0 0 8.5 17.5Z"
          fill="#cbd5e1"
        />
        <g stroke="rgba(226,232,240,0.8)" strokeWidth="2" strokeLinecap="round">
          <line x1="6" y1="21.5" x2="26" y2="21.5" />
          <line x1="8" y1="25.5" x2="24" y2="25.5" />
        </g>
      </svg>
    );
  }

  if (resolved === "thunderstorm" || resolved === "hail") {
    return (
      <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
        <path
          d="M8 19.5h15a4.5 4.5 0 0 0 .6-8.95 6.3 6.3 0 0 0-12.1-1.1A5.1 5.1 0 0 0 8 19.5Z"
          fill="#cbd5e1"
        />
        <polygon points="16.5,18 12.5,24 16,24 14.5,29.5 20.5,22.2 16.8,22.2" fill="#ffd60a" />
        {resolved === "hail" && (
          <>
            <circle cx="10.5" cy="24.5" r="1.3" fill="#bae6fd" />
            <circle cx="22" cy="25.5" r="1.3" fill="#bae6fd" />
          </>
        )}
      </svg>
    );
  }

  if (resolved === "snow" || resolved === "heavy-snow" || resolved === "snow-showers" || resolved === "sleet") {
    return (
      <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
        <path
          d="M8 19h15a4.5 4.5 0 0 0 .6-8.95 6.3 6.3 0 0 0-12.1-1.1A5.1 5.1 0 0 0 8 19Z"
          fill="#e2e8f0"
        />
        <g fill="#e0f2fe">
          <circle cx="11" cy="23" r="1.4" />
          <circle cx="16" cy="25.5" r="1.4" />
          <circle cx="21" cy="23" r="1.4" />
          {resolved === "heavy-snow" && (
            <>
              <circle cx="13.5" cy="27.5" r="1.2" />
              <circle cx="19" cy="27.5" r="1.2" />
            </>
          )}
        </g>
        {resolved === "sleet" && (
          <line x1="15.5" y1="21" x2="14.2" y2="25" stroke="#38bdf8" strokeWidth="1.8" strokeLinecap="round" />
        )}
      </svg>
    );
  }

  // Drizzle / Rain / Heavy Rain
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <path
        d="M8 19h15a4.5 4.5 0 0 0 .6-8.95 6.3 6.3 0 0 0-12.1-1.1A5.1 5.1 0 0 0 8 19Z"
        fill="#cbd5e1"
      />
      <g stroke="#38bdf8" strokeWidth="2" strokeLinecap="round">
        <line x1="11.5" y1="21.5" x2="10" y2="25.5" />
        <line x1="16.5" y1="22" x2="15" y2="26.5" />
        <line x1="21.5" y1="21.5" x2="20" y2="25.5" />
        {resolved === "heavy-rain" && <line x1="14" y1="25" x2="12.5" y2="28.5" />}
      </g>
    </svg>
  );
}

/**
 * Renders an astronomically accurate lunar disc for the given phaseFraction (0..1).
 */
export function MoonPhaseIllustration({ phaseFraction = 0.5, className = "w-20 h-20" }) {
  const uid = useId().replace(/:/g, "");
  // phaseFraction: 0 = New, 0.25 = First Quarter, 0.5 = Full, 0.75 = Last Quarter
  const angle = phaseFraction * 2 * Math.PI;
  const rx = Math.abs(Math.cos(angle)) * 42;
  const isWaxing = phaseFraction < 0.5;
  const isGibbous = phaseFraction > 0.25 && phaseFraction < 0.75;

  // Build lit path on circle centered at (50, 50) with radius 42
  let litPath;
  if (phaseFraction <= 0.02 || phaseFraction >= 0.98) {
    litPath = ""; // New moon
  } else if (Math.abs(phaseFraction - 0.5) <= 0.02) {
    litPath = "M 50 8 A 42 42 0 1 1 50 92 A 42 42 0 1 1 50 8 Z"; // Full moon
  } else if (isWaxing) {
    // Right half lit outer arc, inner arc sweeps depending on crescent vs gibbous
    const innerSweep = isGibbous ? 1 : 0;
    litPath = `M 50 8 A 42 42 0 0 1 50 92 A ${rx.toFixed(2)} 42 0 0 ${innerSweep} 50 8 Z`;
  } else {
    // Left half lit outer arc
    const innerSweep = isGibbous ? 0 : 1;
    litPath = `M 50 8 A 42 42 0 0 0 50 92 A ${rx.toFixed(2)} 42 0 0 ${innerSweep} 50 8 Z`;
  }

  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
      <defs>
        <radialGradient id={`moon-lit-${uid}`} cx="40%" cy="35%" r="65%">
          <stop offset="0%" stopColor="#f8fafc" />
          <stop offset="70%" stopColor="#cbd5e1" />
          <stop offset="100%" stopColor="#94a3b8" />
        </radialGradient>
      </defs>
      {/* Dark lunar body with subtle craters */}
      <circle cx="50" cy="50" r="42" fill="rgba(148,163,184,0.16)" stroke="rgba(255,255,255,0.14)" strokeWidth="1" />
      <circle cx="38" cy="36" r="6" fill="rgba(15,23,42,0.18)" />
      <circle cx="62" cy="58" r="8" fill="rgba(15,23,42,0.15)" />
      <circle cx="44" cy="66" r="4.5" fill="rgba(15,23,42,0.16)" />
      {litPath && <path d={litPath} fill={`url(#moon-lit-${uid})`} opacity="0.92" />}
    </svg>
  );
}
