import {
  Blocks,
  Code2,
  Database,
  Globe,
  Server,
  Smartphone,
  Star,
  Terminal,
} from "lucide-react";
import type { RecruiterSectionConfig, SkillItem } from "../../types/cms";
import { getTechBadgeTint } from "./recruiterHelpers";

function getCategoryIcon(category: string) {
  const c = category.toLowerCase();
  if (c.includes("front") || c.includes("ui")) return Globe;
  if (c.includes("mobile") || c.includes("app")) return Smartphone;
  if (c.includes("back") || c.includes("api") || c.includes("real")) return Server;
  if (c.includes("data")) return Database;
  if (c.includes("web3") || c.includes("block")) return Blocks;
  if (c.includes("lang")) return Code2;
  return Terminal;
}

export default function RecruiterSkills({
  section,
  groups,
  featuredSkillIds,
}: {
  section: RecruiterSectionConfig;
  groups: Array<{ category: string; items: SkillItem[] }>;
  featuredSkillIds: string[];
}) {
  if (groups.length === 0) return null;
  const featuredSet = new Set(featuredSkillIds);

  return (
    <section
      id="skills"
      data-recruiter-section="skills"
      className="py-8 sm:py-10 scroll-mt-16"
    >
      <div className="mb-6">
        <h2 className="text-[22px] sm:text-[26px] font-bold tracking-tight">
          {section.heading || "Technical Skills"}
        </h2>
        {section.description && (
          <p className="text-[14px] text-[var(--rec-text-subtle)] mt-1">
            {section.description}
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
        {groups.map((group) => {
          const CatIcon = getCategoryIcon(group.category);
          return (
            <div
              key={group.category}
              className="recruiter-card rounded-2xl p-5 flex flex-col gap-4"
            >
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-[var(--rec-border)]">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-xl bg-[var(--rec-accent-soft)] text-[var(--rec-accent)] flex items-center justify-center shrink-0">
                    <CatIcon className="w-4 h-4" />
                  </div>
                  <h3 className="text-[14.5px] font-bold tracking-tight truncate">
                    {group.category}
                  </h3>
                </div>
                <span className="text-[11.5px] font-medium text-[var(--rec-text-subtle)] shrink-0">
                  {group.items.length}
                </span>
              </div>

              <div className="flex flex-wrap gap-2">
                {group.items.map((skill) => {
                  const isFeatured = featuredSet.has(skill.id);
                  const tintClass = getTechBadgeTint(skill.name);
                  return (
                    <div
                      key={skill.id}
                      title={skill.description || skill.name}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[13px] font-medium border transition-colors ${
                        isFeatured
                          ? "bg-[var(--rec-accent-soft)] border-[var(--rec-accent)]/35 text-[var(--rec-text)]"
                          : "bg-black/[0.025] dark:bg-white/[0.045] border-[var(--rec-border)] text-[var(--rec-text)]"
                      }`}
                    >
                      {isFeatured ? (
                        <Star className="w-3 h-3 text-[var(--rec-accent)] fill-current shrink-0" />
                      ) : (
                        <span className={`w-1.5 h-1.5 rounded-full bg-current ${tintClass}`} />
                      )}
                      <span>{skill.name}</span>
                      {skill.showProficiency && typeof skill.proficiency === "number" && (
                        <span className="ml-1 text-[11px] font-semibold text-[var(--rec-text-subtle)]">
                          · {skill.proficiency}%
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
