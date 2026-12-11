import { create } from "zustand";
import { WALLPAPER_CATALOG } from "../applications/settings/config/settingsConfig.js";
import { DEFAULT_SETTINGS_SNAPSHOT } from "../applications/settings/store/settingsPersistence.js";
import { DOCK_PRIMARY_APPS } from "../constants/dockConfig.js";
import { buildDefaultLaunchpadConfig } from "../applications/launchpad/launchpadConfig.js";
import { blogPosts, gallery, locations, socials, techStack } from "../constants/index.js";
import { portfolioResources } from "../applications/safari/config/portfolioResources.js";
import { EDUCATION_ITEMS, EXPERIENCE_ITEMS, OWNER_PROFILE } from "../constants/systemData.js";
import {
  buildDefaultRecruiterModeConfig,
  normalizeRecruiterModeConfig,
} from "../constants/recruiterDefaults.js";
import {
  buildDefaultPortfolioMomentsConfig,
  normalizePortfolioMomentsConfig,
} from "../constants/portfolioMomentsDefaults.js";
import { fetchPreviewPortfolio, fetchPublicPortfolio } from "../services/cmsClient";
import { setCmsRuntimeData } from "./cmsRuntimeBridge";
import type {
  CmsPortfolioPayload,
  PortfolioMomentsConfig,
  RecruiterModeConfig,
  WallpaperScene,
} from "../types/cms";

function buildDefaultCmsPayload(): CmsPortfolioPayload {
  const aboutTxt = locations.about.children.find((c) => c.fileType === "txt");
  const nameParts = OWNER_PROFILE.name.split(/\s+/);

  return {
    mode: "published",
    publishedVersion: 0,
    profile: {
      fullName: OWNER_PROFILE.name,
      firstName: nameParts[0] || "Sourav",
      lastName: nameParts.slice(1).join(" ") || "Dubey",
      professionalTitle: OWNER_PROFILE.role,
      shortHeadline: "Full Stack, Mobile & Blockchain Engineer",
      tagline: "Building fast, cohesive, and deeply intentional products.",
      description: `${OWNER_PROFILE.role} based in ${OWNER_PROFILE.location}.`,
      shortIntroduction: aboutTxt?.description?.[0] || "",
      fullBiography: (aboutTxt?.description || []).join("\n\n"),
      location: OWNER_PROFILE.location,
      country: "India",
      timezone: OWNER_PROFILE.timezone,
      profileImage: "/images/profile.png",
      profileAvatar: "/images/profile.png",
      availabilityStatus: "available",
      currentProfessionalStatus: OWNER_PROFILE.availability,
      email: OWNER_PROFILE.email,
      phone: OWNER_PROFILE.phone,
      website: OWNER_PROFILE.website,
      preferredContactMethod: "Email",
      showEmailPublic: true,
      showPhonePublic: true,
      hero: {
        mainNameText: "SOURAV DUBEY",
        subtitle: "SOFTWARE ENGINEER · FULL STACK · REACT NATIVE",
        professionLabels: [...OWNER_PROFILE.roles],
        welcomeMessage: "Welcome to my macOS Tahoe Portfolio",
        supportingDescription: "",
        animatedText: "",
        visible: true,
        alignment: "center",
        animationStyle: "cinematic",
      },
      systemIdentity: {
        portfolioVersion: OWNER_PROFILE.portfolioVersion,
        osName: OWNER_PROFILE.osName,
        chip: OWNER_PROFILE.chip,
        memory: OWNER_PROFILE.memory,
        serialNumber: OWNER_PROFILE.serialNumber,
        latestUpdate: OWNER_PROFILE.latestUpdate,
      },
    },
    about: {
      meta: {
        sectionTitle: "About Sourav Dubey",
        shortIntroduction: aboutTxt?.description?.[0] || "",
        detailedBiography: (aboutTxt?.description || []).join("\n\n"),
        careerJourney: "",
        educationSummary: EDUCATION_ITEMS[0]?.degree || "",
        professionalInterests: [],
        personalInterests: [],
        achievements: [
          "Global Rank 805 / 29,608 in LeetCode Bi-Weekly Contest 112",
          "Contest rating of 1657 (Max) & 800+ LeetCode questions solved",
          "Specialist at Code Studio (Code360)",
        ],
        certifications: [],
        languages: ["English", "Hindi", "Punjabi"],
        additionalInfo: "",
      },
      blocks: [],
    },
    experiences: EXPERIENCE_ITEMS.map((exp, idx) => ({
      id: exp.id,
      company: exp.company,
      jobTitle: exp.role,
      role: exp.role,
      employmentType: "Full-time",
      startDate: exp.period,
      endDate: null,
      isCurrent: /present/i.test(exp.period),
      period: exp.period,
      location: exp.location,
      logoUrl: null,
      description: exp.highlights[0] || "",
      responsibilities: exp.highlights,
      highlights: exp.highlights,
      technologies: exp.tags,
      tags: exp.tags,
      companyWebsite: null,
      displayOrder: idx,
      visible: true,
      status: "published",
    })),
    educations: EDUCATION_ITEMS.map((edu, idx) => ({
      id: edu.id,
      institution: edu.institution,
      degree: edu.degree,
      fieldOfStudy: edu.focus,
      focus: edu.focus,
      startYear: edu.period,
      endYear: "",
      period: edu.period,
      grade: edu.grade || "",
      description: edu.location,
      location: edu.location,
      logoUrl: null,
      displayOrder: idx,
      visible: true,
      status: "published",
    })),
    skills: techStack.flatMap((g) =>
      g.items.map((item, idx) => ({
        id: `skill-${g.category}-${item}`,
        name: item,
        category: g.category,
        icon: null,
        proficiency: null,
        showProficiency: false,
        description: "",
        displayOrder: idx,
        visible: true,
        status: "published" as const,
      }))
    ),
    techStack,
    projects: locations.work.children.map((p, idx) => {
      const slug = p.name.toLowerCase().replace(/\s+/g, "-");
      const rich = portfolioResources.projects.find((rp) => rp.id === slug);
      const imgChild = p.children?.find((c) => c.fileType === "img");
      const cover = rich?.previewImage || imgChild?.imageUrl || null;
      const logo = rich?.favicon || null;
      return {
        id: rich?.id || String(p.id),
        slug,
        name: p.name,
        title: p.name,
        shortDescription: rich?.summary || p.summary || "",
        summary: rich?.summary || p.summary || "",
        subtitle: rich?.subtitle || p.summary || "",
        detailedDescription: "",
        category: rich?.category || "Full Stack",
        projectStatus: "Shipped",
        logoUrl: logo,
        thumbnailUrl: cover,
        coverImageUrl: cover,
        previewImage: cover || undefined,
        gallery: cover ? [cover] : [],
        technologies: rich?.techStack || p.techStack || [],
        techStack: rich?.techStack || p.techStack || [],
        frameworks: [],
        languages: [],
        databaseInfo: "",
        infrastructure: "",
        architectureSummary: "",
        liveUrl: rich?.liveUrl || null,
        githubUrl: rich?.repoUrl || OWNER_PROFILE.github,
        repoUrl: rich?.repoUrl || OWNER_PROFILE.github,
        playStoreUrl: null,
        appStoreUrl: null,
        demoUrl: null,
        docsUrl: null,
        internalUrl: `portfolio://projects/${slug}`,
        favicon: logo || "/images/safari.png",
        featured: true,
        showInFinder: true,
        showOnDesktop: false,
        showInListing: true,
        showInSafari: true,
        showInRecruiter: true,
        keyFeatures: rich?.highlights || [],
        highlights: rich?.highlights || [],
        challenges: "",
        contribution: "",
        technicalHighlights: [],
        screenshots: cover ? [cover] : [],
        videoUrl: null,
        displayOrder: idx,
        visible: true,
        status: "published",
      };
    }),
    activeResume: {
      id: "resume-default",
      originalFilename: "resume.pdf",
      displayName: "Sourav_Dubey_Resume.pdf",
      versionLabel: "v1.0.0",
      mimeType: "application/pdf",
      fileSize: 107872,
      publicUrl: "/api/public/resume/file",
      notes: "",
      isActive: true,
      state: "published",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    finder: {
      locations,
      folders: [],
      documents: [],
    },
    wallpapers: WALLPAPER_CATALOG.map((w, idx) => ({
      id: w.id,
      slug: w.id,
      name: w.name,
      description: w.description || "",
      category: w.category || "Wallpapers",
      type: (w.type || "image") as "dynamic-heic" | "image" | "dynamic" | "solid",
      src: w.src || null,
      previewSrc: w.previewSrc || w.src || null,
      lightGradient: w.lightGradient || null,
      darkGradient: w.darkGradient || null,
      color: w.color || null,
      scenes: w.scenes as WallpaperScene[] | undefined,
      frameCount: w.frameCount,
      lightSceneId: w.lightSceneId,
      darkSceneId: w.darkSceneId,
      isDefault: w.id === "golden-sunset",
      defaultMode: "dynamic",
      autoTransition: true,
      crossfadeMs: 2800,
      displayOrder: idx,
      visible: true,
    })),
    defaultWallpaperId: DEFAULT_SETTINGS_SNAPSHOT.wallpaper.selectedWallpaper,
    dock: DOCK_PRIMARY_APPS.map((a, idx) => ({
      id: a.id,
      name: a.name,
      icon: a.icon || null,
      customIcon: a.customIcon || null,
      description: a.name,
      kind: a.kind,
      visibleInDock: true,
      visibleOnDesktop: false,
      defaultLaunch: false,
      dockOrder: idx,
      statusLabel: "Installed",
      roundedSquircle: Boolean(a.roundedSquircle),
      focusOnlyOnReclick: Boolean(a.focusOnlyOnReclick),
    })),
    music: {
      songs: [],
      playlists: [],
    },
    safariLinks: [],
    socialLinks: socials.map((s, idx) => ({
      id: `social-${s.id}`,
      platform: s.text,
      label: s.text,
      text: s.text,
      url: s.link,
      link: s.link,
      icon: s.icon,
      bg: s.bg,
      displayOrder: idx,
      visible: true,
    })),
    articles: blogPosts,
    gallery,
    desktopConfig: {
      welcome: {
        name: "SOURAV DUBEY",
        subtitle: "SOFTWARE ENGINEER · FULL STACK · REACT NATIVE",
        introText: "Interactive macOS Tahoe Portfolio",
        visible: true,
        animationStyle: "cinematic",
      },
      desktopIcons: [
        { id: "mac-hd", label: "Macintosh HD", type: "drive", icon: "/images/macintosh-hd.png", action: "finder-home", visible: true, order: 0 },
        { id: "about-me", label: "About Me", icon: "/images/folder.png", action: "about", visible: true, order: 1 },
        { id: "projects", label: "Projects", icon: "/images/folder.png", action: "projects", visible: true, order: 2 },
        { id: "resume", label: "Resume", icon: "/images/pdf.png", action: "resume", visible: true, order: 3 },
        { id: "contact", label: "Contact", icon: "/images/contact.png", action: "contact", visible: true, order: 4 },
      ],
      menuBar: {
        applicationName: "SouravOS",
        showClock: true,
        showBattery: true,
        showWifi: true,
        showBluetooth: true,
        showFocus: "always",
        showSpotlight: true,
        showControlCenter: true,
        customItems: [],
      },
      widgets: {
        clock: { visible: true, size: "medium", position: "top-left" },
        weather: { visible: true, size: "medium", position: "top-left", city: "Ludhiana, IN", latitude: 30.901, longitude: 75.8573 },
        terminal: { visible: true, size: "medium", position: "bottom-left" },
        music: { visible: true, size: "medium", position: "bottom-right" },
      },
      terminal: {
        promptUsername: "sourav",
        promptHost: "macbook",
        welcomeOutput: "Welcome to my portfolio!",
        welcomeSubtext: "Explore. Learn. Connect.",
        bannerTitle: "Welcome to Sourav's Terminal.",
        helpText: "Type 'help' for commands, 'about' for bio, 'projects' for work, 'skills' for tech stack.",
        demoCommands: ["about", "projects", "skills", "experience", "education", "resume", "contact", "socials"],
      },
    },
    launchpad: buildDefaultLaunchpadConfig(),
    seo: {
      pageTitle: "Sourav Dubey",
      metaDescription: "",
      canonicalUrl: OWNER_PROFILE.website,
      ogTitle: OWNER_PROFILE.name,
      ogDescription: OWNER_PROFILE.role,
      ogImage: "/images/Golden Coastal Sunset Bridge.png",
      twitterImage: "/images/Golden Coastal Sunset Bridge.png",
      favicon: "/macbook.png",
      siteName: "Sourav Dubey",
      robotsIndex: true,
      robotsFollow: true,
      projectMetadata: {},
    },
    appearance: {
      defaultAppearance: "auto",
      defaultWallpaperId: DEFAULT_SETTINGS_SNAPSHOT.wallpaper.selectedWallpaper,
      defaultWallpaperMode: "dynamic",
      defaultAccentColor: "blue",
      defaultHighlightColor: "accent",
      defaultDesktopTheme: "tahoe-glass",
      wallpaperTinting: true,
      reduceMotion: false,
      dockSize: 44,
      dockMagnification: true,
      dockMagnificationSize: 1.36,
      dockPosition: "bottom",
      dockAutoHide: false,
      dockShowRecents: true,
      desktopIconSize: "medium",
      doubleClickWallpaper: "none",
      showStartupAnimation: true,
      startupSound: false,
      lockScreenMessage: "Portfolio of Sourav Dubey — Software Engineer, Full Stack & React Native",
    },
    recruiterMode: buildDefaultRecruiterModeConfig() as RecruiterModeConfig,
    portfolioMoments: buildDefaultPortfolioMomentsConfig() as PortfolioMomentsConfig,
    lockedFolder: { enabled: true, hint: "" },
  };
}

function upsertMetaTag(selector: string, attrs: Record<string, string>, content: string) {
  if (typeof document === "undefined" || !content) return;
  let el = document.head.querySelector(selector) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement("meta");
    Object.entries(attrs).forEach(([k, v]) => el!.setAttribute(k, v));
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
}

export function applySeoToDocument(seo: CmsPortfolioPayload["seo"] | undefined, isPreview = false) {
  if (typeof document === "undefined" || !seo) return;
  if (seo.pageTitle) {
    document.title = isPreview ? `[Preview] ${seo.pageTitle}` : seo.pageTitle;
  }
  if (seo.metaDescription) {
    upsertMetaTag('meta[name="description"]', { name: "description" }, seo.metaDescription);
  }
  if (seo.ogTitle) {
    upsertMetaTag('meta[property="og:title"]', { property: "og:title" }, seo.ogTitle);
  }
  if (seo.ogDescription) {
    upsertMetaTag('meta[property="og:description"]', { property: "og:description" }, seo.ogDescription);
  }
  if (seo.ogImage) {
    upsertMetaTag('meta[property="og:image"]', { property: "og:image" }, seo.ogImage);
  }
  if (seo.siteName) {
    upsertMetaTag('meta[property="og:site_name"]', { property: "og:site_name" }, seo.siteName);
  }
  if (seo.twitterImage) {
    upsertMetaTag('meta[name="twitter:image"]', { name: "twitter:image" }, seo.twitterImage);
  }
  const robots = `${seo.robotsIndex !== false ? "index" : "noindex"}, ${seo.robotsFollow !== false ? "follow" : "nofollow"}`;
  upsertMetaTag('meta[name="robots"]', { name: "robots" }, robots);

  if (seo.favicon) {
    const link = document.head.querySelector('link[rel="icon"]') as HTMLLinkElement | null;
    if (link) link.href = seo.favicon;
  }
  if (seo.canonicalUrl) {
    let canonical = document.head.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    if (!canonical) {
      canonical = document.createElement("link");
      canonical.rel = "canonical";
      document.head.appendChild(canonical);
    }
    canonical.href = seo.canonicalUrl;
  }
}

interface CmsStoreState {
  data: CmsPortfolioPayload;
  loaded: boolean;
  loading: boolean;
  isPreviewMode: boolean;
  error: string | null;
  loadPortfolioContent: (options?: { force?: boolean }) => Promise<CmsPortfolioPayload | null>;
}

const DEFAULT_DATA = buildDefaultCmsPayload();

export const useCmsStore = create<CmsStoreState>((set, get) => ({
  data: DEFAULT_DATA,
  loaded: false,
  loading: false,
  isPreviewMode: false,
  error: null,

  loadPortfolioContent: async ({ force = false } = {}) => {
    const state = get();
    if (state.loading) return null;
    if (state.loaded && !force) return state.data;

    set({ loading: true, error: null });
    try {
      const params =
        typeof window !== "undefined"
          ? new URLSearchParams(window.location.search)
          : new URLSearchParams();
      const isPreview = params.get("preview") === "cms" || params.get("preview") === "draft";
      const token = params.get("token");

      let payload: CmsPortfolioPayload;
      if (isPreview) {
        try {
          payload = await fetchPreviewPortfolio(token);
        } catch {
          payload = await fetchPublicPortfolio();
        }
      } else {
        payload = await fetchPublicPortfolio();
      }

      payload = {
        ...payload,
        recruiterMode: normalizeRecruiterModeConfig(payload.recruiterMode, {
          profile: payload.profile,
          aboutMeta: payload.about?.meta,
          projects: payload.projects || [],
        }) as RecruiterModeConfig,
        portfolioMoments: normalizePortfolioMomentsConfig(payload.portfolioMoments) as PortfolioMomentsConfig,
      };

      const isRecruiterPath =
        typeof window !== "undefined" &&
        (window.location.pathname === "/recruiter" ||
          window.location.pathname.startsWith("/recruiter/"));
      if (isRecruiterPath && payload.recruiterMode?.seo) {
        applySeoToDocument(
          {
            ...payload.seo,
            pageTitle: payload.recruiterMode.seo.pageTitle || payload.recruiterMode.pageTitle || payload.seo.pageTitle,
            metaDescription: payload.recruiterMode.seo.metaDescription || payload.seo.metaDescription,
            ogTitle: payload.recruiterMode.seo.pageTitle || payload.seo.ogTitle,
            ogDescription: payload.recruiterMode.seo.metaDescription || payload.seo.ogDescription,
            ogImage: payload.recruiterMode.seo.ogImage || payload.seo.ogImage,
          },
          Boolean(payload.isPreview)
        );
      } else {
        applySeoToDocument(payload.seo, Boolean(payload.isPreview));
      }
      setCmsRuntimeData(payload);
      set({
        data: payload,
        loaded: true,
        loading: false,
        isPreviewMode: Boolean(payload.isPreview),
        error: null,
      });
      return payload;
    } catch (err) {
      set({
        loading: false,
        loaded: true,
        error: err instanceof Error ? err.message : "Failed to load CMS content",
      });
      return null;
    }
  },
}));

export function getCmsContent(): CmsPortfolioPayload {
  return useCmsStore.getState().data;
}
