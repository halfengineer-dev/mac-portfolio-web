import {
  ArrowUpRight,
  CheckCircle2,
  Copy,
  ExternalLink,
  FileText,
  FolderGit2,
  Globe,
  KeyRound,
  Mail,
  MapPin,
  Plus,
} from "lucide-react";
import { socials } from "../../../constants/index.js";
import { useDesktopStore } from "../../../store/desktopStore.js";
import { useCmsStore } from "../../../store/cmsStore";
import { getDynamicPortfolioResources, getProjectById } from "../config/portfolioResources.js";
import { useSafariStore } from "../store/safariStore.js";

export default function SafariPortfolioPages({ tab }) {
  const navigate = useSafariStore((s) => s.navigate);
  const startDownload = useSafariStore((s) => s.startDownload);
  const showToast = useDesktopStore((s) => s.showToast);
  const cmsData = useCmsStore((s) => s.data);
  const liveResources = getDynamicPortfolioResources(cmsData);
  const liveSocials =
    cmsData?.socialLinks?.length > 0
      ? cmsData.socialLinks.map((s) => ({
          id: s.id,
          text: s.label || s.text || s.platform,
          link: s.url || s.link,
          icon: s.icon,
          bg: s.bg,
        }))
      : socials;

  const raw = (tab.url || "").replace(/^portfolio:\/\//i, "");
  const [section, subId] = raw.split("/").filter(Boolean);

  if (section === "projects" && subId) {
    const project = getProjectById(subId, cmsData);
    if (!project) {
      return (
        <div className="flex-1 p-8 text-center space-y-3 overflow-y-auto os-scroll">
          <h2 className="text-[18px] font-bold">Project Not Found</h2>
          <p className="text-[13px] opacity-70">
            No project matched &ldquo;{subId}&rdquo;.
          </p>
          <button
            type="button"
            onClick={() => navigate("portfolio://projects")}
            className="px-4 py-2 rounded-[10px] bg-[#0a84ff] text-white text-[12.5px] font-medium"
          >
            Browse All Projects
          </button>
        </div>
      );
    }

    return (
      <div className="flex-1 overflow-y-auto os-scroll bg-[var(--surface-primary)] p-5 sm:p-8">
        <div className="max-w-3xl mx-auto space-y-6">
          <button
            type="button"
            onClick={() => navigate("portfolio://projects")}
            className="text-[12px] text-[#0a84ff] hover:underline"
          >
            ← All Projects
          </button>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--os-separator)] pb-5">
            <div>
              <span className="text-[11px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#0a84ff]/15 text-[#0a84ff]">
                {project.category}
              </span>
              <h1 className="text-[24px] font-bold mt-2">{project.title}</h1>
              <p className="text-[13.5px] opacity-75 mt-0.5">{project.subtitle}</p>
            </div>

            <div className="flex flex-wrap gap-2 shrink-0">
              {project.liveUrl ? (
                <button
                  type="button"
                  onClick={() => navigate(project.liveUrl)}
                  className="px-3.5 py-2 rounded-[10px] bg-[#0a84ff] text-white text-[12.5px] font-semibold inline-flex items-center gap-1.5"
                >
                  <Globe className="w-3.5 h-3.5" />
                  <span>Open Live Site</span>
                </button>
              ) : (
                <span className="px-3 py-1.5 rounded-[10px] bg-black/5 dark:bg-white/8 text-[11.5px] opacity-75">
                  Live URL ready to configure in portfolioResources.js
                </span>
              )}
              {project.repoUrl && (
                <button
                  type="button"
                  onClick={() => navigate(project.repoUrl)}
                  className="px-3.5 py-2 rounded-[10px] bg-black/8 dark:bg-white/12 hover:bg-black/14 text-[12.5px] font-medium inline-flex items-center gap-1.5"
                >
                  <span>Source / GitHub</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {project.demoCredentials && (
            <div className="p-4 rounded-[14px] border border-indigo-200/80 dark:border-indigo-500/30 bg-indigo-50/70 dark:bg-indigo-950/35 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-1.5 text-[12.5px] font-bold text-indigo-700 dark:text-indigo-200">
                  <KeyRound className="w-4 h-4" />
                  <span>Live Demo Credentials (faceonn.com)</span>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-[12px]">
                  <span className="px-2 py-0.5 rounded bg-white/80 dark:bg-black/30 border border-black/10 dark:border-white/15">
                    Email: <code className="font-mono font-semibold">{project.demoCredentials.email}</code>
                  </span>
                  <span className="px-2 py-0.5 rounded bg-white/80 dark:bg-black/30 border border-black/10 dark:border-white/15">
                    Password: <code className="font-mono font-semibold">{project.demoCredentials.password}</code>
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(project.demoCredentials.email).catch(() => {});
                    showToast("Email Copied", project.demoCredentials.email);
                  }}
                  className="px-2.5 py-1.5 rounded-[8px] bg-white/90 dark:bg-white/10 border border-black/10 dark:border-white/15 text-[11.5px] font-medium inline-flex items-center gap-1"
                >
                  <Copy className="w-3 h-3" /> Copy Email
                </button>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(project.demoCredentials.password).catch(() => {});
                    showToast("Password Copied", project.demoCredentials.password);
                  }}
                  className="px-2.5 py-1.5 rounded-[8px] bg-white/90 dark:bg-white/10 border border-black/10 dark:border-white/15 text-[11.5px] font-medium inline-flex items-center gap-1"
                >
                  <Copy className="w-3 h-3" /> Copy Password
                </button>
              </div>
            </div>
          )}

          {project.previewImage && (
            <div className="rounded-[16px] overflow-hidden border border-[var(--os-separator)] bg-black/5">
              <img
                src={project.previewImage}
                alt={project.title}
                className="w-full max-h-[300px] object-cover"
              />
            </div>
          )}

          <div className="space-y-3">
            <h2 className="text-[14px] font-bold">Overview</h2>
            <p className="text-[13.5px] opacity-85 leading-relaxed">{project.summary}</p>
          </div>

          <div className="space-y-2.5">
            <h2 className="text-[14px] font-bold">Engineering Highlights</h2>
            <ul className="space-y-2">
              {project.highlights.map((h, i) => (
                <li
                  key={i}
                  className="flex items-start gap-2.5 text-[13px] opacity-85"
                >
                  <CheckCircle2 className="w-4 h-4 text-[#34c759] shrink-0 mt-0.5" />
                  <span>{h}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-2">
            <h2 className="text-[14px] font-bold">Tech Stack</h2>
            <div className="flex flex-wrap gap-1.5">
              {project.techStack.map((tech) => (
                <span
                  key={tech}
                  className="px-2.5 py-1 rounded-[8px] bg-black/6 dark:bg-white/10 text-[12px] font-medium"
                >
                  {tech}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (section === "projects") {
    return (
      <div className="flex-1 overflow-y-auto os-scroll bg-[var(--surface-primary)] p-5 sm:p-8">
        <div className="max-w-4xl mx-auto space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-[22px] font-bold">Portfolio Projects</h1>
              <p className="text-[13px] opacity-70">
                First-class internal portfolio browser views — open in current tab or
                separate tabs.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate("portfolio://resume")}
              className="px-3.5 py-2 rounded-[10px] bg-[#0a84ff] text-white text-[12px] font-semibold inline-flex items-center gap-1.5"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>View Resume PDF</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {liveResources.projects.map((proj) => (
              <div
                key={proj.id}
                className="rounded-[16px] border border-[var(--os-separator)] bg-black/[0.02] dark:bg-white/[0.03] overflow-hidden flex flex-col"
              >
                {proj.previewImage && (
                  <img
                    src={proj.previewImage}
                    alt={proj.title}
                    className="w-full h-36 object-cover border-b border-[var(--os-separator)]"
                  />
                )}
                <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10.5px] font-semibold uppercase tracking-wider text-[#0a84ff]">
                        {proj.category}
                      </span>
                      <button
                        type="button"
                        title="Open in new tab"
                        onClick={() =>
                          navigate(proj.liveUrl || proj.internalUrl, { newTab: true })
                        }
                        className="p-1 rounded-[6px] hover:bg-black/8 dark:hover:bg-white/12 text-[11px] flex items-center gap-1 opacity-75 hover:opacity-100"
                      >
                        <Plus className="w-3.5 h-3.5" /> New Tab
                      </button>
                    </div>
                    <h2 className="text-[16px] font-bold mt-1">{proj.title}</h2>
                    <p className="text-[12.5px] opacity-75 mt-1 line-clamp-2">
                      {proj.summary}
                    </p>
                    <div className="flex flex-wrap gap-1 mt-2.5">
                      {proj.techStack.slice(0, 4).map((t) => (
                        <span
                          key={t}
                          className="text-[10.5px] px-2 py-0.5 rounded bg-black/6 dark:bg-white/10"
                        >
                          {t}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 pt-2 border-t border-[var(--os-separator)]">
                    <button
                      type="button"
                      onClick={() => navigate(proj.liveUrl || proj.internalUrl)}
                      className="flex-1 py-1.5 rounded-[9px] bg-[#0a84ff] text-white text-[12px] font-semibold"
                    >
                      Open in Safari
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate(proj.internalUrl)}
                      className="px-3 py-1.5 rounded-[9px] bg-black/7 dark:bg-white/10 text-[12px] font-medium"
                    >
                      Case Study
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (section === "contact") {
    const owner = liveResources.owner;
    return (
      <div className="flex-1 overflow-y-auto os-scroll bg-[var(--surface-primary)] p-5 sm:p-8">
        <div className="max-w-2xl mx-auto space-y-6">
          <div>
            <h1 className="text-[22px] font-bold">Contact {owner.name}</h1>
            <p className="text-[13px] opacity-75 mt-1">
              {owner.availability} · {owner.location}
            </p>
          </div>

          {owner.email && (
            <div className="p-4 rounded-[14px] border border-[var(--os-separator)] bg-black/[0.025] dark:bg-white/[0.04] flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <Mail className="w-4 h-4 text-[#0a84ff] shrink-0" />
                <span className="text-[13.5px] font-medium truncate">{owner.email}</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(owner.email).catch(() => {});
                  showToast("Email Copied", owner.email);
                }}
                className="px-3 py-1.5 rounded-[8px] bg-[#0a84ff] text-white text-[12px] font-medium flex items-center gap-1.5 shrink-0"
              >
                <Copy className="w-3.5 h-3.5" /> Copy
              </button>
            </div>
          )}

          {(owner.phone || owner.website) && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {owner.phone && (
                <div className="p-3.5 rounded-[14px] border border-[var(--os-separator)] bg-black/[0.025] dark:bg-white/[0.04] flex items-center justify-between gap-2">
                  <span className="text-[13px] font-medium truncate">{owner.phone}</span>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(owner.phone).catch(() => {});
                      showToast("Phone Copied", owner.phone);
                    }}
                    className="px-2.5 py-1 rounded-[8px] bg-black/7 dark:bg-white/10 text-[11.5px] font-medium shrink-0"
                  >
                    Copy
                  </button>
                </div>
              )}
              {owner.website && (
                <a
                  href={owner.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-3.5 rounded-[14px] border border-[var(--os-separator)] bg-black/[0.025] dark:bg-white/[0.04] flex items-center justify-between gap-2 hover:border-[#0a84ff]/50"
                >
                  <span className="text-[13px] font-medium truncate">
                    {owner.website.replace(/^https?:\/\//, "")}
                  </span>
                  <ExternalLink className="w-3.5 h-3.5 opacity-70 shrink-0" />
                </a>
              )}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {liveSocials.map((s) => (
              <div
                key={s.id}
                style={{ backgroundColor: s.bg }}
                className="p-4 rounded-[14px] text-white flex items-center justify-between"
              >
                <div className="flex items-center gap-2.5">
                  <img src={s.icon} alt="" className="w-5 h-5" />
                  <span className="font-semibold text-[13.5px]">{s.text}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => navigate(s.link)}
                    className="px-2.5 py-1 rounded-[7px] bg-white/20 hover:bg-white/30 text-[11px] font-medium"
                  >
                    Open
                  </button>
                  <a
                    href={s.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-1.5 rounded-[7px] bg-white/20 hover:bg-white/30"
                    title="Open externally"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (section === "articles") {
    return (
      <div className="flex-1 overflow-y-auto os-scroll bg-[var(--surface-primary)] p-5 sm:p-8">
        <div className="max-w-3xl mx-auto space-y-5">
          <div>
            <h1 className="text-[22px] font-bold">Engineering Writing & Case Studies</h1>
            <p className="text-[13px] opacity-70 mt-0.5">
              Deep dives on React Native, Web3 Smart Contracts, and GSAP UI engineering.
            </p>
          </div>

          <div className="space-y-4">
            {liveResources.articles.map((post) => (
              <article
                key={post.id}
                className="flex flex-col sm:flex-row gap-4 p-4 rounded-[14px] border border-[var(--os-separator)] bg-black/[0.02] dark:bg-white/[0.03]"
              >
                <img
                  src={post.image}
                  alt={post.title}
                  className="w-full sm:w-36 h-32 sm:h-28 rounded-[10px] object-cover shrink-0"
                />
                <div className="flex-1 min-w-0 space-y-1.5">
                  <div className="text-[11px] opacity-55">{post.date}</div>
                  <h2 className="text-[15px] font-semibold leading-snug">{post.title}</h2>
                  <p className="text-[12.5px] opacity-75">{post.summary}</p>
                  <div className="flex items-center gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => navigate(post.link)}
                      className="text-[12px] font-medium text-[#0a84ff] hover:underline inline-flex items-center gap-1"
                    >
                      <span>Open in Safari</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                    <a
                      href={post.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[12px] opacity-65 hover:opacity-100 inline-flex items-center gap-1"
                    >
                      <span>External Tab</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // Default: portfolio://about
  const owner = liveResources.owner;
  return (
    <div className="flex-1 overflow-y-auto os-scroll bg-[var(--surface-primary)] p-5 sm:p-8">
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--os-separator)] pb-5">
          <div className="flex items-center gap-4">
            <img
              src={owner.avatar || "/images/profile.png"}
              alt={owner.name}
              className="w-16 h-16 rounded-full object-cover object-top border border-[var(--os-separator)] shrink-0"
            />
            <div>
              <h1 className="text-[22px] font-bold">{owner.name}</h1>
              <p className="text-[13px] text-[#0a84ff] font-medium">{owner.role}</p>
              <p className="text-[12px] opacity-65 flex items-center gap-1 mt-0.5">
                <MapPin className="w-3.5 h-3.5" /> {owner.location} · {owner.availability}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => navigate("portfolio://resume")}
              className="px-3.5 py-2 rounded-[10px] bg-[#0a84ff] text-white text-[12px] font-semibold inline-flex items-center gap-1.5"
            >
              <FileText className="w-3.5 h-3.5" /> Resume PDF
            </button>
            <button
              type="button"
              onClick={() =>
                startDownload(
                  liveResources.resume.url,
                  liveResources.resume.downloadFilename
                )
              }
              className="px-3 py-2 rounded-[10px] bg-black/7 dark:bg-white/10 text-[12px] font-medium"
            >
              Download CV
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <button
            type="button"
            onClick={() => navigate("portfolio://projects")}
            className="p-3.5 rounded-[13px] border border-[var(--os-separator)] bg-black/[0.02] dark:bg-white/[0.03] text-left hover:border-[#0a84ff]/45"
          >
            <div className="flex items-center gap-2 font-semibold text-[13px]">
              <FolderGit2 className="w-4 h-4 text-[#0a84ff]" />
              <span>{liveResources.projects.length} Projects</span>
            </div>
            <p className="text-[11.5px] opacity-70 mt-1">
              {liveResources.projects.slice(0, 5).map((p) => p.title).join(", ")}.
            </p>
          </button>

          <button
            type="button"
            onClick={() => navigate("portfolio://articles")}
            className="p-3.5 rounded-[13px] border border-[var(--os-separator)] bg-black/[0.02] dark:bg-white/[0.03] text-left hover:border-[#0a84ff]/45"
          >
            <div className="font-semibold text-[13px]">Engineering Notes</div>
            <p className="text-[11.5px] opacity-70 mt-1">
              React Native 60 FPS sync, Solidity security & GSAP choreography.
            </p>
          </button>

          <button
            type="button"
            onClick={() => navigate("portfolio://contact")}
            className="p-3.5 rounded-[13px] border border-[var(--os-separator)] bg-black/[0.02] dark:bg-white/[0.03] text-left hover:border-[#0a84ff]/45"
          >
            <div className="font-semibold text-[13px]">Contact & Socials</div>
            <p className="text-[11.5px] opacity-70 mt-1">
              GitHub, LinkedIn, LeetCode, Code360 &amp; direct email.
            </p>
          </button>
        </div>

        <div className="space-y-3">
          <h2 className="text-[14px] font-bold">Experience</h2>
          <div className="space-y-3">
            {liveResources.experience.map((exp) => (
              <div
                key={exp.id}
                className="p-4 rounded-[13px] border border-[var(--os-separator)] bg-black/[0.015] dark:bg-white/[0.025]"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div className="text-[13.5px] font-semibold">
                    {exp.role} · {exp.company}
                  </div>
                  <span className="text-[11.5px] opacity-60">{exp.period}</span>
                </div>
                <ul className="list-disc pl-4 mt-2 space-y-1 text-[12.5px] opacity-80">
                  {exp.highlights.map((h, i) => (
                    <li key={i}>{h}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-2.5">
          <h2 className="text-[14px] font-bold">Core Tech Stack</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {liveResources.techStack.map((group) => (
              <div
                key={group.category}
                className="p-3 rounded-[12px] border border-[var(--os-separator)]"
              >
                <div className="text-[11.5px] font-semibold opacity-65 mb-1.5">
                  {group.category}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {group.items.map((item) => (
                    <span
                      key={item}
                      className="text-[11.5px] px-2 py-0.5 rounded bg-black/6 dark:bg-white/10 font-medium"
                    >
                      {item}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
