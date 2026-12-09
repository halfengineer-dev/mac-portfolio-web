import { ArrowUpRight, Code2, GitBranch, Sparkles } from "lucide-react";
import { OWNER_PROFILE } from "../../../constants/systemData";
import { useDesktopStore } from "../../../store/desktopStore";

export default function ActivityWidget() {
  const openWindow = useDesktopStore((s) => s.openWindow);
  const closeNotificationCenter = useDesktopStore((s) => s.closeNotificationCenter);

  return (
    <section aria-label="Developer Activity widget" className="os-widget-card rounded-[18px] p-4">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-1.5 text-[12px] font-semibold">
          <Code2 className="w-3.5 h-3.5 text-[#007aff]" />
          <span>Developer Activity</span>
        </div>
        <span className="inline-flex items-center gap-1 text-[10.5px] font-medium px-2 py-0.5 rounded-full bg-[#34c759]/18 text-[#1d8f3a] dark:text-[#4cd964]">
          <span className="w-1.5 h-1.5 rounded-full bg-[#34c759]" />
          Available
        </span>
      </div>

      <p className="text-[11.5px] opacity-75 mb-2.5">{OWNER_PROFILE.availability}</p>

      {/* Featured Project: Jikeleza */}
      <button
        type="button"
        onClick={() => {
          closeNotificationCenter();
          openWindow("finder", null, {
            finderLocation: "work",
            finderFolderId: 5,
            recentLabel: "Jikeleza Project",
          });
        }}
        className="w-full text-left rounded-[11px] p-2.5 bg-black/5 dark:bg-white/7 hover:bg-black/9 dark:hover:bg-white/12 transition-colors mb-2.5"
      >
        <div className="flex items-center justify-between">
          <span className="text-[10.5px] font-semibold uppercase tracking-wide text-[#007aff] flex items-center gap-1">
            <Sparkles className="w-3 h-3" /> Featured Project
          </span>
          <ArrowUpRight className="w-3.5 h-3.5 opacity-60" />
        </div>
        <div className="text-[13px] font-semibold mt-0.5">
          {OWNER_PROFILE.featuredProject.name}
        </div>
        <p className="text-[11px] opacity-70 line-clamp-2 mt-0.5">
          {OWNER_PROFILE.featuredProject.tagline}
        </p>
      </button>

      {/* Primary Technologies */}
      <div className="flex flex-wrap gap-1 mb-2.5">
        {["React Native", "TypeScript", "Next.js", "Node.js", "Solidity"].map((tech) => (
          <span
            key={tech}
            className="text-[10.5px] font-medium px-2 py-0.5 rounded-md bg-black/7 dark:bg-white/10"
          >
            {tech}
          </span>
        ))}
      </div>

      {/* Latest Update & GitHub */}
      <div className="pt-2 border-t border-[var(--os-separator)] flex items-center justify-between gap-2 text-[11px]">
        <span className="opacity-65 truncate flex items-center gap-1">
          <GitBranch className="w-3 h-3 shrink-0" />
          <span className="truncate">{OWNER_PROFILE.latestUpdate}</span>
        </span>
        <a
          href={OWNER_PROFILE.github}
          target="_blank"
          rel="noopener noreferrer"
          className="text-[#007aff] font-medium shrink-0 hover:underline flex items-center gap-0.5"
        >
          GitHub <ArrowUpRight className="w-3 h-3" />
        </a>
      </div>
    </section>
  );
}
