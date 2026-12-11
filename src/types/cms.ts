export type ContentStatus = "draft" | "published" | "archived";

export interface AdminUser {
  id: string;
  username: string;
  email: string;
  phone?: string | null;
  displayName: string;
  role: string;
}

export interface HeroConfig {
  mainNameText: string;
  subtitle: string;
  professionLabels: string[];
  welcomeMessage: string;
  supportingDescription: string;
  animatedText: string;
  visible: boolean;
  alignment: "left" | "center" | "right";
  animationStyle: "cinematic" | "subtle" | "none";
}

export interface SystemIdentity {
  portfolioVersion: string;
  osName: string;
  chip: string;
  memory: string;
  serialNumber: string;
  latestUpdate: string;
}

export interface PersonalProfile {
  fullName: string;
  firstName: string;
  lastName: string;
  professionalTitle: string;
  shortHeadline: string;
  tagline: string;
  description: string;
  shortIntroduction: string;
  fullBiography: string;
  location: string;
  country: string;
  timezone: string;
  profileImage: string;
  profileAvatar: string;
  availabilityStatus: "available" | "busy" | "open" | "unavailable";
  currentProfessionalStatus: string;
  email: string;
  phone: string;
  website: string;
  preferredContactMethod: string;
  showEmailPublic: boolean;
  showPhonePublic: boolean;
  hero: HeroConfig;
  systemIdentity: SystemIdentity;
}

export interface AboutMeta {
  sectionTitle: string;
  shortIntroduction: string;
  detailedBiography: string;
  careerJourney: string;
  educationSummary: string;
  professionalInterests: string[];
  personalInterests: string[];
  achievements: string[];
  certifications: string[];
  languages: string[];
  additionalInfo: string;
}

export interface AboutBlockContent {
  paragraphs: string[];
  bullets: string[];
  links: Array<{ label: string; url: string }>;
  imageUrl: string | null;
}

export interface AboutBlock {
  id: string;
  sectionKey: string;
  blockType: string;
  title: string;
  content: AboutBlockContent;
  displayOrder: number;
  visible: boolean;
  status: ContentStatus;
  updatedAt?: string;
}

export interface ExperienceItem {
  id: string;
  company: string;
  jobTitle: string;
  role?: string;
  employmentType: string;
  startDate: string;
  endDate: string | null;
  isCurrent: boolean;
  period?: string;
  location: string;
  logoUrl: string | null;
  description: string;
  responsibilities: string[];
  highlights?: string[];
  technologies: string[];
  tags?: string[];
  companyWebsite: string | null;
  displayOrder: number;
  visible: boolean;
  status: ContentStatus;
}

export interface EducationItem {
  id: string;
  institution: string;
  degree: string;
  fieldOfStudy: string;
  focus?: string;
  startYear: string;
  endYear: string;
  period?: string;
  grade: string;
  description: string;
  location?: string;
  logoUrl: string | null;
  displayOrder: number;
  visible: boolean;
  status: ContentStatus;
}

export interface SkillItem {
  id: string;
  name: string;
  category: string;
  icon: string | null;
  proficiency: number | null;
  showProficiency: boolean;
  description: string;
  displayOrder: number;
  visible: boolean;
  status: ContentStatus;
}

export interface ProjectItem {
  id: string;
  slug: string;
  name: string;
  title?: string;
  shortDescription: string;
  summary?: string;
  subtitle?: string;
  detailedDescription: string;
  category: string;
  projectStatus: string;
  logoUrl: string | null;
  thumbnailUrl: string | null;
  coverImageUrl: string | null;
  previewImage?: string;
  gallery: string[];
  technologies: string[];
  techStack?: string[];
  frameworks: string[];
  languages: string[];
  databaseInfo: string;
  infrastructure: string;
  architectureSummary: string;
  liveUrl: string | null;
  githubUrl: string | null;
  repoUrl?: string | null;
  playStoreUrl: string | null;
  appStoreUrl: string | null;
  demoUrl: string | null;
  docsUrl: string | null;
  internalUrl?: string;
  favicon?: string;
  featured: boolean;
  showInFinder: boolean;
  showOnDesktop: boolean;
  showInListing: boolean;
  showInSafari: boolean;
  showInRecruiter?: boolean;
  keyFeatures: string[];
  highlights?: string[];
  challenges: string;
  contribution: string;
  technicalHighlights: string[];
  screenshots: string[];
  videoUrl: string | null;
  displayOrder: number;
  visible: boolean;
  status: ContentStatus;
}

export interface ResumeVersion {
  id: string;
  originalFilename: string;
  displayName: string;
  versionLabel: string;
  mimeType: string;
  fileSize: number;
  publicUrl: string;
  sha256?: string;
  notes: string;
  isActive: boolean;
  state: ContentStatus;
  uploadedBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface FinderFolder {
  id: string;
  slug: string;
  parentId: string | null;
  name: string;
  locationType: string;
  icon: string;
  displayOrder: number;
  visible: boolean;
  isSystem: boolean;
  isLocked?: boolean;
  allowAdminEdit?: boolean;
  projectId: string | null;
}

export interface FinderDocument {
  id: string;
  slug: string;
  folderId: string;
  name: string;
  fileType: "txt" | "md" | "pdf" | "json" | "img" | "audio" | "video" | "url";
  subtitle: string;
  content: string;
  draftContent?: string;
  publishedContent: string;
  urlHref: string | null;
  internalUrl: string | null;
  imageUrl: string | null;
  mimeType?: string;
  fileSize?: number;
  hasStoredFile?: boolean;
  mediaAssetId?: string;
  sourceType?: "system" | "admin";
  storageProvider?: string;
  previewUrl?: string;
  displayOrder: number;
  visible: boolean;
  status: ContentStatus;
  createdAt?: string;
  updatedAt?: string;
}

export interface LockedFolderConfig {
  enabled: boolean;
  hasPassword?: boolean;
  passwordVersion?: number;
  hint?: string;
}

export interface WallpaperScene {
  id: string;
  dbId?: string;
  label: string;
  src: string;
  startHour: number;
  endHour: number;
  timeRange?: string;
  appearance: "light" | "dark";
  luma?: number | null;
  displayOrder?: number;
}

export interface WallpaperItem {
  id: string;
  slug: string;
  name: string;
  description: string;
  category: string;
  type: "dynamic-heic" | "image" | "dynamic" | "solid";
  src: string | null;
  previewSrc: string | null;
  lightUrl?: string | null;
  darkUrl?: string | null;
  lightGradient?: string | null;
  darkGradient?: string | null;
  color?: string | null;
  sourceFile?: string;
  resolution?: { width: number; height: number; aspectRatio?: number } | null;
  frameCount?: number;
  lightSceneId?: string;
  darkSceneId?: string;
  scenes?: WallpaperScene[];
  isDefault: boolean;
  defaultMode: "dynamic" | "automatic" | "light" | "dark" | "manual";
  autoTransition: boolean;
  crossfadeMs: number;
  displayOrder: number;
  visible: boolean;
}

export interface DockAppConfig {
  id: string;
  name: string;
  icon: string | null;
  customIcon: string | null;
  description: string;
  kind: string;
  visibleInDock: boolean;
  visibleOnDesktop: boolean;
  defaultLaunch: boolean;
  dockOrder: number;
  statusLabel: string;
  roundedSquircle: boolean;
  focusOnlyOnReclick: boolean;
}

export interface MusicTrack {
  id: string;
  slug: string;
  title: string;
  artist: string;
  album: string;
  genre: string;
  year: number | null;
  duration: number | null;
  src: string;
  cover: string | null;
  artistImage: string | null;
  lyrics: string | null;
  defaultFavorite: boolean;
  displayOrder: number;
  visible: boolean;
  addedAt?: string;
}

export interface MusicPlaylist {
  id: string;
  name: string;
  description: string;
  cover: string | null;
  songIds: string[];
  isDefault: boolean;
  displayOrder: number;
  visible: boolean;
  updatedAt?: string;
}

export interface SafariLink {
  id: string;
  title: string;
  url: string;
  description: string;
  favicon: string;
  category: "favorite" | "project" | "github" | "social" | "resource" | "featured";
  accent: string;
  folderId: string;
  displayOrder: number;
  visible: boolean;
}

export interface SocialLink {
  id: string;
  platform: string;
  label: string;
  text?: string;
  url: string;
  link?: string;
  icon: string;
  bg: string;
  displayOrder: number;
  visible: boolean;
}

export interface DesktopConfig {
  welcome: {
    name: string;
    subtitle: string;
    introText: string;
    visible: boolean;
    animationStyle: "cinematic" | "subtle" | "none";
  };
  desktopIcons: Array<{
    id: string;
    label: string;
    type?: string;
    icon?: string;
    action: string;
    visible: boolean;
    order: number;
  }>;
  menuBar: {
    applicationName: string;
    showClock: boolean;
    showBattery: boolean;
    showWifi: boolean;
    showBluetooth: boolean;
    showFocus: "always" | "active" | "never";
    showSpotlight: boolean;
    showControlCenter: boolean;
    customItems: Array<{ label: string; action: string }>;
  };
  widgets: {
    clock: { visible: boolean; size: string; position: string };
    weather: { visible: boolean; size: string; position: string; city: string; latitude: number; longitude: number };
    terminal: { visible: boolean; size: string; position: string };
    music: { visible: boolean; size: string; position: string };
  };
  terminal: {
    promptUsername: string;
    promptHost: string;
    welcomeOutput: string;
    welcomeSubtext: string;
    bannerTitle: string;
    helpText: string;
    demoCommands: string[];
  };
}

export interface SeoSettings {
  pageTitle: string;
  metaDescription: string;
  canonicalUrl: string;
  ogTitle: string;
  ogDescription: string;
  ogImage: string;
  twitterImage: string;
  favicon: string;
  siteName: string;
  robotsIndex: boolean;
  robotsFollow: boolean;
  projectMetadata: Record<string, { title?: string; description?: string }>;
}

export interface AppearanceSettings {
  defaultAppearance: "light" | "dark" | "auto";
  defaultWallpaperId: string;
  defaultWallpaperMode: "dynamic" | "automatic" | "light" | "dark" | "manual";
  defaultAccentColor: string;
  defaultHighlightColor: string;
  defaultDesktopTheme: string;
  wallpaperTinting: boolean;
  reduceMotion: boolean;
  dockSize: number;
  dockMagnification: boolean;
  dockMagnificationSize: number;
  dockPosition: "bottom" | "left" | "right";
  dockAutoHide: boolean;
  dockShowRecents: boolean;
  desktopIconSize: "small" | "medium" | "large";
  doubleClickWallpaper: "none" | "reveal-desktop" | "spotlight";
  showStartupAnimation: boolean;
  startupSound: boolean;
  lockScreenMessage: string;
}

export interface MediaAsset {
  id: string;
  filename: string;
  display_label: string;
  mime_type: string;
  fileSize: number;
  width: number | null;
  height: number | null;
  storage_key: string;
  public_url: string;
  alt_text: string;
  category: string;
  finderDocumentId?: string | null;
  inUse?: boolean;
  created_at: string;
}

export interface HealthWarning {
  severity: "error" | "warning";
  code: string;
  title: string;
  message: string;
  section: string;
}

export interface DashboardOverview {
  status: {
    isPublished: boolean;
    publishedVersion: number;
    lastPublishedAt: string | null;
    lastContentUpdate: string | null;
    hasUnpublishedChanges: boolean;
    draftDocumentsCount: number;
    activeWallpaper: { id: string; name: string; type: string; previewUrl: string | null } | null;
    activeResume: { id: string; displayName: string; versionLabel: string; uploadedAt: string } | null;
    counts: {
      publishedProjects: number;
      totalProjects: number;
      finderDocuments: number;
      activeDockApps: number;
      musicTracks: number;
      wallpapers: number;
      resumes: number;
      mediaAssets: number;
    };
  };
  health: {
    healthy: boolean;
    warningCount: number;
    warnings: HealthWarning[];
  };
}

export interface ContentVersion {
  id: string;
  entity_type: string;
  entity_id: string;
  operation: string;
  summary: string;
  admin_username: string;
  created_at: string;
}

export interface AuditLogEntry {
  id: string;
  admin_username: string;
  action: string;
  resource_type: string;
  resource_id: string | null;
  ip_address: string;
  details_json: Record<string, unknown>;
  created_at: string;
}

export type RecruiterAvailabilityCode =
  | "open-to-opportunities"
  | "available-freelance"
  | "currently-employed"
  | "not-actively-looking";

export interface RecruiterSectionConfig {
  id:
    | "hero"
    | "summary"
    | "skills"
    | "experience"
    | "projects"
    | "education"
    | "achievements"
    | "resume"
    | "contact";
  label: string;
  heading: string;
  description: string;
  enabled: boolean;
  order: number;
}

export interface RecruiterAchievementItem {
  id: string;
  title: string;
  metric: string;
  description: string;
  supportingExplanation: string;
  relatedProject: string;
  evidenceUrl: string;
  category: string;
  visible: boolean;
}

export interface RecruiterModeConfig {
  enabled: boolean;
  pageTitle: string;
  headline: string;
  summary: string;
  profileImage: string;
  availabilityStatus: RecruiterAvailabilityCode;
  availabilityLabel: string;
  preferredEmploymentTypes: string[];
  showLocation: boolean;
  yearsOfExperience: string;
  primaryFocus: string;
  specializations: string[];
  industries: string[];
  careerInterests: string[];
  sections: RecruiterSectionConfig[];
  featuredProjectIds: string[];
  featuredSkillIds: string[];
  hiddenExperienceIds: string[];
  achievements: RecruiterAchievementItem[];
  showContactForm: boolean;
  preferredContactMethod: string;
  contactSectionHeading: string;
  contactSectionSubheading: string;
  defaultTheme: "auto" | "light" | "dark";
  accentColor: string;
  profilePresentation: "elevated-card" | "editorial-split" | "compact-header";
  sectionLayout: "spacious" | "compact";
  seo: {
    pageTitle: string;
    metaDescription: string;
    ogImage: string;
  };
}

export interface ContactSubmission {
  id: string;
  name: string;
  company: string;
  email: string;
  opportunityType: string;
  message: string;
  source: string;
  status: "new" | "reviewed" | "archived";
  createdAt: string;
}

export type MomentCategory =
  | "personal"
  | "project"
  | "engineering"
  | "tip"
  | "easter_egg"
  | "resume"
  | "announcement";

export type MomentTemplate = "compact" | "standard" | "interactive" | "discovery_sequence";

export type MomentTrigger =
  | "ambient"
  | "desktop_idle"
  | "finder_open"
  | "terminal_open"
  | "project_open"
  | "experience_resume_gap"
  | "multi_app_session"
  | "spotlight_first_use"
  | "about_mac_easter_egg";

export type MomentAudience =
  | "all"
  | "desktop"
  | "mobile"
  | "first_time"
  | "returning"
  | "finder_explorer"
  | "terminal_explorer"
  | "project_explorer"
  | "professional_explorer";

export interface MomentAction {
  label: string;
  destinationType: string;
  target: string;
  prefillOnly?: boolean;
  fallbackTarget?: string;
}

export interface MomentSequenceStep {
  badge?: string;
  title: string;
  body: string;
}

export interface PortfolioMomentItem {
  id: string;
  internalName: string;
  title: string;
  description: string;
  category: MomentCategory;
  template: MomentTemplate;
  icon: string;
  sourceApp: string;
  categoryLabel: string;
  imageUrl?: string;
  primaryAction: MomentAction | null;
  secondaryAction?: MomentAction | null;
  sequenceSteps?: MomentSequenceStep[];
  priority: number;
  displayOrder: number;
  enabled: boolean;
  status: ContentStatus;
  startDate: string | null;
  endDate: string | null;
  frequency: "once_ever" | "once_per_session" | "normal" | "low";
  maxImpressionsPerSession: number;
  maxImpressionsTotal: number;
  dismissBehavior: "cooldown" | "permanent" | "session";
  cooldownMinutes: number;
  trigger: MomentTrigger;
  targetApp: string;
  projectSlug: string;
  targetAudience: MomentAudience;
  isOneTime: boolean;
}

export interface PortfolioMomentsSchedulerConfig {
  initialDelayMinSec: number;
  initialDelayMaxSec: number;
  minIntervalSec: number;
  maxIntervalSec: number;
  maxPerSession: number;
  maxProjectPerSession: number;
  maxResumePerSession: number;
  minCooldownSec: number;
  idleThresholdSec: number;
  desktopIdleTriggerSec: number;
  projectDelaySec: number;
  autoDismissSec: number;
  mobileBehavior: "compact" | "reduced" | "disabled";
  pauseDuringActiveTyping: boolean;
}

export interface PortfolioMomentsConfig {
  enabled: boolean;
  scheduler: PortfolioMomentsSchedulerConfig;
  moments: PortfolioMomentItem[];
}

export interface PortfolioMomentsAnalyticsSummary {
  totals: {
    impressions: number;
    clicks: number;
    dismissals: number;
    snoozes: number;
    ctr: number;
  };
  byMoment: Array<{
    momentId: string;
    impressions: number;
    clicks: number;
    dismissals: number;
    ctr: number;
  }>;
  topViewed: Array<{ momentId: string; impressions: number }>;
  topClicked: Array<{ momentId: string; clicks: number }>;
}

export interface LaunchpadAppSettings {
  id: string;
  visibleInLaunchpad: boolean;
  name: string;
  category: string;
  description: string;
  keywords: string[];
  order: number;
}

export interface LaunchpadFolderConfig {
  id: string;
  name: string;
  appIds: string[];
  order: number;
}

export interface LaunchpadConfig {
  desktopColumns: number;
  iconSize: number;
  showPageIndicators: boolean;
  apps: Record<string, LaunchpadAppSettings>;
  folders: LaunchpadFolderConfig[];
  pages: string[][];
}

export interface CmsPortfolioPayload {
  mode: "published" | "draft";
  isPreview?: boolean;
  publishedVersion?: number;
  publishedAt?: string;
  profile: PersonalProfile;
  about: {
    meta: AboutMeta;
    blocks: AboutBlock[];
  };
  experiences: ExperienceItem[];
  educations: EducationItem[];
  skills: SkillItem[];
  techStack: Array<{ category: string; items: string[] }>;
  projects: ProjectItem[];
  activeResume: ResumeVersion | null;
  finder: {
    locations: Record<string, unknown>;
    folders: FinderFolder[];
    documents: FinderDocument[];
  };
  wallpapers: WallpaperItem[];
  defaultWallpaperId: string;
  dock: DockAppConfig[];
  music: {
    songs: MusicTrack[];
    playlists: MusicPlaylist[];
  };
  safariLinks: SafariLink[];
  socialLinks: SocialLink[];
  articles: Array<{ id: number | string; date: string; title: string; image: string; link: string; summary: string }>;
  gallery: Array<{ id: number | string; img: string; title: string; category: string }>;
  desktopConfig: DesktopConfig;
  seo: SeoSettings;
  appearance: AppearanceSettings;
  recruiterMode?: RecruiterModeConfig;
  portfolioMoments?: PortfolioMomentsConfig;
  launchpad?: LaunchpadConfig;
  lockedFolder?: LockedFolderConfig;
}
