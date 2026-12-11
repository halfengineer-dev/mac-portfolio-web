import { blogPosts, locations, socials } from "#constants";
import {
  EDUCATION_ITEMS,
  EXPERIENCE_ITEMS,
  OWNER_PROFILE,
} from "../../../constants/systemData";
import { useCalendarStore } from "../../../applications/calendar/store/calendarStore";
import { useMusicStore } from "../../../applications/music/store/musicStore";
import { getDynamicPortfolioResources, portfolioResources } from "../../../applications/safari/config/portfolioResources";
import { SIDEBAR_GROUPS } from "../../../applications/settings/config/settingsConfig";
import { useFinderStore } from "../../../applications/finder/store/finderStore.js";
import { getVirtualPath, isInTrash } from "../../../applications/finder/engine/vfsEngine.js";
import { getCmsRuntimeData } from "../../../store/cmsRuntimeBridge";

export function buildSpotlightIndex(store) {
  const items = [];
  const cats = store.spotlightCategories || {};
  const isCatEnabled = (cat) => cats[cat] !== false;
  const cms = getCmsRuntimeData();
  const res = getDynamicPortfolioResources(cms);
  const liveLocations = cms?.finder?.locations?.work ? cms.finder.locations : locations;
  const liveSocials =
    cms?.socialLinks?.length > 0
      ? cms.socialLinks.map((s) => ({ id: s.id, text: s.label || s.text || s.platform }))
      : socials;

  const recruiterEnabled = cms?.recruiterMode?.enabled !== false || Boolean(cms?.isPreview);
  if (recruiterEnabled) {
    items.push(
      {
        id: "recruiter-mode-main",
        category: "Recruiter Mode",
        title: "Recruiter Mode",
        subtitle: "Focused Professional Profile · Experience · Projects · Resume · Hire Sourav",
        keywords:
          "recruiter mode professional profile resume hire sourav cv overview experience projects skills contact",
        icon: res.owner.avatar || "/images/profile.png",
        meta: "⌥⇧R",
        preview: {
          heading: `${res.owner.name} — Recruiter Mode`,
          badge: "Professional Workspace",
          description:
            cms?.recruiterMode?.headline ||
            res.owner.role ||
            "Full Stack Developer · App Developer · Blockchain Enthusiast",
          tags: ["Professional Profile", "Resume", "Projects", "Experience"],
        },
        action: () => store.enterRecruiterMode({ source: "spotlight" }),
      },
      {
        id: "recruiter-mode-profile",
        category: "Recruiter Mode",
        title: "Professional Profile — Sourav Dubey",
        subtitle: "Open Recruiter Mode (/recruiter)",
        keywords: "professional profile recruiter mode hire sourav overview",
        icon: "/images/contact.png",
        meta: "Profile",
        preview: {
          heading: "Professional Profile",
          badge: "Recruiter Mode",
          description: cms?.recruiterMode?.summary || res.owner.role,
          tags: res.owner.roles,
        },
        action: () => store.enterRecruiterMode({ source: "spotlight-profile" }),
      }
    );
  }

  // 1. Projects from Finder / CMS
  (liveLocations.work?.children || [])
    .filter((c) => c.kind === "folder")
    .forEach((project) => {
    items.push({
      id: `project-${project.id}`,
      category: "Projects",
      title: project.name,
      subtitle: project.summary || "Portfolio Project",
      keywords: [
        project.name,
        project.summary || "",
        ...(project.techStack || []),
        "project",
        "work",
      ].join(" "),
      icon: project.icon,
      meta: (project.techStack || []).slice(0, 3).join(" · "),
      preview: {
        heading: project.name,
        badge: "Project",
        description: project.summary,
        tags: project.techStack || [],
      },
      action: () =>
        store.openWindow("finder", null, {
          finderLocation: "work",
          finderFolderId: project.id,
          recentLabel: project.name,
        }),
    });
  });

  // 2. Skills
  res.techStack.forEach((group) => {
    group.items.forEach((skill) => {
      items.push({
        id: `skill-${group.category}-${skill}`,
        category: "Skills",
        title: skill,
        subtitle: `${group.category} Stack`,
        keywords: `${skill} ${group.category} tech stack skills`,
        icon: "/images/terminal.png",
        meta: group.category,
        preview: {
          heading: skill,
          badge: `${group.category} Skill`,
          description: `Core ${group.category.toLowerCase()} technology used across Sourav Dubey's production apps and portfolio systems.`,
          tags: group.items,
        },
        action: () =>
          store.openWindow("terminal", null, {
            terminalTab: "skills",
            recentLabel: `Skill: ${skill}`,
          }),
      });
    });
  });

  // 3. Experience
  res.experience.forEach((exp) => {
    const tags = exp.technologies || exp.tags || [];
    const highlights = exp.responsibilities || exp.highlights || [];
    items.push({
      id: exp.id,
      category: "Experience",
      title: `${exp.role} — ${exp.company}`,
      subtitle: `${exp.period} · ${exp.location}`,
      keywords: `${exp.role} ${exp.company} ${tags.join(" ")} experience work history`,
      icon: "/images/terminal.png",
      meta: exp.period,
      preview: {
        heading: exp.role,
        badge: exp.company,
        description: highlights[0] || exp.description || "",
        tags,
      },
      action: () =>
        store.openWindow("terminal", null, {
          terminalTab: "experience",
          recentLabel: "Experience",
        }),
    });
  });

  // 4. Education
  res.education.forEach((edu) => {
    const period = edu.period || [edu.startYear, edu.endYear].filter(Boolean).join(" – ");
    const focus = edu.fieldOfStudy || edu.focus || edu.description || "";
    items.push({
      id: edu.id,
      category: "Education",
      title: edu.degree,
      subtitle: `${edu.institution} · ${period}`,
      keywords: `${edu.degree} ${edu.institution} ${focus} education degree university`,
      icon: "/images/finder.png",
      meta: period,
      preview: {
        heading: edu.degree,
        badge: edu.institution,
        description: focus,
        tags: [edu.location || "", period].filter(Boolean),
      },
      action: () =>
        store.openWindow("terminal", null, {
          terminalTab: "education",
          recentLabel: "Education",
        }),
    });
  });

  // 5. About Me, Resume, Contact, Articles, Gallery
  items.push(
    {
      id: "section-about",
      category: "About Me",
      title: `About ${res.owner.name}`,
      subtitle: res.owner.role,
      keywords: `${res.owner.name} about me bio ${res.owner.location} full stack app developer blockchain`,
      icon: "/images/finder.png",
      meta: res.owner.location,
      preview: {
        heading: res.owner.name,
        badge: "Developer Bio",
        description: `${res.owner.role} based in ${res.owner.location}.`,
        tags: res.owner.roles,
      },
      action: () =>
        store.openWindow("finder", null, {
          finderLocation: "about",
          finderFolderId: null,
          recentLabel: "About Me",
        }),
    },
    {
      id: "section-resume",
      category: "Resume",
      title: res.resume.downloadFilename,
      subtitle: "Curriculum Vitae & PDF Download",
      keywords: "resume cv pdf experience education download",
      icon: "/images/pdf.png",
      meta: "PDF",
      preview: {
        heading: res.resume.title,
        badge: "Document",
        description: "Interactive resume preview and downloadable PDF.",
        tags: res.owner.roles,
      },
      action: () => store.openWindow("resume"),
    },
    {
      id: "section-locked-folder",
      category: "Finder Files",
      title: "Locked Folder",
      subtitle: "Password-protected documents, PDFs & images",
      keywords: "locked folder private documents pdf password vault",
      icon: "/images/folder.png",
      meta: "Protected",
      preview: {
        heading: "Locked Folder",
        badge: "Password Protected",
        description: "Open Locked Folder in Finder and enter the password to view protected files.",
        tags: ["Finder", "Protected"],
      },
      action: () =>
        store.openWindow("finder", null, {
          finderLocation: "locked",
          finderFolderId: null,
          recentLabel: "Locked Folder",
        }),
    },
    {
      id: "section-contact",
      category: "Contact",
      title: "Contact & Social Profiles",
      subtitle: `${res.owner.email ? `${res.owner.email} · ` : ""}GitHub · LinkedIn`,
      keywords: "contact email github linkedin twitter hire reach out",
      icon: "/images/contact.png",
      meta: "App",
      preview: {
        heading: "Get in Touch",
        badge: "Contacts",
        description: res.owner.availability,
        tags: liveSocials.map((s) => s.text),
      },
      action: () => store.openWindow("contact"),
    },
    {
      id: "section-articles",
      category: "Articles",
      title: "Engineering Articles (Safari)",
      subtitle: res.articles[0]?.title || "Engineering Notes",
      keywords: "safari articles blog jikeleza react native solidity gsap",
      icon: "/images/safari.png",
      meta: `${res.articles.length} posts`,
      preview: {
        heading: "Engineering Blog",
        badge: "Safari",
        description: blogPosts[0].summary,
        tags: ["React Native", "Web3", "GSAP"],
      },
      action: () =>
        store.openWindow("safari", { url: "portfolio://articles", newTab: true }),
    },
    {
      id: "app-safari-browser",
      category: "Applications",
      title: "Safari Browser",
      subtitle: "Search the Web, Browse Projects & Open Resume PDF",
      keywords: "safari browser web search tabs bookmarks history private",
      icon: "/images/safari.png",
      meta: "App",
      preview: {
        heading: "Safari (macOS Tahoe)",
        badge: "Web Browser",
        description:
          "Multi-tab Safari browser with real web search, bookmarks, reading list, history, private mode, and inline Resume PDF viewer.",
        tags: ["Web Search", "Tabs", "Resume PDF", "Private Mode"],
      },
      action: () => store.openWindow("safari"),
    },
    {
      id: "safari-resume-pdf",
      category: "Resume",
      title: "Open Resume in Safari",
      subtitle: "Sourav Dubey — Resume PDF Viewer",
      keywords: "safari resume cv pdf view print download",
      icon: "/images/pdf.png",
      meta: "Safari",
      preview: {
        heading: "Resume in Safari",
        badge: "PDF Viewer",
        description: "Open Sourav's PDF resume directly inside Safari with zoom, page controls, print, and download.",
        tags: ["Resume", "PDF", "Safari"],
      },
      action: () =>
        store.openWindow("safari", { url: "portfolio://resume", newTab: true }),
    },
    ...portfolioResources.projects.map((proj) => ({
      id: `safari-proj-${proj.id}`,
      category: "Safari Projects",
      title: `${proj.title} (Open in Safari)`,
      subtitle: `${proj.category} · ${proj.summary}`,
      keywords: `${proj.title} ${proj.category} ${proj.techStack.join(" ")} safari project`,
      icon: "/images/safari.png",
      meta: proj.category,
      preview: {
        heading: proj.title,
        badge: `Safari · ${proj.category}`,
        description: proj.summary,
        tags: proj.techStack,
      },
      action: () =>
        store.openWindow("safari", {
          url: proj.liveUrl || proj.internalUrl,
          newTab: true,
        }),
    })),
    {
      id: "section-gallery",
      category: "Applications",
      title: "Work Gallery (Photos)",
      subtitle: "UI snapshots & product showcase",
      keywords: "photos gallery images screenshots design ui",
      icon: "/images/photos.png",
      meta: "Photos",
      preview: {
        heading: "Work Gallery",
        badge: "Photos",
        description: "Visual highlights from mobile, Web3, and web projects.",
        tags: ["UI/UX", "Mobile", "Web3"],
      },
      action: () => store.openWindow("photos"),
    },
    {
      id: "app-jikeleza-mobile",
      category: "Applications",
      title: "Jikeleza (Mobile Emulator)",
      subtitle: "Interactive Ride-Hailing App Preview (Passenger & Driver)",
      keywords: "jikeleza mobile app ride hailing emulator iphone android passenger driver map",
      icon: "/images/apps/jikeleza/app-icon.png",
      meta: "Mobile App",
      preview: {
        heading: "Jikeleza Mobile Preview",
        badge: "Mobile Emulator",
        description:
          "Launch Jikeleza in a realistic iPhone/Android frame with interactive South Africa map, fare calculator, ride tracking, wallet, and driver mode.",
        tags: ["React Native", "Ride-Hailing", "Map", "Demo Mode"],
      },
      action: () => store.openWindow("jikeleza"),
    },
    {
      id: "app-swairaj-mobile",
      category: "Applications",
      title: "Ek Pehal (Mobile Emulator)",
      subtitle: "Interactive Civic Engagement & Governance App Preview",
      keywords: "ek pehal swairaj civic engagement governance feed polls mobile emulator iphone android",
      icon: "/images/apps/swairaj/app-icon.png",
      meta: "Mobile App",
      preview: {
        heading: "Ek Pehal Preview",
        badge: "Mobile Emulator",
        description:
          "Launch Ek Pehal in a realistic smartphone frame with civic feed, polls, governance accountability, search, and demo reporting workflows.",
        tags: ["React Native", "Civic Tech", "Governance", "Demo Mode"],
      },
      action: () => store.openWindow("swairaj"),
    },
    {
      id: "app-faceonn-web",
      category: "Applications",
      title: "Faceonn",
      subtitle: "HD Video Conferencing at faceonn.com (Demo: demo@gmail.com)",
      keywords: "faceonn faceonn.com video conference meeting webrtc safari demo@gmail.com",
      icon: "/images/apps/faceonn/app-icon.png",
      meta: "Web App",
      preview: {
        heading: "Faceonn (faceonn.com)",
        badge: "Safari Web App",
        description:
          "Launch Faceonn directly inside Safari. Demo login: demo@gmail.com / demo@123.",
        tags: ["React", "WebRTC", "Video Conferencing", "faceonn.com"],
      },
      action: () => store.openWindow("faceonn"),
    },
    {
      id: "app-calendar",
      category: "Applications",
      title: "Calendar",
      subtitle: "Events, Schedules, Reminders & Recurring Tasks",
      keywords: "calendar events schedule agenda reminders month week day year",
      icon: "/images/clock.png",
      meta: "App",
      preview: {
        heading: "macOS Calendar",
        badge: "Applications",
        description: "Full Day, Week, Month, and Year views with recurring events, reminders, and custom calendars.",
        tags: ["Schedule", "Events", "Reminders"],
      },
      action: () => store.openWindow("calendar"),
    },
    {
      id: "app-weather",
      category: "Applications",
      title: "Weather",
      subtitle: "Live Forecasts, Air Quality, 10-Day Outlook, Wind & Weather Map",
      keywords: "weather forecast temperature rain wind air quality aqi uv sunrise sunset moon map",
      icon: "/images/weather-night.png",
      meta: "App",
      preview: {
        heading: "macOS Tahoe Weather",
        badge: "Applications",
        description:
          "Live weather conditions, worldwide city search, 24-hour & 10-day forecasts, air quality index, wind compass, moon phases, and interactive map.",
        tags: ["Live Forecast", "Air Quality", "10-Day", "World Cities"],
      },
      action: () => store.openWindow("weather"),
    },
    {
      id: "app-music",
      category: "Applications",
      title: "Music",
      subtitle: "Local Library, Albums, Artists, Playlists, Queue, Lyrics & Mini Player",
      keywords: "music audio songs albums artists playlists queue lyrics player apple music",
      icon: "/images/gal4.png",
      meta: "App",
      preview: {
        heading: "macOS Tahoe Music",
        badge: "Applications",
        description:
          "Full-featured Apple Music experience powered by your local music directory with playlists, queue, synced lyrics, and persistent mini-player.",
        tags: ["Songs", "Albums", "Playlists", "Lyrics", "Mini Player"],
      },
      action: () => store.openWindow("music"),
    },
    ...useMusicStore.getState().songs.slice(0, 20).map((song) => ({
      id: `music-song-${song.id}`,
      category: "Music",
      title: song.title,
      subtitle: `${song.artist} · ${song.album}`,
      keywords: `${song.title} ${song.artist} ${song.album} ${song.genre} song track music`,
      icon: song.cover || "/images/gal4.png",
      meta: "Song",
      preview: {
        heading: song.title,
        badge: song.genre || "Music",
        description: `${song.artist} — ${song.album}`,
        tags: [song.artist, song.album, song.genre].filter(Boolean),
      },
      action: () => {
        store.openWindow("music");
        useMusicStore.getState().playTrack(song.id);
      },
    })),
    ...useCalendarStore.getState().events.slice(0, 12).map((evt) => ({
      id: `cal-evt-${evt.id}`,
      category: "Calendar Events",
      title: evt.title,
      subtitle: `${evt.startDate}${evt.location ? ` · ${evt.location}` : ""}`,
      keywords: `${evt.title} ${evt.location || ""} ${evt.notes || ""} calendar event`,
      icon: "/images/clock.png",
      meta: evt.isAllDay ? "All Day" : evt.startTime,
      preview: {
        heading: evt.title,
        badge: "Calendar Event",
        description: evt.notes || `${evt.startDate} ${evt.isAllDay ? "All Day" : evt.startTime}`,
        tags: [evt.startDate, evt.isAllDay ? "All Day" : evt.startTime],
      },
      action: () => {
        const cal = useCalendarStore.getState();
        cal.setSelectedDate(evt.startDate);
        cal.setViewMode("day");
        store.openWindow("calendar");
      },
    })),
    {
      id: "system-settings",
      category: "System",
      title: "System Settings",
      subtitle: "General, Appearance, Wallpaper, Dock, Menu Bar & Privacy",
      keywords: "settings preferences theme dark light night shift clock wallpaper dock",
      icon: "/images/settings-dock.png",
      meta: "System",
      preview: {
        heading: "System Settings",
        badge: "Preferences",
        description: "Configure appearance, wallpaper, Dock, Menu Bar, accessibility, notifications, and portfolio details.",
        tags: ["General", "Appearance", "Wallpaper", "Dock"],
      },
      action: () => store.openWindow("systemSettings", null, { settingsTab: "general" }),
    },
    ...SIDEBAR_GROUPS.flatMap((group) =>
      group.items.map((cat) => ({
        id: `system-settings-${cat.id}`,
        category: "System",
        title: `${cat.label} Settings`,
        subtitle: cat.subtitle,
        keywords: `settings ${cat.label} ${cat.subtitle}`,
        icon: "/images/settings-dock.png",
        meta: "Settings",
        preview: {
          heading: cat.label,
          badge: "System Settings",
          description: cat.subtitle,
          tags: ["System Settings", group.label],
        },
        action: () => store.openWindow("systemSettings", null, { settingsTab: cat.id }),
      }))
    ),
    {
      id: "system-launchpad",
      category: "Applications",
      title: "Launchpad",
      subtitle: "Full-Screen Application Launcher & Folders",
      keywords: "launchpad apps launcher grid applications discover open",
      icon: "/images/appstore-dock.png",
      meta: "System",
      preview: {
        heading: "Launchpad",
        badge: "Application Launcher",
        description: "Open all portfolio apps, mobile previews, and curated project folders in full-screen macOS Tahoe Launchpad.",
        tags: ["Apps", "Search", "Folders"],
      },
      action: () => store.openLaunchpad(),
    },
    {
      id: "system-about",
      category: "System",
      title: "About This Mac",
      subtitle: `${res.owner.name} · ${cms?.profile?.systemIdentity?.portfolioVersion || OWNER_PROFILE.portfolioVersion}`,
      keywords: `about this mac system specs ${res.owner.name} os version`,
      icon: "/images/finder.png",
      meta: "System",
      preview: {
        heading: cms?.profile?.systemIdentity?.osName || OWNER_PROFILE.osName,
        badge: "System Info",
        description: res.owner.role,
        tags: [res.owner.location, cms?.profile?.systemIdentity?.portfolioVersion || OWNER_PROFILE.portfolioVersion],
      },
      action: () => store.openWindow("aboutThisMac"),
    },
    ...Object.values(useFinderStore.getState().nodes || {})
      .filter((n) => n.origin === "visitor" && !n.isHidden && !isInTrash(useFinderStore.getState().nodes, n.id))
      .slice(0, 30)
      .map((n) => ({
        id: `finder-visitor-${n.id}`,
        category: "Finder Files",
        title: n.name,
        subtitle: `${n.kind} · ${getVirtualPath(useFinderStore.getState().nodes, n.parentId)}`,
        keywords: `${n.name} ${n.kind} ${(n.tags || []).join(" ")} ${(n.content || "").slice(0, 140)}`,
        icon: n.icon || "/images/txt.png",
        meta: n.type === "folder" ? "Folder" : n.extension?.toUpperCase() || "File",
        preview: {
          heading: n.name,
          badge: n.kind,
          description: (n.content || "").slice(0, 180) || getVirtualPath(useFinderStore.getState().nodes, n.id),
          tags: n.tags || [],
        },
        action: () => {
          if (n.type === "folder") {
            store.openWindow("finder", null, { finderLocation: "documents", finderFolderId: n.id });
            useFinderStore.getState().navigateTo("finder", n.id);
          } else if (n.fileType === "txt" || n.fileType === "md" || n.fileType === "json") {
            store.openWindow("txtfile", { ...n, finderNodeId: n.id });
          } else {
            store.openWindow("finder", null, { finderLocation: "documents", finderFolderId: n.parentId });
            useFinderStore.getState().navigateTo("finder", n.parentId);
          }
        },
      }))
  );

  return items.filter((item) => {
    if (
      item.category === "Recruiter Mode" ||
      item.category === "About Me" ||
      item.category === "Resume" ||
      item.category === "Contact" ||
      item.category === "Articles"
    ) {
      return isCatEnabled("Applications");
    }
    return isCatEnabled(item.category);
  });
}
