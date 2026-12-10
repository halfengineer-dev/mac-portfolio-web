import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { ArrowLeft, ArrowUp, Download, Printer } from "lucide-react";
import { prefersReducedMotion } from "../../animations/motionPrefs";
import { trackRecruiterEvent } from "../../services/cmsClient";
import { applySeoToDocument, useCmsStore } from "../../store/cmsStore";
import { useDesktopStore } from "../../store/desktopStore";
import type { ProjectItem } from "../../types/cms";
import RecruiterAchievements from "./RecruiterAchievements";
import RecruiterContact from "./RecruiterContact";
import RecruiterEducation from "./RecruiterEducation";
import RecruiterExperience from "./RecruiterExperience";
import RecruiterHero from "./RecruiterHero";
import RecruiterNavbar from "./RecruiterNavbar";
import {
  RecruiterInteractiveDemoModal,
  RecruiterProjectCaseStudyModal,
} from "./RecruiterProjectModal";
import RecruiterProjects from "./RecruiterProjects";
import RecruiterResume from "./RecruiterResume";
import RecruiterSkills from "./RecruiterSkills";
import RecruiterSummary from "./RecruiterSummary";
import {
  getEffectiveRecruiterConfig,
  getGroupedRecruiterSkills,
  getOrderedRecruiterSections,
  getRecruiterExperiences,
  getRecruiterProjects,
} from "./recruiterHelpers";

export default function RecruiterMode() {
  const cmsData = useCmsStore((s) => s.data);
  const cmsLoaded = useCmsStore((s) => s.loaded);
  const isPreviewMode = useCmsStore((s) => s.isPreviewMode);
  const desktopTheme = useDesktopStore((s) => s.resolvedTheme);
  const reduceMotion = useDesktopStore((s) => s.reduceMotion);
  const targetSection = useDesktopStore((s) => s.recruiterModeSection);
  const exitRecruiterMode = useDesktopStore((s) => s.exitRecruiterMode);

  const config = useMemo(() => getEffectiveRecruiterConfig(cmsData), [cmsData]);

  const [theme, setTheme] = useState<"light" | "dark">(() => {
    if (config.defaultTheme === "light" || config.defaultTheme === "dark") {
      return config.defaultTheme;
    }
    return desktopTheme === "dark" ? "dark" : "light";
  });

  useEffect(() => {
    if (config.defaultTheme === "light" || config.defaultTheme === "dark") {
      setTheme(config.defaultTheme);
    } else {
      setTheme(desktopTheme === "dark" ? "dark" : "light");
    }
  }, [config.defaultTheme, desktopTheme]);

  // Apply Recruiter SEO while active and restore portfolio SEO on unmount
  useEffect(() => {
    const recTitle = config.seo?.pageTitle || config.pageTitle || `${cmsData.profile.fullName} — Recruiter Profile`;
    applySeoToDocument(
      {
        ...cmsData.seo,
        pageTitle: recTitle,
        metaDescription: config.seo?.metaDescription || cmsData.seo?.metaDescription || "",
        ogTitle: recTitle,
        ogDescription: config.seo?.metaDescription || cmsData.seo?.ogDescription || "",
        ogImage: config.seo?.ogImage || cmsData.seo?.ogImage || "/images/profile.png",
      },
      isPreviewMode
    );
    return () => {
      applySeoToDocument(cmsData.seo, isPreviewMode);
    };
  }, [cmsData.seo, cmsData.profile.fullName, config.pageTitle, config.seo, isPreviewMode]);

  const scrollRef = useRef<HTMLDivElement>(null);
  const shellRef = useRef<HTMLDivElement>(null);
  const [activeSection, setActiveSection] = useState<string>("hero");
  const [scrollProgress, setScrollProgress] = useState(0);
  const [showBackToTop, setShowBackToTop] = useState(false);
  const [caseStudyProject, setCaseStudyProject] = useState<ProjectItem | null>(null);
  const [interactiveDemo, setInteractiveDemo] = useState<{
    project: ProjectItem;
    emulatorId: "jikeleza" | "swairaj";
  } | null>(null);

  const previewToken = useMemo(() => {
    if (typeof window === "undefined") return null;
    return new URLSearchParams(window.location.search).get("token");
  }, []);

  // GSAP Liquid Glass entrance animation (skipped if reduced motion is enabled)
  useEffect(() => {
    const el = shellRef.current;
    if (!el || reduceMotion || prefersReducedMotion()) return undefined;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        el,
        { opacity: 0, scale: 0.985 },
        { opacity: 1, scale: 1, duration: 0.34, ease: "power3.out" }
      );
    }, shellRef);
    return () => ctx.revert();
  }, [reduceMotion]);

  const orderedSections = useMemo(() => getOrderedRecruiterSections(config), [config]);
  const projects = useMemo(() => getRecruiterProjects(cmsData, config), [cmsData, config]);
  const experiences = useMemo(() => getRecruiterExperiences(cmsData, config), [cmsData, config]);
  const skillGroups = useMemo(() => getGroupedRecruiterSkills(cmsData, config), [cmsData, config]);

  const navigateToSection = useCallback((sectionId: string, updateHash = true) => {
    const container = scrollRef.current;
    const target = container?.querySelector(`[id="${sectionId}"]`) as HTMLElement | null;
    if (target) {
      target.scrollIntoView({
        behavior: prefersReducedMotion() ? "auto" : "smooth",
        block: "start",
      });
      setActiveSection(sectionId);
    }
    if (updateHash && typeof window !== "undefined") {
      const search = window.location.search || "";
      window.history.replaceState(
        window.history.state,
        "",
        `/recruiter${search}${sectionId && sectionId !== "hero" ? `#${sectionId}` : ""}`
      );
    }
  }, []);

  // Direct URL fragment navigation (/recruiter#experience, #projects, etc.)
  const handledInitialSectionRef = useRef<string | null>(null);
  useEffect(() => {
    if (!cmsLoaded) return;
    const hashSection =
      targetSection ||
      (typeof window !== "undefined" ? window.location.hash.replace(/^#/, "") : "");
    if (hashSection && handledInitialSectionRef.current !== hashSection) {
      handledInitialSectionRef.current = hashSection;
      const timer = setTimeout(() => {
        navigateToSection(hashSection, false);
      }, 80);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [cmsLoaded, targetSection, navigateToSection]);

  // Track scroll progress & active section
  useEffect(() => {
    const container = scrollRef.current;
    if (!container) return undefined;

    const onScroll = () => {
      const maxScroll = container.scrollHeight - container.clientHeight;
      const top = container.scrollTop;
      setScrollProgress(maxScroll > 0 ? (top / maxScroll) * 100 : 0);
      setShowBackToTop(top > 420);

      // Determine active section based on scroll offset
      const sectionEls = Array.from(
        container.querySelectorAll<HTMLElement>("section[data-recruiter-section]")
      );
      let current = "hero";
      for (const sec of sectionEls) {
        const rect = sec.getBoundingClientRect();
        if (rect.top <= 140) {
          current = sec.dataset.recruiterSection || current;
        }
      }
      setActiveSection(current);
    };

    container.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => container.removeEventListener("scroll", onScroll);
  }, [orderedSections]);

  const handleDownloadResume = useCallback(() => {
    trackRecruiterEvent("resume_downloaded", { source: "recruiter-mode" });
    const filename =
      cmsData.activeResume?.displayName ||
      cmsData.activeResume?.originalFilename ||
      "Sourav_Dubey_Resume.pdf";
    const a = document.createElement("a");
    a.href = `/api/public/resume/file?download=1&v=${encodeURIComponent(cmsData.activeResume?.id || "1")}`;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }, [cmsData.activeResume]);

  const handleDownloadProfilePdf = useCallback(() => {
    trackRecruiterEvent("profile_pdf_downloaded", { source: "recruiter-mode" });
    const qs = new URLSearchParams({ download: "1" });
    if (isPreviewMode && previewToken) {
      qs.set("preview", "cms");
      qs.set("token", previewToken);
    }
    const a = document.createElement("a");
    a.href = `/api/public/recruiter/profile.pdf?${qs.toString()}`;
    a.download = `${(cmsData.profile.fullName || "Sourav_Dubey").trim().replace(/\s+/g, "_")}_Professional_Profile.pdf`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }, [cmsData.profile.fullName, isPreviewMode, previewToken]);

  const handleOpenCaseStudy = useCallback((project: ProjectItem) => {
    trackRecruiterEvent("project_case_study_opened", {
      projectSlug: project.slug || project.id,
      source: "recruiter-mode",
    });
    setCaseStudyProject(project);
  }, []);

  const handleOpenDemo = useCallback(
    (project: ProjectItem, emulatorId: "jikeleza" | "swairaj") => {
      trackRecruiterEvent("project_demo_opened", {
        projectSlug: project.slug || project.id,
        source: "recruiter-mode",
      });
      setInteractiveDemo({ project, emulatorId });
    },
    []
  );

  const handleSocialClick = useCallback((platform: string) => {
    if (platform.includes("github")) {
      trackRecruiterEvent("github_clicked", { source: "recruiter-mode" });
    } else if (platform.includes("linkedin")) {
      trackRecruiterEvent("linkedin_clicked", { source: "recruiter-mode" });
    }
  }, []);

  // Disabled state (public visitors when Admin disables Recruiter Mode)
  if (!config.enabled && !isPreviewMode) {
    return (
      <div
        ref={shellRef}
        data-recruiter-theme={theme}
        className="recruiter-shell fixed inset-0 z-[9100] flex items-center justify-center p-6"
      >
        <div className="recruiter-card max-w-md w-full rounded-3xl p-8 text-center space-y-4">
          <h1 className="text-[20px] font-bold">Recruiter Mode Unavailable</h1>
          <p className="text-[14px] text-[var(--rec-text-muted)]">
            This dedicated view is currently disabled in portfolio settings. You can explore the full interactive macOS desktop portfolio instead.
          </p>
          <button
            type="button"
            onClick={() => exitRecruiterMode()}
            className="inline-flex items-center gap-2 h-10 px-5 rounded-xl bg-[var(--rec-accent)] text-white text-[13.5px] font-semibold cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Open macOS Desktop Portfolio</span>
          </button>
        </div>
      </div>
    );
  }

  const spacingClass =
    config.sectionLayout === "compact" ? "space-y-2" : "space-y-4 sm:space-y-6";

  const renderSection = (sec: (typeof orderedSections)[number]) => {
    switch (sec.id) {
      case "hero":
        return (
          <RecruiterHero
            key="hero"
            profile={cmsData.profile}
            config={config}
            activeResume={cmsData.activeResume}
            socialLinks={cmsData.socialLinks}
            onDownloadResume={handleDownloadResume}
            onDownloadProfilePdf={handleDownloadProfilePdf}
            onExploreProjects={() => navigateToSection("projects")}
            onContactClick={() => {
              trackRecruiterEvent("contact_clicked", { source: "hero" });
              navigateToSection("contact");
            }}
            onSocialClick={handleSocialClick}
          />
        );
      case "summary":
        return (
          <RecruiterSummary
            key="summary"
            section={sec}
            profile={cmsData.profile}
            aboutMeta={cmsData.about?.meta}
            config={config}
          />
        );
      case "skills":
        return (
          <RecruiterSkills
            key="skills"
            section={sec}
            groups={skillGroups}
            featuredSkillIds={config.featuredSkillIds || []}
          />
        );
      case "experience":
        return (
          <RecruiterExperience
            key="experience"
            section={sec}
            experiences={experiences}
          />
        );
      case "projects":
        return (
          <RecruiterProjects
            key="projects"
            section={sec}
            projects={projects}
            onOpenCaseStudy={handleOpenCaseStudy}
            onOpenInteractiveDemo={handleOpenDemo}
            onGithubClick={() => handleSocialClick("github")}
          />
        );
      case "education":
        return (
          <RecruiterEducation
            key="education"
            section={sec}
            educations={(cmsData.educations || []).filter(
              (e) => isPreviewMode || (e.visible !== false && e.status === "published")
            )}
            certifications={cmsData.about?.meta?.certifications || []}
          />
        );
      case "achievements":
        return (
          <RecruiterAchievements
            key="achievements"
            section={sec}
            achievements={config.achievements || []}
          />
        );
      case "resume":
        return (
          <RecruiterResume
            key="resume"
            section={sec}
            activeResume={cmsData.activeResume}
            publishedVersion={cmsData.publishedVersion}
            isPreview={isPreviewMode}
            previewToken={previewToken}
            onDownloadResume={handleDownloadResume}
            onPreviewResume={() => trackRecruiterEvent("resume_previewed")}
            onDownloadProfilePdf={handleDownloadProfilePdf}
            onContactClick={() => navigateToSection("contact")}
          />
        );
      case "contact":
        return (
          <RecruiterContact
            key="contact"
            section={sec}
            profile={cmsData.profile}
            config={config}
            socialLinks={cmsData.socialLinks}
            onContactAction={(act) => trackRecruiterEvent(act, { source: "recruiter-contact" })}
            onSocialClick={handleSocialClick}
          />
        );
      default:
        return null;
    }
  };

  return (
    <div
      ref={shellRef}
      data-recruiter-theme={theme}
      data-recruiter-accent={config.accentColor || "blue"}
      className="recruiter-shell recruiter-ambient-mesh fixed inset-0 z-[9100] flex flex-col overflow-hidden"
    >
      <div
        ref={scrollRef}
        className="flex-1 overflow-y-auto scroll-smooth"
      >
        <RecruiterNavbar
          profile={cmsData.profile}
          sections={orderedSections}
          activeSection={activeSection}
          scrollProgress={scrollProgress}
          theme={theme}
          activeResume={cmsData.activeResume}
          onToggleTheme={() => setTheme((t) => (t === "dark" ? "light" : "dark"))}
          onNavigateSection={(id) => navigateToSection(id)}
          onDownloadResume={handleDownloadResume}
          onExit={() => exitRecruiterMode()}
        />

        <main className={`max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pb-20 ${spacingClass}`}>
          {orderedSections.map((sec) => renderSection(sec))}
        </main>

        {/* Clean Footer */}
        <footer className="recruiter-no-print border-t border-[var(--rec-border)] bg-[var(--rec-bg-elevated)]">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-[13px] text-[var(--rec-text-subtle)]">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-semibold text-[var(--rec-text)]">
                {cmsData.profile.fullName}
              </span>
              <span>·</span>
              <span>Recruiter Mode</span>
              <span>·</span>
              <button
                type="button"
                onClick={() => exitRecruiterMode()}
                className="text-[var(--rec-accent)] hover:underline font-medium cursor-pointer"
              >
                Explore Interactive macOS Portfolio
              </button>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--rec-border)] hover:border-[var(--rec-border-strong)] text-[12.5px] font-medium text-[var(--rec-text-muted)] hover:text-[var(--rec-text)] cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print View</span>
              </button>
              <a
                href="/admin"
                className="text-[12px] hover:text-[var(--rec-text)] transition-colors"
              >
                CMS Admin
              </a>
            </div>
          </div>
        </footer>
      </div>

      {/* Persistent Floating Back to Top + Quick Resume Action */}
      {showBackToTop && (
        <div className="recruiter-no-print fixed bottom-5 right-5 z-40 flex items-center gap-2">
          {cmsData.activeResume && (
            <button
              type="button"
              onClick={handleDownloadResume}
              className="sm:hidden inline-flex items-center gap-1.5 h-10 px-4 rounded-full bg-[var(--rec-accent)] text-white text-[12.5px] font-semibold shadow-lg cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Resume</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => scrollRef.current?.scrollTo({ top: 0, behavior: prefersReducedMotion() ? "auto" : "smooth" })}
            aria-label="Back to top"
            title="Back to top"
            className="w-10 h-10 rounded-full border border-[var(--rec-border-strong)] bg-[var(--rec-card-solid)] shadow-lg flex items-center justify-center text-[var(--rec-text)] hover:border-[var(--rec-accent)] hover:text-[var(--rec-accent)] transition-colors cursor-pointer"
          >
            <ArrowUp className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Case Study & Interactive Emulator Modals */}
      <RecruiterProjectCaseStudyModal
        project={caseStudyProject}
        onClose={() => setCaseStudyProject(null)}
        onOpenDemo={handleOpenDemo}
        onGithubClick={() => handleSocialClick("github")}
      />

      <RecruiterInteractiveDemoModal
        demoState={interactiveDemo}
        onClose={() => setInteractiveDemo(null)}
      />
    </div>
  );
}
