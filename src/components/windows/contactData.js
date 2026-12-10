import {
  ACHIEVEMENTS_ITEMS,
  EDUCATION_ITEMS,
  EXPERIENCE_ITEMS,
  OWNER_PROFILE,
} from "../../constants/systemData";
import { socials } from "#constants";

function resolveAvatarSrc(avatar) {
  if (!avatar || avatar === "/images/adrian.jpg") {
    return OWNER_PROFILE.avatar || "/images/profile.png";
  }
  return avatar;
}

export const RESUME_MORE_LINKS = [
  {
    id: "portfolio",
    label: "Portfolio Website",
    subtitle: "sourav.frpc.tech",
    url: OWNER_PROFILE.website,
  },
  {
    id: "myastalife",
    label: "MyAstaLife",
    subtitle: "myastalife.com · 2,700+ users",
    url: "https://myastalife.com/",
  },
  {
    id: "ek-pehal-app",
    label: "Ek Pehal (App Store)",
    subtitle: "iOS Civic Governance App",
    url: "https://apps.apple.com/in/app/ek-pehal/id6781161002",
  },
  {
    id: "nature4ever",
    label: "Nature Forever Sciences",
    subtitle: "nature4ever.com",
    url: "https://www.nature4ever.com",
  },
  {
    id: "timetradex",
    label: "Time TradeX",
    subtitle: "timetradex.com",
    url: "https://timetradex.com",
  },
  {
    id: "nooriyat",
    label: "Nooriyat",
    subtitle: "dev-build.nooriyat.org",
    url: "https://dev-build.nooriyat.org",
  },
  {
    id: "peoplehelppeople",
    label: "PeopleHelpPeople",
    subtitle: "peoplehelppeople.live",
    url: "https://peoplehelppeople.live",
  },
  {
    id: "leetcode-post",
    label: "LeetCode Rank 805 / 29,608",
    subtitle: "Bi-Weekly Contest 112",
    url: "https://www.linkedin.com/posts/sourav-dubey00_connections-leetcode-codingachievement-activity-7103794444423864320-kSVQ/?utm_source=share&utm_medium=member_desktop",
  },
];

export function buildCmsContacts(cmsData) {
  const profile = cmsData?.profile;
  const socialLinks = cmsData?.socialLinks?.length ? cmsData.socialLinks : socials;
  const projects = cmsData?.projects || [];

  const fullName = profile?.fullName || OWNER_PROFILE.name;
  const initials =
    fullName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0].toUpperCase())
      .join("") || "SD";
  const website = profile?.website || OWNER_PROFILE.website;
  const visibleEmail =
    profile?.showEmailPublic === false ? "" : profile?.email || OWNER_PROFILE.email;
  const visiblePhone =
    profile?.showPhonePublic === false
      ? ""
      : profile?.phone || OWNER_PROFILE.phone || "";

  const myCard = {
    id: "sourav-my-card",
    name: fullName.toLowerCase(),
    displayName: fullName,
    subtitle: "My Card",
    section: "MY_CARD",
    isMyCard: true,
    avatarType: "img",
    avatarSrc: resolveAvatarSrc(profile?.profileAvatar || profile?.profileImage),
    initials,
    role: profile?.professionalTitle || profile?.shortHeadline || OWNER_PROFILE.role,
    location: profile?.location || OWNER_PROFILE.location,
    timezone: profile?.timezone || OWNER_PROFILE.timezone,
    availability: profile?.currentProfessionalStatus || OWNER_PROFILE.availability,
    email: visibleEmail,
    phone: visiblePhone,
    emailLabel: "email",
    website: website.replace(/^https?:\/\//, ""),
    websiteUrl: website,
    sharedLabel: "Contacts Only",
    notes:
      profile?.shortIntroduction ||
      profile?.description ||
      "Hey! I'm Sourav Dubey, a Software Engineer at Nature Forever Sciences Pvt. Ltd. based in Ludhiana, Punjab, India. Building production React.js, React Native, Bun.js, Elysia.js & Web3 products.",
    posterGradient:
      "linear-gradient(155deg, #0d1b36 0%, #172d52 46%, #292942 78%, #1d2033 100%)",
    posterGlow: "rgba(96, 165, 250, 0.28)",
    accentLabelColor: "#7dd3fc",
    socials: socialLinks.map((s) => ({
      id: s.id,
      text: s.label || s.text || s.platform,
      link: s.url || s.link,
      icon: s.icon,
      bg: s.bg,
    })),
    moreLinks: RESUME_MORE_LINKS,
    experiences: cmsData?.experiences?.length ? cmsData.experiences : EXPERIENCE_ITEMS,
    educations: cmsData?.educations?.length ? cmsData.educations : EDUCATION_ITEMS,
    achievements: ACHIEVEMENTS_ITEMS,
  };

  if (projects.length === 0) {
    return [myCard, ...DEFAULT_CONTACTS.slice(1)];
  }

  const extraResumeContacts = DEFAULT_CONTACTS.slice(1).filter(
    (dc) =>
      !projects.some(
        (p) => (p.slug || p.id || "").toLowerCase() === dc.id.toLowerCase()
      )
  );

  const projectCards = projects
    .filter((p) => p.visible !== false)
    .map((p) => {
      const displayName = p.name || p.title || "Project";
      const words = displayName.split(/\s+/).filter(Boolean);
      const projInitials =
        words.length >= 2
          ? (words[0][0] + words[1][0]).toUpperCase()
          : displayName.slice(0, 2).toUpperCase();
      const url = p.liveUrl || p.githubUrl || p.repoUrl || website;
      const slug = (p.slug || p.id || "").toLowerCase();
      const defaultMatch = DEFAULT_CONTACTS.find((d) => d.id === slug);

      return {
        id: p.slug || p.id,
        name: displayName,
        displayName,
        subtitle: defaultMatch?.subtitle || p.category || "Portfolio",
        section: displayName[0].toUpperCase(),
        avatarType: p.logoUrl || p.thumbnailUrl ? "icon" : "initials",
        iconSrc: p.logoUrl || p.thumbnailUrl || undefined,
        initials: projInitials,
        avatarBg:
          defaultMatch?.avatarBg ||
          "linear-gradient(145deg, #2563eb 0%, #4f46e5 100%)",
        role: p.shortDescription || p.summary || p.category,
        location: p.infrastructure || p.category || "Portfolio",
        availability: p.projectStatus || "Shipped",
        email: visibleEmail,
        phone: visiblePhone,
        emailLabel: "contact",
        website: url ? url.replace(/^https?:\/\//, "") : "",
        websiteUrl: url,
        sharedLabel: "Public Project",
        notes: p.detailedDescription || p.shortDescription || "",
        posterGradient:
          defaultMatch?.posterGradient ||
          "linear-gradient(155deg, #0d1b36 0%, #162b4d 52%, #111b2e 100%)",
        posterGlow: defaultMatch?.posterGlow || "rgba(56, 189, 248, 0.22)",
        accentLabelColor: defaultMatch?.accentLabelColor || "#7dd3fc",
        targetWindow: defaultMatch?.targetWindow,
      };
    });

  return [myCard, ...projectCards, ...extraResumeContacts];
}

export const DEFAULT_CONTACTS = [
  {
    id: "sourav-my-card",
    name: "sourav dubey",
    displayName: OWNER_PROFILE.name,
    subtitle: "My Card",
    section: "MY_CARD",
    isMyCard: true,
    avatarType: "img",
    avatarSrc: OWNER_PROFILE.avatar || "/images/profile.png",
    initials: "SD",
    role: OWNER_PROFILE.role,
    location: OWNER_PROFILE.location,
    timezone: OWNER_PROFILE.timezone,
    availability: OWNER_PROFILE.availability,
    email: OWNER_PROFILE.email,
    phone: OWNER_PROFILE.phone,
    emailLabel: "email",
    website: OWNER_PROFILE.website.replace(/^https?:\/\//, ""),
    websiteUrl: OWNER_PROFILE.website,
    sharedLabel: "Contacts Only",
    notes:
      "Hey! I'm Sourav Dubey, a Software Engineer at Nature Forever Sciences Pvt. Ltd. based in Ludhiana, Punjab, India. Building production React.js, React Native, Bun.js, Elysia.js & Web3 products.",
    posterGradient:
      "linear-gradient(155deg, #0d1b36 0%, #172d52 46%, #292942 78%, #1d2033 100%)",
    posterGlow: "rgba(96, 165, 250, 0.28)",
    accentLabelColor: "#7dd3fc",
    socials,
    moreLinks: RESUME_MORE_LINKS,
    experiences: EXPERIENCE_ITEMS,
    educations: EDUCATION_ITEMS,
    achievements: ACHIEVEMENTS_ITEMS,
  },
  {
    id: "ek-pehal",
    name: "Ek Pehal",
    displayName: "Ek Pehal",
    subtitle: "Portfolio",
    section: "E",
    avatarType: "icon",
    iconSrc: "/images/apps/swairaj/app-icon.png",
    initials: "EP",
    avatarBg: "linear-gradient(145deg, #2563eb 0%, #1d4ed8 100%)",
    role: "Civic Engagement & Governance Platform · React Native & TypeScript",
    location: "Zustand · TanStack Query · Firebase Auth · FlashList",
    availability: "Live on App Store",
    email: OWNER_PROFILE.email,
    phone: OWNER_PROFILE.phone,
    emailLabel: "developer",
    website: "apps.apple.com/in/app/ek-pehal/id6781161002",
    websiteUrl: "https://apps.apple.com/in/app/ek-pehal/id6781161002",
    sharedLabel: "Mobile Application",
    notes:
      "Engineered civic engagement mobile application using React Native and TypeScript with Zustand, TanStack Query, Firebase Auth, FlashList, and real-time governance feeds.",
    posterGradient:
      "linear-gradient(155deg, #0f2438 0%, #16334a 52%, #132238 100%)",
    posterGlow: "rgba(56, 189, 248, 0.24)",
    accentLabelColor: "#7dd3fc",
    targetWindow: "swairaj",
  },
  {
    id: "faceonn",
    name: "Faceonn",
    displayName: "Faceonn",
    subtitle: "Portfolio",
    section: "F",
    avatarType: "icon",
    iconSrc: "/images/apps/faceonn/app-icon.png",
    initials: "FO",
    avatarBg: "linear-gradient(145deg, #3b82f6 0%, #2563eb 100%)",
    role: "HD Video Conferencing & Collaboration Platform",
    location: "faceonn.com · React · WebRTC",
    availability: "Live Product",
    email: "demo@gmail.com",
    emailLabel: "demo",
    website: "faceonn.com",
    websiteUrl: "https://faceonn.com",
    sharedLabel: "Live Product",
    notes:
      "Real-time WebRTC video conferencing platform at faceonn.com. Demo login — Email: demo@gmail.com | Password: demo@123.",
    posterGradient:
      "linear-gradient(155deg, #16183b 0%, #222354 52%, #12172e 100%)",
    posterGlow: "rgba(139, 92, 246, 0.26)",
    accentLabelColor: "#a78bfa",
    targetWindow: "faceonn",
  },
  {
    id: "jikeleza",
    name: "Jikeleza",
    displayName: "Jikeleza",
    subtitle: "Portfolio",
    section: "J",
    avatarType: "icon",
    iconSrc: "/images/apps/jikeleza/app-icon.png",
    initials: "JK",
    avatarBg: "linear-gradient(145deg, #0ea5e9 0%, #0284c7 100%)",
    role: "Dual-Interface Ride-Hailing Platform (Rider & Driver Apps)",
    location: "React Native · TypeScript · Socket.io · Google Maps · iKhokha",
    availability: "Mobile Application",
    email: OWNER_PROFILE.email,
    phone: OWNER_PROFILE.phone,
    emailLabel: "developer",
    website: OWNER_PROFILE.website.replace(/^https?:\/\//, ""),
    websiteUrl: OWNER_PROFILE.website,
    sharedLabel: "Mobile Application",
    notes:
      "Dual-interface Rider and Driver ride-hailing app using React Native, TypeScript, Zustand, Socket.io with Google Maps APIs, iKhokha payment gateway, P2P wallet transfers, and Reanimated.",
    posterGradient:
      "linear-gradient(155deg, #0d2238 0%, #153654 52%, #101e33 100%)",
    posterGlow: "rgba(56, 189, 248, 0.24)",
    accentLabelColor: "#67d2ff",
    targetWindow: "jikeleza",
  },
  {
    id: "myastalife",
    name: "MyAstaLife",
    displayName: "MyAstaLife",
    subtitle: "Web Project",
    section: "M",
    avatarType: "initials",
    initials: "MA",
    avatarBg: "linear-gradient(145deg, #2563eb 0%, #0ea5e9 100%)",
    role: "E-Commerce & Direct-Selling Platform · 2,700+ Live Users",
    location: "React.js · Bun.js · Elysia.js",
    availability: "Production · 2,700+ Users",
    email: OWNER_PROFILE.email,
    phone: OWNER_PROFILE.phone,
    emailLabel: "developer",
    website: "myastalife.com",
    websiteUrl: "https://myastalife.com/",
    sharedLabel: "Live Production",
    notes:
      "Production e-commerce and direct-selling platform built with React.js, Bun.js, and Elysia.js serving 2,700+ live users with direct, referral, level-based, and lifetime reward workflows.",
    posterGradient:
      "linear-gradient(155deg, #10263b 0%, #1a3d54 52%, #111e2e 100%)",
    posterGlow: "rgba(59, 130, 246, 0.24)",
    accentLabelColor: "#7dd3fc",
  },
  {
    id: "zilon-wallet",
    name: "Zilon-Wallet",
    displayName: "Zilon-Wallet",
    subtitle: "Crypto Wallet",
    section: "Z",
    avatarType: "initials",
    initials: "ZW",
    avatarBg: "linear-gradient(145deg, #4f46e5 0%, #2563eb 100%)",
    role: "Cross-Platform Cryptocurrency Wallet (iOS & Android)",
    location: "React Native · TypeScript · Ethers.js · Viem · Zod",
    availability: "Web3 Mobile App",
    email: OWNER_PROFILE.email,
    phone: OWNER_PROFILE.phone,
    emailLabel: "developer",
    website: OWNER_PROFILE.website.replace(/^https?:\/\//, ""),
    websiteUrl: OWNER_PROFILE.website,
    sharedLabel: "Mobile Application",
    notes:
      "Cross-platform crypto wallet built with React Native, TypeScript, custom Zustand stores, Ethers.js, Viem, TanStack Form, and Zod for decentralized P2P transfers and in-app token swaps.",
    posterGradient:
      "linear-gradient(155deg, #171a3b 0%, #24295c 52%, #12172e 100%)",
    posterGlow: "rgba(129, 140, 248, 0.26)",
    accentLabelColor: "#a5b4fc",
  },
  {
    id: "github",
    name: "GitHub",
    displayName: "GitHub — Souravgne",
    subtitle: "@Souravgne",
    section: "G",
    avatarType: "icon",
    iconSrc: "/icons/github.svg",
    initials: "GH",
    avatarBg: "linear-gradient(145deg, #334155 0%, #1e293b 100%)",
    role: "Open Source & Engineering Repositories",
    location: "github.com/Souravgne",
    availability: "Active Profile",
    email: OWNER_PROFILE.email,
    emailLabel: "dev",
    website: "github.com/Souravgne",
    websiteUrl: OWNER_PROFILE.github,
    sharedLabel: "Public Profile",
    notes:
      "Explore React.js, React Native, TypeScript, Bun.js, Elysia.js, and Web3 repositories maintained by Sourav Dubey.",
    posterGradient:
      "linear-gradient(155deg, #151c28 0%, #1e293b 52%, #111827 100%)",
    posterGlow: "rgba(148, 163, 184, 0.2)",
    accentLabelColor: "#cbd5e1",
  },
  {
    id: "linkedin",
    name: "LinkedIn",
    displayName: "LinkedIn — Sourav Dubey",
    subtitle: "sourav-dubey00",
    section: "L",
    avatarType: "icon",
    iconSrc: "/icons/linkedin.svg",
    initials: "IN",
    avatarBg: "linear-gradient(145deg, #0a66c2 0%, #1d4ed8 100%)",
    role: "Software Engineer · Nature Forever Sciences Pvt. Ltd.",
    location: "Ludhiana / Mohali, Punjab, India",
    availability: "Open to Connect",
    email: OWNER_PROFILE.email,
    phone: OWNER_PROFILE.phone,
    emailLabel: "work",
    website: "linkedin.com/in/sourav-dubey00",
    websiteUrl: OWNER_PROFILE.linkedin,
    sharedLabel: "Professional",
    notes:
      "Connect with Sourav Dubey on LinkedIn for Software Engineering, Full Stack, React Native, and Web3 opportunities.",
    posterGradient:
      "linear-gradient(155deg, #0f2544 0%, #173866 52%, #0e1d36 100%)",
    posterGlow: "rgba(59, 130, 246, 0.26)",
    accentLabelColor: "#7dd3fc",
  },
  {
    id: "leetcode",
    name: "LeetCode",
    displayName: "LeetCode — Half-Engineer",
    subtitle: "800+ Solved · 1657 Max",
    section: "L",
    avatarType: "icon",
    iconSrc: "/icons/leetcode.svg",
    initials: "LC",
    avatarBg: "linear-gradient(145deg, #f59e0b 0%, #d97706 100%)",
    role: "Competitive Programming · Global Rank 805 / 29,608 (Bi-Weekly 112)",
    location: "leetcode.com/u/Half-Engineer",
    availability: "1657 Max Rating",
    email: OWNER_PROFILE.email,
    emailLabel: "profile",
    website: "leetcode.com/u/Half-Engineer",
    websiteUrl: OWNER_PROFILE.leetcode,
    sharedLabel: "Coding Profile",
    notes:
      "800+ problems solved on LeetCode with a peak contest rating of 1657 and Global Rank 805 / 29,608 in Bi-Weekly Contest 112. Specialist at Code Studio.",
    posterGradient:
      "linear-gradient(155deg, #241b12 0%, #362615 52%, #191512 100%)",
    posterGlow: "rgba(245, 158, 11, 0.24)",
    accentLabelColor: "#fcd34d",
  },
];
