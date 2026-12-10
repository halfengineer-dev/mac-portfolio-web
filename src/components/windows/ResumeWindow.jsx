import { useState } from "react";
import { Download, ExternalLink, FileText, LayoutList } from "lucide-react";
import {
  ACHIEVEMENTS_ITEMS,
  EDUCATION_ITEMS,
  EXPERIENCE_ITEMS,
  OWNER_PROFILE,
} from "../../constants/systemData";
import { techStack } from "#constants";
import { useCmsStore } from "../../store/cmsStore";
import { useMomentsStore } from "../../applications/moments/store/momentsStore";
import WindowFrame from "./WindowFrame";

export default function ResumeWindow() {
  const cmsData = useCmsStore((s) => s.data);
  const profile = cmsData?.profile;
  const activeResume = cmsData?.activeResume;
  const experiences =
    cmsData?.experiences?.length > 0 ? cmsData.experiences : EXPERIENCE_ITEMS;
  const educations =
    cmsData?.educations?.length > 0 ? cmsData.educations : EDUCATION_ITEMS;
  const stackGroups =
    cmsData?.techStack?.length > 0 ? cmsData.techStack : techStack;

  const baseResumeUrl = activeResume?.publicUrl || "/files/resume.pdf";
  const cacheToken = activeResume?.id || String(cmsData?.publishedVersion || "1");
  const versionedUrl = `${baseResumeUrl}${baseResumeUrl.includes("?") ? "&" : "?"}v=${encodeURIComponent(cacheToken)}`;
  const downloadUrl = `${versionedUrl}&download=1`;

  const resumeFilename =
    activeResume?.displayName ||
    activeResume?.originalFilename ||
    "Sourav_Dubey_Resume.pdf";
  const displayName = profile?.fullName || OWNER_PROFILE.name;
  const displayTitle =
    profile?.professionalTitle || profile?.shortHeadline || OWNER_PROFILE.role;
  const displayLocation = profile?.location || OWNER_PROFILE.location;
  const displayEmail =
    profile?.showEmailPublic === false ? "" : profile?.email || OWNER_PROFILE.email;
  const displayPhone =
    profile?.showPhonePublic === false ? "" : profile?.phone || OWNER_PROFILE.phone;
  const displayWebsite = profile?.website || OWNER_PROFILE.website;

  const [viewMode, setViewMode] = useState("pdf"); // 'pdf' | 'summary'

  return (
    <WindowFrame
      windowId="resume"
      title={`Preview — ${resumeFilename}`}
      widthClass="w-[min(94vw,760px)]"
      initialPosition={{ top: 56, left: 160 }}
    >
      {/* Toolbar */}
      <div className="px-4 py-2 border-b border-[var(--os-separator)] flex flex-wrap items-center justify-between gap-2 bg-black/[0.02] dark:bg-white/[0.02] shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-[12px] opacity-75 truncate font-medium">
            {resumeFilename}
            {activeResume?.versionLabel ? ` (${activeResume.versionLabel})` : ""}
          </span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <div className="inline-flex rounded-[7px] bg-black/6 dark:bg-white/10 p-0.5 text-[11px]">
            <button
              type="button"
              onClick={() => setViewMode("pdf")}
              className={`px-2 py-0.5 rounded-[5px] font-medium inline-flex items-center gap-1 transition-colors ${
                viewMode === "pdf"
                  ? "bg-white dark:bg-white/20 shadow-xs text-[var(--text-primary)]"
                  : "opacity-70 hover:opacity-100"
              }`}
            >
              <FileText className="w-3 h-3" />
              <span>PDF</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode("summary")}
              className={`px-2 py-0.5 rounded-[5px] font-medium inline-flex items-center gap-1 transition-colors ${
                viewMode === "summary"
                  ? "bg-white dark:bg-white/20 shadow-xs text-[var(--text-primary)]"
                  : "opacity-70 hover:opacity-100"
              }`}
            >
              <LayoutList className="w-3 h-3" />
              <span>Summary</span>
            </button>
          </div>
          <a
            href={versionedUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => useMomentsStore.getState().recordResumeConsumed()}
            className="px-2.5 py-1 rounded-[7px] bg-black/7 dark:bg-white/12 hover:bg-black/12 text-[11.5px] font-medium flex items-center gap-1"
          >
            <ExternalLink className="w-3 h-3" />
            <span>Open PDF</span>
          </a>
          <a
            href={downloadUrl}
            download={resumeFilename}
            onClick={() => useMomentsStore.getState().recordResumeConsumed()}
            className="px-2.5 py-1 rounded-[7px] bg-[#007aff] text-white hover:opacity-95 text-[11.5px] font-medium flex items-center gap-1"
          >
            <Download className="w-3 h-3" />
            <span>Download</span>
          </a>
        </div>
      </div>

      {viewMode === "pdf" ? (
        <div className="flex-1 min-h-0 flex flex-col bg-neutral-100 dark:bg-[#1a1d26]">
          <iframe
            key={versionedUrl}
            src={`${versionedUrl}#view=FitH`}
            title={resumeFilename}
            className="w-full h-[65vh] min-h-[420px] group-data-[maximized=true]/win:h-full flex-1 border-0"
          />
        </div>
      ) : (
        /* Structured Resume Sheet */
        <div className="p-6 os-scroll overflow-y-auto space-y-5 max-h-[65vh] group-data-[maximized=true]/win:max-h-none flex-1">
          <div className="border-b border-[var(--os-separator)] pb-4">
            <h3 className="text-[20px] font-bold">{displayName}</h3>
            <p className="text-[13px] text-[#007aff] font-medium">{displayTitle}</p>
            <p className="text-[12px] opacity-65 mt-1">
              {[displayLocation, displayEmail, displayPhone, displayWebsite].filter(Boolean).join(" · ")}
            </p>
          </div>

          <div>
            <h4 className="text-[12px] font-bold uppercase tracking-wider opacity-60 mb-2">
              Experience
            </h4>
            <div className="space-y-3">
              {experiences.map((exp) => {
                const title = exp.jobTitle || exp.role;
                const period =
                  exp.period ||
                  `${exp.startDate || ""}${exp.isCurrent ? " – Present" : exp.endDate ? ` – ${exp.endDate}` : ""}`;
                const bullets = exp.responsibilities || exp.highlights || [];
                return (
                  <div key={exp.id}>
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-[13px] font-semibold">
                        {title} · {exp.company}
                      </span>
                      <span className="text-[11px] opacity-60">{period}</span>
                    </div>
                    {exp.description && bullets.length === 0 && (
                      <p className="text-[12px] opacity-80 mt-1">{exp.description}</p>
                    )}
                    {bullets.length > 0 && (
                      <ul className="list-disc pl-4 mt-1 space-y-0.5 text-[12px] opacity-80">
                        {bullets.map((h, i) => (
                          <li key={i}>{h}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div>
            <h4 className="text-[12px] font-bold uppercase tracking-wider opacity-60 mb-2">
              Education
            </h4>
            <div className="space-y-2">
              {educations.map((edu) => {
                const period =
                  edu.period ||
                  [edu.startYear, edu.endYear].filter(Boolean).join(" – ");
                return (
                  <div key={edu.id} className="flex items-baseline justify-between gap-2">
                    <div>
                      <div className="text-[13px] font-semibold">
                        {edu.degree}
                        {edu.fieldOfStudy ? ` — ${edu.fieldOfStudy}` : ""}
                      </div>
                      <div className="text-[11.5px] opacity-70">
                        {edu.institution}
                        {edu.grade ? ` · ${edu.grade}` : ""}
                      </div>
                    </div>
                    <span className="text-[11px] opacity-60 shrink-0">{period}</span>
                  </div>
                );
              })}
            </div>
          </div>

          <div>
            <h4 className="text-[12px] font-bold uppercase tracking-wider opacity-60 mb-2">
              Achievements
            </h4>
            <ul className="list-disc pl-4 space-y-1 text-[12px] opacity-85">
              {ACHIEVEMENTS_ITEMS.map((ach) => (
                <li key={ach.id}>
                  <a
                    href={ach.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:underline text-[#007aff]"
                  >
                    {ach.title}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="text-[12px] font-bold uppercase tracking-wider opacity-60 mb-2">
              Core Technologies
            </h4>
            <div className="flex flex-wrap gap-1.5">
              {stackGroups.flatMap((g) => g.items || []).map((skill) => (
                <span
                  key={skill}
                  className="text-[11px] px-2 py-0.5 rounded bg-black/7 dark:bg-white/10 font-medium"
                >
                  {skill}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}
    </WindowFrame>
  );
}
