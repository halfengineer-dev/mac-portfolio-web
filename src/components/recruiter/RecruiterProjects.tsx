import {
  ArrowUpRight,
  Code2,
  ExternalLink,
  FolderGit2,
  Layers,
  Play,
  Smartphone,
} from "lucide-react";
import type { ProjectItem, RecruiterSectionConfig } from "../../types/cms";
import { getInteractiveEmulatorForProject } from "./recruiterHelpers";

export default function RecruiterProjects({
  section,
  projects,
  onOpenCaseStudy,
  onOpenInteractiveDemo,
  onGithubClick,
}: {
  section: RecruiterSectionConfig;
  projects: ProjectItem[];
  onOpenCaseStudy: (project: ProjectItem) => void;
  onOpenInteractiveDemo: (project: ProjectItem, emulatorId: "jikeleza" | "swairaj") => void;
  onGithubClick: () => void;
}) {
  if (projects.length === 0) return null;

  return (
    <section
      id="projects"
      data-recruiter-section="projects"
      className="py-8 sm:py-10 scroll-mt-16"
    >
      <div className="mb-6">
        <h2 className="text-[22px] sm:text-[26px] font-bold tracking-tight">
          {section.heading || "Featured Projects"}
        </h2>
        {section.description && (
          <p className="text-[14px] text-[var(--rec-text-subtle)] mt-1">
            {section.description}
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {projects.map((proj) => {
          const title = proj.name || proj.title || "Untitled Project";
          const cover = proj.coverImageUrl || proj.thumbnailUrl || proj.previewImage;
          const techs = proj.technologies?.length
            ? proj.technologies
            : proj.techStack || [];
          const emulatorId = getInteractiveEmulatorForProject(proj);
          const liveLink = proj.liveUrl || proj.demoUrl || proj.appStoreUrl || proj.playStoreUrl;
          const repoLink = proj.githubUrl || proj.repoUrl;
          const highlights = proj.keyFeatures?.length
            ? proj.keyFeatures
            : proj.highlights || [];

          return (
            <article
              key={proj.id}
              className="recruiter-card recruiter-card-interactive rounded-2xl overflow-hidden flex flex-col"
            >
              {/* Cover Image */}
              {cover && (
                <div className="relative aspect-[16/9] bg-slate-900/10 dark:bg-black/30 overflow-hidden border-b border-[var(--rec-border)]">
                  <img
                    src={cover}
                    alt={`${title} preview`}
                    loading="lazy"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute top-3 left-3 flex flex-wrap items-center gap-1.5">
                    {proj.category && (
                      <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-black/65 backdrop-blur-md text-white border border-white/15">
                        {proj.category}
                      </span>
                    )}
                    {proj.projectStatus && (
                      <span className="px-2.5 py-1 rounded-full text-[11px] font-medium bg-emerald-500/85 backdrop-blur-md text-white">
                        {proj.projectStatus}
                      </span>
                    )}
                  </div>
                </div>
              )}

              {/* Content */}
              <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between gap-4">
                <div className="space-y-3.5">
                  <div className="flex items-start gap-3">
                    {proj.logoUrl ? (
                      <img
                        src={proj.logoUrl}
                        alt=""
                        loading="lazy"
                        className="w-10 h-10 rounded-xl object-cover border border-[var(--rec-border)] shrink-0 bg-white"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-xl bg-[var(--rec-accent-soft)] text-[var(--rec-accent)] flex items-center justify-center shrink-0">
                        <FolderGit2 className="w-5 h-5" />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <h3 className="text-[18px] font-bold tracking-tight text-[var(--rec-text)]">
                        {title}
                      </h3>
                      {(proj.shortDescription || proj.summary) && (
                        <p className="text-[13.5px] leading-relaxed text-[var(--rec-text-muted)] mt-1">
                          {proj.shortDescription || proj.summary}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Contribution & Key Challenge */}
                  {(proj.contribution || proj.challenges || proj.architectureSummary) && (
                    <div className="rounded-xl bg-black/[0.025] dark:bg-white/[0.04] border border-[var(--rec-border)] p-3.5 space-y-2 text-[12.5px]">
                      {proj.contribution && (
                        <div>
                          <span className="font-semibold text-[var(--rec-text)]">Contribution: </span>
                          <span className="text-[var(--rec-text-muted)]">{proj.contribution}</span>
                        </div>
                      )}
                      {proj.challenges && (
                        <div>
                          <span className="font-semibold text-[var(--rec-text)]">Key Challenge: </span>
                          <span className="text-[var(--rec-text-muted)]">{proj.challenges}</span>
                        </div>
                      )}
                      {!proj.challenges && proj.architectureSummary && (
                        <div>
                          <span className="font-semibold text-[var(--rec-text)]">Architecture: </span>
                          <span className="text-[var(--rec-text-muted)]">{proj.architectureSummary}</span>
                        </div>
                      )}
                    </div>
                  )}

                  {highlights.length > 0 && (
                    <ul className="space-y-1.5 text-[13px] text-[var(--rec-text-muted)]">
                      {highlights.slice(0, 2).map((h, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <span
                            aria-hidden="true"
                            className="mt-1.5 w-1.5 h-1.5 rounded-full bg-[var(--rec-accent)] shrink-0"
                          />
                          <span>{h}</span>
                        </li>
                      ))}
                    </ul>
                  )}

                  {techs.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {techs.map((tech) => (
                        <span
                          key={tech}
                          className="px-2.5 py-0.5 rounded-lg text-[11.5px] font-medium bg-black/[0.035] dark:bg-white/[0.06] border border-[var(--rec-border)] text-[var(--rec-text-muted)]"
                        >
                          {tech}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* Actions */}
                <div className="pt-3 border-t border-[var(--rec-border)] flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onOpenCaseStudy(proj)}
                    className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-[var(--rec-accent)] text-white text-[12.5px] font-semibold hover:brightness-110 transition-all cursor-pointer"
                  >
                    <Layers className="w-3.5 h-3.5" />
                    <span>View Case Study</span>
                  </button>

                  {emulatorId && (
                    <button
                      type="button"
                      onClick={() => onOpenInteractiveDemo(proj, emulatorId)}
                      className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-[12.5px] font-semibold transition-colors cursor-pointer"
                    >
                      <Smartphone className="w-3.5 h-3.5" />
                      <span>Explore Interactive Demo</span>
                    </button>
                  )}

                  {liveLink && (
                    <a
                      href={liveLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl border border-[var(--rec-border-strong)] text-[12.5px] font-medium text-[var(--rec-text)] hover:bg-black/[0.04] dark:hover:bg-white/[0.06] transition-colors"
                    >
                      <Play className="w-3 h-3" />
                      <span>Live Demo</span>
                      <ArrowUpRight className="w-3.5 h-3.5 opacity-65" />
                    </a>
                  )}

                  {repoLink && (
                    <a
                      href={repoLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={onGithubClick}
                      className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl border border-[var(--rec-border)] text-[12.5px] font-medium text-[var(--rec-text-muted)] hover:text-[var(--rec-text)] hover:border-[var(--rec-border-strong)] transition-colors"
                    >
                      <Code2 className="w-3.5 h-3.5" />
                      <span>Repository</span>
                      <ExternalLink className="w-3 h-3 opacity-60" />
                    </a>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
