import { useEffect, useState } from "react";
import {
  Calendar,
  Download,
  ExternalLink,
  Eye,
  FileDown,
  FileText,
  Mail,
  X,
} from "lucide-react";
import type { RecruiterSectionConfig, ResumeVersion } from "../../types/cms";
import { formatBytesCompact, formatShortDate } from "./recruiterHelpers";

export default function RecruiterResume({
  section,
  activeResume,
  publishedVersion,
  isPreview,
  previewToken,
  onDownloadResume,
  onPreviewResume,
  onDownloadProfilePdf,
  onContactClick,
}: {
  section: RecruiterSectionConfig;
  activeResume: ResumeVersion | null;
  publishedVersion?: number;
  isPreview?: boolean;
  previewToken?: string | null;
  onDownloadResume: () => void;
  onPreviewResume: () => void;
  onDownloadProfilePdf: () => void;
  onContactClick: () => void;
}) {
  const [previewOpen, setPreviewOpen] = useState(false);

  useEffect(() => {
    if (!previewOpen) return undefined;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPreviewOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [previewOpen]);

  const baseResumeUrl = activeResume?.publicUrl || "/api/public/resume/file";
  const cacheToken = activeResume?.id || String(publishedVersion || "1");
  const versionedUrl = `${baseResumeUrl}${baseResumeUrl.includes("?") ? "&" : "?"}v=${encodeURIComponent(cacheToken)}`;
  const profilePdfPreviewUrl = isPreview && previewToken
    ? `/api/public/recruiter/profile.pdf?preview=cms&token=${encodeURIComponent(previewToken)}`
    : "/api/public/recruiter/profile.pdf";

  return (
    <section
      id="resume"
      data-recruiter-section="resume"
      className="py-8 sm:py-10 scroll-mt-16"
    >
      <div className="mb-6">
        <h2 className="text-[22px] sm:text-[26px] font-bold tracking-tight">
          {section.heading || "My Resume"}
        </h2>
        {section.description && (
          <p className="text-[14px] text-[var(--rec-text-subtle)] mt-1">
            {section.description}
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Uploaded Active Resume Card */}
        <div className="lg:col-span-7 recruiter-card rounded-2xl p-6 flex flex-col justify-between gap-5">
          {activeResume ? (
            <>
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-2xl bg-rose-500/12 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                  <FileText className="w-6 h-6" />
                </div>
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-[17px] font-bold text-[var(--rec-text)] truncate">
                      {activeResume.displayName || activeResume.originalFilename}
                    </h3>
                    {activeResume.versionLabel && (
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20">
                        Active · {activeResume.versionLabel}
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[12.5px] text-[var(--rec-text-subtle)]">
                    <span>PDF Document</span>
                    {activeResume.fileSize > 0 && (
                      <span>{formatBytesCompact(activeResume.fileSize)}</span>
                    )}
                    {activeResume.updatedAt && (
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5" />
                        <span>Updated {formatShortDate(activeResume.updatedAt)}</span>
                      </span>
                    )}
                  </div>
                  {activeResume.notes && (
                    <p className="text-[13px] text-[var(--rec-text-muted)] pt-1">
                      {activeResume.notes}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-[var(--rec-border)]">
                <button
                  type="button"
                  onClick={onDownloadResume}
                  className="inline-flex items-center gap-2 h-10 px-5 rounded-xl bg-[var(--rec-accent)] text-white text-[13.5px] font-semibold shadow-xs hover:brightness-110 transition-all cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>Download Latest Resume</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onPreviewResume();
                    setPreviewOpen(true);
                  }}
                  className="inline-flex items-center gap-2 h-10 px-4 rounded-xl border border-[var(--rec-border-strong)] bg-[var(--rec-card-solid)] text-[13.5px] font-medium hover:bg-black/[0.04] dark:hover:bg-white/[0.06] transition-colors cursor-pointer"
                >
                  <Eye className="w-4 h-4" />
                  <span>Preview Resume</span>
                </button>

                <a
                  href={versionedUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 h-10 px-3.5 rounded-xl border border-[var(--rec-border)] text-[13px] font-medium text-[var(--rec-text-muted)] hover:text-[var(--rec-text)]"
                >
                  <span>Open in Tab</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </>
          ) : (
            <div className="space-y-4">
              <div className="flex items-start gap-3">
                <div className="w-11 h-11 rounded-2xl bg-amber-500/12 text-amber-600 dark:text-amber-300 flex items-center justify-center shrink-0">
                  <FileText className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-[16px] font-bold text-[var(--rec-text)]">
                    Resume Currently Unavailable
                  </h3>
                  <p className="text-[13.5px] text-[var(--rec-text-muted)] mt-1">
                    No published resume PDF is currently active. Please use the contact option to request my latest CV directly, or download the generated Professional Profile PDF.
                  </p>
                </div>
              </div>
              <div>
                <button
                  type="button"
                  onClick={onContactClick}
                  className="inline-flex items-center gap-2 h-10 px-4 rounded-xl bg-[var(--rec-accent)] text-white text-[13.5px] font-semibold cursor-pointer"
                >
                  <Mail className="w-4 h-4" />
                  <span>Request Resume via Contact</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Downloadable Generated Professional Profile PDF Card (Separate Option) */}
        <div className="lg:col-span-5 recruiter-card rounded-2xl p-6 flex flex-col justify-between gap-4">
          <div className="space-y-2.5">
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-lg bg-[var(--rec-accent-soft)] text-[var(--rec-accent)] text-[11.5px] font-semibold">
              <FileDown className="w-3.5 h-3.5" />
              <span>CMS-Generated A4 Dossier</span>
            </div>
            <h3 className="text-[17px] font-bold text-[var(--rec-text)]">
              Downloadable Professional Profile
            </h3>
            <p className="text-[13.5px] leading-relaxed text-[var(--rec-text-muted)]">
              A clean, print-ready A4 PDF compiled live from my portfolio CMS—containing summary, skills, work history, featured project case studies, education, and clickable verification links.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[var(--rec-border)]">
            <button
              type="button"
              onClick={onDownloadProfilePdf}
              className="inline-flex items-center gap-2 h-10 px-4 rounded-xl border border-[var(--rec-border-strong)] bg-[var(--rec-card-solid)] text-[13px] font-semibold hover:bg-black/[0.04] dark:hover:bg-white/[0.06] transition-colors cursor-pointer"
            >
              <FileDown className="w-4 h-4 text-[var(--rec-accent)]" />
              <span>Download Professional Profile</span>
            </button>

            <a
              href={profilePdfPreviewUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 h-10 px-3 rounded-xl border border-[var(--rec-border)] text-[12.5px] font-medium text-[var(--rec-text-muted)] hover:text-[var(--rec-text)]"
            >
              <span>Preview</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      </div>

      {/* Inline Resume Preview Modal */}
      {previewOpen && activeResume && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Resume PDF preview"
          onClick={() => setPreviewOpen(false)}
          className="recruiter-no-print fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-4xl h-[86dvh] rounded-2xl bg-[var(--rec-card-solid)] border border-[var(--rec-border-strong)] shadow-2xl flex flex-col overflow-hidden"
          >
            <div className="px-4 sm:px-5 py-3 border-b border-[var(--rec-border)] flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 min-w-0">
                <FileText className="w-4 h-4 text-[var(--rec-accent)] shrink-0" />
                <span className="text-[14px] font-semibold truncate">
                  {activeResume.displayName || activeResume.originalFilename}
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={onDownloadResume}
                  className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-[var(--rec-accent)] text-white text-[12.5px] font-semibold cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewOpen(false)}
                  aria-label="Close resume preview"
                  className="w-8 h-8 rounded-full border border-[var(--rec-border)] flex items-center justify-center hover:bg-black/[0.05] dark:hover:bg-white/[0.08] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <iframe
              key={versionedUrl}
              src={`${versionedUrl}#view=FitH`}
              title={activeResume.displayName || "Resume PDF"}
              className="w-full flex-1 border-0 bg-neutral-100 dark:bg-slate-900"
            />
          </div>
        </div>
      )}
    </section>
  );
}
