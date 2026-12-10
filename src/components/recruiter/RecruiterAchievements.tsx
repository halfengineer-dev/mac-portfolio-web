import { ExternalLink, Trophy } from "lucide-react";
import type { RecruiterAchievementItem, RecruiterSectionConfig } from "../../types/cms";

export default function RecruiterAchievements({
  section,
  achievements,
}: {
  section: RecruiterSectionConfig;
  achievements: RecruiterAchievementItem[];
}) {
  const visible = (achievements || []).filter((a) => a.visible !== false);
  if (visible.length === 0) return null;

  return (
    <section
      id="achievements"
      data-recruiter-section="achievements"
      className="py-8 sm:py-10 scroll-mt-16"
    >
      <div className="mb-6">
        <h2 className="text-[22px] sm:text-[26px] font-bold tracking-tight">
          {section.heading || "Engineering Highlights"}
        </h2>
        {section.description && (
          <p className="text-[14px] text-[var(--rec-text-subtle)] mt-1">
            {section.description}
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {visible.map((item) => (
          <article
            key={item.id}
            className="recruiter-card rounded-2xl p-5 flex flex-col justify-between gap-3"
          >
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="w-9 h-9 rounded-xl bg-amber-500/12 text-amber-600 dark:text-amber-300 flex items-center justify-center shrink-0">
                  <Trophy className="w-4 h-4" />
                </div>
                {item.category && (
                  <span className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-black/[0.04] dark:bg-white/[0.06] text-[var(--rec-text-subtle)]">
                    {item.category}
                  </span>
                )}
              </div>

              {item.metric && (
                <div className="text-[20px] font-bold tracking-tight text-[var(--rec-accent)]">
                  {item.metric}
                </div>
              )}

              <h3 className="text-[14.5px] font-semibold leading-snug text-[var(--rec-text)]">
                {item.title}
              </h3>

              {item.description && (
                <p className="text-[12.5px] text-[var(--rec-text-muted)] leading-relaxed">
                  {item.description}
                </p>
              )}

              {item.supportingExplanation && (
                <p className="text-[12px] text-[var(--rec-text-subtle)] leading-relaxed">
                  {item.supportingExplanation}
                </p>
              )}
            </div>

            {(item.relatedProject || item.evidenceUrl) && (
              <div className="pt-3 border-t border-[var(--rec-border)] flex items-center justify-between gap-2 text-[12px]">
                {item.relatedProject ? (
                  <span className="text-[var(--rec-text-subtle)] truncate">
                    {item.relatedProject}
                  </span>
                ) : (
                  <span />
                )}

                {item.evidenceUrl && (
                  <a
                    href={item.evidenceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-[var(--rec-accent)] hover:underline shrink-0"
                  >
                    <span>Verify</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
            )}
          </article>
        ))}
      </div>
    </section>
  );
}
