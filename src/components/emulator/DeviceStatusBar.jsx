import { useEffect, useState } from "react";
import { Wifi } from "lucide-react";

function formatLocalTime(date) {
  return date.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

export default function DeviceStatusBar({
  deviceProfile = "iphone",
  theme = "dark", // 'dark' text (on light bg) | 'light' text (on dark bg)
  appOwnsStatusBar = false,
  overlay = false,
}) {
  const [timeStr, setTimeStr] = useState(() => formatLocalTime(new Date()));

  useEffect(() => {
    const id = setInterval(() => {
      setTimeStr(formatLocalTime(new Date()));
    }, 15_000);
    return () => clearInterval(id);
  }, []);

  if (appOwnsStatusBar) return null;

  const isLightText = theme === "light";
  const fgClass = isLightText ? "text-white" : "text-slate-900";
  const pillBg = isLightText ? "bg-white" : "bg-slate-900";

  return (
    <div
      aria-label="Simulated device status bar"
      title="Simulated status bar (browser local time; signal & battery are simulated)"
      className={`${
        overlay ? "absolute top-0 inset-x-0 pointer-events-none" : "relative shrink-0"
      } z-30 select-none flex items-center justify-between text-[11.5px] font-semibold tracking-tight ${fgClass} ${
        deviceProfile === "iphone" ? "h-[44px] pt-1.5 px-6" : "h-[34px] pt-0.5 px-5"
      }`}
    >
      {/* Left: Local Time */}
      <span className="tabular-nums w-14 text-left leading-none">{timeStr}</span>

      {/* Center spacer for Dynamic Island / Punch Hole */}
      <div className="w-24 shrink-0" aria-hidden="true" />

      {/* Right: Simulated Signal, Wi-Fi & Battery */}
      <div className="flex items-center gap-1.5 justify-end w-16">
        {/* Simulated 5G Signal Bars */}
        <div className="flex items-end gap-[1.5px] h-2.5" aria-hidden="true">
          <span className={`w-[2.2px] h-[3.5px] rounded-[0.5px] ${pillBg}`} />
          <span className={`w-[2.2px] h-[5.5px] rounded-[0.5px] ${pillBg}`} />
          <span className={`w-[2.2px] h-[7.5px] rounded-[0.5px] ${pillBg}`} />
          <span className={`w-[2.2px] h-[9.5px] rounded-[0.5px] ${pillBg} opacity-45`} />
        </div>

        <Wifi className="w-3 h-3 stroke-[2.3]" aria-hidden="true" />

        {/* Simulated Battery */}
        <div className="flex items-center gap-[1.5px]" aria-hidden="true">
          <div
            className={`w-[19px] h-[10px] rounded-[3px] border p-[1.5px] flex items-center ${
              isLightText ? "border-white/55" : "border-slate-900/55"
            }`}
          >
            <div className={`h-full w-[82%] rounded-[1.5px] ${pillBg}`} />
          </div>
          <div
            className={`w-[1.5px] h-[4px] rounded-r-full ${
              isLightText ? "bg-white/50" : "bg-slate-900/50"
            }`}
          />
        </div>
      </div>
    </div>
  );
}
