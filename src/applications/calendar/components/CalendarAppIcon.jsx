import { useSystemClock } from "../../../hooks/useSystemClock";

/**
 * Dynamic macOS Calendar icon displaying the visitor's real local weekday & day number.
 */
export default function CalendarAppIcon({ size = "md", className = "" }) {
  const now = useSystemClock(60000);
  const weekday = new Intl.DateTimeFormat("en-US", { weekday: "short" })
    .format(now)
    .toUpperCase();
  const dayNum = now.getDate();

  const sizeClasses =
    size === "xs"
      ? "w-full h-full rounded-[22%]"
      : size === "full"
      ? "w-full h-full rounded-[22%]"
      : size === "sm"
      ? "w-5 h-5 rounded-[5px]"
      : size === "lg"
      ? "w-11 h-11 rounded-[11px]"
      : "w-9 h-9 sm:w-11 sm:h-11 rounded-[10px] sm:rounded-[11px]";

  const headerClasses =
    size === "xs"
      ? "h-[30%] text-[4px]"
      : size === "full"
      ? "h-[28%] text-[8.5px]"
      : size === "sm"
      ? "h-[6px] text-[4px]"
      : "h-[28%] text-[7px] sm:text-[8px]";

  const dayClasses =
    size === "xs"
      ? "text-[9px]"
      : size === "full"
      ? "text-[26px]"
      : size === "sm"
      ? "text-[9px]"
      : "text-[16px] sm:text-[19px]";

  return (
    <div
      aria-hidden="true"
      className={`${sizeClasses} bg-white text-[#1c1c1e] shadow-[0_6px_12px_rgba(0,0,0,0.28)] border border-black/10 overflow-hidden flex flex-col select-none shrink-0 ${className}`}
    >
      <div
        className={`${headerClasses} w-full bg-gradient-to-b from-[#ff453a] to-[#e02d22] text-white font-bold tracking-wider flex items-center justify-center leading-none`}
      >
        {weekday}
      </div>
      <div className={`${dayClasses} flex-1 flex items-center justify-center font-bold tracking-tight leading-none tabular-nums`}>
        {dayNum}
      </div>
    </div>
  );
}
