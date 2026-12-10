import { lazy, Suspense, useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowUpRight,
  Code2,
  Database,
  ExternalLink,
  Home,
  Layers,
  Loader2,
  RotateCcw,
  Server,
  Smartphone,
  Wrench,
  X,
} from "lucide-react";
import type { ProjectItem } from "../../types/cms";
import DeviceFrame from "../emulator/DeviceFrame";
import { useJikelezaPreviewStore } from "../../applications/jikeleza/store/jikelezaPreviewStore";
import { useSwairajPreviewStore } from "../../applications/swairaj/store/swairajPreviewStore";
import { getInteractiveEmulatorForProject } from "./recruiterHelpers";

const JikelezaPreview = lazy(() => import("../../applications/jikeleza/JikelezaPreview"));
const SwairajPreview = lazy(() => import("../../applications/swairaj/SwairajPreview"));

export function RecruiterProjectCaseStudyModal({
  project,
  onClose,
  onOpenDemo,
  onGithubClick,
}: {
  project: ProjectItem | null;
  onClose: () => void;
  onOpenDemo: (project: ProjectItem, emulatorId: "jikeleza" | "swairaj") => void;
  onGithubClick: () => void;
}) {
  useEffect(() => {
    if (!project) return undefined;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [project, onClose]);

  if (!project) return null;

  const title = project.name || project.title || "Project Case Study";
  const emulatorId = getInteractiveEmulatorForProject(project);
  const stack = Array.from(
    new Set([
      ...(project.technologies || project.techStack || []),
      ...(project.frameworks || []),
      ...(project.languages || []),
    ])
  );
  const features = project.keyFeatures?.length
    ? project.keyFeatures
    : project.highlights || [];
  const screenshots = Array.from(
    new Set([
      ...(project.screenshots || []),
      ...(project.gallery || []),
    ].filter(Boolean))
  );
  const liveLink =
    project.liveUrl || project.demoUrl || project.appStoreUrl || project.playStoreUrl;
  const repoLink = project.githubUrl || project.repoUrl;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="case-study-title"
      onClick={onClose}
      className="recruiter-no-print fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-4xl max-h-[90dvh] rounded-3xl bg-[var(--rec-card-solid)] border border-[var(--rec-border-strong)] shadow-[var(--rec-shadow-lg)] flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="px-5 sm:px-7 py-4 border-b border-[var(--rec-border)] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            {project.logoUrl && (
              <img
                src={project.logoUrl}
                alt=""
                className="w-9 h-9 rounded-xl object-cover border border-[var(--rec-border)] bg-white shrink-0"
              />
            )}
            <div className="min-w-0">
              <h2 id="case-study-title" className="text-[18px] sm:text-[20px] font-bold truncate">
                {title}
              </h2>
              <div className="flex flex-wrap items-center gap-2 text-[12px] text-[var(--rec-text-subtle)]">
                {project.category && <span>{project.category}</span>}
                {project.projectStatus && <span>· {project.projectStatus}</span>}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close case study"
            className="w-8 h-8 rounded-full border border-[var(--rec-border)] flex items-center justify-center hover:bg-black/[0.05] dark:hover:bg-white/[0.08] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-7 space-y-6">
          {(project.coverImageUrl || project.thumbnailUrl) && (
            <div className="rounded-2xl overflow-hidden border border-[var(--rec-border)] aspect-[16/9] bg-black/5 dark:bg-black/30">
              <img
                src={project.coverImageUrl || project.thumbnailUrl || ""}
                alt={`${title} overview`}
                className="w-full h-full object-cover"
              />
            </div>
          )}

          {/* 1. Overview & Problem */}
          <div className="space-y-3">
            <h3 className="text-[13px] font-bold uppercase tracking-wider text-[var(--rec-accent)]">
              Project Overview
            </h3>
            <p className="text-[15px] leading-relaxed text-[var(--rec-text)]">
              {project.detailedDescription || project.shortDescription || project.summary}
            </p>
          </div>

          {/* 2. Role, Architecture, Database & Infra */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {project.contribution && (
              <div className="p-4 rounded-2xl border border-[var(--rec-border)] bg-black/[0.02] dark:bg-white/[0.03] space-y-1.5">
                <div className="flex items-center gap-2 text-[12.5px] font-bold text-[var(--rec-text)]">
                  <Wrench className="w-4 h-4 text-[var(--rec-accent)]" />
                  <span>My Role & Contribution</span>
                </div>
                <p className="text-[13.5px] leading-relaxed text-[var(--rec-text-muted)]">
                  {project.contribution}
                </p>
              </div>
            )}

            {project.architectureSummary && (
              <div className="p-4 rounded-2xl border border-[var(--rec-border)] bg-black/[0.02] dark:bg-white/[0.03] space-y-1.5">
                <div className="flex items-center gap-2 text-[12.5px] font-bold text-[var(--rec-text)]">
                  <Layers className="w-4 h-4 text-[var(--rec-accent)]" />
                  <span>Technical Architecture</span>
                </div>
                <p className="text-[13.5px] leading-relaxed text-[var(--rec-text-muted)]">
                  {project.architectureSummary}
                </p>
              </div>
            )}

            {project.databaseInfo && (
              <div className="p-4 rounded-2xl border border-[var(--rec-border)] bg-black/[0.02] dark:bg-white/[0.03] space-y-1.5">
                <div className="flex items-center gap-2 text-[12.5px] font-bold text-[var(--rec-text)]">
                  <Database className="w-4 h-4 text-[var(--rec-accent)]" />
                  <span>Data Layer</span>
                </div>
                <p className="text-[13.5px] text-[var(--rec-text-muted)]">
                  {project.databaseInfo}
                </p>
              </div>
            )}

            {project.infrastructure && (
              <div className="p-4 rounded-2xl border border-[var(--rec-border)] bg-black/[0.02] dark:bg-white/[0.03] space-y-1.5">
                <div className="flex items-center gap-2 text-[12.5px] font-bold text-[var(--rec-text)]">
                  <Server className="w-4 h-4 text-[var(--rec-accent)]" />
                  <span>Infrastructure & Scalability</span>
                </div>
                <p className="text-[13.5px] text-[var(--rec-text-muted)]">
                  {project.infrastructure}
                </p>
              </div>
            )}
          </div>

          {/* 3. Engineering Challenges */}
          {project.challenges && (
            <div className="p-4 rounded-2xl border border-[var(--rec-border)] bg-amber-500/[0.06] space-y-1.5">
              <h3 className="text-[13px] font-bold text-[var(--rec-text)]">
                Engineering Challenges & Solutions
              </h3>
              <p className="text-[14px] leading-relaxed text-[var(--rec-text-muted)]">
                {project.challenges}
              </p>
            </div>
          )}

          {/* 4. Major Features */}
          {features.length > 0 && (
            <div className="space-y-2.5">
              <h3 className="text-[13px] font-bold uppercase tracking-wider text-[var(--rec-accent)]">
                Major Features & Implemented Capabilities
              </h3>
              <ul className="space-y-2">
                {features.map((feat, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2.5 text-[14px] leading-relaxed text-[var(--rec-text-muted)]"
                  >
                    <span
                      aria-hidden="true"
                      className="mt-2 w-1.5 h-1.5 rounded-full bg-[var(--rec-accent)] shrink-0"
                    />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* 5. Technical Highlights / Outcomes */}
          {project.technicalHighlights?.length > 0 && (
            <div className="space-y-2.5">
              <h3 className="text-[13px] font-bold uppercase tracking-wider text-[var(--rec-accent)]">
                Engineering Highlights & Outcomes
              </h3>
              <div className="flex flex-wrap gap-2">
                {project.technicalHighlights.map((item) => (
                  <span
                    key={item}
                    className="px-3 py-1.5 rounded-xl text-[12.5px] font-medium bg-[var(--rec-accent-soft)] text-[var(--rec-accent)]"
                  >
                    {item}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* 6. Tech Stack */}
          {stack.length > 0 && (
            <div className="space-y-2.5">
              <h3 className="text-[13px] font-bold uppercase tracking-wider text-[var(--rec-accent)]">
                Technology Stack
              </h3>
              <div className="flex flex-wrap gap-2">
                {stack.map((tech) => (
                  <span
                    key={tech}
                    className="px-3 py-1 rounded-lg text-[12.5px] font-medium bg-black/[0.04] dark:bg-white/[0.06] border border-[var(--rec-border)]"
                  >
                    {tech}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* 7. Screenshots */}
          {screenshots.length > 1 && (
            <div className="space-y-2.5">
              <h3 className="text-[13px] font-bold uppercase tracking-wider text-[var(--rec-accent)]">
                Screenshots
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {screenshots.map((src, idx) => (
                  <img
                    key={idx}
                    src={src}
                    alt={`${title} screenshot ${idx + 1}`}
                    loading="lazy"
                    className="w-full h-44 object-cover rounded-xl border border-[var(--rec-border)]"
                  />
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-5 sm:px-7 py-3.5 border-t border-[var(--rec-border)] flex flex-wrap items-center justify-between gap-2 bg-black/[0.015] dark:bg-white/[0.02] shrink-0">
          <div className="flex flex-wrap items-center gap-2">
            {emulatorId && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenDemo(project, emulatorId);
                }}
                className="inline-flex items-center gap-1.5 h-9 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-[13px] font-semibold transition-colors cursor-pointer"
              >
                <Smartphone className="w-4 h-4" />
                <span>Explore Interactive Demo</span>
              </button>
            )}

            {liveLink && (
              <a
                href={liveLink}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 h-9 px-4 rounded-xl bg-[var(--rec-accent)] text-white text-[13px] font-semibold hover:brightness-110 transition-all"
              >
                <span>Open Live Product</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </a>
            )}

            {repoLink && (
              <a
                href={repoLink}
                target="_blank"
                rel="noopener noreferrer"
                onClick={onGithubClick}
                className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl border border-[var(--rec-border-strong)] text-[13px] font-medium hover:bg-black/[0.04] dark:hover:bg-white/[0.06]"
              >
                <Code2 className="w-3.5 h-3.5" />
                <span>View Repository</span>
                <ExternalLink className="w-3 h-3 opacity-65" />
              </a>
            )}

            {project.docsUrl && (
              <a
                href={project.docsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl border border-[var(--rec-border)] text-[13px] font-medium"
              >
                <span>Documentation</span>
                <ExternalLink className="w-3 h-3 opacity-65" />
              </a>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="h-9 px-4 rounded-xl border border-[var(--rec-border)] text-[13px] font-medium hover:bg-black/[0.04] dark:hover:bg-white/[0.06] cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

export function RecruiterInteractiveDemoModal({
  demoState,
  onClose,
}: {
  demoState: { project: ProjectItem; emulatorId: "jikeleza" | "swairaj" } | null;
  onClose: () => void;
}) {
  const [resetNonce, setResetNonce] = useState(0);
  const [controls, setControls] = useState<{
    goBack?: () => void;
    goHome?: () => void;
    reload?: () => void;
  } | null>(null);

  const jikScreen = useJikelezaPreviewStore((s) => s.screen);
  const jikAuthStep = useJikelezaPreviewStore((s) => s.authStep);
  const jikOnboarding = useJikelezaPreviewStore((s) => s.onboardingIndex);

  const swScreen = useSwairajPreviewStore((s) => s.screen);
  const swScheme = useSwairajPreviewStore((s) => s.scheme);

  useEffect(() => {
    if (!demoState) return undefined;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [demoState, onClose]);

  if (!demoState) return null;

  const isJikeleza = demoState.emulatorId === "jikeleza";
  const isFullBleed = isJikeleza
    ? jikScreen === "onboarding"
    : swScreen === "onboarding" || swScreen === "splash" || swScreen === "guest-auth" || swScreen === "signup" || swScreen === "otp";

  const statusBarTheme = isJikeleza
    ? jikScreen === "onboarding" && jikOnboarding === 0
      ? "dark"
      : "dark"
    : swScheme === "dark" && swScreen !== "onboarding" && swScreen !== "splash"
    ? "light"
    : "dark";

  const screenBgClass = isJikeleza
    ? jikScreen === "onboarding"
      ? "bg-black"
      : "bg-white"
    : isFullBleed
    ? "bg-white"
    : swScheme === "dark"
    ? "bg-[#0A1128]"
    : "bg-[#EAF2FB]";

  const scale =
    typeof window !== "undefined"
      ? Math.max(
          0.55,
          Math.min(
            0.84,
            (window.innerHeight - 150) / 776,
            (window.innerWidth - 28) / 380
          )
        )
      : 0.84;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${demoState.project.name} interactive emulator`}
      onClick={onClose}
      className="recruiter-no-print fixed inset-0 z-50 bg-black/70 backdrop-blur-md flex flex-col items-center justify-center p-3 sm:p-5 overflow-hidden"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex flex-col items-center gap-3 max-h-[96dvh]"
      >
        {/* Simulator Bar */}
        <div className="flex items-center gap-2 px-3.5 py-2 rounded-full bg-white/90 dark:bg-slate-900/90 border border-white/30 shadow-xl text-[12.5px] font-medium text-slate-900 dark:text-white">
          <Smartphone className="w-4 h-4 text-[var(--rec-accent)]" />
          <span className="font-semibold">{demoState.project.name} Interactive Demo</span>
          <div className="h-4 w-[1px] bg-black/15 dark:bg-white/15 mx-1" />
          <button
            type="button"
            onClick={() => controls?.goBack?.()}
            aria-label="Emulator Back"
            className="p-1.5 rounded-full hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => controls?.goHome?.()}
            aria-label="Emulator Home"
            className="p-1.5 rounded-full hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
          >
            <Home className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setResetNonce((n) => n + 1)}
            aria-label="Reset Demo"
            title="Reset Demo"
            className="p-1.5 rounded-full hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onClose}
            className="ml-1 px-2.5 py-1 rounded-full bg-black/8 dark:bg-white/15 hover:bg-black/15 text-[12px] font-semibold cursor-pointer"
          >
            Done
          </button>
        </div>

        {/* Interactive Phone Frame */}
        <div className="flex items-center justify-center">
          <DeviceFrame
            deviceProfile="iphone"
            orientation="portrait"
            statusBarTheme={statusBarTheme}
            navTheme={isJikeleza && jikScreen === "onboarding" ? "light" : "dark"}
            screenBgClass={screenBgClass}
            fullBleedSystemBars={isFullBleed}
            overlayStatusBar={isFullBleed || (isJikeleza && jikScreen === "auth" && jikAuthStep === "login")}
            canGoBack={true}
            onBack={() => controls?.goBack?.()}
            onHome={() => controls?.goHome?.()}
            scale={scale}
          >
            <Suspense
              fallback={
                <div className="w-full h-full flex items-center justify-center bg-slate-950 text-white gap-2 text-[13px]">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Loading interactive app...</span>
                </div>
              }
            >
              {isJikeleza ? (
                <JikelezaPreview
                  deviceProfile="iphone"
                  resetNonce={resetNonce}
                  registerControls={setControls}
                />
              ) : (
                <SwairajPreview
                  deviceProfile="iphone"
                  resetNonce={resetNonce}
                  registerControls={setControls}
                />
              )}
            </Suspense>
          </DeviceFrame>
        </div>
      </div>
    </div>
  );
}
