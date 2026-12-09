import {
  AlertTriangle,
  AppWindow,
  CheckCircle2,
  Eye,
  FileText,
  FolderGit2,
  FolderOpen,
  Image as ImageIcon,
  Music,
  Plus,
  Rocket,
  User,
} from "lucide-react";
import type { DashboardOverview } from "../../types/cms";
import {
  AdminCard,
  StatusBadge,
  primaryBtnClass,
  secondaryBtnClass,
} from "../components/AdminPrimitives";

function formatRelativeDate(iso: string | null) {
  if (!iso) return "Never";
  try {
    return new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export default function OverviewSection({
  overview,
  onNavigate,
  onPreview,
  onPublish,
}: {
  overview: DashboardOverview;
  onNavigate: (section: string) => void;
  onPreview: () => void;
  onPublish: () => void;
}) {
  const { status, health } = overview;

  const statCards = [
    {
      label: "Published Projects",
      value: `${status.counts.publishedProjects} / ${status.counts.totalProjects}`,
      icon: FolderGit2,
      section: "projects",
      color: "text-sky-500",
    },
    {
      label: "Finder Documents",
      value: String(status.counts.finderDocuments),
      icon: FolderOpen,
      section: "finder",
      color: "text-indigo-500",
    },
    {
      label: "Active Dock Apps",
      value: String(status.counts.activeDockApps),
      icon: AppWindow,
      section: "dock",
      color: "text-emerald-500",
    },
    {
      label: "Music Tracks",
      value: String(status.counts.musicTracks),
      icon: Music,
      section: "music",
      color: "text-rose-500",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Portfolio Publication Status Banner */}
      <AdminCard
        title="Portfolio Publication Status"
        subtitle="Live state synchronized from PostgreSQL CMS"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={onPreview} className={secondaryBtnClass}>
              <Eye className="w-3.5 h-3.5" />
              <span>Preview Draft</span>
            </button>
            <button type="button" onClick={onPublish} className={primaryBtnClass}>
              <Rocket className="w-3.5 h-3.5" />
              <span>Publish Changes</span>
            </button>
          </div>
        }
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-3.5 rounded-[12px] bg-black/[0.03] dark:bg-white/[0.04] border border-[var(--os-separator)] space-y-1.5">
            <div className="text-[11px] font-medium text-[var(--text-secondary)]">Status</div>
            <div className="flex items-center gap-2">
              <StatusBadge tone={status.isPublished ? "success" : "warning"}>
                {status.isPublished ? `Published v${status.publishedVersion}` : "Unpublished"}
              </StatusBadge>
              {status.hasUnpublishedChanges && (
                <StatusBadge tone="warning">Draft Pending</StatusBadge>
              )}
            </div>
          </div>

          <div className="p-3.5 rounded-[12px] bg-black/[0.03] dark:bg-white/[0.04] border border-[var(--os-separator)] space-y-1">
            <div className="text-[11px] font-medium text-[var(--text-secondary)]">Last Published</div>
            <div className="text-[13px] font-semibold">{formatRelativeDate(status.lastPublishedAt)}</div>
            <div className="text-[11px] text-[var(--text-tertiary)]">
              Last edit: {formatRelativeDate(status.lastContentUpdate)}
            </div>
          </div>

          <div className="p-3.5 rounded-[12px] bg-black/[0.03] dark:bg-white/[0.04] border border-[var(--os-separator)] space-y-1">
            <div className="text-[11px] font-medium text-[var(--text-secondary)]">Active Wallpaper</div>
            <button
              type="button"
              onClick={() => onNavigate("wallpapers")}
              className="text-left group flex items-center gap-2.5 w-full"
            >
              {status.activeWallpaper?.previewUrl && (
                <img
                  src={status.activeWallpaper.previewUrl}
                  alt=""
                  className="w-9 h-6 rounded object-cover border border-[var(--os-separator)] shrink-0"
                />
              )}
              <div className="min-w-0">
                <div className="text-[13px] font-semibold truncate group-hover:text-[var(--accent-primary)]">
                  {status.activeWallpaper?.name || "None selected"}
                </div>
                <div className="text-[11px] text-[var(--text-tertiary)]">
                  {status.counts.wallpapers} wallpapers available
                </div>
              </div>
            </button>
          </div>

          <div className="p-3.5 rounded-[12px] bg-black/[0.03] dark:bg-white/[0.04] border border-[var(--os-separator)] space-y-1">
            <div className="text-[11px] font-medium text-[var(--text-secondary)]">Active Resume</div>
            <button
              type="button"
              onClick={() => onNavigate("resume")}
              className="text-left group block w-full"
            >
              <div className="text-[13px] font-semibold truncate group-hover:text-[var(--accent-primary)]">
                {status.activeResume?.displayName || "Missing Resume"}
              </div>
              <div className="text-[11px] text-[var(--text-tertiary)]">
                {status.activeResume
                  ? `${status.activeResume.versionLabel} · ${status.counts.resumes} versions`
                  : "Upload a PDF resume"}
              </div>
            </button>
          </div>
        </div>
      </AdminCard>

      {/* Metrics Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.label}
              type="button"
              onClick={() => onNavigate(card.section)}
              className="text-left p-4 rounded-[16px] border border-[var(--os-separator)] bg-[var(--surface-primary)] hover:border-[var(--accent-primary)]/50 shadow-xs transition-all group cursor-pointer"
            >
              <div className="flex items-center justify-between">
                <span className="text-[12px] font-medium text-[var(--text-secondary)]">{card.label}</span>
                <Icon className={`w-4 h-4 ${card.color}`} />
              </div>
              <div className="mt-2 text-[24px] font-bold tracking-tight group-hover:text-[var(--accent-primary)]">
                {card.value}
              </div>
            </button>
          );
        })}
      </div>

      {/* Quick Actions & Content Health */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <AdminCard title="Quick Actions" subtitle="Jump straight to common portfolio updates">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {[
              { label: "Edit Personal Profile", icon: User, section: "profile" },
              { label: "Upload Latest Resume", icon: FileText, section: "resume" },
              { label: "Add / Edit Project", icon: Plus, section: "projects" },
              { label: "Change Wallpaper", icon: ImageIcon, section: "wallpapers" },
              { label: "Edit Finder Documents", icon: FolderOpen, section: "finder" },
              { label: "Manage Dock & Apps", icon: AppWindow, section: "dock" },
            ].map((act) => {
              const Icon = act.icon;
              return (
                <button
                  key={act.label}
                  type="button"
                  onClick={() => onNavigate(act.section)}
                  className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-[12px] border border-[var(--os-separator)] bg-black/[0.025] dark:bg-white/[0.04] hover:bg-[var(--accent-primary)]/10 hover:border-[var(--accent-primary)]/40 text-[13px] font-medium text-left transition-all cursor-pointer"
                >
                  <Icon className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
                  <span className="truncate">{act.label}</span>
                </button>
              );
            })}
          </div>
        </AdminCard>

        <AdminCard
          title="Content Health"
          subtitle="Live diagnostics across resumes, URLs, Finder files, and assets"
          actions={
            <StatusBadge tone={health.healthy ? "success" : "warning"}>
              {health.healthy ? "All Checks Passed" : `${health.warningCount} Issue${health.warningCount === 1 ? "" : "s"}`}
            </StatusBadge>
          }
        >
          {health.warnings.length === 0 ? (
            <div className="py-6 flex flex-col items-center text-center gap-2 text-[var(--text-secondary)]">
              <CheckCircle2 className="w-8 h-8 text-emerald-500" />
              <div className="text-[13.5px] font-semibold text-[var(--text-primary)]">
                Portfolio content is healthy
              </div>
              <p className="text-[12px] max-w-xs">
                Active resume, wallpapers, Finder documents, project links, and media assets all passed validation.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5 max-h-[260px] overflow-y-auto os-scroll pr-1">
              {health.warnings.map((w, idx) => (
                <button
                  key={`${w.code}-${idx}`}
                  type="button"
                  onClick={() => onNavigate(w.section)}
                  className="w-full text-left p-3 rounded-[12px] border border-amber-500/25 bg-amber-500/8 hover:bg-amber-500/14 flex items-start gap-2.5 transition-colors cursor-pointer"
                >
                  <AlertTriangle
                    className={`w-4 h-4 shrink-0 mt-0.5 ${
                      w.severity === "error" ? "text-rose-500" : "text-amber-500"
                    }`}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="text-[12.5px] font-semibold">{w.title}</div>
                    <div className="text-[11.5px] text-[var(--text-secondary)] mt-0.5">{w.message}</div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </AdminCard>
      </div>
    </div>
  );
}
