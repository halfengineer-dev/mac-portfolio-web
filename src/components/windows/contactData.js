import { OWNER_PROFILE } from "../../constants/systemData";
import { socials } from "#constants";

export function buildCmsContacts(cmsData) {
  const profile = cmsData?.profile;
  const socialLinks = cmsData?.socialLinks?.length ? cmsData.socialLinks : socials;
  const projects = cmsData?.projects || [];

  const fullName = profile?.fullName || OWNER_PROFILE.name;
  const initials = fullName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join("") || "SD";
  const website = profile?.website || OWNER_PROFILE.website;
  const visibleEmail =
    profile?.showEmailPublic === false ? "" : profile?.email || OWNER_PROFILE.email;
  const visiblePhone =
    profile?.showPhonePublic === true && profile?.phone ? profile.phone : undefined;

  const myCard = {
    id: "sourav-my-card",
    name: fullName.toLowerCase(),
    displayName: fullName,
    subtitle: "My Card",
    section: "MY_CARD",
    isMyCard: true,
    avatarType: profile?.profileAvatar ? "img" : "memoji",
    avatarSrc: profile?.profileAvatar || undefined,
    initials,
    role: profile?.professionalTitle || profile?.shortHeadline || OWNER_PROFILE.role,
    location: profile?.location || OWNER_PROFILE.location,
    timezone: profile?.timezone || OWNER_PROFILE.timezone,
    availability: profile?.currentProfessionalStatus || OWNER_PROFILE.availability,
    email: visibleEmail,
    phone: visiblePhone,
    emailLabel: "home",
    website: website.replace(/^https?:\/\//, ""),
    websiteUrl: website,
    sharedLabel: "Contacts Only",
    notes:
      profile?.shortIntroduction ||
      profile?.description ||
      "Full Stack Developer, App Developer & Blockchain Enthusiast based in Ludhiana, India. Building React Native apps, Next.js platforms & EVM smart contracts.",
    posterGradient: "linear-gradient(180deg, #324725 0%, #26381d 48%, #1c2a15 100%)",
    posterGlow: "rgba(114, 194, 96, 0.18)",
    accentLabelColor: "#6fd163",
    socials: socialLinks.map((s) => ({
      id: s.id,
      text: s.label || s.text || s.platform,
      link: s.url || s.link,
      icon: s.icon,
      bg: s.bg,
    })),
  };

  if (projects.length === 0) {
    return [myCard, ...DEFAULT_CONTACTS.slice(1)];
  }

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
      return {
        id: p.slug || p.id,
        name: displayName,
        subtitle: p.category || "Portfolio Project",
        section: displayName[0].toUpperCase(),
        avatarType: p.logoUrl || p.thumbnailUrl ? "icon" : "initials",
        iconSrc: p.logoUrl || p.thumbnailUrl || undefined,
        initials: projInitials,
        avatarBg: "linear-gradient(145deg, #007aff 0%, #5856d6 100%)",
        role: p.shortDescription || p.summary || p.category,
        location: p.infrastructure || p.category || "Portfolio",
        email: visibleEmail,
        emailLabel: "support",
        website: url ? url.replace(/^https?:\/\//, "") : "",
        websiteUrl: url,
        sharedLabel: "Public Project",
        notes: p.detailedDescription || p.shortDescription || "",
      };
    });

  return [myCard, ...projectCards];
}

export const DEFAULT_CONTACTS = [
  {
    id: "sourav-my-card",
    name: "sourav dubey",
    displayName: OWNER_PROFILE.name,
    subtitle: "My Card",
    section: "MY_CARD",
    isMyCard: true,
    avatarType: "memoji",
    initials: "SD",
    role: OWNER_PROFILE.role,
    location: OWNER_PROFILE.location,
    timezone: OWNER_PROFILE.timezone,
    availability: OWNER_PROFILE.availability,
    email: OWNER_PROFILE.email,
    emailLabel: "home",
    website: OWNER_PROFILE.website.replace(/^https?:\/\//, ""),
    websiteUrl: OWNER_PROFILE.website,
    sharedLabel: "Contacts Only",
    notes:
      "Full Stack Developer, App Developer & Blockchain Enthusiast based in Ludhiana, India. Building React Native apps, Next.js platforms & EVM smart contracts.",
    posterGradient: "linear-gradient(180deg, #324725 0%, #26381d 48%, #1c2a15 100%)",
    posterGlow: "rgba(114, 194, 96, 0.18)",
    accentLabelColor: "#6fd163",
    socials,
  },
  {
    id: "chainvault",
    name: "ChainVault DeFi",
    subtitle: "Web3 & Solidity dApp",
    section: "C",
    avatarType: "initials",
    initials: "CV",
    avatarBg: "linear-gradient(145deg, #6366f1 0%, #4338ca 100%)",
    role: "Decentralized Multi-Sig Vault & Analytics",
    location: "EVM Networks",
    email: OWNER_PROFILE.email,
    emailLabel: "support",
    website: "github.com/souravdubey",
    websiteUrl: OWNER_PROFILE.github,
    sharedLabel: "Public Project",
    notes:
      "Non-custodial treasury & smart contract interaction interface built with Solidity, Next.js, TypeScript, and ethers.js.",
    posterGradient: "linear-gradient(180deg, #272b4d 0%, #1d203b 52%, #15172b 100%)",
    posterGlow: "rgba(129, 140, 248, 0.18)",
    accentLabelColor: "#93a5ff",
    targetWindow: "finder",
  },
  {
    id: "github",
    name: "GitHub",
    subtitle: "@souravdubey",
    section: "G",
    avatarType: "icon",
    iconSrc: "/icons/github.svg",
    initials: "GH",
    avatarBg: "linear-gradient(145deg, #374151 0%, #1f2937 100%)",
    role: "Open Source & Engineering Repositories",
    location: "github.com/souravdubey",
    email: OWNER_PROFILE.email,
    emailLabel: "dev",
    website: "github.com/souravdubey",
    websiteUrl: OWNER_PROFILE.github,
    sharedLabel: "Public Profile",
    notes:
      "Explore full-stack, React Native, Next.js, and Solidity repositories maintained by Sourav Dubey.",
    posterGradient: "linear-gradient(180deg, #2b303a 0%, #1f232b 52%, #16191f 100%)",
    posterGlow: "rgba(156, 163, 175, 0.14)",
    accentLabelColor: "#9ca3af",
  },
  {
    id: "jikeleza",
    name: "Jikeleza",
    subtitle: "React Native Mobility",
    section: "J",
    avatarType: "initials",
    initials: "JK",
    avatarBg: "linear-gradient(145deg, #0ea5e9 0%, #0369a1 100%)",
    role: "Cross-Platform Mobile & Web Mobility Platform",
    location: "React Native · Expo · Node.js",
    email: OWNER_PROFILE.email,
    emailLabel: "project",
    website: "souravdubey.dev",
    websiteUrl: OWNER_PROFILE.website,
    sharedLabel: "Featured Work",
    notes:
      "60 FPS mobility & commute app with live GPS route updates, offline-resilient booking queues, and PostgreSQL backend.",
    posterGradient: "linear-gradient(180deg, #1b3a4b 0%, #152d3b 52%, #0f212b 100%)",
    posterGlow: "rgba(56, 189, 248, 0.18)",
    accentLabelColor: "#67d2ff",
    targetWindow: "finder",
  },
  {
    id: "linkedin",
    name: "LinkedIn",
    subtitle: "Sourav Dubey",
    section: "L",
    avatarType: "icon",
    iconSrc: "/icons/linkedin.svg",
    initials: "IN",
    avatarBg: "linear-gradient(145deg, #0a66c2 0%, #004182 100%)",
    role: "Professional Network & Experience",
    location: "Ludhiana, India",
    email: OWNER_PROFILE.email,
    emailLabel: "work",
    website: "linkedin.com/in/souravdubey",
    websiteUrl: OWNER_PROFILE.linkedin,
    sharedLabel: "Professional",
    notes:
      "Connect on LinkedIn for Full Stack, React Native Mobile, and Web3 Engineering opportunities.",
    posterGradient: "linear-gradient(180deg, #193454 0%, #132842 52%, #0e1e33 100%)",
    posterGlow: "rgba(59, 130, 246, 0.2)",
    accentLabelColor: "#6fb3ff",
  },
  {
    id: "portfolio",
    name: "Portfolio Web",
    subtitle: "souravdubey.dev",
    section: "P",
    avatarType: "icon",
    iconSrc: "/icons/atom.svg",
    initials: "SD",
    avatarBg: "linear-gradient(145deg, #34c759 0%, #15803d 100%)",
    role: "Interactive macOS Portfolio OS",
    location: "souravdubey.dev",
    email: OWNER_PROFILE.email,
    emailLabel: "contact",
    website: "souravdubey.dev",
    websiteUrl: OWNER_PROFILE.website,
    sharedLabel: "Live Site",
    notes:
      "Interactive Sequoia-inspired portfolio desktop showcasing Finder, Safari, Calendar, Terminal, and Resume.",
    posterGradient: "linear-gradient(180deg, #21402b 0%, #193121 52%, #122418 100%)",
    posterGlow: "rgba(52, 211, 153, 0.16)",
    accentLabelColor: "#6be398",
  },
  {
    id: "twitter",
    name: "Twitter / X",
    subtitle: "@souravdubey",
    section: "T",
    avatarType: "icon",
    iconSrc: "/icons/twitter.svg",
    initials: "X",
    avatarBg: "linear-gradient(145deg, #1da1f2 0%, #0c7abf 100%)",
    role: "Engineering Notes & Build Logs",
    location: "x.com/souravdubey",
    email: OWNER_PROFILE.email,
    emailLabel: "social",
    website: "x.com/souravdubey",
    websiteUrl: "https://x.com/souravdubey",
    sharedLabel: "Public Profile",
    notes:
      "Sharing React Native performance tips, Web3 security patterns, and UI motion experiments.",
    posterGradient: "linear-gradient(180deg, #19374f 0%, #132a3d 52%, #0d1e2d 100%)",
    posterGlow: "rgba(56, 189, 248, 0.18)",
    accentLabelColor: "#68c7ff",
  },
];
