import { Briefcase, Command, Search, Sparkles, Terminal } from "lucide-react";

const ICON_IMAGE_MAP = {
  profile: "/images/profile.png",
  finder: "/images/finder.png",
  terminal: "/images/terminal.png",
  safari: "/images/safari.png",
  resume: "/images/pdf.png",
  contact: "/images/contact.png",
  photos: "/images/photos.png",
  settings: "/images/settings-dock.png",
  jikeleza: "/images/apps/jikeleza/app-icon.png",
  swairaj: "/images/apps/swairaj/app-icon.png",
  "ek-pehal": "/images/apps/swairaj/app-icon.png",
  faceonn: "/images/apps/faceonn/app-icon.png",
};

export default function PortfolioMomentIcon({ icon = "sparkles", size = "md" }) {
  const boxClass = size === "sm" ? "w-7 h-7 rounded-[8px]" : "w-8 h-8 rounded-[10px]";
  const glyphClass = size === "sm" ? "w-3.5 h-3.5" : "w-4 h-4";

  if (typeof icon === "string" && (icon.startsWith("/") || icon.startsWith("http"))) {
    return (
      <img
        src={icon}
        alt=""
        className={`${boxClass} object-cover shrink-0 shadow-xs ring-1 ring-black/10 dark:ring-white/15`}
      />
    );
  }

  if (icon && ICON_IMAGE_MAP[icon]) {
    return (
      <img
        src={ICON_IMAGE_MAP[icon]}
        alt=""
        className={`${boxClass} ${
          icon === "profile" ? "object-cover" : "object-contain p-0.5 bg-white/40 dark:bg-white/10"
        } shrink-0 shadow-xs ring-1 ring-black/10 dark:ring-white/15`}
      />
    );
  }

  if (icon === "spotlight") {
    return (
      <div
        className={`${boxClass} bg-gradient-to-br from-[#007aff] to-[#5856d6] text-white flex items-center justify-center shrink-0 shadow-xs`}
      >
        <Search className={glyphClass} />
      </div>
    );
  }

  if (icon === "recruiter") {
    return (
      <div
        className={`${boxClass} bg-gradient-to-br from-[#2563eb] to-[#4f46e5] text-white flex items-center justify-center shrink-0 shadow-xs`}
      >
        <Briefcase className={glyphClass} />
      </div>
    );
  }

  if (icon === "shortcut") {
    return (
      <div
        className={`${boxClass} bg-gradient-to-br from-[#334155] to-[#0f172a] text-white flex items-center justify-center shrink-0 shadow-xs`}
      >
        <Command className={glyphClass} />
      </div>
    );
  }

  if (icon === "cli") {
    return (
      <div
        className={`${boxClass} bg-gradient-to-br from-[#18181b] to-[#27272a] text-emerald-400 flex items-center justify-center shrink-0 shadow-xs`}
      >
        <Terminal className={glyphClass} />
      </div>
    );
  }

  return (
    <div
      className={`${boxClass} bg-gradient-to-br from-[#0a84ff] via-[#5e5ce6] to-[#bf5af2] text-white flex items-center justify-center shrink-0 shadow-xs`}
    >
      <Sparkles className={glyphClass} />
    </div>
  );
}
