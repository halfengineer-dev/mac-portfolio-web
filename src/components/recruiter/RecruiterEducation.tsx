import { Award, Calendar, GraduationCap, MapPin } from "lucide-react";
import type { EducationItem, RecruiterSectionConfig } from "../../types/cms";

export default function RecruiterEducation({
  section,
  educations,
  certifications = [],
}: {
  section: RecruiterSectionConfig;
  educations: EducationItem[];
  certifications?: string[];
}) {
  if (educations.length === 0) return null;

  return (
    <section
      id="education"
      data-recruiter-section="education"
      className="py-8 sm:py-10 scroll-mt-16"
    >
      <div className="mb-6">
        <h2 className="text-[22px] sm:text-[26px] font-bold tracking-tight">
          {section.heading || "Education"}
        </h2>
        {section.description && (
          <p className="text-[14px] text-[var(--rec-text-subtle)] mt-1">
            {section.description}
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
        {educations.map((edu) => {
          const period =
            edu.period ||
            [edu.startYear, edu.endYear].filter(Boolean).join(" – ");
          return (
            <article
              key={edu.id}
              className="recruiter-card rounded-2xl p-5 sm:p-6 flex flex-col justify-between gap-3"
            >
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    {edu.logoUrl ? (
                      <img
                        src={edu.logoUrl}
                        alt={edu.institution}
                        className="w-10 h-10 rounded-xl object-cover border border-[var(--rec-border)] shrink-0 bg-white"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-xl bg-[var(--rec-accent-soft)] text-[var(--rec-accent)] flex items-center justify-center shrink-0">
                        <GraduationCap className="w-5 h-5" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <h3 className="text-[16px] font-bold leading-snug text-[var(--rec-text)]">
                        {edu.degree}
                      </h3>
                      <p className="text-[14px] font-medium text-[var(--rec-text-muted)] mt-0.5">
                        {edu.institution}
                      </p>
                    </div>
                  </div>
                </div>

                {edu.fieldOfStudy && edu.fieldOfStudy !== edu.grade && (
                  <p className="text-[13.5px] text-[var(--rec-text-muted)]">
                    {edu.fieldOfStudy}
                  </p>
                )}
              </div>

              <div className="pt-3 border-t border-[var(--rec-border)] flex flex-wrap items-center justify-between gap-2 text-[12.5px] text-[var(--rec-text-subtle)]">
                <div className="flex flex-wrap items-center gap-3">
                  {period && (
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" />
                      <span>{period}</span>
                    </span>
                  )}
                  {(edu.location || edu.description) && (
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5" />
                      <span>{edu.location || edu.description}</span>
                    </span>
                  )}
                </div>

                {edu.grade && (
                  <span className="px-2.5 py-0.5 rounded-full text-[11.5px] font-semibold bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20">
                    {edu.grade}
                  </span>
                )}
              </div>
            </article>
          );
        })}
      </div>

      {certifications.length > 0 && (
        <div className="mt-5 recruiter-card rounded-2xl p-5 flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center gap-2 text-[13px] font-semibold text-[var(--rec-text)]">
            <Award className="w-4 h-4 text-[var(--rec-accent)]" />
            <span>Certifications:</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {certifications.map((cert) => (
              <span
                key={cert}
                className="px-3 py-1 rounded-lg text-[12.5px] font-medium bg-black/[0.035] dark:bg-white/[0.06] border border-[var(--rec-border)] text-[var(--rec-text-muted)]"
              >
                {cert}
              </span>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
