import { getDynamicPortfolioResources } from "../safari/config/portfolioResources";
import { APP_STORE_ITEMS, OWNER_PROFILE } from "../../constants/systemData";

export const APP_STORE_NAV = [
  { id: "discover", label: "Discover" },
  { id: "projects", label: "All Projects" },
  { id: "mobile", label: "Mobile Apps" },
  { id: "fullstack", label: "Full Stack" },
  { id: "system", label: "macOS Apps" },
  { id: "updates", label: "Shipped" },
];

const SYSTEM_APP_META = {
  finder: {
    coverImage: "/images/Golden%20Coastal%20Sunset%20Bridge.png",
    description:
      "Browse Sourav's projects, bio, resume, and interactive portfolio file system with Quick Look, tags, tabs, and ZIP export.",
    highlights: [
      "Full virtual filesystem with Icon, List, and Gallery views.",
      "Quick Look modal for images, text documents, PDFs, and web links.",
      "Synced live with the portfolio CMS and visitor workspace storage.",
    ],
    techStack: ["React 19", "Zustand", "IndexedDB", "Tailwind CSS"],
    platform: "SouravOS Core",
  },
  terminal: {
    coverImage: "/images/blog2.png",
    description:
      "Interactive zsh-style developer shell supporting portfolio commands (`projects`, `skills`, `experience`), pipes, git simulation, and safe evaluators.",
    highlights: [
      "Explore ~/Projects, READMEs, and source files from the CLI.",
      "Supports multi-tab terminal sessions, themes, and custom prompts.",
      "Includes simulated `git`, `curl`, `ping`, `node`, and `python3` sandboxes.",
    ],
    techStack: ["React", "Custom Shell Engine", "VFS", "TypeScript"],
    platform: "Developer Tools",
  },
  safari: {
    coverImage: "/images/blog3.png",
    description:
      "Multi-tab Tahoe Safari browser with Start Page wallpapers, Reading List, Tab Groups, Web Inspector, and inline Resume PDF viewer.",
    highlights: [
      "Browse internal `portfolio://` project case studies and live web apps.",
      "Tab Groups, Private Browsing isolation, Bookmarks, and History.",
      "Built-in demo credential helper bar for live project previews.",
    ],
    techStack: ["React 19", "Zustand", "URLResolver", "REST APIs"],
    platform: "Web Browser",
  },
  calendar: {
    coverImage: "/images/clock.png",
    description:
      "Full-featured Day, Week, Month, and Year calendar with recurring events, reminders, and custom portfolio milestones.",
    highlights: [
      "Switch smoothly between Day, Week, Month, and Year views.",
      "Tracks portfolio milestones, launches, and custom reminders.",
    ],
    techStack: ["React", "Zustand", "Date Engine"],
    platform: "Productivity",
  },
  weather: {
    coverImage: "/images/weather-day.png",
    description:
      "Real-time weather forecasts, 24-hour & 10-day outlooks, air quality index, wind compass, and interactive city search.",
    highlights: [
      "Live Open-Meteo integration with worldwide geocoding search.",
      "Dynamic day/night visuals, astronomy data, and interactive map.",
    ],
    techStack: ["React", "Open-Meteo API", "SVG Charts"],
    platform: "Utilities",
  },
  music: {
    coverImage: "/images/gal4.png",
    description:
      "Apple Music-inspired local audio player with albums, artists, playlists, playback queue, synced lyrics, and persistent mini player.",
    highlights: [
      "Curated focus tracks with waveform and queue management.",
      "Seamless mini-player integration with Desktop widgets and Control Center.",
    ],
    techStack: ["React", "Web Audio API", "Zustand"],
    platform: "Entertainment",
  },
  photos: {
    coverImage: "/images/gal1.png",
    description:
      "Curated visual showcase of UI snapshots, mobile screens, Web3 dashboards, and product photography.",
    highlights: [
      "Filter by Mobile, Blockchain, Projects, and Favorites.",
      "High-resolution lightbox viewer with clean gallery grid.",
    ],
    techStack: ["React", "Tailwind CSS", "GSAP"],
    platform: "Showcase",
  },
  resume: {
    coverImage: "/images/project-1.png",
    description:
      "Interactive PDF resume viewer allowing visitors to read, zoom, inspect, and download Sourav Dubey's current CV.",
    highlights: [
      "Crisp PDF rendering backed by active CMS resume storage.",
      "One-click download and print support.",
    ],
    techStack: ["React PDF", "CMS Storage"],
    platform: "Document Viewer",
  },
  contact: {
    coverImage: "/images/adrian-2.jpg",
    description:
      "macOS Contacts-styled directory connecting visitors to Sourav's email, GitHub, LinkedIn, X/Twitter, and featured projects.",
    highlights: [
      "Rich poster cards for social profiles and featured builds.",
      "One-click copy and direct external links.",
    ],
    techStack: ["React", "Tailwind CSS"],
    platform: "Communication",
  },
};

const PROJECT_ICONS = {
  faceonn: "/images/apps/faceonn/app-icon.png",
  jikeleza: "/images/apps/jikeleza/app-icon.png",
  "ek-pehal": "/images/apps/swairaj/app-icon.png",
};

const PROJECT_COVERS = {
  faceonn: {
    coverImage: "/images/faceonn%20cover.png.png",
    screenshots: ["/images/faceonn%20cover.png.png", "/images/apps/faceonn/preview.jpg"],
    roundedSquircle: true,
    launchWindow: "faceonn",
    launchLabel: "Open in Safari",
    platform: "Web · WebRTC",
    version: "2.0.0",
  },
  jikeleza: {
    coverImage: "/images/jikeleza%20cover%20.png",
    screenshots: [
      "/images/jikeleza%20cover%20.png",
      "/images/apps/jikeleza/onboarding1.webp",
      "/images/apps/jikeleza/onboarding2.webp",
    ],
    roundedSquircle: true,
    launchWindow: "jikeleza",
    launchLabel: "Launch",
    platform: "iOS & Android",
    version: "1.4.10",
  },
  "ek-pehal": {
    coverImage: "/images/ek%20pehal%20cover.png",
    screenshots: [
      "/images/ek%20pehal%20cover.png",
      "/images/apps/swairaj/community-banner.webp",
      "/images/apps/swairaj/feed-top.webp",
    ],
    roundedSquircle: true,
    launchWindow: "swairaj",
    launchLabel: "Launch",
    platform: "Mobile & Web",
    version: "1.0.3",
  },
};

function sanitizeImageList(list = []) {
  const seen = new Set();
  const out = [];
  for (const item of list) {
    if (typeof item === "string" && item.trim() && !seen.has(item)) {
      seen.add(item);
      out.push(item);
    }
  }
  return out;
}

export function buildAppStoreCatalog(cmsData = null) {
  const res = getDynamicPortfolioResources(cmsData);
  const cmsProjectsBySlug = new Map();
  if (Array.isArray(cmsData?.projects)) {
    for (const p of cmsData.projects) {
      if (p.slug) cmsProjectsBySlug.set(p.slug.toLowerCase(), p);
      if (p.id) cmsProjectsBySlug.set(String(p.id).toLowerCase(), p);
    }
  }

  const projects = res.projects.map((proj) => {
    const id = String(proj.id || "").toLowerCase();
    const cmsProj = cmsProjectsBySlug.get(id);
    const meta = PROJECT_COVERS[id] || {};
    const icon =
      PROJECT_ICONS[id] ||
      cmsProj?.logoUrl ||
      (proj.favicon && proj.favicon !== "/images/safari.png" ? proj.favicon : null) ||
      proj.previewImage ||
      "/images/folder.png";
    const coverImage =
      meta.coverImage ||
      cmsProj?.coverImageUrl ||
      cmsProj?.thumbnailUrl ||
      proj.previewImage ||
      "/images/project-1.png";
    const screenshots = sanitizeImageList([
      coverImage,
      ...(meta.screenshots || []),
      ...(Array.isArray(cmsProj?.screenshots) ? cmsProj.screenshots : []),
      ...(Array.isArray(cmsProj?.gallery) ? cmsProj.gallery : []),
    ]);

    return {
      id: `proj-${id}`,
      slug: id,
      kind: "project",
      name: proj.title,
      subtitle: proj.subtitle || proj.category || "Portfolio Project",
      category: proj.category || "Full Stack",
      description: cmsProj?.detailedDescription || proj.summary || "",
      summary: proj.summary || cmsProj?.shortDescription || "",
      highlights:
        (Array.isArray(proj.highlights) && proj.highlights.length > 0
          ? proj.highlights
          : cmsProj?.keyFeatures) || [],
      techStack: proj.techStack || cmsProj?.technologies || [],
      architectureSummary: cmsProj?.architectureSummary || "",
      challenges: cmsProj?.challenges || "",
      contribution: cmsProj?.contribution || "",
      icon,
      coverImage,
      screenshots,
      roundedSquircle: meta.roundedSquircle ?? true,
      rating: "5.0",
      version: meta.version || "1.0.0",
      status: cmsProj?.projectStatus || "Shipped",
      platform: meta.platform || proj.category || "Web",
      liveUrl: proj.liveUrl || cmsProj?.liveUrl || null,
      repoUrl: proj.repoUrl || cmsProj?.githubUrl || OWNER_PROFILE.github,
      internalUrl: proj.internalUrl || `portfolio://projects/${id}`,
      demoCredentials: proj.demoCredentials || null,
      launchWindow: meta.launchWindow || null,
      launchUrl: proj.liveUrl || meta.launchUrl || proj.internalUrl,
      launchLabel: proj.liveUrl ? "Open Live" : meta.launchLabel || "Open",
      finderFolderKey: ["jikeleza", "ek-pehal", "faceonn"].includes(id) ? id : null,
      featured: Boolean(cmsProj?.featured ?? ["faceonn", "jikeleza", "ek-pehal"].includes(id)),
    };
  });

  // Deduplicate system apps against project IDs (jikeleza, swairaj, faceonn are projects)
  const projectLaunchTargets = new Set(["jikeleza", "swairaj", "faceonn"]);
  const systemApps = APP_STORE_ITEMS.filter((item) => !projectLaunchTargets.has(item.id)).map(
    (app) => {
      const sysMeta = SYSTEM_APP_META[app.id] || {};
      return {
        id: `app-${app.id}`,
        slug: app.id,
        kind: "system",
        name: app.name,
        subtitle: app.subtitle,
        category: app.category || "System App",
        description: sysMeta.description || app.subtitle,
        summary: app.subtitle,
        highlights: sysMeta.highlights || [],
        techStack: sysMeta.techStack || ["React 19", "Tailwind CSS"],
        architectureSummary: "",
        challenges: "",
        contribution: "",
        icon: app.icon,
        coverImage: sysMeta.coverImage || app.icon,
        screenshots: sanitizeImageList([sysMeta.coverImage || app.icon]),
        roundedSquircle: false,
        rating: app.rating || "5.0",
        version: app.version || "1.0",
        status: "Installed",
        platform: sysMeta.platform || "SouravOS",
        liveUrl: null,
        repoUrl: OWNER_PROFILE.github,
        internalUrl: null,
        demoCredentials: null,
        launchWindow: app.id,
        launchUrl: null,
        launchLabel: "Open",
        finderFolderKey: null,
        featured: false,
      };
    }
  );

  return {
    projects,
    systemApps,
    allItems: [...projects, ...systemApps],
  };
}
