import { blogPosts, techStack } from "../../../constants/index.js";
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
      title: "GitHub — Souravgne",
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
    leetcode: {
      id: "leetcode",
      title: "LeetCode — Half-Engineer",
      url: OWNER_PROFILE.leetcode,
      favicon: "/icons/leetcode.svg",
      category: "Coding",
    },
    portfolio: {
      id: "portfolio",
      title: "Sourav Dubey — sourav.frpc.tech",
      url: "portfolio://about",
      externalUrl: OWNER_PROFILE.website,
      favicon: "/macbook.png",
      category: "Portfolio",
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
      liveUrl: null,
      repoUrl: OWNER_PROFILE.github,
      documentUrl: null,
      favicon: "/images/apps/jikeleza/app-icon.png",
      previewImage: "/images/jikeleza%20cover%20.png",
      techStack: ["React Native", "TypeScript", "Zustand", "Socket.io", "Google Maps APIs"],
      summary:
        "Dual-interface Rider and Driver ride-hailing mobile app with real-time Socket.io tracking, Google Maps APIs, iKhokha payments, and Reanimated.",
      highlights: [
        "Dual-interface Rider and Driver apps using React Native, TypeScript, and Zustand.",
        "Real-time live location syncing and instant driver-rider matching via Socket.io and Google Maps APIs.",
        "Secure iKhokha payment gateway integration, P2P wallet transfers, and OTP-based ride verification.",
      ],
      aliases: ["jikeleza", "jikeleza.app"],
    },
    {
      id: "ek-pehal",
      title: "Ek Pehal",
      subtitle: "Civic Social Platform — Voice of Nation",
      category: "Mobile Apps",
      tabGroup: "mobile-apps",
      internalUrl: "portfolio://projects/ek-pehal",
      liveUrl: "https://apps.apple.com/in/app/ek-pehal/id6781161002",
      repoUrl: OWNER_PROFILE.github,
      documentUrl: null,
      favicon: "/images/apps/swairaj/app-icon.png",
      previewImage: "/images/ek%20pehal%20cover.png",
      techStack: ["React Native", "TypeScript", "Zustand", "TanStack Query", "Firebase Auth"],
      summary:
        "Civic engagement & governance mobile app built with React Native, TypeScript, Zustand, TanStack Query, Firebase Auth, and FlashList.",
      highlights: [
        "Dynamic civic feeds and governance tracking aggregating official public records and leader profiles.",
        "Secure user authentication and anonymous civic reporting workflows via Firebase Auth.",
      ],
      aliases: ["ek pehal", "ek-pehal", "ekpehal", "swairaj"],
    },
    {
      id: "faceonn",
      title: "Faceonn",
      subtitle: "HD Video Conferencing & Collaboration Platform",
      category: "Full Stack",
      tabGroup: "full-stack",
      internalUrl: "portfolio://projects/faceonn",
      liveUrl: "https://faceonn.com",
      repoUrl: OWNER_PROFILE.github,
      documentUrl: null,
      favicon: "/images/apps/faceonn/app-icon.png",
      previewImage: "/images/faceonn%20cover.png.png",
      techStack: ["React", "TypeScript", "WebRTC", "Node.js", "PostgreSQL", "Docker"],
      demoCredentials: {
        email: "demo@gmail.com",
        password: "demo@123",
      },
      summary:
        "Full-stack video conferencing and virtual meeting platform at faceonn.com featuring HD WebRTC rooms, scheduled meetings, host moderation, screen sharing, and an enterprise admin control center.",
      highlights: [
        "Real-time multi-party HD video/audio rooms, screen sharing, and live chat powered by WebRTC.",
        "Meeting scheduling, persistent room links, waiting rooms, passcodes, and host session controls.",
        "Full authentication, user directory, billing, and real-time operational telemetry backend.",
      ],
      aliases: ["faceonn", "faceonn.com", "https://faceonn.com"],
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
    avatar: profile?.profileAvatar || profile?.profileImage || "/images/profile.png",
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
        .map((p) => {
          const slugId = p.slug || p.id;
          const staticFallback = portfolioResources.projects.find(
            (sp) => sp.id === slugId
          );
          return {
            id: slugId,
            title: p.name || p.title,
            subtitle: p.category || staticFallback?.subtitle || "Portfolio Project",
            category: p.category || "Full Stack",
            summary: p.shortDescription || p.summary || p.detailedDescription || "",
            techStack: p.technologies || p.techStack || [],
            highlights: p.keyFeatures || p.highlights || [],
            liveUrl: p.liveUrl || staticFallback?.liveUrl || null,
            repoUrl: p.githubUrl || p.repoUrl || null,
            internalUrl: `portfolio://projects/${slugId}`,
            previewImage:
              p.coverImageUrl ||
              p.thumbnailUrl ||
              p.previewImage ||
              staticFallback?.previewImage ||
              "/images/project-1.png",
            favicon: p.logoUrl || p.favicon || staticFallback?.favicon || "/images/folder.png",
            demoCredentials: staticFallback?.demoCredentials || null,
            aliases: [
              (slugId || "").toLowerCase(),
              (p.name || p.title || "").toLowerCase(),
              ...(staticFallback?.aliases || []),
            ].filter(Boolean),
          };
        })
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
    if (input === proj.internalUrl) {
      return {
        url: proj.internalUrl,
        title: `${proj.title} — ${res.owner.name}`,
        favicon: proj.favicon,
        pageType: "portfolio",
        resource: proj,
      };
    }
    if (input === proj.id || proj.aliases.includes(input)) {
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
