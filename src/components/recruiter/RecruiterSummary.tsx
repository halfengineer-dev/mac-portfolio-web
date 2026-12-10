import { Compass, Cpu, Layers, Sparkles } from "lucide-react";
import type { AboutMeta, PersonalProfile, RecruiterModeConfig, RecruiterSectionConfig } from "../../types/cms";

export default function RecruiterSummary({
  section,
  profile,
  aboutMeta,
  config,
}: {
  section: RecruiterSectionConfig;
  profile: PersonalProfile;
  aboutMeta: AboutMeta;
  config: RecruiterModeConfig;
}) {
  const intro =
    aboutMeta?.shortIntroduction ||
    config.summary ||
    profile.shortIntroduction ||
    profile.description;
  const detailed =
    aboutMeta?.detailedBiography && aboutMeta.detailedBiography !== intro
      ? aboutMeta.detailedBiography
      : aboutMeta?.careerJourney || "";

  const specializations =
    config.specializations?.length > 0
      ? config.specializations
      : aboutMeta?.professionalInterests || [];
  const industries = config.industries || [];
  const interests = config.careerInterests || [];

  return (
    <section
      id="summary"
      data-recruiter-section="summary"
      className="py-8 sm:py-10 scroll-mt-16"
    >
      <div className="mb-6">
        <h2 className="text-[22px] sm:text-[26px] font-bold tracking-tight">
          {section.heading || "Professional Overview"}
        </h2>
        {section.description && (
          <p className="text-[14px] text-[var(--rec-text-subtle)] mt-1">
            {section.description}
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Main Engineering Overview Card */}
        <div className="lg:col-span-7 recruiter-card rounded-2xl p-6 space-y-4">
          {config.primaryFocus && (
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-lg bg-[var(--rec-accent-soft)] text-[var(--rec-accent)] text-[12.5px] font-semibold">
              <Cpu className="w-3.5 h-3.5" />
              <span>{config.primaryFocus}</span>
            </div>
          )}

          {intro && (
            <p className="text-[15px] leading-[1.7] text-[var(--rec-text)]">
              {intro}
            </p>
          )}

          {detailed && (
            <div className="space-y-3 text-[14.5px] leading-[1.7] text-[var(--rec-text-muted)]">
              {detailed
                .split(/\n{2,}/)
                .map((p) => p.trim())
                .filter((p) => p && p !== intro)
                .map((para, idx) => (
                  <p key={idx}>{para}</p>
                ))}
            </div>
          )}

          {config.yearsOfExperience && (
            <div className="pt-2 border-t border-[var(--rec-border)] flex items-center gap-2 text-[13.5px]">
              <span className="font-semibold text-[var(--rec-text)]">Experience:</span>
              <span className="text-[var(--rec-text-muted)]">{config.yearsOfExperience}</span>
            </div>
          )}
        </div>

        {/* Structured Focus & Domain Matrix */}
        <div className="lg:col-span-5 space-y-4">
          {specializations.length > 0 && (
            <div className="recruiter-card rounded-2xl p-5 space-y-3">
              <div className="flex items-center gap-2 text-[13px] font-semibold text-[var(--rec-text)]">
                <Layers className="w-4 h-4 text-[var(--rec-accent)]" />
                <span>Areas of Specialization</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {specializations.map((item) => (
                  <span
                    key={item}
                    className="px-2.5 py-1 rounded-lg text-[12.5px] font-medium bg-black/[0.035] dark:bg-white/[0.06] border border-[var(--rec-border)] text-[var(--rec-text)]"
                  >
                    {item}
                  </span>
                ))}
              </div>
            </div>
          )}

          {industries.length > 0 && (
            <div className="recruiter-card rounded-2xl p-5 space-y-3">
              <div className="flex items-center gap-2 text-[13px] font-semibold text-[var(--rec-text)]">
                <Compass className="w-4 h-4 text-[var(--rec-accent)]" />
                <span>Product Categories & Domains</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {industries.map((item) => (
                  <span
                    key={item}
                    className="px-2.5 py-1 rounded-lg text-[12.5px] font-medium bg-black/[0.035] dark:bg-white/[0.06] border border-[var(--rec-border)] text-[var(--rec-text-muted)]"
                  >
                    {item}
                  </span>
                ))}
              </div>
            </div>
          )}

          {interests.length > 0 && (
            <div className="recruiter-card rounded-2xl p-5 space-y-3">
              <div className="flex items-center gap-2 text-[13px] font-semibold text-[var(--rec-text)]">
                <Sparkles className="w-4 h-4 text-[var(--rec-accent)]" />
                <span>Career Interests</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {interests.map((item) => (
                  <span
                    key={item}
                    className="px-2.5 py-1 rounded-lg text-[12.5px] font-medium bg-[var(--rec-accent-soft)] text-[var(--rec-accent)]"
                  >
                    {item}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
