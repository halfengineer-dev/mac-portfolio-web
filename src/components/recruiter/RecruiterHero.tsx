import {
  ArrowRight,
  Briefcase,
  Check,
  Copy,
  Download,
  ExternalLink,
  FileDown,
  Globe,
  Mail,
  MapPin,
} from "lucide-react";
import { useState } from "react";
import type {
  PersonalProfile,
  RecruiterModeConfig,
  ResumeVersion,
  SocialLink,
} from "../../types/cms";
import { getAvailabilityMeta } from "./recruiterHelpers";

export default function RecruiterHero({
  profile,
  config,
  activeResume,
  socialLinks,
  onDownloadResume,
  onDownloadProfilePdf,
  onExploreProjects,
  onContactClick,
  onSocialClick,
}: {
  profile: PersonalProfile;
  config: RecruiterModeConfig;
  activeResume: ResumeVersion | null;
  socialLinks: SocialLink[];
  onDownloadResume: () => void;
  onDownloadProfilePdf: () => void;
  onExploreProjects: () => void;
  onContactClick: () => void;
  onSocialClick: (platform: string) => void;
}) {
  const [copiedEmail, setCopiedEmail] = useState(false);

  const availability = getAvailabilityMeta(
    config.availabilityStatus,
    config.availabilityLabel || profile.currentProfessionalStatus
  );
  const avatarSrc =
    config.profileImage || profile.profileImage || profile.profileAvatar || "/images/profile.png";
  const publicEmail = profile.showEmailPublic === false ? "" : profile.email;
  const githubLink = socialLinks.find((s) =>
    (s.platform || s.label || "").toLowerCase().includes("github")
  );
  const linkedinLink = socialLinks.find((s) =>
    (s.platform || s.label || "").toLowerCase().includes("linkedin")
  );

  const handleCopyEmail = () => {
    if (!publicEmail) return;
    navigator.clipboard?.writeText(publicEmail).catch(() => {});
    setCopiedEmail(true);
    setTimeout(() => setCopiedEmail(false), 1800);
  };

  const presentation = config.profilePresentation || "elevated-card";
  const isCompact = presentation === "compact-header";

  return (
    <section
      id="hero"
      data-recruiter-section="hero"
      className="pt-8 sm:pt-12 pb-8 sm:pb-10"
    >
      <div
        className={`recruiter-card rounded-3xl p-6 sm:p-8 lg:p-10 ${
          presentation === "elevated-card"
            ? "shadow-[var(--rec-shadow-lg)]"
            : ""
        }`}
      >
        <div
          className={`flex flex-col ${
            isCompact ? "md:flex-row md:items-center" : "lg:flex-row lg:items-center"
          } gap-7 lg:gap-10 justify-between`}
        >
          {/* Left Identity Column */}
          <div className="flex-1 min-w-0 space-y-5">
            {/* Availability & Employment Tags */}
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-[12px] font-semibold border ${availability.badgeClass}`}
              >
                <span className={`w-2 h-2 rounded-full ${availability.dotClass}`} />
                <span>{availability.label}</span>
              </span>

              {Array.isArray(config.preferredEmploymentTypes) &&
                config.preferredEmploymentTypes.length > 0 && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[12px] font-medium border border-[var(--rec-border)] text-[var(--rec-text-muted)] bg-black/[0.02] dark:bg-white/[0.04]">
                    <Briefcase className="w-3.5 h-3.5 opacity-75" />
                    <span>{config.preferredEmploymentTypes.join(" · ")}</span>
                  </span>
                )}
            </div>

            {/* Name & Headline */}
            <div className="space-y-2.5">
              <h1 className="text-[32px] sm:text-[42px] lg:text-[46px] font-bold tracking-[-0.025em] leading-[1.1] text-[var(--rec-text)]">
                {profile.fullName}
              </h1>
              <p className="text-[17px] sm:text-[20px] font-medium text-[var(--rec-accent)] leading-snug">
                {config.headline || profile.shortHeadline || profile.professionalTitle}
              </p>
              {(config.summary || profile.shortIntroduction || profile.tagline) && (
                <p className="text-[15px] sm:text-[15.5px] leading-relaxed text-[var(--rec-text-muted)] max-w-2xl">
                  {config.summary || profile.shortIntroduction || profile.tagline}
                </p>
              )}
            </div>

            {/* Metadata Row */}
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[13.5px] text-[var(--rec-text-muted)]">
              {config.showLocation !== false && profile.location && (
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-[var(--rec-text-subtle)]" />
                  <span>{profile.location}</span>
                </span>
              )}

              {publicEmail && (
                <span className="inline-flex items-center gap-1.5 min-w-0 max-w-full">
                  <Mail className="w-4 h-4 text-[var(--rec-text-subtle)] shrink-0" />
                  <a
                    href={`mailto:${encodeURIComponent(publicEmail)}`}
                    className="hover:text-[var(--rec-accent)] transition-colors break-all"
                  >
                    {publicEmail}
                  </a>
                  <button
                    type="button"
                    onClick={handleCopyEmail}
                    aria-label="Copy email address"
                    title="Copy email address"
                    className="p-1 rounded hover:bg-black/[0.05] dark:hover:bg-white/[0.08] text-[var(--rec-text-subtle)] hover:text-[var(--rec-text)] cursor-pointer"
                  >
                    {copiedEmail ? (
                      <Check className="w-3.5 h-3.5 text-emerald-500" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>
                </span>
              )}

              {profile.website && (
                <a
                  href={profile.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 hover:text-[var(--rec-accent)] transition-colors"
                >
                  <Globe className="w-4 h-4 text-[var(--rec-text-subtle)]" />
                  <span>{profile.website.replace(/^https?:\/\//, "")}</span>
                </a>
              )}
            </div>

            {/* Primary & Secondary Actions */}
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              {activeResume ? (
                <button
                  type="button"
                  onClick={onDownloadResume}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 h-10 px-5 rounded-xl bg-[var(--rec-accent)] text-white text-[13.5px] font-semibold shadow-sm hover:brightness-110 transition-all cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>Download Resume</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onContactClick}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 h-10 px-5 rounded-xl bg-[var(--rec-accent)] text-white text-[13.5px] font-semibold shadow-sm hover:brightness-110 transition-all cursor-pointer"
                >
                  <Mail className="w-4 h-4" />
                  <span>Request Resume</span>
                </button>
              )}

              <button
                type="button"
                onClick={onContactClick}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 h-10 px-4 rounded-xl border border-[var(--rec-border-strong)] bg-[var(--rec-card-solid)] text-[13.5px] font-semibold hover:bg-black/[0.04] dark:hover:bg-white/[0.06] transition-colors cursor-pointer"
              >
                <Mail className="w-4 h-4" />
                <span>Contact Me</span>
              </button>

              <button
                type="button"
                onClick={onExploreProjects}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 h-10 px-4 rounded-xl border border-[var(--rec-border)] bg-black/[0.025] dark:bg-white/[0.05] text-[13.5px] font-medium hover:border-[var(--rec-border-strong)] transition-colors cursor-pointer"
              >
                <span>Explore Projects</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <div className="w-full sm:w-auto flex flex-wrap items-center gap-2 sm:pl-1">
                {githubLink && (
                  <a
                    href={githubLink.url || githubLink.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => onSocialClick("github")}
                    className="inline-flex items-center gap-1.5 h-10 px-3.5 rounded-xl border border-[var(--rec-border)] text-[13px] font-medium text-[var(--rec-text-muted)] hover:text-[var(--rec-text)] hover:border-[var(--rec-border-strong)] transition-colors"
                  >
                    <span>View GitHub</span>
                    <ExternalLink className="w-3.5 h-3.5 opacity-70" />
                  </a>
                )}

                {linkedinLink && (
                  <a
                    href={linkedinLink.url || linkedinLink.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => onSocialClick("linkedin")}
                    className="inline-flex items-center gap-1.5 h-10 px-3.5 rounded-xl border border-[var(--rec-border)] text-[13px] font-medium text-[var(--rec-text-muted)] hover:text-[var(--rec-text)] hover:border-[var(--rec-border-strong)] transition-colors"
                  >
                    <span>LinkedIn</span>
                    <ExternalLink className="w-3.5 h-3.5 opacity-70" />
                  </a>
                )}

                <button
                  type="button"
                  onClick={onDownloadProfilePdf}
                  title="Download formatted A4 Professional Profile PDF"
                  className="inline-flex items-center gap-1.5 h-10 px-3.5 rounded-xl border border-[var(--rec-border)] text-[13px] font-medium text-[var(--rec-text-muted)] hover:text-[var(--rec-text)] hover:border-[var(--rec-border-strong)] transition-colors cursor-pointer"
                >
                  <FileDown className="w-3.5 h-3.5 opacity-80" />
                  <span>Profile PDF</span>
                </button>
              </div>
            </div>
          </div>

          {/* Right Profile Photo Composition */}
          <div className="flex justify-center lg:justify-end shrink-0">
            <div className="relative">
              <div
                aria-hidden="true"
                className="absolute -inset-2 rounded-[28px] opacity-40 blur-xl pointer-events-none"
                style={{
                  background:
                    "radial-gradient(circle at 30% 30%, rgba(10,132,255,0.35), rgba(99,102,241,0.22), transparent 70%)",
                }}
              />
              <div
                className={`relative overflow-hidden border border-[var(--rec-border-strong)] shadow-[var(--rec-shadow-md)] bg-[var(--rec-card-solid)] ${
                  isCompact
                    ? "w-28 h-28 sm:w-36 sm:h-36 rounded-2xl"
                    : "w-44 h-44 sm:w-56 sm:h-56 lg:w-64 lg:h-64 rounded-[26px]"
                }`}
              >
                <img
                  src={avatarSrc}
                  alt={`${profile.fullName} portrait`}
                  className="w-full h-full object-cover object-[50%_18%]"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
