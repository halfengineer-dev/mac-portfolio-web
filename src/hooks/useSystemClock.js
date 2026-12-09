import { useEffect, useState } from "react";

export function useSystemClock(tickMs = 1000) {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    let intervalId = null;
    // Align first tick to the next second boundary for crisp clock updates
    const msToNextSecond = 1000 - (Date.now() % 1000);
    const timeoutId = window.setTimeout(() => {
      setNow(new Date());
      intervalId = window.setInterval(() => {
        setNow(new Date());
      }, tickMs);
    }, msToNextSecond);

    return () => {
      window.clearTimeout(timeoutId);
      if (intervalId !== null) window.clearInterval(intervalId);
    };
  }, [tickMs]);

  return now;
}

export function formatMenuBarDateTime(
  date,
  {
    use24Hour = false,
    showSeconds = false,
    showWeekday = true,
    showDate = true,
    showClock = true,
    dateFormat = "short",
  } = {}
) {
  const dateParts = [];
  if (showWeekday) {
    dateParts.push(
      new Intl.DateTimeFormat("en-US", {
        weekday: dateFormat === "medium" ? "long" : "short",
      }).format(date)
    );
  }
  if (showDate) {
    if (dateFormat === "numeric") {
      dateParts.push(
        new Intl.DateTimeFormat("en-US", {
          month: "numeric",
          day: "numeric",
        }).format(date)
      );
    } else {
      dateParts.push(
        new Intl.DateTimeFormat("en-US", {
          month: dateFormat === "medium" ? "long" : "short",
          day: "numeric",
        }).format(date)
      );
    }
  }

  const timeFormatted = showClock
    ? new Intl.DateTimeFormat("en-US", {
        hour: "numeric",
        minute: "2-digit",
        ...(showSeconds ? { second: "2-digit" } : {}),
        hour12: !use24Hour,
      }).format(date)
    : "";

  return {
    dateLabel: dateParts.join(" "),
    timeLabel: timeFormatted,
    fullLabel: [dateParts.join(" "), timeFormatted].filter(Boolean).join("  "),
  };
}

export function formatCityTime(date, timezone, use24Hour = false) {
  const time = new Intl.DateTimeFormat("en-US", {
    timeZone: timezone,
    hour: "numeric",
    minute: "2-digit",
    hour12: !use24Hour,
  }).format(date);

  const day = new Intl.DateTimeFormat("en-US", {
    timeZone: timezone,
    weekday: "short",
  }).format(date);

  // Calculate offset difference relative to local system time
  const localParts = new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "numeric",
    hour12: false,
  }).formatToParts(date);

  const targetParts = new Intl.DateTimeFormat("en-US", {
    timeZone: timezone,
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "numeric",
    hour12: false,
  }).formatToParts(date);

  const toMinutes = (parts) => {
    const get = (type) => Number(parts.find((p) => p.type === type)?.value || 0);
    return Date.UTC(get("year"), get("month") - 1, get("day"), get("hour") % 24, get("minute")) / 60000;
  };

  const diffHours = Math.round((toMinutes(targetParts) - toMinutes(localParts)) / 60);
  const offsetLabel =
    diffHours === 0 ? "Local" : `${diffHours > 0 ? "+" : ""}${diffHours}HRS`;

  return { time, day, offsetLabel };
}
