import type {
  CmsPortfolioPayload,
  ExperienceItem,
  ProjectItem,
  RecruiterAvailabilityCode,
  RecruiterModeConfig,
  RecruiterSectionConfig,
  SkillItem,
} from "../../types/cms";
import { normalizeRecruiterModeConfig } from "../../constants/recruiterDefaults.js";

export function getEffectiveRecruiterConfig(cms: CmsPortfolioPayload): RecruiterModeConfig {
  return normalizeRecruiterModeConfig(cms.recruiterMode, {
    profile: cms.profile,
    aboutMeta: cms.about?.meta,
    projects: cms.projects || [],
  }) as RecruiterModeConfig;
}

export function getAvailabilityMeta(
  code: RecruiterAvailabilityCode | undefined,
  customLabel?: string
): { label: string; dotClass: string; badgeClass: string } {
  switch (code) {
    case "available-freelance":
      return {
        label: customLabel || "Available for Freelance",
        dotClass: "bg-sky-500",
        badgeClass:
          "bg-sky-500/12 text-sky-700 dark:text-sky-300 border-sky-500/25",
      };
    case "currently-employed":
      return {
        label: customLabel || "Currently Employed",
        dotClass: "bg-amber-500",
        badgeClass:
          "bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-500/25",
      };
    case "not-actively-looking":
      return {
        label: customLabel || "Not Actively Looking",
        dotClass: "bg-slate-400",
        badgeClass:
          "bg-slate-500/12 text-slate-700 dark:text-slate-300 border-slate-500/25",
      };
    case "open-to-opportunities":
    default:
      return {
        label: customLabel || "Open to Opportunities",
        dotClass: "bg-emerald-500",
        badgeClass:
          "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/25",
      };
  }
}

export function getOrderedRecruiterSections(
  config: RecruiterModeConfig
): RecruiterSectionConfig[] {
  return [...(config.sections || [])]
    .filter((s) => s.enabled !== false)
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
}

export function getRecruiterProjects(
  cms: CmsPortfolioPayload,
  config: RecruiterModeConfig
): ProjectItem[] {
  const featuredOrder = new Map(
    (config.featuredProjectIds || []).map((id, idx) => [id, idx])
  );
  return (cms.projects || [])
    .filter((p) => {
      if (cms.isPreview) return p.showInRecruiter !== false;
      return p.visible !== false && p.status === "published" && p.showInRecruiter !== false;
    })
    .sort((a, b) => {
      const ia = featuredOrder.has(a.id) ? featuredOrder.get(a.id)! : 999;
      const ib = featuredOrder.has(b.id) ? featuredOrder.get(b.id)! : 999;
      if (ia !== ib) return ia - ib;
      return (a.displayOrder ?? 0) - (b.displayOrder ?? 0);
    });
}

export function getRecruiterExperiences(
  cms: CmsPortfolioPayload,
  config: RecruiterModeConfig
): ExperienceItem[] {
  const hidden = new Set(config.hiddenExperienceIds || []);
  return (cms.experiences || [])
    .filter((e) => {
      if (hidden.has(e.id)) return false;
      if (cms.isPreview) return true;
      return e.visible !== false && e.status === "published";
    })
    .sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0));
}

export function getGroupedRecruiterSkills(
  cms: CmsPortfolioPayload,
  config: RecruiterModeConfig
): Array<{ category: string; items: SkillItem[] }> {
  const featuredSet = new Set(config.featuredSkillIds || []);
  const skills = (cms.skills || [])
    .filter((s) => {
      if (cms.isPreview) return true;
      return s.visible !== false && s.status === "published";
    })
    .sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0));

  if (skills.length === 0 && Array.isArray(cms.techStack) && cms.techStack.length > 0) {
    return cms.techStack.map((grp) => ({
      category: grp.category,
      items: (grp.items || []).map((name, idx) => ({
        id: `stack-${grp.category}-${idx}`,
        name,
        category: grp.category,
        icon: null,
        proficiency: null,
        showProficiency: false,
        description: "",
        displayOrder: idx,
        visible: true,
        status: "published" as const,
      })),
    }));
  }

  const map = new Map<string, SkillItem[]>();
  for (const sk of skills) {
    const arr = map.get(sk.category) || [];
    arr.push({
      ...sk,
      // Highlight featured skills via sorting within category if configured
      displayOrder: featuredSet.has(sk.id) ? -1000 + sk.displayOrder : sk.displayOrder,
    });
    map.set(sk.category, arr);
  }

  return Array.from(map.entries()).map(([category, items]) => ({
    category,
    items: items.sort((a, b) => a.displayOrder - b.displayOrder),
  }));
}

export function getInteractiveEmulatorForProject(
  project: ProjectItem
): "jikeleza" | "swairaj" | null {
  const key = (project.slug || project.id || "").toLowerCase();
  if (key === "jikeleza") return "jikeleza";
  if (key === "ek-pehal" || key === "swairaj") return "swairaj";
  return null;
}

export function buildMailtoUrl(email: string, fullName: string): string {
  if (!email) return "#contact";
  const subject = encodeURIComponent(`Opportunity / Inquiry for ${fullName}`);
  const body = encodeURIComponent(
    `Hi ${fullName.split(" ")[0] || fullName},\n\nI explored your Recruiter Profile and would love to connect regarding an engineering opportunity.\n`
  );
  return `mailto:${encodeURIComponent(email)}?subject=${subject}&body=${body}`;
}

export function formatBytesCompact(bytes?: number | null): string {
  if (!bytes || bytes <= 0) return "";
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function formatShortDate(iso?: string | null): string {
  if (!iso) return "";
  try {
    return new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    }).format(new Date(iso));
  } catch {
    return "";
  }
}

export function getTechBadgeTint(name: string): string {
  const n = name.toLowerCase();
  if (n.includes("react native")) return "text-sky-600 dark:text-sky-300";
  if (n.includes("react")) return "text-cyan-600 dark:text-cyan-300";
  if (n.includes("typescript")) return "text-blue-600 dark:text-blue-300";
  if (n.includes("javascript")) return "text-amber-600 dark:text-amber-300";
  if (n.includes("node") || n.includes("bun") || n.includes("elysia"))
    return "text-emerald-600 dark:text-emerald-300";
  if (n.includes("postgres") || n.includes("sql") || n.includes("redis"))
    return "text-indigo-600 dark:text-indigo-300";
  if (n.includes("solidity") || n.includes("ethers") || n.includes("viem") || n.includes("web3"))
    return "text-violet-600 dark:text-violet-300";
  if (n.includes("docker") || n.includes("linux"))
    return "text-sky-700 dark:text-sky-300";
  return "text-[var(--rec-accent)]";
}

export function classifyContributionLabel(text: string): string | null {
  const t = text.toLowerCase();
  if (t.includes("react native") || t.includes("mobile") || t.includes("ios") || t.includes("android")) {
    return "Mobile Engineering";
  }
  if (t.includes("backend") || t.includes("elysia") || t.includes("bun") || t.includes("api") || t.includes("database")) {
    return "Backend & APIs";
  }
  if (t.includes("architecture") || t.includes("scalable") || t.includes("real-time") || t.includes("socket")) {
    return "Architecture & Scale";
  }
  if (t.includes("payment") || t.includes("auth") || t.includes("transaction") || t.includes("e-commerce")) {
    return "Product Systems";
  }
  if (t.includes("react") || t.includes("frontend") || t.includes("ui")) {
    return "Frontend Engineering";
  }
  return null;
}
