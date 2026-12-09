import { Download, ExternalLink } from "lucide-react";
import { OWNER_PROFILE, EXPERIENCE_ITEMS, EDUCATION_ITEMS } from "../../constants/systemData";
import { techStack } from "#constants";
import WindowFrame from "./WindowFrame";

export default function ResumeWindow() {
  return (
    <WindowFrame
      windowId="resume"
      title="Preview — Sourav_Dubey_Resume.pdf"
      widthClass="w-[min(94vw,680px)]"
      initialPosition={{ top: 64, left: 180 }}
    >
      {/* Toolbar */}
      <div className="px-4 py-2 border-b border-[var(--os-separator)] flex items-center justify-between bg-black/[0.02] dark:bg-white/[0.02] shrink-0">
        <span className="text-[12px] opacity-70">Sourav_Dubey_Resume.pdf</span>
        <div className="flex items-center gap-2">
          <a
            href="/files/resume.pdf"
            target="_blank"
            rel="noopener noreferrer"
            className="px-2.5 py-1 rounded-[7px] bg-black/7 dark:bg-white/12 hover:bg-black/12 text-[11.5px] font-medium flex items-center gap-1"
          >
            <ExternalLink className="w-3 h-3" />
            <span>Open PDF</span>
          </a>
          <a
            href="/files/resume.pdf"
            download="Sourav_Dubey_Resume.pdf"
            className="px-2.5 py-1 rounded-[7px] bg-[#007aff] text-white hover:opacity-95 text-[11.5px] font-medium flex items-center gap-1"
          >
            <Download className="w-3 h-3" />
            <span>Download</span>
          </a>
        </div>
      </div>

      {/* Structured Resume Sheet */}
      <div className="p-6 os-scroll overflow-y-auto space-y-5 max-h-[65vh] group-data-[maximized=true]/win:max-h-none flex-1">
        <div className="border-b border-[var(--os-separator)] pb-4">
          <h3 className="text-[20px] font-bold">{OWNER_PROFILE.name}</h3>
          <p className="text-[13px] text-[#007aff] font-medium">{OWNER_PROFILE.role}</p>
          <p className="text-[12px] opacity-65 mt-1">
            {OWNER_PROFILE.location} · {OWNER_PROFILE.email} · {OWNER_PROFILE.website}
          </p>
        </div>

        <div>
          <h4 className="text-[12px] font-bold uppercase tracking-wider opacity-60 mb-2">
            Experience
          </h4>
          <div className="space-y-3">
            {EXPERIENCE_ITEMS.map((exp) => (
              <div key={exp.id}>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-[13px] font-semibold">
                    {exp.role} · {exp.company}
                  </span>
                  <span className="text-[11px] opacity-60">{exp.period}</span>
                </div>
                <ul className="list-disc pl-4 mt-1 space-y-0.5 text-[12px] opacity-80">
                  {exp.highlights.map((h, i) => (
                    <li key={i}>{h}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div>
          <h4 className="text-[12px] font-bold uppercase tracking-wider opacity-60 mb-2">
            Education
          </h4>
          <div className="space-y-2">
            {EDUCATION_ITEMS.map((edu) => (
              <div key={edu.id} className="flex items-baseline justify-between gap-2">
                <div>
                  <div className="text-[13px] font-semibold">{edu.degree}</div>
                  <div className="text-[11.5px] opacity-70">{edu.institution}</div>
                </div>
                <span className="text-[11px] opacity-60 shrink-0">{edu.period}</span>
              </div>
            ))}
          </div>
        </div>

        <div>
          <h4 className="text-[12px] font-bold uppercase tracking-wider opacity-60 mb-2">
            Core Technologies
          </h4>
          <div className="flex flex-wrap gap-1.5">
            {techStack.flatMap((g) => g.items).map((skill) => (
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
    </WindowFrame>
  );
}
