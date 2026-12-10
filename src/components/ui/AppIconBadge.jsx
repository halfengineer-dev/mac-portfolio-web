import { HelpCircle } from "lucide-react";
import CalendarAppIcon from "../../applications/calendar/components/CalendarAppIcon";
import MusicAppIcon from "../../applications/music/components/MusicAppIcon";
import WeatherAppIcon from "../../applications/weather/components/WeatherAppIcon";
import LaunchpadAppIcon from "./LaunchpadAppIcon";

/**
 * Shared macOS Tahoe application icon renderer used across Dock, Launchpad,
 * and Launchpad folder previews so icons stay visually consistent everywhere.
 */
export default function AppIconBadge({
  app,
  sizePx = 44,
  variant = "dock", // 'dock' | 'launchpad' | 'mini'
  dimmed = false,
  className = "",
}) {
  if (!app) return null;

  const iconSizeMode =
    variant === "mini" ? "xs" : variant === "launchpad" ? "full" : "md";

  const wrapperStyle = { width: sizePx, height: sizePx };
  const dimClass = dimmed ? "opacity-80" : "";

  if (app.customIcon === "launchpad") {
    return (
      <div
        style={wrapperStyle}
        className={`flex items-center justify-center shrink-0 ${dimClass} ${className}`}
      >
        <LaunchpadAppIcon size={variant === "mini" ? "xs" : "xl"} />
      </div>
    );
  }

  if (app.customIcon === "calendar") {
    return (
      <div
        style={wrapperStyle}
        className={`flex items-center justify-center shrink-0 ${dimClass} ${className}`}
      >
        <CalendarAppIcon size={iconSizeMode} />
      </div>
    );
  }

  if (app.customIcon === "weather") {
    return (
      <div
        style={wrapperStyle}
        className={`flex items-center justify-center shrink-0 ${dimClass} ${className}`}
      >
        <WeatherAppIcon size={iconSizeMode} />
      </div>
    );
  }

  if (app.customIcon === "music") {
    return (
      <div
        style={wrapperStyle}
        className={`flex items-center justify-center shrink-0 ${dimClass} ${className}`}
      >
        <MusicAppIcon size={iconSizeMode} />
      </div>
    );
  }

  if (app.customIcon === "portfolioHelp" && !app.iconOverride) {
    return (
      <div
        aria-hidden="true"
        style={{
          ...wrapperStyle,
          background: "linear-gradient(160deg, #3b82f6 0%, #2563eb 55%, #1d4ed8 100%)",
        }}
        className={`rounded-[22%] flex items-center justify-center shrink-0 border border-white/25 shadow-[0_6px_12px_rgba(37,99,235,0.34)] ${dimClass} ${className}`}
      >
        <HelpCircle
          className="text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.25)]"
          style={{ width: Math.round(sizePx * 0.56), height: Math.round(sizePx * 0.56) }}
        />
      </div>
    );
  }

  if (app.customIcon === "recruiter") {
    return (
      <div
        style={wrapperStyle}
        className={`relative rounded-[22%] overflow-hidden shrink-0 ring-1 ring-white/30 shadow-[0_6px_14px_rgba(10,132,255,0.32)] bg-gradient-to-br from-[#0a84ff] via-[#5856d6] to-[#af52de] ${dimClass} ${className}`}
      >
        <img
          src={app.icon || "/images/profile.png"}
          alt={app.name || ""}
          draggable={false}
          loading="lazy"
          className="w-full h-full object-cover"
        />
        <span
          aria-hidden="true"
          className="absolute inset-0 rounded-[22%] ring-1 ring-inset ring-white/25 pointer-events-none"
        />
      </div>
    );
  }

  const iconSrc = app.icon || "/images/finder.png";
  return (
    <img
      src={iconSrc}
      alt={app.name || ""}
      draggable={false}
      loading="lazy"
      style={wrapperStyle}
      className={`${
        app.roundedSquircle
          ? "object-cover rounded-[22%] ring-1 ring-black/15 dark:ring-white/20"
          : "object-contain"
      } drop-shadow-[0_6px_12px_rgba(0,0,0,0.32)] shrink-0 ${dimClass} ${className}`}
    />
  );
}
