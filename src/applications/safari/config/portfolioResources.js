import { blogPosts, socials, techStack } from "../../../constants/index.js";
import { EDUCATION_ITEMS, EXPERIENCE_ITEMS, OWNER_PROFILE } from "../../../constants/systemData.js";
import { getCmsRuntimeData } from "../../../store/cmsRuntimeBridge.js";

/**
 * Centralized Portfolio Resource Registry for Safari.
 *
 * Update `resume.url` or any project's `liveUrl` / `documentUrl` / `favicon`
 * here to automatically make it browsable inside Safari, Start Page Favorites,
 * Bookmarks, Tab Groups, Finder, and Spotlight.
 *
 * Leave `liveUrl: null` if a project does not yet have a public deployment URL;
 * Safari will render its rich internal `portfolio://projects/<id>` page instead
 * of inventing a fake URL.
 */
export const portfolioResources = {
  owner: OWNER_PROFILE,
  techStack,
  experience: EXPERIENCE_ITEMS,
  education: EDUCATION_ITEMS,
  articles: blogPosts,

  resume: {
    id: "resume",
    title: "Sourav Dubey — Resume",
    subtitle: "Curriculum Vitae (PDF)",
    type: "pdf",
    url: "/files/resume.pdf",
    internalUrl: "portfolio://resume",
    favicon: "/images/pdf.png",
    downloadFilename: "Sourav_Dubey_Resume.pdf",
    aliases: ["resume", "cv", "resume.pdf", "sourav_dubey_resume.pdf", "/files/resume.pdf"],
  },

  profiles: {
    github: {
      id: "github",
      title: "GitHub — souravdubey",
      url: OWNER_PROFILE.github,
      favicon: "/icons/github.svg",
      category: "Social",
    },
    linkedin: {
      id: "linkedin",
      title: "LinkedIn — Sourav Dubey",
      url: OWNER_PROFILE.linkedin,
      favicon: "/icons/linkedin.svg",
      category: "Social",
    },
    portfolio: {
      id: "portfolio",
      title: "Sourav Dubey — Portfolio",
      url: "portfolio://about",
      externalUrl: OWNER_PROFILE.website,
      favicon: "/macbook.png",
      category: "Portfolio",
    },
    twitter: {
      id: "twitter",
      title: "X / Twitter — souravdubey",
      url: socials.find((s) => s.id === 3)?.link || "https://x.com/souravdubey",
      favicon: "/icons/twitter.svg",
      category: "Social",
    },
  },

  pages: [
    {
      id: "about",
      title: "About Sourav Dubey",
      internalUrl: "portfolio://about",
      favicon: "/macbook.png",
      description: `${OWNER_PROFILE.role} based in ${OWNER_PROFILE.location}.`,
      aliases: ["about", "about me", "bio", "sourav", "sourav dubey"],
    },
    {
      id: "projects",
      title: "Projects — Sourav Dubey",
      internalUrl: "portfolio://projects",
      favicon: "/images/folder.png",
      description: "Mobile Apps, Full Stack Platforms, Blockchain & Personal Projects.",
      aliases: ["projects", "work", "portfolio projects"],
    },
    {
      id: "contact",
      title: "Contact — Sourav Dubey",
      internalUrl: "portfolio://contact",
      favicon: "/images/contact.png",
      description: `Reach out via ${OWNER_PROFILE.email}, GitHub, or LinkedIn.`,
      aliases: ["contact", "hire", "email"],
    },
    {
      id: "articles",
      title: "Engineering Notes & Case Studies",
      internalUrl: "portfolio://articles",
      favicon: "/images/safari.png",
      description: "Deep dives on React Native, Web3 Smart Contracts, and GSAP UI engineering.",
      aliases: ["articles", "blog", "notes", "writing"],
    },
  ],

  projects: [
    {
      id: "jikeleza",
      title: "Jikeleza",
      subtitle: "Cross-Platform Mobility & Commute Ecosystem",
      category: "Mobile Apps",
      tabGroup: "mobile-apps",
      internalUrl: "portfolio://projects/jikeleza",
      liveUrl: null, // Configure real deployed URL here when ready (e.g. "https://jikeleza.app")
      repoUrl: OWNER_PROFILE.github,
      documentUrl: null,
      favicon: "/images/safari.png",
      previewImage: "/images/project-3.png",
      techStack: ["React Native", "Expo", "TypeScript", "Node.js", "PostgreSQL"],
      summary:
        "Cross-platform mobile & web mobility platform with 60 FPS map gestures, live route tracking, and offline-resilient booking queues.",
      highlights: [
        "Real-time GPS route updates and driver/rider state synchronization over WebSockets.",
        "Offline-first booking & mutation queue for unreliable mobile network conditions.",
        "Node.js + PostgreSQL backend with role-based trip workflows.",
      ],
      aliases: ["jikeleza", "jikeleza.app"],
    },
    {
      id: "faceonn",
      title: "Faceonn",
      subtitle: "Social & Interactive Media Experience",
      category: "Mobile Apps",
      tabGroup: "mobile-apps",
      internalUrl: "portfolio://projects/faceonn",
      liveUrl: null, // Configure real deployed URL here when ready
      repoUrl: OWNER_PROFILE.github,
      documentUrl: null,
      favicon: "/images/safari.png",
      previewImage: "/images/gal1.png",
      techStack: ["React Native", "TypeScript", "Node.js", "REST APIs"],
      summary:
        "Mobile-first social and interactive media application focused on responsive feeds, low-latency media delivery, and intuitive onboarding.",
      highlights: [
        "Smooth feed virtualization and media preloading on iOS & Android.",
        "Modular authentication, profile management, and real-time notifications.",
      ],
      aliases: ["faceonn"],
    },
    {
      id: "ek-pehal",
      title: "Ek Pehal",
      subtitle: "Community Initiative & Impact Web Platform",
      category: "Full Stack",
      tabGroup: "full-stack",
      internalUrl: "portfolio://projects/ek-pehal",
      liveUrl: null, // Configure real deployed URL here when ready
      repoUrl: OWNER_PROFILE.github,
      documentUrl: null,
      favicon: "/images/safari.png",
      previewImage: "/images/gal4.png",
      techStack: ["React", "Next.js", "Tailwind CSS", "Node.js"],
      summary:
        "Full-stack web platform built to coordinate community outreach, volunteer drives, and transparent program updates.",
      highlights: [
        "Accessible responsive design across desktop and mobile devices.",
        "Structured event & initiative catalog with fast page transitions.",
      ],
      aliases: ["ek pehal", "ek-pehal", "ekpehal"],
    },
    {
      id: "myastalife",
      title: "MyAstaLife",
      subtitle: "Wellness & Lifestyle Digital Platform",
      category: "Full Stack",
      tabGroup: "full-stack",
      internalUrl: "portfolio://projects/myastalife",
      liveUrl: null, // Configure real deployed URL here when ready
      repoUrl: OWNER_PROFILE.github,
      documentUrl: null,
      favicon: "/images/safari.png",
      previewImage: "/images/blog3.png",
      techStack: ["React", "TypeScript", "Node.js", "MongoDB"],
      summary:
        "Full-stack wellness and lifestyle web application featuring guided user journeys, personalized dashboards, and modular API services.",
      highlights: [
        "Clean component architecture with role-aware user accounts.",
        "Responsive dashboard layout optimized for mobile and tablet browsers.",
      ],
      aliases: ["myastalife", "my asta life"],
    },
    {
      id: "swairaj",
      title: "Swairaj",
      subtitle: "Digital Product & Commerce Experience",
      category: "Full Stack",
      tabGroup: "full-stack",
      internalUrl: "portfolio://projects/swairaj",
      liveUrl: null, // Configure real deployed URL here when ready
      repoUrl: OWNER_PROFILE.github,
      documentUrl: null,
      favicon: "/images/safari.png",
      previewImage: "/images/blog1.png",
      techStack: ["Next.js", "TypeScript", "Tailwind CSS", "PostgreSQL"],
      summary:
        "Modern full-stack web experience engineered for fast discovery, clean product storytelling, and seamless checkout/inquiry flows.",
      highlights: [
        "Server-rendered pages tuned for Core Web Vitals and SEO.",
        "Clean data modeling and responsive catalog browsing.",
      ],
      aliases: ["swairaj"],
    },
    {
      id: "chainvault",
      title: "ChainVault DeFi",
      subtitle: "Decentralized Multi-Sig Vault & Token Analytics dApp",
      category: "Blockchain",
      tabGroup: "blockchain",
      internalUrl: "portfolio://projects/chainvault",
      liveUrl: null, // Configure real deployed URL here when ready
      repoUrl: OWNER_PROFILE.github,
      documentUrl: null,
      favicon: "/images/safari.png",
      previewImage: "/images/project-2.png",
      techStack: ["Solidity", "Next.js", "TypeScript", "ethers.js", "Tailwind CSS"],
      summary:
        "Non-custodial treasury & smart contract interaction interface on EVM networks with multi-signature approval workflows and gas previews.",
      highlights: [
        "Solidity multi-sig approval guards and real-time on-chain event indexing.",
        "Type-safe ethers.js wallet integration and transaction state clarity.",
      ],
      aliases: ["chainvault", "chainvault defi", "chainvault.eth"],
    },
    {
      id: "ai-resume-analyzer",
      title: "AI Resume Analyzer",
      subtitle: "ATS Keyword & Resume Impact Scorer",
      category: "Personal Projects",
      tabGroup: "personal",
      internalUrl: "portfolio://projects/ai-resume-analyzer",
      liveUrl: null, // Configure real deployed URL here when ready
      repoUrl: OWNER_PROFILE.github,
      documentUrl: "/files/resume.pdf",
      favicon: "/images/safari.png",
      previewImage: "/images/project-1.png",
      techStack: ["Next.js", "React", "TypeScript", "Tailwind CSS", "Node.js"],
      summary:
        "AI-powered ATS keyword analysis and resume impact diagnostic tool built with Next.js and TypeScript.",
      highlights: [
        "Instant structured feedback on keyword coverage and section clarity.",
        "Fast server-side rendering and clean diagnostic visual breakdown.",
      ],
      aliases: ["ai resume analyzer", "resume-analyzer", "resume-analyzer.dev"],
    },
  ],

  documents: [
    {
      id: "doc-resume",
      title: "Sourav_Dubey_Resume.pdf",
      type: "PDF Document",
      url: "/files/resume.pdf",
      internalUrl: "portfolio://resume",
      sizeLabel: "108 KB",
    },
  ],
};

export function getDynamicPortfolioResources(cmsOverride = null) {
  const cms = cmsOverride || getCmsRuntimeData();
  if (!cms) return portfolioResources;

  const profile = cms.profile;
  const owner = {
    ...OWNER_PROFILE,
    name: profile?.fullName || OWNER_PROFILE.name,
    role: profile?.professionalTitle || profile?.shortHeadline || OWNER_PROFILE.role,
    roles:
      profile?.hero?.professionLabels?.length > 0
        ? profile.hero.professionLabels
        : OWNER_PROFILE.roles,
    location: profile?.location || OWNER_PROFILE.location,
    timezone: profile?.timezone || OWNER_PROFILE.timezone,
    email: profile?.showEmailPublic === false ? "" : profile?.email || OWNER_PROFILE.email,
    website: profile?.website || OWNER_PROFILE.website,
    availability: profile?.currentProfessionalStatus || OWNER_PROFILE.availability,
    avatar: profile?.profileAvatar || profile?.profileImage || "/images/adrian.jpg",
  };

  const liveExperience =
    cms.experiences?.length > 0
      ? cms.experiences.map((e) => ({
          ...e,
          role: e.jobTitle || e.role,
          period:
            e.period ||
            `${e.startDate || ""}${e.isCurrent ? " – Present" : e.endDate ? ` – ${e.endDate}` : ""}`,
          highlights: e.responsibilities || e.highlights || [],
        }))
      : EXPERIENCE_ITEMS;

  const liveProjects =
    cms.projects?.length > 0
      ? cms.projects
          .filter((p) => p.visible !== false && p.showInListing !== false)
          .map((p) => ({
            id: p.slug || p.id,
            title: p.name || p.title,
            subtitle: p.category || "Portfolio Project",
            category: p.category || "Full Stack",
            summary: p.shortDescription || p.summary || p.detailedDescription || "",
            techStack: p.technologies || p.techStack || [],
            highlights: p.keyFeatures || p.highlights || [],
            liveUrl: p.liveUrl || null,
            repoUrl: p.githubUrl || p.repoUrl || null,
            internalUrl: `portfolio://projects/${p.slug || p.id}`,
            previewImage: p.coverImageUrl || p.thumbnailUrl || p.previewImage || "/images/project-1.png",
            favicon: p.logoUrl || p.favicon || "/images/folder.png",
            aliases: [
              (p.slug || p.id || "").toLowerCase(),
              (p.name || p.title || "").toLowerCase(),
            ].filter(Boolean),
          }))
      : portfolioResources.projects;

  const rawResumeUrl = cms.activeResume?.publicUrl || portfolioResources.resume.url;
  const versionedResumeUrl = cms.activeResume?.id
    ? `${rawResumeUrl}${rawResumeUrl.includes("?") ? "&" : "?"}v=${encodeURIComponent(cms.activeResume.id)}`
    : rawResumeUrl;

  const liveResume = {
    ...portfolioResources.resume,
    title: cms.activeResume?.displayName
      ? `${owner.name} — ${cms.activeResume.displayName}`
      : `${owner.name} — Resume`,
    url: versionedResumeUrl,
    downloadFilename:
      cms.activeResume?.displayName ||
      cms.activeResume?.originalFilename ||
      portfolioResources.resume.downloadFilename,
  };

  return {
    ...portfolioResources,
    owner,
    techStack: cms.techStack?.length > 0 ? cms.techStack : techStack,
    experience: liveExperience,
    education: cms.educations?.length > 0 ? cms.educations : EDUCATION_ITEMS,
    articles: cms.articles?.length > 0 ? cms.articles : blogPosts,
    resume: liveResume,
    projects: liveProjects,
  };
}

export function getProjectById(id, cmsOverride = null) {
  if (!id) return null;
  const clean = String(id).trim().toLowerCase();
  const res = getDynamicPortfolioResources(cmsOverride);
  return res.projects.find((p) => p.id.toLowerCase() === clean) || null;
}

export function resolvePortfolioShortcut(rawInput) {
  const input = String(rawInput || "").trim().toLowerCase();
  if (!input) return null;
  const res = getDynamicPortfolioResources();

  if (res.resume.aliases.includes(input) || input === "portfolio://resume") {
    return {
      url: "portfolio://resume",
      title: res.resume.title,
      favicon: res.resume.favicon,
      pageType: "pdf",
      resource: res.resume,
    };
  }

  for (const page of res.pages) {
    if (input === page.internalUrl || page.aliases.includes(input)) {
      return {
        url: page.internalUrl,
        title: page.title,
        favicon: page.favicon,
        pageType: "portfolio",
        resource: page,
      };
    }
  }

  for (const proj of res.projects) {
    if (
      input === proj.internalUrl ||
      input === proj.id ||
      proj.aliases.includes(input)
    ) {
      const targetUrl = proj.liveUrl || proj.internalUrl;
      return {
        url: targetUrl,
        title: `${proj.title} — ${res.owner.name}`,
        favicon: proj.favicon,
        pageType: proj.liveUrl ? "external" : "portfolio",
        resource: proj,
      };
    }
  }

  return null;
}

export function getAllSearchablePortfolioEntries() {
  const res = getDynamicPortfolioResources();
  const entries = [
    {
      id: "res-resume",
      title: res.resume.title,
      url: res.resume.internalUrl,
      subtitle: "View & Download PDF Resume",
      favicon: res.resume.favicon,
      kind: "portfolio",
    },
    ...res.pages.map((p) => ({
      id: `res-page-${p.id}`,
      title: p.title,
      url: p.internalUrl,
      subtitle: p.description,
      favicon: p.favicon,
      kind: "portfolio",
    })),
    ...res.projects.map((proj) => ({
      id: `res-proj-${proj.id}`,
      title: `${proj.title} (${proj.category})`,
      url: proj.liveUrl || proj.internalUrl,
      subtitle: proj.summary,
      favicon: proj.favicon,
      kind: "portfolio",
    })),
  ];
  return entries;
}
