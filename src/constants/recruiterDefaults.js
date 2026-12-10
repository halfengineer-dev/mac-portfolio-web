import { ACHIEVEMENTS_ITEMS, OWNER_PROFILE } from "./systemData.js";

export const DEFAULT_RECRUITER_SECTIONS = [
  {
    id: "hero",
    label: "Hero",
    heading: OWNER_PROFILE.name,
    description: "Identity, availability, and direct actions",
    enabled: true,
    order: 0,
  },
  {
    id: "summary",
    label: "Overview",
    heading: "Professional Overview",
    description: "Engineering focus, capabilities, and product experience",
    enabled: true,
    order: 1,
  },
  {
    id: "skills",
    label: "Skills",
    heading: "Technical Skills",
    description: "Production technologies grouped by engineering domain",
    enabled: true,
    order: 2,
  },
  {
    id: "experience",
    label: "Experience",
    heading: "Professional Experience",
    description: "Work history and production engineering contributions",
    enabled: true,
    order: 3,
  },
  {
    id: "projects",
    label: "Projects",
    heading: "Featured Projects",
    description: "Production applications and interactive architecture case studies",
    enabled: true,
    order: 4,
  },
  {
    id: "education",
    label: "Education",
    heading: "Education",
    description: "Academic foundation in Computer Science and Engineering",
    enabled: true,
    order: 5,
  },
  {
    id: "achievements",
    label: "Highlights",
    heading: "Engineering Highlights",
    description: "Verified competitive programming and technical milestones",
    enabled: true,
    order: 6,
  },
  {
    id: "resume",
    label: "Resume",
    heading: "My Resume",
    description: "Latest published CV and downloadable Professional Profile",
    enabled: true,
    order: 7,
  },
  {
    id: "contact",
    label: "Contact",
    heading: "Let's Build Something Together.",
    description: "Direct communication channels and hiring inquiry form",
    enabled: true,
    order: 8,
  },
];

export function buildDefaultRecruiterModeConfig({ profile = null, aboutMeta = null, projects = [] } = {}) {
  const headline =
    profile?.shortHeadline ||
    profile?.professionalTitle ||
    "Full Stack Developer · App Developer · Blockchain Enthusiast";
  const summary =
    aboutMeta?.shortIntroduction ||
    profile?.shortIntroduction ||
    "Software Engineer shipping production web, mobile, and Web3 applications across e-commerce, mobility, civic platforms, and real-time collaboration.";

  const mappedStatus =
    profile?.availabilityStatus === "busy"
      ? "currently-employed"
      : profile?.availabilityStatus === "unavailable"
      ? "not-actively-looking"
      : "open-to-opportunities";

  const verifiedAchievements = ACHIEVEMENTS_ITEMS.map((ach) => ({
    id: ach.id,
    title: ach.title,
    metric:
      ach.id === "ach-1"
        ? "Rank 805 / 29,608"
        : ach.id === "ach-2"
        ? "1657 Max Rating"
        : ach.id === "ach-3"
        ? "800+ Solved"
        : "Specialist",
    description: `${ach.platform} verified milestone`,
    supportingExplanation: "",
    relatedProject: "",
    evidenceUrl: ach.url,
    category: "Competitive Programming",
    visible: true,
  }));

  return {
    enabled: true,
    pageTitle: `${profile?.fullName || OWNER_PROFILE.name} — Recruiter Profile`,
    headline,
    summary,
    profileImage: profile?.profileImage || profile?.profileAvatar || "/images/profile.png",
    availabilityStatus: mappedStatus,
    availabilityLabel: profile?.currentProfessionalStatus || "Open to Opportunities",
    preferredEmploymentTypes: ["Full-time", "Contract", "Remote"],
    showLocation: true,
    yearsOfExperience: "",
    primaryFocus: "Full Stack Web & Cross-Platform Mobile Engineering",
    specializations: [
      "React.js & TypeScript Web Apps",
      "React Native Mobile Systems",
      "Bun.js, Elysia.js & Node.js APIs",
      "Real-time WebSockets & WebRTC",
      "Web3 / EVM Wallets (Ethers.js & Viem)",
    ],
    industries: [
      "Mobility & Ride-Hailing",
      "Civic Social Platforms",
      "Real-Time Video Conferencing",
      "E-Commerce & LIMS",
      "Web3 & Digital Wallets",
    ],
    careerInterests: [
      "Product Engineering",
      "Mobile Architecture",
      "High-Throughput Backend Systems",
      "Real-Time Collaboration Tools",
    ],
    sections: DEFAULT_RECRUITER_SECTIONS.map((s) => ({ ...s })),
    featuredProjectIds: projects.map((p) => p.id),
    featuredSkillIds: [],
    hiddenExperienceIds: [],
    achievements: verifiedAchievements,
    showContactForm: true,
    preferredContactMethod: profile?.preferredContactMethod || "Email",
    contactSectionHeading: "Let's Build Something Together.",
    contactSectionSubheading:
      "Reach out directly for full-time engineering roles, technical leadership, or product builds.",
    defaultTheme: "auto",
    accentColor: "blue",
    profilePresentation: "elevated-card",
    sectionLayout: "spacious",
    seo: {
      pageTitle: `${profile?.fullName || OWNER_PROFILE.name} — Software Engineer & Full Stack Developer`,
      metaDescription:
        "Recruiter-ready engineering profile of Sourav Dubey: Full Stack, React Native, real-time systems, production projects, and downloadable resume.",
      ogImage: "/images/profile.png",
    },
  };
}

export function normalizeRecruiterModeConfig(raw, context = {}) {
  const defaults = buildDefaultRecruiterModeConfig(context);
  if (!raw || typeof raw !== "object") return defaults;

  const sectionMap = new Map(defaults.sections.map((s) => [s.id, { ...s }]));
  const incomingSections = Array.isArray(raw.sections) ? raw.sections : [];
  const mergedSections = [];
  const seen = new Set();

  for (const sec of incomingSections) {
    if (!sec || !sectionMap.has(sec.id) || seen.has(sec.id)) continue;
    seen.add(sec.id);
    const base = sectionMap.get(sec.id);
    mergedSections.push({
      ...base,
      label: typeof sec.label === "string" && sec.label.trim() ? sec.label : base.label,
      heading: typeof sec.heading === "string" && sec.heading.trim() ? sec.heading : base.heading,
      description: typeof sec.description === "string" ? sec.description : base.description,
      enabled: typeof sec.enabled === "boolean" ? sec.enabled : base.enabled,
      order: Number.isFinite(Number(sec.order)) ? Number(sec.order) : mergedSections.length,
    });
  }
  for (const base of defaults.sections) {
    if (!seen.has(base.id)) {
      mergedSections.push({ ...base, order: mergedSections.length });
    }
  }
  mergedSections.sort((a, b) => a.order - b.order);

  return {
    ...defaults,
    ...raw,
    enabled: typeof raw.enabled === "boolean" ? raw.enabled : defaults.enabled,
    showLocation: typeof raw.showLocation === "boolean" ? raw.showLocation : defaults.showLocation,
    showContactForm:
      typeof raw.showContactForm === "boolean" ? raw.showContactForm : defaults.showContactForm,
    preferredEmploymentTypes: Array.isArray(raw.preferredEmploymentTypes)
      ? raw.preferredEmploymentTypes
      : defaults.preferredEmploymentTypes,
    specializations: Array.isArray(raw.specializations)
      ? raw.specializations
      : defaults.specializations,
    industries: Array.isArray(raw.industries) ? raw.industries : defaults.industries,
    careerInterests: Array.isArray(raw.careerInterests)
      ? raw.careerInterests
      : defaults.careerInterests,
    featuredProjectIds: Array.isArray(raw.featuredProjectIds)
      ? raw.featuredProjectIds
      : defaults.featuredProjectIds,
    featuredSkillIds: Array.isArray(raw.featuredSkillIds)
      ? raw.featuredSkillIds
      : defaults.featuredSkillIds,
    hiddenExperienceIds: Array.isArray(raw.hiddenExperienceIds)
      ? raw.hiddenExperienceIds
      : defaults.hiddenExperienceIds,
    achievements: Array.isArray(raw.achievements) ? raw.achievements : defaults.achievements,
    sections: mergedSections,
    seo: {
      ...defaults.seo,
      ...(raw.seo && typeof raw.seo === "object" ? raw.seo : {}),
    },
  };
}
