import { Suspense, lazy, useEffect, useRef, useState } from "react";
import {
  Activity,
  AppWindow,
  Bell,
  Briefcase,
  Compass,
  Eye,
  FileText,
  FolderGit2,
  FolderOpen,
  Globe,
  GraduationCap,
  Image as ImageIcon,
  Layers,
  LayoutDashboard,
  LayoutGrid,
  Loader2,
  LogOut,
  Mail,
  Menu,
  Monitor,
  Moon,
  Music,
  Palette,
  PanelLeftClose,
  PanelLeftOpen,
  Rocket,
  ShieldCheck,
  Sparkles,
  Sun,
  User,
  UserCheck,
  X,
} from "lucide-react";
import {
  createPreviewToken,
  logoutAdminAccount,
  publishPortfolio,
} from "../../services/cmsClient";
import type {
  AdminUser,
  CmsPortfolioPayload,
  DashboardOverview,
  ResumeVersion,
} from "../../types/cms";
import {
  AdminToastBanner,
  ConfirmModal,
  FieldLabel,
  StatusBadge,
  inputClass,
  primaryBtnClass,
  secondaryBtnClass,
} from "./AdminPrimitives";

const OverviewSection = lazy(() => import("../sections/OverviewSection"));
const ProfileSection = lazy(() => import("../sections/ProfileSection"));
const AboutSection = lazy(() => import("../sections/AboutSection"));
const ExperienceEducationSection = lazy(() => import("../sections/ExperienceEducationSection"));
const SkillsSection = lazy(() => import("../sections/SkillsSection"));
const ProjectsSection = lazy(() => import("../sections/ProjectsSection"));
const ResumeSection = lazy(() => import("../sections/ResumeSection"));
const FinderSection = lazy(() => import("../sections/FinderSection"));
const WallpapersSection = lazy(() => import("../sections/WallpapersSection"));
const DockSection = lazy(() => import("../sections/DockSection"));
const MusicSection = lazy(() => import("../sections/MusicSection"));
const SafariLinksSection = lazy(() => import("../sections/SafariLinksSection"));
const DesktopSettingsSection = lazy(() => import("../sections/DesktopSettingsSection"));
const LaunchpadSection = lazy(() => import("../sections/LaunchpadSection"));
const ContactSocialSection = lazy(() => import("../sections/ContactSocialSection"));
const SeoSection = lazy(() => import("../sections/SeoSection"));
const AppearanceSection = lazy(() => import("../sections/AppearanceSection"));
const MediaLibrarySection = lazy(() => import("../sections/MediaLibrarySection"));
const SecuritySection = lazy(() => import("../sections/SecuritySection"));
const ActivityLogSection = lazy(() => import("../sections/ActivityLogSection"));
const RecruiterModeSection = lazy(() => import("../sections/RecruiterModeSection"));
const PortfolioMomentsSection = lazy(() => import("../sections/PortfolioMomentsSection"));

const NAV_ITEMS = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "recruiter", label: "Recruiter Mode", icon: UserCheck },
  { id: "moments", label: "Portfolio Moments", icon: Bell },
  { id: "profile", label: "Personal Profile", icon: User },
  { id: "about", label: "About Me", icon: Sparkles },
  { id: "experience", label: "Experience", icon: Briefcase },
  { id: "education", label: "Education", icon: GraduationCap },
  { id: "skills", label: "Skills", icon: Layers },
  { id: "projects", label: "Projects", icon: FolderGit2 },
  { id: "resume", label: "Resume", icon: FileText },
  { id: "finder", label: "Finder & Locked", icon: FolderOpen },
  { id: "wallpapers", label: "Wallpapers", icon: ImageIcon },
  { id: "dock", label: "Dock & Apps", icon: AppWindow },
  { id: "music", label: "Music Library", icon: Music },
  { id: "safari", label: "Safari", icon: Compass },
  { id: "desktop", label: "Desktop Settings", icon: Monitor },
  { id: "launchpad", label: "Launchpad", icon: LayoutGrid },
  { id: "contact", label: "Contact & Social", icon: Mail },
  { id: "seo", label: "SEO", icon: Globe },
  { id: "appearance", label: "Appearance", icon: Palette },
  { id: "media", label: "Media Library", icon: ImageIcon },
  { id: "security", label: "Security", icon: ShieldCheck },
  { id: "activity", label: "Activity Log", icon: Activity },
] as const;

export default function AdminShell({
  user,
  draft,
  resumes,
  overview,
  onReload,
  onLoggedOut,
}: {
  user: AdminUser;
  draft: CmsPortfolioPayload;
  resumes: ResumeVersion[];
  overview: DashboardOverview;
  onReload: () => Promise<void>;
  onLoggedOut: () => void;
}) {
  const [section, setSection] = useState<string>("overview");
  const [collapsed, setCollapsed] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(() => {
    if (typeof window === "undefined") return false;
    const saved = window.localStorage?.getItem("sd_admin_theme");
    if (saved) return saved === "dark";
    return window.matchMedia?.("(prefers-color-scheme: dark)").matches ?? false;
  });
  const [publishModalOpen, setPublishModalOpen] = useState(false);
  const [publishNotes, setPublishNotes] = useState("");
  const [publishing, setPublishing] = useState(false);
  const [toast, setToast] = useState<{ type: "success" | "error" | "info"; message: string } | null>(null);
  const mainScrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    mainScrollRef.current?.scrollTo({ top: 0 });
  }, [section]);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", darkMode ? "dark" : "light");
    document.title = "Portfolio Admin — Sourav Dubey";
    try {
      window.localStorage?.setItem("sd_admin_theme", darkMode ? "dark" : "light");
    } catch {
      // Ignore
    }
  }, [darkMode]);

  const showToast = (type: "success" | "error" | "info", message: string) => {
    setToast({ type, message });
    setTimeout(() => {
      setToast((cur) => (cur?.message === message ? null : cur));
    }, 4000);
  };

  const handleOpenPreview = async () => {
    try {
      const res = await createPreviewToken();
      window.open(res.previewUrl, "_blank", "noopener,noreferrer");
      showToast("info", "Opened live portfolio in Draft Preview mode.");
    } catch (err) {
      showToast("error", err instanceof Error ? err.message : "Failed to start preview.");
    }
  };

  const handleConfirmPublish = async () => {
    setPublishing(true);
    try {
      const res = await publishPortfolio(publishNotes.trim());
      setPublishModalOpen(false);
      setPublishNotes("");
      await onReload();
      showToast("success", `Published portfolio v${res.publishedVersion} live!`);
    } catch (err) {
      showToast("error", err instanceof Error ? err.message : "Publish failed.");
    } finally {
      setPublishing(false);
    }
  };

  const handleLogout = async () => {
    try {
      await logoutAdminAccount();
    } finally {
      onLoggedOut();
    }
  };

  const renderSidebarContent = (isMobileDrawer = false) => (
    <div className="flex flex-col h-full">
      <div className="px-3 py-3 flex items-center justify-between border-b border-[var(--os-separator)]">
        {(!collapsed || isMobileDrawer) && (
          <div className="min-w-0">
            <div className="text-[13px] font-bold tracking-tight truncate">macOS Portfolio CMS</div>
            <div className="text-[11px] text-[var(--text-tertiary)] truncate">{user.email}</div>
          </div>
        )}
        {isMobileDrawer ? (
          <button type="button" onClick={() => setDrawerOpen(false)} className="p-1.5 rounded-lg hover:bg-black/10 dark:hover:bg-white/10">
            <X className="w-4 h-4" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            className="p-1.5 rounded-lg hover:bg-black/10 dark:hover:bg-white/10"
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
          </button>
        )}
      </div>

      <nav className="flex-1 min-h-0 overflow-y-auto os-scroll p-2 space-y-0.5">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = section === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setSection(item.id);
                if (isMobileDrawer) setDrawerOpen(false);
              }}
              title={collapsed && !isMobileDrawer ? item.label : undefined}
              className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-[10px] text-[12.5px] font-medium transition-colors cursor-pointer ${
                active
                  ? "bg-[var(--accent-primary)] text-white shadow-xs"
                  : "text-[var(--text-primary)] hover:bg-black/[0.05] dark:hover:bg-white/[0.08]"
              } ${collapsed && !isMobileDrawer ? "justify-center" : ""}`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              {(!collapsed || isMobileDrawer) && <span className="truncate">{item.label}</span>}
            </button>
          );
        })}
      </nav>

      <div className="p-2.5 border-t border-[var(--os-separator)] space-y-1.5">
        <button
          type="button"
          onClick={handleLogout}
          className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-[10px] text-[12.5px] font-medium text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer ${
            collapsed && !isMobileDrawer ? "justify-center" : ""
          }`}
        >
          <LogOut className="w-4 h-4 shrink-0" />
          {(!collapsed || isMobileDrawer) && <span>Sign Out</span>}
        </button>
      </div>
    </div>
  );

  return (
    <div className="h-dvh w-full flex flex-col overflow-hidden bg-[#eef1f7] dark:bg-[#13151c] text-[var(--text-primary)]">
      {/* Top macOS Tahoe Admin Header */}
      <header className="shrink-0 z-40 h-14 px-3 sm:px-5 border-b border-[var(--os-separator)] bg-[var(--surface-primary)]/85 backdrop-blur-xl flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="lg:hidden p-2 rounded-[10px] hover:bg-black/5 dark:hover:bg-white/10"
            aria-label="Open navigation menu"
          >
            <Menu className="w-4 h-4" />
          </button>
          <div className="w-8 h-8 rounded-[10px] bg-gradient-to-br from-[#007aff] to-[#5856d6] text-white flex items-center justify-center font-bold text-[12px] shadow-xs shrink-0">
            SD
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-[14.5px] font-bold tracking-tight truncate">Portfolio Admin</span>
              {overview.status.hasUnpublishedChanges && (
                <StatusBadge tone="warning">Draft Changes</StatusBadge>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setDarkMode((v) => !v)}
            className={secondaryBtnClass}
            title="Toggle Light / Dark appearance"
          >
            {darkMode ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
          </button>
          <a href="/" target="_blank" rel="noopener noreferrer" className={`${secondaryBtnClass} hidden sm:inline-flex`}>
            <span>Live Site</span>
          </a>
          <button type="button" onClick={handleOpenPreview} className={secondaryBtnClass}>
            <Eye className="w-3.5 h-3.5" />
            <span className="hidden xs:inline sm:inline">Preview</span>
          </button>
          <button type="button" onClick={() => setPublishModalOpen(true)} className={primaryBtnClass}>
            <Rocket className="w-3.5 h-3.5" />
            <span>Publish</span>
          </button>
        </div>
      </header>

      {/* Main Layout */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        {/* Desktop Collapsible Sidebar */}
        <aside
          className={`hidden lg:flex lg:flex-col shrink-0 h-full overflow-hidden border-r border-[var(--os-separator)] bg-[var(--surface-secondary)] backdrop-blur-xl transition-all duration-200 ${
            collapsed ? "w-16" : "w-60"
          }`}
        >
          <div className="flex-1 min-h-0 h-full">{renderSidebarContent(false)}</div>
        </aside>

        {/* Mobile Responsive Drawer */}
        {drawerOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div className="fixed inset-0 bg-black/45" onClick={() => setDrawerOpen(false)} />
            <aside className="relative z-10 w-68 max-w-[82vw] h-full bg-[var(--surface-primary)] border-r border-[var(--os-separator)] shadow-2xl">
              {renderSidebarContent(true)}
            </aside>
          </div>
        )}

        {/* Main Workspace */}
        <div ref={mainScrollRef} className="flex-1 min-w-0 h-full overflow-y-auto os-scroll">
          <main className="p-4 sm:p-6 lg:p-8 pb-20 max-w-6xl mx-auto w-full">
          <Suspense
            fallback={
              <div className="py-20 flex items-center justify-center gap-2 text-[13px] opacity-65">
                <Loader2 className="w-4 h-4 animate-spin" /> Loading workspace...
              </div>
            }
          >
            {section === "overview" && (
              <OverviewSection
                overview={overview}
                onNavigate={setSection}
                onPreview={handleOpenPreview}
                onPublish={() => setPublishModalOpen(true)}
              />
            )}
            {section === "recruiter" && (
              <RecruiterModeSection
                draft={draft}
                resumes={resumes}
                onNavigate={setSection}
                onSaved={onReload}
                onToast={showToast}
              />
            )}
            {section === "moments" && (
              <PortfolioMomentsSection
                draft={draft}
                onSaved={onReload}
                onToast={showToast}
              />
            )}
            {section === "profile" && (
              <ProfileSection
                initialProfile={draft.profile}
                onSaved={onReload}
                onPreview={handleOpenPreview}
                onToast={showToast}
              />
            )}
            {section === "about" && (
              <AboutSection initialAbout={draft.about} onSaved={onReload} onToast={showToast} />
            )}
            {section === "experience" && (
              <ExperienceEducationSection
                mode="experience"
                experiences={draft.experiences}
                educations={draft.educations}
                onSaved={onReload}
                onToast={showToast}
              />
            )}
            {section === "education" && (
              <ExperienceEducationSection
                mode="education"
                experiences={draft.experiences}
                educations={draft.educations}
                onSaved={onReload}
                onToast={showToast}
              />
            )}
            {section === "skills" && (
              <SkillsSection skills={draft.skills} onSaved={onReload} onToast={showToast} />
            )}
            {section === "projects" && (
              <ProjectsSection projects={draft.projects} onSaved={onReload} onToast={showToast} />
            )}
            {section === "resume" && (
              <ResumeSection resumes={resumes} onSaved={onReload} onToast={showToast} />
            )}
            {section === "finder" && (
              <FinderSection
                folders={draft.finder.folders}
                documents={draft.finder.documents}
                lockedFolder={draft.lockedFolder}
                onSaved={onReload}
                onToast={showToast}
              />
            )}
            {section === "wallpapers" && (
              <WallpapersSection
                wallpapers={draft.wallpapers}
                defaultWallpaperId={draft.defaultWallpaperId}
                onSaved={onReload}
                onToast={showToast}
              />
            )}
            {section === "dock" && (
              <DockSection initialApps={draft.dock} onSaved={onReload} onToast={showToast} />
            )}
            {section === "music" && (
              <MusicSection
                songs={draft.music.songs}
                playlists={draft.music.playlists}
                onSaved={onReload}
                onToast={showToast}
              />
            )}
            {section === "safari" && (
              <SafariLinksSection links={draft.safariLinks} onSaved={onReload} onToast={showToast} />
            )}
            {section === "desktop" && (
              <DesktopSettingsSection
                initialConfig={draft.desktopConfig}
                initialLaunchpad={draft.launchpad}
                onSaved={onReload}
                onToast={showToast}
              />
            )}
            {section === "launchpad" && (
              <LaunchpadSection
                initialConfig={draft.launchpad}
                onSaved={onReload}
                onToast={showToast}
              />
            )}
            {section === "contact" && (
              <ContactSocialSection
                profile={draft.profile}
                socialLinks={draft.socialLinks}
                onSaved={onReload}
                onToast={showToast}
              />
            )}
            {section === "seo" && (
              <SeoSection initialSeo={draft.seo} onSaved={onReload} onToast={showToast} />
            )}
            {section === "appearance" && (
              <AppearanceSection
                initialAppearance={draft.appearance}
                wallpapers={draft.wallpapers}
                onSaved={onReload}
                onToast={showToast}
              />
            )}
            {section === "media" && <MediaLibrarySection onToast={showToast} />}
            {section === "security" && <SecuritySection user={user} onToast={showToast} />}
            {section === "activity" && <ActivityLogSection onRestored={onReload} onToast={showToast} />}
          </Suspense>
          </main>
        </div>
      </div>

      <ConfirmModal
        open={publishModalOpen}
        title="Publish Portfolio Changes"
        description={`This will promote all saved drafts, Finder document edits, projects, active resume, wallpaper defaults, and settings to the live public portfolio (v${overview.status.publishedVersion + 1}).`}
        confirmLabel="Publish Live"
        loading={publishing}
        onCancel={() => setPublishModalOpen(false)}
        onConfirm={handleConfirmPublish}
      >
        <FieldLabel label="Release Notes (optional)">
          <input
            type="text"
            value={publishNotes}
            onChange={(e) => setPublishNotes(e.target.value)}
            placeholder="Updated resume and featured projects"
            className={inputClass}
          />
        </FieldLabel>
      </ConfirmModal>

      <AdminToastBanner toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
