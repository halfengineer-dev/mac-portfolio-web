import { Building2, Calendar, ExternalLink, MapPin } from "lucide-react";
import type { ExperienceItem, RecruiterSectionConfig } from "../../types/cms";
import { classifyContributionLabel } from "./recruiterHelpers";

export default function RecruiterExperience({
  section,
  experiences,
}: {
  section: RecruiterSectionConfig;
  experiences: ExperienceItem[];
}) {
  if (experiences.length === 0) return null;

  return (
    <section
      id="experience"
      data-recruiter-section="experience"
      className="py-8 sm:py-10 scroll-mt-16"
    >
      <div className="mb-6">
        <h2 className="text-[22px] sm:text-[26px] font-bold tracking-tight">
          {section.heading || "Professional Experience"}
        </h2>
        {section.description && (
          <p className="text-[14px] text-[var(--rec-text-subtle)] mt-1">
            {section.description}
          </p>
        )}
      </div>

      {/* Desktop Vertical Timeline + Mobile Compact Cards */}
      <div className="relative space-y-5 md:pl-8">
        {/* Vertical timeline rail on md+ */}
        <div
          aria-hidden="true"
          className="hidden md:block absolute left-3 top-3 bottom-3 w-[2px] bg-gradient-to-b from-[var(--rec-accent)]/60 via-[var(--rec-border-strong)] to-transparent"
        />

        {experiences.map((exp) => {
          const title = exp.jobTitle || exp.role || "Software Engineer";
          const period =
            exp.period ||
            `${exp.startDate || ""}${exp.isCurrent ? " – Present" : exp.endDate ? ` – ${exp.endDate}` : ""}`;
          const bullets =
            exp.responsibilities && exp.responsibilities.length > 0
              ? exp.responsibilities
              : exp.highlights || [];
          const techs =
            exp.technologies && exp.technologies.length > 0
              ? exp.technologies
              : exp.tags || [];

          return (
            <article
              key={exp.id}
              className="relative recruiter-card rounded-2xl p-5 sm:p-6"
            >
              {/* Timeline Dot on md+ */}
              <div
                aria-hidden="true"
                className={`hidden md:flex absolute -left-[29px] top-7 w-4 h-4 rounded-full items-center justify-center ring-4 ring-[var(--rec-bg)] ${
                  exp.isCurrent
                    ? "bg-[var(--rec-accent)]"
                    : "bg-[var(--rec-border-strong)]"
                }`}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-white" />
              </div>

              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-4 border-b border-[var(--rec-border)]">
                <div className="flex items-start gap-3.5 min-w-0">
                  {exp.logoUrl ? (
                    <img
                      src={exp.logoUrl}
                      alt={exp.company}
                      className="w-11 h-11 rounded-xl object-cover border border-[var(--rec-border)] bg-white shrink-0"
                    />
                  ) : (
                    <div className="w-11 h-11 rounded-xl bg-[var(--rec-accent-soft)] text-[var(--rec-accent)] flex items-center justify-center shrink-0 font-bold text-[15px]">
                      <Building2 className="w-5 h-5" />
                    </div>
                  )}

                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-[17px] font-bold tracking-tight text-[var(--rec-text)]">
                        {title}
                      </h3>
                      {exp.isCurrent && (
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25">
                          Current
                        </span>
                      )}
                      {exp.employmentType && (
                        <span className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-black/[0.04] dark:bg-white/[0.06] text-[var(--rec-text-muted)]">
                          {exp.employmentType}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1 text-[13.5px] text-[var(--rec-text-muted)]">
                      {exp.companyWebsite ? (
                        <a
                          href={exp.companyWebsite}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-semibold text-[var(--rec-text)] hover:text-[var(--rec-accent)] inline-flex items-center gap-1"
                        >
                          <span>{exp.company}</span>
                          <ExternalLink className="w-3 h-3 opacity-65" />
                        </a>
                      ) : (
                        <span className="font-semibold text-[var(--rec-text)]">
                          {exp.company}
                        </span>
                      )}

                      {exp.location && (
                        <span className="inline-flex items-center gap-1 text-[13px] text-[var(--rec-text-subtle)]">
                          <MapPin className="w-3.5 h-3.5" />
                          <span>{exp.location}</span>
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {period && (
                  <div className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[var(--rec-text-subtle)] shrink-0 sm:pt-0.5">
                    <Calendar className="w-3.5 h-3.5" />
                    <span>{period}</span>
                  </div>
                )}
              </div>

              <div className="pt-4 space-y-3.5">
                {exp.description && bullets.length === 0 && (
                  <p className="text-[14.5px] leading-relaxed text-[var(--rec-text-muted)]">
                    {exp.description}
                  </p>
                )}

                {bullets.length > 0 && (
                  <ul className="space-y-2.5">
                    {bullets.map((item, idx) => {
                      const focusBadge = classifyContributionLabel(item);
                      return (
                        <li
                          key={idx}
                          className="flex items-start gap-2.5 text-[14px] leading-[1.65] text-[var(--rec-text-muted)]"
                        >
                          <span
                            aria-hidden="true"
                            className="mt-2 w-1.5 h-1.5 rounded-full bg-[var(--rec-accent)] shrink-0"
                          />
                          <div className="min-w-0 flex-1">
                            {focusBadge && (
                              <span className="inline-block mr-2 px-1.5 py-0.5 rounded text-[10.5px] font-semibold uppercase tracking-wide bg-[var(--rec-accent-soft)] text-[var(--rec-accent)] align-middle">
                                {focusBadge}
                              </span>
                            )}
                            <span>{item}</span>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}

                {techs.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {techs.map((tech) => (
                      <span
                        key={tech}
                        className="px-2.5 py-0.5 rounded-lg text-[12px] font-medium bg-black/[0.035] dark:bg-white/[0.06] border border-[var(--rec-border)] text-[var(--rec-text-muted)]"
                      >
                        {tech}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
