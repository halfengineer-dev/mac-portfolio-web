import type {
  AboutBlock,
  AboutMeta,
  AdminUser,
  AppearanceSettings,
  AuditLogEntry,
  CmsPortfolioPayload,
  ContactSubmission,
  ContentVersion,
  DashboardOverview,
  DesktopConfig,
  DockAppConfig,
  EducationItem,
  ExperienceItem,
  FinderDocument,
  FinderFolder,
  LaunchpadConfig,
  MediaAsset,
  MusicPlaylist,
  MusicTrack,
  PersonalProfile,
  PortfolioMomentsAnalyticsSummary,
  PortfolioMomentsConfig,
  ProjectItem,
  RecruiterModeConfig,
  ResumeVersion,
  SafariLink,
  SeoSettings,
  SkillItem,
  SocialLink,
  WallpaperItem,
} from "../types/cms";

let currentCsrfToken: string | null = null;

export function setClientCsrfToken(token: string | null) {
  currentCsrfToken = token;
}

export function getClientCsrfToken() {
  return currentCsrfToken;
}

async function apiFetch<T>(url: string, options: RequestInit = {}): Promise<T> {
  const method = (options.method || "GET").toUpperCase();
  const headers = new Headers(options.headers || {});
  if (!headers.has("Accept")) headers.set("Accept", "application/json");
  if (
    options.body &&
    typeof options.body === "string" &&
    !headers.has("Content-Type")
  ) {
    headers.set("Content-Type", "application/json");
  }
  if (method !== "GET" && method !== "HEAD" && currentCsrfToken) {
    headers.set("X-CSRF-Token", currentCsrfToken);
  }

  const res = await fetch(url, {
    credentials: "same-origin",
    cache: "no-store",
    ...options,
    headers,
  });

  const text = await res.text();
  let data: Record<string, unknown> = {};
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { error: text || `HTTP ${res.status}` };
  }

  if (!res.ok) {
    const err = new Error(String(data.error || `Request failed (${res.status})`)) as Error & {
      statusCode?: number;
      code?: string;
      existingId?: string;
      existingName?: string;
      references?: string[];
    };
    err.statusCode = res.status;
    if (typeof data.code === "string") err.code = data.code;
    if (typeof data.existingId === "string") err.existingId = data.existingId;
    if (typeof data.existingName === "string") err.existingName = data.existingName;
    if (Array.isArray(data.references)) {
      err.references = data.references as string[];
    }
    throw err;
  }

  return data as T;
}

export function uploadWithProgress<T>(
  url: string,
  formData: FormData,
  onProgress?: (pct: number) => void
): Promise<T> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", url, true);
    xhr.withCredentials = true;
    if (currentCsrfToken) {
      xhr.setRequestHeader("X-CSRF-Token", currentCsrfToken);
    }

    xhr.upload.onprogress = (ev) => {
      if (ev.lengthComputable && onProgress) {
        onProgress(Math.round((ev.loaded / ev.total) * 100));
      }
    };

    xhr.onload = () => {
      let data: Record<string, unknown> = {};
      try {
        data = xhr.responseText ? JSON.parse(xhr.responseText) : {};
      } catch {
        data = { error: xhr.responseText || `HTTP ${xhr.status}` };
      }
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve(data as T);
      } else {
        const err = new Error(String(data.error || `Upload failed (${xhr.status})`)) as Error & {
          statusCode?: number;
          code?: string;
          existingId?: string;
          existingName?: string;
        };
        err.statusCode = xhr.status;
        if (typeof data.code === "string") err.code = data.code;
        if (typeof data.existingId === "string") err.existingId = data.existingId;
        if (typeof data.existingName === "string") err.existingName = data.existingName;
        reject(err);
      }
    };

    xhr.onerror = () => reject(new Error("Network error during upload."));
    xhr.send(formData);
  });
}

// Public endpoints
export async function fetchPublicPortfolio(): Promise<CmsPortfolioPayload> {
  return apiFetch<CmsPortfolioPayload>("/api/public/portfolio");
}

export async function fetchPreviewPortfolio(token?: string | null): Promise<CmsPortfolioPayload> {
  const qs = token ? `?token=${encodeURIComponent(token)}` : "";
  return apiFetch<CmsPortfolioPayload>(`/api/admin/preview/portfolio${qs}`);
}

export async function submitPublicContact(payload: {
  name: string;
  company?: string;
  email: string;
  opportunityType: string;
  message: string;
  websiteUrl?: string;
  source?: string;
}): Promise<{ accepted: boolean }> {
  return apiFetch<{ accepted: boolean }>("/api/public/contact", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function unlockFinderLockedFolder(password: string): Promise<{
  ok: boolean;
  unlockToken: string;
  expiresAt: string;
  documents: Array<Record<string, unknown>>;
}> {
  return apiFetch("/api/public/finder/locked/unlock", {
    method: "POST",
    body: JSON.stringify({ password }),
  });
}

export async function lockFinderLockedFolder(): Promise<{ ok: boolean }> {
  return apiFetch("/api/public/finder/locked/lock", {
    method: "POST",
    body: "{}",
  });
}

export function trackRecruiterEvent(
  eventName: string,
  metadata: { projectSlug?: string; source?: string; momentId?: string; category?: string; trigger?: string } = {}
) {
  if (typeof window === "undefined") return;
  try {
    const body = JSON.stringify({ event: eventName, ...metadata });
    if (navigator.sendBeacon) {
      const blob = new Blob([body], { type: "application/json" });
      navigator.sendBeacon("/api/public/analytics/event", blob);
      return;
    }
    fetch("/api/public/analytics/event", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
      keepalive: true,
    }).catch(() => {});
  } catch {
    // Analytics is strictly optional and must never disrupt UX
  }
}

export function trackPortfolioMomentEvent(
  eventName:
    | "moment_impression"
    | "moment_click"
    | "moment_dismiss"
    | "moment_snooze"
    | "moment_sequence_complete",
  metadata: { momentId: string; category?: string; trigger?: string; source?: string }
) {
  trackRecruiterEvent(eventName, metadata);
}

// Auth endpoints
export async function fetchAuthStatus(): Promise<{
  initialized: boolean;
  authenticated: boolean;
  user: AdminUser | null;
  csrfToken: string | null;
}> {
  const res = await apiFetch<{
    initialized: boolean;
    authenticated: boolean;
    user: AdminUser | null;
    csrfToken: string | null;
  }>("/api/admin/auth/status");
  setClientCsrfToken(res.csrfToken);
  return res;
}

export async function setupAdminAccount(payload: {
  email: string;
  username: string;
  phone?: string;
  displayName: string;
  password: string;
}) {
  const res = await apiFetch<{ user: AdminUser; csrfToken: string }>("/api/admin/auth/setup", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  setClientCsrfToken(res.csrfToken);
  return res;
}

export async function loginAdminAccount(payload: { identifier: string; password: string }) {
  const res = await apiFetch<{ user: AdminUser; csrfToken: string }>("/api/admin/auth/login", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  setClientCsrfToken(res.csrfToken);
  return res;
}

export async function logoutAdminAccount() {
  await apiFetch("/api/admin/auth/logout", { method: "POST", body: "{}" });
  setClientCsrfToken(null);
}

export async function fetchAdminSessions() {
  return apiFetch<{
    sessions: Array<{ id: string; ip_address: string; user_agent: string; expires_at: string; created_at: string }>;
    currentSessionId: string;
  }>("/api/admin/auth/sessions");
}

export async function revokeOtherAdminSessions() {
  return apiFetch("/api/admin/auth/sessions/revoke-others", { method: "POST", body: "{}" });
}

export async function changePassword(currentPassword: string, newPassword: string) {
  return apiFetch("/api/admin/auth/change-password", {
    method: "POST",
    body: JSON.stringify({ currentPassword, newPassword }),
  });
}

// Admin CMS state & publishing
export async function fetchAdminState() {
  return apiFetch<{
    draft: CmsPortfolioPayload;
    resumes: ResumeVersion[];
    overview: DashboardOverview;
    versions: ContentVersion[];
  }>("/api/admin/state");
}

export async function fetchAdminOverview() {
  return apiFetch<DashboardOverview>("/api/admin/overview");
}

export async function createPreviewToken() {
  return apiFetch<{ token: string; previewUrl: string }>("/api/admin/preview/token", {
    method: "POST",
    body: "{}",
  });
}

export async function publishPortfolio(notes = "") {
  const res = await apiFetch<{ ok: boolean; publishedVersion: number; publishedAt: string }>(
    "/api/admin/publish",
    {
      method: "POST",
      body: JSON.stringify({ notes }),
    }
  );
  // Notify open public portfolio tabs immediately
  try {
    if (typeof BroadcastChannel !== "undefined") {
      const bc = new BroadcastChannel("sd_cms_publish");
      bc.postMessage({ type: "published", version: res.publishedVersion, at: res.publishedAt });
      bc.close();
    }
    window.localStorage?.setItem("sd_cms_published_version", String(res.publishedVersion));
  } catch {
    // Ignore
  }
  return res;
}

// Section Mutations
export const adminApi = {
  saveProfile: (profile: Partial<PersonalProfile>) =>
    apiFetch<{ profile: PersonalProfile }>("/api/admin/profile", {
      method: "PUT",
      body: JSON.stringify(profile),
    }),

  saveAbout: (payload: { meta: Partial<AboutMeta>; blocks: AboutBlock[] }) =>
    apiFetch<{ about: { meta: AboutMeta; blocks: AboutBlock[] } }>("/api/admin/about", {
      method: "PUT",
      body: JSON.stringify(payload),
    }),

  saveExperience: (item: Partial<ExperienceItem>) =>
    apiFetch("/api/admin/experiences", { method: "POST", body: JSON.stringify(item) }),
  deleteExperience: (id: string) =>
    apiFetch(`/api/admin/experiences/${encodeURIComponent(id)}`, { method: "DELETE" }),
  reorderExperiences: (orderedIds: string[]) =>
    apiFetch("/api/admin/experiences/reorder", { method: "POST", body: JSON.stringify({ orderedIds }) }),

  saveEducation: (item: Partial<EducationItem>) =>
    apiFetch("/api/admin/educations", { method: "POST", body: JSON.stringify(item) }),
  deleteEducation: (id: string) =>
    apiFetch(`/api/admin/educations/${encodeURIComponent(id)}`, { method: "DELETE" }),
  reorderEducations: (orderedIds: string[]) =>
    apiFetch("/api/admin/educations/reorder", { method: "POST", body: JSON.stringify({ orderedIds }) }),

  saveSkill: (item: Partial<SkillItem>) =>
    apiFetch("/api/admin/skills", { method: "POST", body: JSON.stringify(item) }),
  deleteSkill: (id: string) =>
    apiFetch(`/api/admin/skills/${encodeURIComponent(id)}`, { method: "DELETE" }),
  reorderSkills: (orderedIds: string[]) =>
    apiFetch("/api/admin/skills/reorder", { method: "POST", body: JSON.stringify({ orderedIds }) }),

  saveProject: (item: Partial<ProjectItem>) =>
    apiFetch("/api/admin/projects", { method: "POST", body: JSON.stringify(item) }),
  deleteProject: (id: string) =>
    apiFetch(`/api/admin/projects/${encodeURIComponent(id)}`, { method: "DELETE" }),
  reorderProjects: (orderedIds: string[]) =>
    apiFetch("/api/admin/projects/reorder", { method: "POST", body: JSON.stringify({ orderedIds }) }),

  uploadResume: (formData: FormData, onProgress?: (pct: number) => void) =>
    uploadWithProgress<{ resume: ResumeVersion }>("/api/admin/resumes/upload", formData, onProgress),
  activateResume: (id: string) =>
    apiFetch(`/api/admin/resumes/${encodeURIComponent(id)}/activate`, { method: "POST", body: "{}" }),
  archiveResume: (id: string) =>
    apiFetch(`/api/admin/resumes/${encodeURIComponent(id)}/archive`, { method: "POST", body: "{}" }),
  deleteResume: (id: string) =>
    apiFetch(`/api/admin/resumes/${encodeURIComponent(id)}`, { method: "DELETE" }),

  createFinderFolder: (payload: Partial<FinderFolder>) =>
    apiFetch("/api/admin/finder/folders", { method: "POST", body: JSON.stringify(payload) }),
  updateFinderFolder: (id: string, payload: Partial<FinderFolder>) =>
    apiFetch(`/api/admin/finder/folders/${encodeURIComponent(id)}`, { method: "PUT", body: JSON.stringify(payload) }),
  saveFinderDocument: (payload: Partial<FinderDocument> & { publishNow?: boolean }) =>
    apiFetch("/api/admin/finder/documents", { method: "POST", body: JSON.stringify(payload) }),
  uploadFinderDocument: (formData: FormData, onProgress?: (pct: number) => void) =>
    uploadWithProgress<{ document: FinderDocument }>("/api/admin/finder/documents/upload", formData, onProgress),
  duplicateFinderDocument: (id: string) =>
    apiFetch(`/api/admin/finder/documents/${encodeURIComponent(id)}/duplicate`, { method: "POST", body: "{}" }),
  deleteFinderDocument: (id: string) =>
    apiFetch(`/api/admin/finder/documents/${encodeURIComponent(id)}`, { method: "DELETE" }),
  reorderFinderDocuments: (orderedIds: string[]) =>
    apiFetch("/api/admin/finder/documents/reorder", { method: "POST", body: JSON.stringify({ orderedIds }) }),
  updateLockedFolderSettings: (payload: { enabled?: boolean; newPassword?: string; hint?: string }) =>
    apiFetch<{ lockedFolder: { enabled: boolean; hasPassword: boolean; passwordVersion: number; hint: string } }>(
      "/api/admin/finder/locked/settings",
      { method: "PUT", body: JSON.stringify(payload) }
    ),

  // Interactive Admin Finder Workspace (enforces server-side folder unlock & CSRF)
  fetchFinderPermissions: () =>
    apiFetch<{
      authenticated: boolean;
      explicitUnlockedIds: string[];
      effectiveUnlockedIds: string[];
    }>("/api/admin/finder/permissions"),
  adminUnlockFinderFolder: (folderId: string, password?: string) =>
    apiFetch<{
      folder: FinderFolder;
      permissions: { explicitUnlockedIds: string[]; effectiveUnlockedIds: string[] };
      lockedFolder?: { ok: boolean; unlockToken: string; expiresAt: string; documents: FinderDocument[] } | null;
    }>(`/api/admin/finder/folders/${encodeURIComponent(folderId)}/admin-unlock`, {
      method: "POST",
      body: JSON.stringify(password ? { password } : {}),
    }),
  adminLockFinderFolder: (folderId: string) =>
    apiFetch<{
      folderId: string;
      permissions: { explicitUnlockedIds: string[]; effectiveUnlockedIds: string[] };
    }>(`/api/admin/finder/folders/${encodeURIComponent(folderId)}/admin-lock`, {
      method: "POST",
      body: "{}",
    }),
  workspaceCreateFolder: (payload: { name: string; parentId: string }) =>
    apiFetch<{ folder: FinderFolder }>("/api/admin/finder/workspace/folders", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  workspaceUploadFile: (formData: FormData, onProgress?: (pct: number) => void) =>
    uploadWithProgress<{ document: FinderDocument }>(
      "/api/admin/finder/workspace/upload",
      formData,
      onProgress
    ),
  workspaceMoveItems: (payload: {
    itemIds: string[];
    targetFolderId: string;
    conflictMode?: "ask" | "replace" | "keepBoth";
  }) =>
    apiFetch<{ movedItems: Array<{ type: string; item: unknown }>; targetFolderId: string }>(
      "/api/admin/finder/workspace/move",
      {
        method: "POST",
        body: JSON.stringify(payload),
      }
    ),
  workspaceRenameItem: (payload: { itemId: string; name: string }) =>
    apiFetch<{ type: string; item: unknown }>("/api/admin/finder/workspace/rename", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  workspaceDeleteItems: (itemIds: string[]) =>
    apiFetch<{ deleted: Array<{ type: string; id: string }> }>("/api/admin/finder/workspace/delete", {
      method: "POST",
      body: JSON.stringify({ itemIds }),
    }),

  uploadWallpaper: (formData: FormData, onProgress?: (pct: number) => void) =>
    uploadWithProgress<{ wallpaper: WallpaperItem; extractedScenes: unknown[] }>(
      "/api/admin/wallpapers/upload",
      formData,
      onProgress
    ),
  updateWallpaper: (id: string, payload: Partial<WallpaperItem>) =>
    apiFetch(`/api/admin/wallpapers/${encodeURIComponent(id)}`, { method: "PUT", body: JSON.stringify(payload) }),
  deleteWallpaper: (id: string) =>
    apiFetch(`/api/admin/wallpapers/${encodeURIComponent(id)}`, { method: "DELETE" }),
  reorderWallpapers: (orderedIds: string[]) =>
    apiFetch("/api/admin/wallpapers/reorder", { method: "POST", body: JSON.stringify({ orderedIds }) }),

  saveDock: (apps: DockAppConfig[]) =>
    apiFetch("/api/admin/dock", { method: "PUT", body: JSON.stringify({ apps }) }),

  uploadMusicTrack: (formData: FormData, onProgress?: (pct: number) => void) =>
    uploadWithProgress<{ track: MusicTrack }>("/api/admin/music/tracks/upload", formData, onProgress),
  updateMusicTrack: (id: string, payload: Partial<MusicTrack>) =>
    apiFetch(`/api/admin/music/tracks/${encodeURIComponent(id)}`, { method: "PUT", body: JSON.stringify(payload) }),
  deleteMusicTrack: (id: string) =>
    apiFetch(`/api/admin/music/tracks/${encodeURIComponent(id)}`, { method: "DELETE" }),
  reorderMusicTracks: (orderedIds: string[]) =>
    apiFetch("/api/admin/music/tracks/reorder", { method: "POST", body: JSON.stringify({ orderedIds }) }),
  savePlaylist: (payload: Partial<MusicPlaylist>) =>
    apiFetch("/api/admin/music/playlists", { method: "POST", body: JSON.stringify(payload) }),
  deletePlaylist: (id: string) =>
    apiFetch(`/api/admin/music/playlists/${encodeURIComponent(id)}`, { method: "DELETE" }),
  reorderPlaylists: (orderedIds: string[]) =>
    apiFetch("/api/admin/music/playlists/reorder", { method: "POST", body: JSON.stringify({ orderedIds }) }),

  saveSafariLink: (payload: Partial<SafariLink>) =>
    apiFetch("/api/admin/safari-links", { method: "POST", body: JSON.stringify(payload) }),
  deleteSafariLink: (id: string) =>
    apiFetch(`/api/admin/safari-links/${encodeURIComponent(id)}`, { method: "DELETE" }),
  reorderSafariLinks: (orderedIds: string[]) =>
    apiFetch("/api/admin/safari-links/reorder", { method: "POST", body: JSON.stringify({ orderedIds }) }),

  saveSocialLink: (payload: Partial<SocialLink>) =>
    apiFetch("/api/admin/social-links", { method: "POST", body: JSON.stringify(payload) }),
  deleteSocialLink: (id: string) =>
    apiFetch(`/api/admin/social-links/${encodeURIComponent(id)}`, { method: "DELETE" }),
  reorderSocialLinks: (orderedIds: string[]) =>
    apiFetch("/api/admin/social-links/reorder", { method: "POST", body: JSON.stringify({ orderedIds }) }),

  saveDesktopConfig: (payload: DesktopConfig) =>
    apiFetch("/api/admin/desktop-config", { method: "PUT", body: JSON.stringify(payload) }),
  saveLaunchpad: (payload: LaunchpadConfig) =>
    apiFetch<{ launchpad: LaunchpadConfig }>("/api/admin/launchpad", {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
  saveSeo: (payload: SeoSettings) =>
    apiFetch("/api/admin/seo", { method: "PUT", body: JSON.stringify(payload) }),
  saveAppearance: (payload: AppearanceSettings) =>
    apiFetch("/api/admin/appearance", { method: "PUT", body: JSON.stringify(payload) }),
  saveRecruiterMode: (payload: RecruiterModeConfig) =>
    apiFetch<{ recruiterMode: RecruiterModeConfig }>("/api/admin/recruiter-mode", {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
  savePortfolioMoments: (payload: PortfolioMomentsConfig) =>
    apiFetch<{ portfolioMoments: PortfolioMomentsConfig }>("/api/admin/portfolio-moments", {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
  fetchPortfolioMomentsAnalytics: () =>
    apiFetch<PortfolioMomentsAnalyticsSummary>("/api/admin/portfolio-moments/analytics"),
  fetchContactSubmissions: (limit = 100) =>
    apiFetch<{ submissions: ContactSubmission[] }>(`/api/admin/contact-submissions?limit=${limit}`),
  updateContactSubmissionStatus: (id: string, status: ContactSubmission["status"]) =>
    apiFetch(`/api/admin/contact-submissions/${encodeURIComponent(id)}`, {
      method: "PUT",
      body: JSON.stringify({ status }),
    }),
  deleteContactSubmission: (id: string) =>
    apiFetch(`/api/admin/contact-submissions/${encodeURIComponent(id)}`, { method: "DELETE" }),
  fetchAnalyticsSummary: () =>
    apiFetch<{
      counts: Record<string, number>;
      recent: Array<{ id: string; eventName: string; metadata: Record<string, string>; createdAt: string }>;
    }>("/api/admin/analytics"),

  fetchMedia: (params: { category?: string; q?: string; limit?: number; offset?: number } = {}) => {
    const qs = new URLSearchParams();
    if (params.category) qs.set("category", params.category);
    if (params.q) qs.set("q", params.q);
    if (params.limit) qs.set("limit", String(params.limit));
    if (params.offset) qs.set("offset", String(params.offset));
    return apiFetch<{ items: MediaAsset[]; total: number }>(`/api/admin/media?${qs.toString()}`);
  },
  uploadMedia: (formData: FormData, onProgress?: (pct: number) => void) =>
    uploadWithProgress<{ asset: MediaAsset }>("/api/admin/media/upload", formData, onProgress),
  updateMedia: (id: string, payload: { displayLabel: string; altText: string }) =>
    apiFetch(`/api/admin/media/${encodeURIComponent(id)}`, { method: "PUT", body: JSON.stringify(payload) }),
  deleteMedia: (id: string, force = false) =>
    apiFetch(`/api/admin/media/${encodeURIComponent(id)}${force ? "?force=1" : ""}`, { method: "DELETE" }),

  fetchVersions: (entityType = "") =>
    apiFetch<{ versions: ContentVersion[] }>(
      `/api/admin/versions${entityType ? `?entityType=${encodeURIComponent(entityType)}` : ""}`
    ),
  restoreVersion: (id: string) =>
    apiFetch(`/api/admin/versions/${encodeURIComponent(id)}/restore`, { method: "POST", body: "{}" }),
  fetchAuditLogs: (limit = 80) =>
    apiFetch<{ logs: AuditLogEntry[] }>(`/api/admin/audit-logs?limit=${limit}`),
};
