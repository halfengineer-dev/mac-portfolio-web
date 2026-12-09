import { Clock } from "lucide-react";
import { WORLD_CLOCK_CITIES } from "../../../constants/systemData";
import { formatCityTime } from "../../../hooks/useSystemClock";
import { useDesktopStore } from "../../../store/desktopStore";

export default function ClockWidget({ now }) {
  const use24Hour = useDesktopStore((s) => s.use24Hour);

  const primaryTime = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Kolkata",
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
    hour12: !use24Hour,
  }).format(now);

  const primaryDate = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Kolkata",
    weekday: "short",
    month: "short",
    day: "numeric",
  }).format(now);

  return (
    <section aria-label="World Clock widget" className="os-widget-card rounded-[18px] p-4">
      <div className="flex items-center justify-between mb-2.5">
        <div className="flex items-center gap-1.5 text-[12px] font-semibold">
          <Clock className="w-3.5 h-3.5 text-[#ff9500]" />
          <span>World Clock</span>
        </div>
        <span className="text-[10.5px] opacity-60">
          {use24Hour ? "24-Hour" : "12-Hour"} · IST
        </span>
      </div>

      {/* Primary Ludhiana Clock */}
      <div className="flex items-baseline justify-between pb-2.5 mb-2.5 border-b border-[var(--os-separator)]">
        <div>
          <div className="text-[13px] font-semibold">Ludhiana, India</div>
          <div className="text-[11px] opacity-60">Asia/Kolkata · {primaryDate}</div>
        </div>
        <div className="text-[20px] font-semibold tracking-tight tabular-nums">
          {primaryTime}
        </div>
      </div>

      {/* Secondary World Cities */}
      <div className="grid grid-cols-3 gap-2">
        {WORLD_CLOCK_CITIES.filter((c) => c.id !== "ludhiana").map((city) => {
          const { time, day, offsetLabel } = formatCityTime(now, city.timezone, use24Hour);
          return (
            <div
              key={city.id}
              className="rounded-[10px] bg-black/5 dark:bg-white/6 px-2 py-1.5"
            >
              <div className="text-[11px] font-semibold truncate">{city.city}</div>
              <div className="text-[12.5px] font-medium tabular-nums mt-0.5">{time}</div>
              <div className="text-[10px] opacity-55">
                {day} · {offsetLabel}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
