import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import {
  SUPPORTED_AUDIO_MIME,
  SUPPORTED_DOC_MIME,
  SUPPORTED_IMAGE_MIME,
  SUPPORTED_VIDEO_MIME,
  getCmsConfig,
} from "./config.js";
import {
  authenticateAdminRequest,
  changeAdminPassword,
  getAuthStatus,
  listActiveSessions,
  loginAdmin,
  logoutAdminSession,
  recordAudit,
  revokeOtherSessions,
  setupInitialAdmin,
} from "./authService.js";
import { openCmsDatabase, queryAll, queryOne } from "./db.js";
import {
  compilePayload,
  exportFullBackup,
  getDashboardOverview,
  getPublishedPortfolio,
  issuePreviewToken,
  publishAllChanges,
  verifyAdminPreviewToken,
} from "./publisher.js";
import {
  checkSlidingRateLimit,
  parseCookies,
  resetRateLimitKey,
  resolveSafeStoragePath,
  sanitizePlainText,
} from "./security.js";
import { seedCmsIfNeeded } from "./seed.js";
import {
  archiveResume,
  createContactSubmission,
  createFinderFolder,
  deleteContactSubmission,
  deleteEducation,
  deleteExperience,
  deleteFinderDocument,
  deleteFinderItem,
  deleteMediaAsset,
  deleteMusicPlaylist,
  deleteMusicTrack,
  deleteProject,
  deleteResumeVersion,
  deleteSafariLink,
  deleteSkill,
  deleteSocialLink,
  deleteWallpaper,
  duplicateFinderDocument,
  getAdminFinderPermissions,
  getAnalyticsSummary,
  getPortfolioMomentsAnalytics,
  listContactSubmissions,
  listMediaAssetsWithUsage,
  lockFolderForAdminSession,
  moveFinderItems,
  recordAnalyticsEvent,
  renameFinderItem,
  reorderTable,
  restoreContentVersion,
  setActiveResume,
  unlockFolderForAdminSession,
  unlockLockedFolder,
  updateAbout,
  updateContactSubmissionStatus,
  updateDockApplications,
  updateFinderFolder,
  updateKvConfigSection,
  updateLaunchpadConfig,
  updateLockedFolderSettings,
  updateMusicTrack,
  updatePortfolioMoments,
  updateProfile,
  updateRecruiterMode,
  updateWallpaperAndScenes,
  uploadFinderDocument,
  uploadMediaAsset,
  uploadMusicTrack,
  uploadResumeVersion,
  uploadWallpaperAsset,
  upsertEducation,
  upsertExperience,
  upsertFinderDocument,
  upsertMusicPlaylist,
  upsertProject,
  upsertSafariLink,
  upsertSkill,
  upsertSocialLink,
  verifyLockedFolderToken,
} from "./service.js";
import { generateProfessionalProfilePdf } from "./profilePdf.js";
import { readJsonBody, readMultipartBody, streamFileResponse } from "./storage.js";

function sendJson(res, status, body, headers = {}) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("X-Content-Type-Options", "nosniff");
  if (!headers["Cache-Control"]) {
    res.setHeader("Cache-Control", "no-store");
  }
  for (const [k, v] of Object.entries(headers)) {
    res.setHeader(k, v);
  }
  res.end(JSON.stringify(body));
}

function getClientContext(req) {
  const fwd = req.headers?.["x-forwarded-for"];
  const ip =
    typeof fwd === "string" && fwd.trim()
      ? fwd.split(",")[0].trim()
      : req.socket?.remoteAddress || "local";
  return {
    ip,
    userAgent: String(req.headers?.["user-agent"] || ""),
  };
}

function buildSessionCookie(name, value, maxAgeSec, req) {
  const isHttps =
    req.headers?.["x-forwarded-proto"] === "https" || Boolean(req.socket?.encrypted);
  const parts = [
    `${name}=${encodeURIComponent(value)}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    `Max-Age=${Math.max(0, Math.floor(maxAgeSec))}`,
  ];
  if (isHttps) parts.push("Secure");
  return parts.join("; ");
}

function getMimeForExt(ext) {
  return (
    SUPPORTED_IMAGE_MIME.get(ext) ||
    SUPPORTED_AUDIO_MIME.get(ext) ||
    SUPPORTED_VIDEO_MIME.get(ext) ||
    SUPPORTED_DOC_MIME.get(ext) ||
    "application/octet-stream"
  );
}

export function createCmsRequestHandler(options = {}) {
  const config = getCmsConfig(options.env || process.env);
  let readyPromise = null;

  async function ensureReady() {
    if (!readyPromise) {
      readyPromise = (async () => {
        const db = await openCmsDatabase(options.databaseUrl || config.databaseUrl);
        await seedCmsIfNeeded(db, config, compilePayload, options.env || process.env);
        return db;
      })().catch((err) => {
        readyPromise = null;
        throw err;
      });
    }
    return readyPromise;
  }

  async function requireAdmin(req, res, db, { checkCsrf = false } = {}) {
    const auth = await authenticateAdminRequest(db, req, config);
    if (!auth) {
      sendJson(res, 401, { error: "Authentication required." });
      return null;
    }
    if (checkCsrf) {
      const headerToken = String(req.headers[config.csrfHeaderName] || "");
      const a = Buffer.from(headerToken);
      const b = Buffer.from(auth.session.csrfToken);
      if (!headerToken || a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
        sendJson(res, 403, { error: "Invalid or missing CSRF token." });
        return null;
      }
    }
    return auth;
  }

  const handleCmsRequest = async function handleCmsRequest(req, res, next) {
    const urlObj = new URL(req.url || "/", "http://localhost");
    const pathname = decodeURIComponent(urlObj.pathname);
    const method = (req.method || "GET").toUpperCase();

    const isCmsRoute =
      pathname.startsWith("/api/public/") ||
      pathname.startsWith("/api/admin/") ||
      pathname.startsWith("/uploads/") ||
      pathname === "/files/resume.pdf";

    if (!isCmsRoute) {
      if (typeof next === "function") next();
      return;
    }

    try {
      const db = await ensureReady();
      const ctx = getClientContext(req);

      // -----------------------------------------------------------------------
      // Managed Uploaded Files & Dynamic Active Resume Delivery
      // -----------------------------------------------------------------------
      if (pathname.startsWith("/uploads/") && (method === "GET" || method === "HEAD")) {
        const rel = pathname.slice("/uploads/".length);
        if (rel === "resumes" || rel.startsWith("resumes/")) {
          res.statusCode = 403;
          res.end("Use /api/public/resume/file for the active published resume.");
          return;
        }
        if (rel === "locked" || rel.startsWith("locked/")) {
          res.statusCode = 403;
          res.end("Locked folder files require unlocking.");
          return;
        }
        try {
          const abs = resolveSafeStoragePath(config.uploadDir, rel);
          if (!fs.existsSync(abs) || !fs.statSync(abs).isFile()) {
            res.statusCode = 404;
            res.end("Not found");
            return;
          }
          const ext = path.extname(abs).toLowerCase();
          if (ext === ".heic" || ext === ".heif") {
            res.statusCode = 404;
            res.end("Raw HEIC files are not served directly.");
            return;
          }
          streamFileResponse(req, res, abs, getMimeForExt(ext), {
            cacheControl: "public, max-age=3600",
          });
        } catch {
          res.statusCode = 404;
          res.end("Not found");
        }
        return;
      }

      if (
        (pathname === "/api/public/resume/file" || pathname === "/files/resume.pdf") &&
        (method === "GET" || method === "HEAD")
      ) {
        const active = await queryOne(
          db,
          "SELECT display_name, mime_type, storage_key FROM resumes WHERE is_active = TRUE AND state = 'published' LIMIT 1"
        );
        let absPath = null;
        if (active?.storage_key) {
          try {
            const candidate = resolveSafeStoragePath(config.uploadDir, active.storage_key);
            if (fs.existsSync(candidate)) absPath = candidate;
          } catch {
            absPath = null;
          }
        }
        if (!absPath) {
          const fallback = path.join(config.projectRoot, "public", "files", "resume.pdf");
          if (fs.existsSync(fallback)) absPath = fallback;
        }
        if (!absPath) {
          sendJson(res, 404, { error: "Active resume file not found." });
          return;
        }
        const download = urlObj.searchParams.get("download") === "1";
        streamFileResponse(req, res, absPath, active?.mime_type || "application/pdf", {
          cacheControl: "no-store, no-cache, must-revalidate",
          downloadFilename: active?.display_name || "Sourav_Dubey_Resume.pdf",
          inline: !download,
        });
        return;
      }

      // -----------------------------------------------------------------------
      // Public Published Content API (Never exposes drafts or private metadata)
      // -----------------------------------------------------------------------
      if (pathname.startsWith("/api/public/") && method === "GET") {
        const pub = await getPublishedPortfolio(db);
        const cacheHeaders = { "Cache-Control": "no-cache" };

        if (pathname === "/api/public/portfolio") {
          sendJson(res, 200, pub, cacheHeaders);
          return;
        }
        if (pathname === "/api/public/profile") {
          sendJson(res, 200, { profile: pub.profile, socialLinks: pub.socialLinks, publishedVersion: pub.publishedVersion }, cacheHeaders);
          return;
        }
        if (pathname === "/api/public/projects") {
          sendJson(res, 200, { projects: pub.projects, publishedVersion: pub.publishedVersion }, cacheHeaders);
          return;
        }
        if (pathname === "/api/public/resume") {
          sendJson(res, 200, { resume: pub.activeResume, publishedVersion: pub.publishedVersion }, cacheHeaders);
          return;
        }
        if (pathname === "/api/public/finder") {
          sendJson(res, 200, { finder: pub.finder, publishedVersion: pub.publishedVersion }, cacheHeaders);
          return;
        }
        if (pathname === "/api/public/wallpapers") {
          sendJson(
            res,
            200,
            {
              wallpapers: pub.wallpapers,
              defaultWallpaperId: pub.defaultWallpaperId,
              publishedVersion: pub.publishedVersion,
            },
            cacheHeaders
          );
          return;
        }
        if (pathname === "/api/public/dock") {
          sendJson(res, 200, { dock: pub.dock, publishedVersion: pub.publishedVersion }, cacheHeaders);
          return;
        }
        if (pathname === "/api/public/music") {
          sendJson(res, 200, { ...pub.music, publishedVersion: pub.publishedVersion }, cacheHeaders);
          return;
        }
        if (pathname === "/api/public/links") {
          sendJson(
            res,
            200,
            { safariLinks: pub.safariLinks, socialLinks: pub.socialLinks, publishedVersion: pub.publishedVersion },
            cacheHeaders
          );
          return;
        }
        if (pathname === "/api/public/recruiter/profile.pdf") {
          const previewToken = urlObj.searchParams.get("token");
          const isPreviewRequest = urlObj.searchParams.get("preview") === "cms" && previewToken;
          let payloadForPdf = pub;
          if (isPreviewRequest) {
            const verified = await verifyAdminPreviewToken(db, previewToken);
            if (verified) {
              payloadForPdf = await compilePayload(db, { mode: "draft" });
            }
          }
          const pdfBuffer = generateProfessionalProfilePdf(payloadForPdf);
          const safeName = `${(payloadForPdf?.profile?.fullName || "Sourav_Dubey")
            .trim()
            .replace(/\s+/g, "_")}_Professional_Profile.pdf`;
          const download = urlObj.searchParams.get("download") === "1";
          res.statusCode = 200;
          res.setHeader("Content-Type", "application/pdf");
          res.setHeader("Content-Length", String(pdfBuffer.length));
          res.setHeader("X-Content-Type-Options", "nosniff");
          res.setHeader("Cache-Control", isPreviewRequest ? "no-store" : "public, max-age=120");
          res.setHeader(
            "Content-Disposition",
            `${download ? "attachment" : "inline"}; filename="${safeName}"`
          );
          res.end(pdfBuffer);
          return;
        }

        const lockedFileMatch = pathname.match(/^\/api\/public\/finder\/locked\/file\/([^/]+)$/);
        if (lockedFileMatch) {
          const docId = lockedFileMatch[1];
          const cookies = parseCookies(req.headers?.cookie || "");
          const token = urlObj.searchParams.get("token") || cookies.sd_locked_token || "";
          const verified = await verifyLockedFolderToken(db, token);
          const adminAuth = !verified ? await authenticateAdminRequest(db, req, config) : null;
          if (!verified && !adminAuth) {
            sendJson(res, 401, { error: "Locked folder password verification required." });
            return;
          }
          const docRow = await queryOne(
            db,
            `SELECT d.*, f.is_locked
             FROM finder_documents d
             JOIN finder_folders f ON f.id = d.folder_id
             WHERE d.id = $1 AND f.is_locked = TRUE AND ($2::boolean = TRUE OR (d.visible = TRUE AND d.status = 'published'))
             LIMIT 1`,
            [docId, Boolean(adminAuth)]
          );
          if (!docRow || !docRow.storage_key) {
            sendJson(res, 404, { error: "Locked file not found." });
            return;
          }
          const abs = resolveSafeStoragePath(config.uploadDir, docRow.storage_key);
          if (!fs.existsSync(abs) || !fs.statSync(abs).isFile()) {
            sendJson(res, 404, { error: "Locked file missing from storage." });
            return;
          }
          const download = urlObj.searchParams.get("download") === "1";
          streamFileResponse(req, res, abs, docRow.mime_type || "application/octet-stream", {
            cacheControl: "private, no-store",
            downloadFilename: docRow.name,
            inline: !download,
          });
          return;
        }

        sendJson(res, 404, { error: "Public endpoint not found." });
        return;
      }

      if (pathname === "/api/public/finder/locked/unlock" && method === "POST") {
        const rate = checkSlidingRateLimit(`locked-unlock:${ctx.ip}`, { windowMs: 60_000, maxAttempts: 12 });
        if (!rate.allowed) {
          sendJson(
            res,
            429,
            { error: "Too many password attempts. Please wait a minute and try again." },
            { "Retry-After": String(rate.retryAfterSec) }
          );
          return;
        }
        const body = await readJsonBody(req, 8 * 1024);
        const result = await unlockLockedFolder(db, body.password);
        if (!result.ok) {
          sendJson(res, 401, { error: "Incorrect password. Please try again." });
          return;
        }
        resetRateLimitKey(`locked-unlock:${ctx.ip}`);
        const isHttps =
          req.headers?.["x-forwarded-proto"] === "https" || Boolean(req.socket?.encrypted);
        const cookieParts = [
          `sd_locked_token=${encodeURIComponent(result.unlockToken)}`,
          "Path=/api/public/finder/locked",
          "HttpOnly",
          "SameSite=Lax",
          "Max-Age=1800",
        ];
        if (isHttps) cookieParts.push("Secure");
        res.setHeader("Set-Cookie", cookieParts.join("; "));
        sendJson(res, 200, result);
        return;
      }

      if (pathname === "/api/public/finder/locked/lock" && method === "POST") {
        res.setHeader(
          "Set-Cookie",
          "sd_locked_token=; Path=/api/public/finder/locked; HttpOnly; SameSite=Lax; Max-Age=0"
        );
        sendJson(res, 200, { ok: true });
        return;
      }

      if (pathname === "/api/public/contact" && method === "POST") {
        const rate = checkSlidingRateLimit(`contact:${ctx.ip}`, { windowMs: 15 * 60_000, maxAttempts: 8 });
        if (!rate.allowed) {
          sendJson(
            res,
            429,
            { error: "Too many messages sent recently. Please try again later or email directly." },
            { "Retry-After": String(rate.retryAfterSec) }
          );
          return;
        }
        const body = await readJsonBody(req, 32 * 1024);
        const result = await createContactSubmission(db, body);
        sendJson(res, 201, result);
        return;
      }

      if (pathname === "/api/public/analytics/event" && method === "POST") {
        const rate = checkSlidingRateLimit(`analytics:${ctx.ip}`, { windowMs: 60_000, maxAttempts: 60 });
        if (!rate.allowed) {
          sendJson(res, 204, { ok: false });
          return;
        }
        const body = await readJsonBody(req, 8 * 1024);
        const result = await recordAnalyticsEvent(db, body);
        sendJson(res, 202, result);
        return;
      }

      // -----------------------------------------------------------------------
      // Admin Authentication Endpoints
      // -----------------------------------------------------------------------
      if (pathname === "/api/admin/auth/status" && method === "GET") {
        const status = await getAuthStatus(db);
        const auth = await authenticateAdminRequest(db, req, config);
        sendJson(res, 200, {
          initialized: status.initialized,
          authenticated: Boolean(auth),
          user: auth?.user || null,
          csrfToken: auth?.session?.csrfToken || null,
        });
        return;
      }

      if (pathname === "/api/admin/auth/setup" && method === "POST") {
        const rate = checkSlidingRateLimit(`setup:${ctx.ip}`, { windowMs: 60_000, maxAttempts: 8 });
        if (!rate.allowed) {
          sendJson(res, 429, { error: "Too many setup attempts. Try again shortly." }, { "Retry-After": String(rate.retryAfterSec) });
          return;
        }
        const body = await readJsonBody(req, config.limits.jsonBytes);
        const { user, session } = await setupInitialAdmin(db, body, config, ctx);
        res.setHeader(
          "Set-Cookie",
          buildSessionCookie(config.sessionCookieName, session.rawToken, config.sessionTtlMs / 1000, req)
        );
        sendJson(res, 201, { user, csrfToken: session.csrfToken, expiresAt: session.expiresAt });
        return;
      }

      if (pathname === "/api/admin/auth/login" && method === "POST") {
        const rate = checkSlidingRateLimit(`login:${ctx.ip}`, { windowMs: 60_000, maxAttempts: 12 });
        if (!rate.allowed) {
          sendJson(res, 429, { error: "Too many login attempts. Please wait a minute." }, { "Retry-After": String(rate.retryAfterSec) });
          return;
        }
        const body = await readJsonBody(req, config.limits.jsonBytes);
        const { user, session } = await loginAdmin(db, body, config, ctx);
        resetRateLimitKey(`login:${ctx.ip}`);
        res.setHeader(
          "Set-Cookie",
          buildSessionCookie(config.sessionCookieName, session.rawToken, config.sessionTtlMs / 1000, req)
        );
        sendJson(res, 200, { user, csrfToken: session.csrfToken, expiresAt: session.expiresAt });
        return;
      }

      if (pathname === "/api/admin/auth/logout" && method === "POST") {
        const auth = await requireAdmin(req, res, db, { checkCsrf: true });
        if (!auth) return;
        await logoutAdminSession(db, auth.session.id, auth.user, ctx);
        res.setHeader("Set-Cookie", buildSessionCookie(config.sessionCookieName, "", 0, req));
        sendJson(res, 200, { ok: true });
        return;
      }

      // Draft Preview Endpoint (accepts authenticated admin session OR signed preview token)
      if (pathname === "/api/admin/preview/portfolio" && method === "GET") {
        const tokenParam = urlObj.searchParams.get("token");
        const tokenVerified = tokenParam ? await verifyAdminPreviewToken(db, tokenParam) : null;
        if (!tokenVerified) {
          const auth = await requireAdmin(req, res, db);
          if (!auth) return;
        }
        const draft = await compilePayload(db, { mode: "draft" });
        sendJson(res, 200, { ...draft, isPreview: true });
        return;
      }

      // All remaining /api/admin/* endpoints require authentication (and CSRF on mutations)
      if (pathname.startsWith("/api/admin/")) {
        const isMutation = !["GET", "HEAD", "OPTIONS"].includes(method);
        const auth = await requireAdmin(req, res, db, { checkCsrf: isMutation });
        if (!auth) return;

        // Auth session management
        if (pathname === "/api/admin/auth/sessions" && method === "GET") {
          const sessions = await listActiveSessions(db, auth.user.id);
          sendJson(res, 200, { sessions, currentSessionId: auth.session.id });
          return;
        }
        if (pathname === "/api/admin/auth/sessions/revoke-others" && method === "POST") {
          await revokeOtherSessions(db, auth.user.id, auth.session.id, auth.user, ctx);
          sendJson(res, 200, { ok: true });
          return;
        }
        if (pathname === "/api/admin/auth/change-password" && method === "POST") {
          const body = await readJsonBody(req, config.limits.jsonBytes);
          await changeAdminPassword(db, auth.user, auth.session.id, body, ctx);
          sendJson(res, 200, { ok: true });
          return;
        }

        // Dashboard Overview & Draft State
        if (pathname === "/api/admin/overview" && method === "GET") {
          const overview = await getDashboardOverview(db, config);
          sendJson(res, 200, overview);
          return;
        }

        if (pathname === "/api/admin/state" && method === "GET") {
          const [draft, resumes, overview, versions] = await Promise.all([
            compilePayload(db, { mode: "draft" }),
            queryAll(db, "SELECT * FROM resumes ORDER BY created_at DESC"),
            getDashboardOverview(db, config),
            queryAll(db, "SELECT id, entity_type, entity_id, operation, summary, admin_username, created_at FROM content_versions ORDER BY created_at DESC LIMIT 40"),
          ]);
          sendJson(res, 200, {
            draft,
            resumes: resumes.map((r) => ({ ...r, fileSize: Number(r.file_size), isActive: Boolean(r.is_active), displayName: r.display_name, versionLabel: r.version_label, originalFilename: r.original_filename, createdAt: r.created_at })),
            overview,
            versions,
          });
          return;
        }

        if (pathname === "/api/admin/preview/token" && method === "POST") {
          const token = await issuePreviewToken(db, auth.user);
          sendJson(res, 200, { token, previewUrl: `/?preview=cms&token=${encodeURIComponent(token)}` });
          return;
        }

        // Profile & About
        if (pathname === "/api/admin/profile" && method === "PUT") {
          const body = await readJsonBody(req, config.limits.jsonBytes);
          const profile = await updateProfile(db, body, auth.user, ctx);
          sendJson(res, 200, { profile });
          return;
        }

        if (pathname === "/api/admin/about" && method === "PUT") {
          const body = await readJsonBody(req, config.limits.jsonBytes);
          const about = await updateAbout(db, body, auth.user, ctx);
          sendJson(res, 200, { about });
          return;
        }

        // Experiences
        if (pathname === "/api/admin/experiences/reorder" && method === "POST") {
          const body = await readJsonBody(req, config.limits.jsonBytes);
          await reorderTable(db, "experiences", body.orderedIds || []);
          sendJson(res, 200, { ok: true });
          return;
        }
        if (pathname === "/api/admin/experiences" && method === "POST") {
          const body = await readJsonBody(req, config.limits.jsonBytes);
          const item = await upsertExperience(db, body, auth.user, ctx);
          sendJson(res, 200, { item });
          return;
        }
        if (pathname.startsWith("/api/admin/experiences/") && method === "DELETE") {
          const id = pathname.slice("/api/admin/experiences/".length);
          await deleteExperience(db, id, auth.user, ctx);
          sendJson(res, 200, { ok: true });
          return;
        }

        // Educations
        if (pathname === "/api/admin/educations/reorder" && method === "POST") {
          const body = await readJsonBody(req, config.limits.jsonBytes);
          await reorderTable(db, "educations", body.orderedIds || []);
          sendJson(res, 200, { ok: true });
          return;
        }
        if (pathname === "/api/admin/educations" && method === "POST") {
          const body = await readJsonBody(req, config.limits.jsonBytes);
          const item = await upsertEducation(db, body, auth.user, ctx);
          sendJson(res, 200, { item });
          return;
        }
        if (pathname.startsWith("/api/admin/educations/") && method === "DELETE") {
          const id = pathname.slice("/api/admin/educations/".length);
          await deleteEducation(db, id, auth.user, ctx);
          sendJson(res, 200, { ok: true });
          return;
        }

        // Skills
        if (pathname === "/api/admin/skills/reorder" && method === "POST") {
          const body = await readJsonBody(req, config.limits.jsonBytes);
          await reorderTable(db, "skills", body.orderedIds || []);
          sendJson(res, 200, { ok: true });
          return;
        }
        if (pathname === "/api/admin/skills" && method === "POST") {
          const body = await readJsonBody(req, config.limits.jsonBytes);
          const item = await upsertSkill(db, body, auth.user, ctx);
          sendJson(res, 200, { item });
          return;
        }
        if (pathname.startsWith("/api/admin/skills/") && method === "DELETE") {
          const id = pathname.slice("/api/admin/skills/".length);
          await deleteSkill(db, id, auth.user, ctx);
          sendJson(res, 200, { ok: true });
          return;
        }

        // Projects
        if (pathname === "/api/admin/projects/reorder" && method === "POST") {
          const body = await readJsonBody(req, config.limits.jsonBytes);
          await reorderTable(db, "projects", body.orderedIds || []);
          sendJson(res, 200, { ok: true });
          return;
        }
        if (pathname === "/api/admin/projects" && method === "POST") {
          const body = await readJsonBody(req, config.limits.jsonBytes);
          const item = await upsertProject(db, body, auth.user, ctx);
          sendJson(res, 200, { item });
          return;
        }
        if (pathname.startsWith("/api/admin/projects/") && method === "DELETE") {
          const id = pathname.slice("/api/admin/projects/".length);
          await deleteProject(db, id, auth.user, ctx);
          sendJson(res, 200, { ok: true });
          return;
        }

        // Resumes
        if (pathname === "/api/admin/resumes" && method === "GET") {
          const rows = await queryAll(db, "SELECT * FROM resumes ORDER BY created_at DESC");
          sendJson(res, 200, { resumes: rows });
          return;
        }
        if (pathname === "/api/admin/resumes/upload" && method === "POST") {
          const { fields, files } = await readMultipartBody(req, config.limits.resumeBytes + 256 * 1024);
          const file = files[0];
          if (!file) throw Object.assign(new Error("No PDF file uploaded."), { statusCode: 400 });
          const created = await uploadResumeVersion(
            db,
            config,
            {
              file,
              displayName: fields.displayName,
              versionLabel: fields.versionLabel,
              notes: fields.notes,
              activateNow: fields.activateNow === "true",
            },
            auth.user,
            ctx
          );
          if (fields.activateNow === "true") {
            const { invalidatePublishedCache } = await import("./publisher.js");
            invalidatePublishedCache(db);
          }
          sendJson(res, 201, { resume: created });
          return;
        }
        const resumeFileMatch = pathname.match(/^\/api\/admin\/resumes\/([^/]+)\/file$/);
        if (resumeFileMatch && method === "GET") {
          const row = await queryOne(db, "SELECT * FROM resumes WHERE id = $1", [resumeFileMatch[1]]);
          if (!row) {
            sendJson(res, 404, { error: "Resume version not found." });
            return;
          }
          const abs = resolveSafeStoragePath(config.uploadDir, row.storage_key);
          if (!fs.existsSync(abs)) {
            sendJson(res, 404, { error: "Resume file missing from storage." });
            return;
          }
          const download = urlObj.searchParams.get("download") === "1";
          streamFileResponse(req, res, abs, row.mime_type, {
            cacheControl: "no-store",
            downloadFilename: row.display_name,
            inline: !download,
          });
          return;
        }
        const resumeActivateMatch = pathname.match(/^\/api\/admin\/resumes\/([^/]+)\/activate$/);
        if (resumeActivateMatch && method === "POST") {
          const updated = await setActiveResume(db, resumeActivateMatch[1], auth.user, ctx);
          sendJson(res, 200, { resume: updated });
          return;
        }
        const resumeArchiveMatch = pathname.match(/^\/api\/admin\/resumes\/([^/]+)\/archive$/);
        if (resumeArchiveMatch && method === "POST") {
          await archiveResume(db, resumeArchiveMatch[1], auth.user, ctx);
          sendJson(res, 200, { ok: true });
          return;
        }
        if (pathname.startsWith("/api/admin/resumes/") && method === "DELETE") {
          const id = pathname.slice("/api/admin/resumes/".length);
          await deleteResumeVersion(db, config, id, auth.user, ctx);
          sendJson(res, 200, { ok: true });
          return;
        }

        // Finder Folders & Documents (+ Interactive Admin Workspace Permissions & Operations)
        if (pathname === "/api/admin/finder/permissions" && method === "GET") {
          const permissions = await getAdminFinderPermissions(db, auth.session.id);
          sendJson(res, 200, { authenticated: true, ...permissions });
          return;
        }
        const folderAdminUnlockMatch = pathname.match(/^\/api\/admin\/finder\/folders\/([^/]+)\/admin-unlock$/);
        if (folderAdminUnlockMatch && method === "POST") {
          const body = await readJsonBody(req, config.limits.jsonBytes);
          const result = await unlockFolderForAdminSession(
            db,
            auth.session.id,
            folderAdminUnlockMatch[1],
            { password: body.password },
            auth.user,
            ctx
          );
          const headers = {};
          if (result.lockedFolder?.unlockToken) {
            const isHttps =
              req.headers?.["x-forwarded-proto"] === "https" || Boolean(req.socket?.encrypted);
            const cookieParts = [
              `sd_locked_token=${encodeURIComponent(result.lockedFolder.unlockToken)}`,
              "Path=/api/public/finder/locked",
              "HttpOnly",
              "SameSite=Lax",
              "Max-Age=1800",
            ];
            if (isHttps) cookieParts.push("Secure");
            headers["Set-Cookie"] = cookieParts.join("; ");
          }
          sendJson(res, 200, result, headers);
          return;
        }
        const folderAdminLockMatch = pathname.match(/^\/api\/admin\/finder\/folders\/([^/]+)\/admin-lock$/);
        if (folderAdminLockMatch && method === "POST") {
          const result = await lockFolderForAdminSession(
            db,
            auth.session.id,
            folderAdminLockMatch[1],
            auth.user,
            ctx
          );
          sendJson(res, 200, result);
          return;
        }
        if (pathname === "/api/admin/finder/workspace/folders" && method === "POST") {
          const body = await readJsonBody(req, config.limits.jsonBytes);
          const folder = await createFinderFolder(
            db,
            { ...body, requireUnlock: true },
            auth.user,
            { ...ctx, sessionId: auth.session.id }
          );
          sendJson(res, 201, { folder });
          return;
        }
        if (pathname === "/api/admin/finder/workspace/upload" && method === "POST") {
          const maxMultipart =
            Math.max(
              config.limits.videoBytes || 0,
              config.limits.audioBytes || 0,
              config.limits.imageBytes || 0,
              config.limits.finderPdfBytes || config.limits.resumeBytes || 0
            ) +
            256 * 1024;
          const { fields, files } = await readMultipartBody(req, maxMultipart);
          const file = files[0];
          if (!file) throw Object.assign(new Error("No file uploaded."), { statusCode: 400 });
          const doc = await uploadFinderDocument(
            db,
            config,
            {
              file,
              folderId: fields.folderId,
              name: fields.name,
              subtitle: fields.subtitle,
              visible: fields.visible !== "false",
              publishNow: fields.publishNow !== "false",
              conflictMode: fields.conflictMode || "ask",
              requireUnlock: true,
            },
            auth.user,
            { ...ctx, sessionId: auth.session.id }
          );
          sendJson(res, 201, { document: doc });
          return;
        }
        if (pathname === "/api/admin/finder/workspace/move" && method === "POST") {
          const body = await readJsonBody(req, config.limits.jsonBytes);
          const result = await moveFinderItems(
            db,
            {
              itemIds: body.itemIds || [],
              targetFolderId: body.targetFolderId,
              conflictMode: body.conflictMode || "ask",
              requireUnlock: true,
            },
            auth.user,
            { ...ctx, sessionId: auth.session.id }
          );
          sendJson(res, 200, result);
          return;
        }
        if (pathname === "/api/admin/finder/workspace/rename" && method === "POST") {
          const body = await readJsonBody(req, config.limits.jsonBytes);
          const result = await renameFinderItem(
            db,
            {
              itemId: body.itemId,
              name: body.name,
              requireUnlock: true,
            },
            auth.user,
            { ...ctx, sessionId: auth.session.id }
          );
          sendJson(res, 200, result);
          return;
        }
        if (pathname === "/api/admin/finder/workspace/delete" && method === "POST") {
          const body = await readJsonBody(req, config.limits.jsonBytes);
          const itemIds = Array.isArray(body.itemIds) ? body.itemIds : body.itemId ? [body.itemId] : [];
          const results = [];
          for (const itemId of itemIds) {
            results.push(
              await deleteFinderItem(
                db,
                config,
                { itemId, requireUnlock: true },
                auth.user,
                { ...ctx, sessionId: auth.session.id }
              )
            );
          }
          sendJson(res, 200, { deleted: results });
          return;
        }

        if (pathname === "/api/admin/finder/folders" && method === "POST") {
          const body = await readJsonBody(req, config.limits.jsonBytes);
          const folder = await createFinderFolder(db, body, auth.user, {
            ...ctx,
            sessionId: auth.session.id,
          });
          sendJson(res, 201, { folder });
          return;
        }
        if (pathname.startsWith("/api/admin/finder/folders/") && method === "PUT") {
          const id = pathname.slice("/api/admin/finder/folders/".length);
          const body = await readJsonBody(req, config.limits.jsonBytes);
          const folder = await updateFinderFolder(db, id, body, auth.user, ctx);
          sendJson(res, 200, { folder });
          return;
        }
        if (pathname === "/api/admin/finder/documents/reorder" && method === "POST") {
          const body = await readJsonBody(req, config.limits.jsonBytes);
          await reorderTable(db, "finder_documents", body.orderedIds || []);
          sendJson(res, 200, { ok: true });
          return;
        }
        if (pathname === "/api/admin/finder/documents/upload" && method === "POST") {
          const { fields, files } = await readMultipartBody(
            req,
            Math.max(
              config.limits.videoBytes || 0,
              config.limits.audioBytes || 0,
              config.limits.imageBytes || 0,
              config.limits.finderPdfBytes || config.limits.resumeBytes || 0
            ) +
              256 * 1024
          );
          const file = files[0];
          if (!file) throw Object.assign(new Error("No file uploaded."), { statusCode: 400 });
          const doc = await uploadFinderDocument(
            db,
            config,
            {
              file,
              folderId: fields.folderId,
              name: fields.name,
              subtitle: fields.subtitle,
              visible: fields.visible !== "false",
              publishNow: fields.publishNow !== "false",
              conflictMode: fields.conflictMode || "keepBoth",
            },
            auth.user,
            { ...ctx, sessionId: auth.session.id }
          );
          sendJson(res, 201, { document: doc });
          return;
        }
        if (pathname === "/api/admin/finder/documents" && method === "POST") {
          const body = await readJsonBody(req, config.limits.jsonBytes);
          const doc = await upsertFinderDocument(db, body, auth.user, ctx);
          sendJson(res, 200, { document: doc });
          return;
        }
        const adminFinderFileMatch = pathname.match(/^\/api\/admin\/finder\/documents\/([^/]+)\/file$/);
        if (adminFinderFileMatch && (method === "GET" || method === "HEAD")) {
          const docRow = await queryOne(db, "SELECT * FROM finder_documents WHERE id = $1", [
            adminFinderFileMatch[1],
          ]);
          if (!docRow || !docRow.storage_key) {
            sendJson(res, 404, { error: "Finder stored file not found." });
            return;
          }
          const abs = resolveSafeStoragePath(config.uploadDir, docRow.storage_key);
          if (!fs.existsSync(abs) || !fs.statSync(abs).isFile()) {
            sendJson(res, 404, { error: "Finder file missing from storage." });
            return;
          }
          const download = urlObj.searchParams.get("download") === "1";
          streamFileResponse(req, res, abs, docRow.mime_type || "application/octet-stream", {
            cacheControl: "no-store",
            downloadFilename: docRow.name,
            inline: !download,
          });
          return;
        }
        const dupDocMatch = pathname.match(/^\/api\/admin\/finder\/documents\/([^/]+)\/duplicate$/);
        if (dupDocMatch && method === "POST") {
          const doc = await duplicateFinderDocument(db, dupDocMatch[1], auth.user, ctx);
          sendJson(res, 201, { document: doc });
          return;
        }
        if (pathname.startsWith("/api/admin/finder/documents/") && method === "DELETE") {
          const id = pathname.slice("/api/admin/finder/documents/".length);
          await deleteFinderDocument(db, id, auth.user, ctx, config);
          sendJson(res, 200, { ok: true });
          return;
        }
        if (pathname === "/api/admin/finder/locked/settings" && method === "PUT") {
          const body = await readJsonBody(req, config.limits.jsonBytes);
          const lockedFolder = await updateLockedFolderSettings(db, body, auth.user, ctx);
          sendJson(res, 200, { lockedFolder });
          return;
        }

        // Wallpapers
        if (pathname === "/api/admin/wallpapers/reorder" && method === "POST") {
          const body = await readJsonBody(req, config.limits.jsonBytes);
          await reorderTable(db, "wallpapers", body.orderedIds || []);
          sendJson(res, 200, { ok: true });
          return;
        }
        if (pathname === "/api/admin/wallpapers/upload" && method === "POST") {
          const { fields, files } = await readMultipartBody(req, config.limits.heicBytes + 256 * 1024);
          const file = files[0];
          if (!file) throw Object.assign(new Error("No wallpaper file uploaded."), { statusCode: 400 });
          const result = await uploadWallpaperAsset(
            db,
            config,
            {
              file,
              name: fields.name,
              description: fields.description,
              category: fields.category,
              setDefault: fields.setDefault === "true",
            },
            auth.user,
            ctx
          );
          sendJson(res, 201, result);
          return;
        }
        if (pathname.startsWith("/api/admin/wallpapers/") && method === "PUT") {
          const id = pathname.slice("/api/admin/wallpapers/".length);
          const body = await readJsonBody(req, config.limits.jsonBytes);
          const wallpaper = await updateWallpaperAndScenes(db, id, body, auth.user, ctx);
          sendJson(res, 200, { wallpaper });
          return;
        }
        if (pathname.startsWith("/api/admin/wallpapers/") && method === "DELETE") {
          const id = pathname.slice("/api/admin/wallpapers/".length);
          await deleteWallpaper(db, id, auth.user, ctx);
          sendJson(res, 200, { ok: true });
          return;
        }

        // Dock & Applications
        if (pathname === "/api/admin/dock" && method === "PUT") {
          const body = await readJsonBody(req, config.limits.jsonBytes);
          const apps = await updateDockApplications(db, body.apps, auth.user, ctx);
          sendJson(res, 200, { dock: apps });
          return;
        }

        // Music Library & Playlists
        if (pathname === "/api/admin/music/tracks/reorder" && method === "POST") {
          const body = await readJsonBody(req, config.limits.jsonBytes);
          await reorderTable(db, "music_tracks", body.orderedIds || []);
          sendJson(res, 200, { ok: true });
          return;
        }
        if (pathname === "/api/admin/music/tracks/upload" && method === "POST") {
          const { fields, files } = await readMultipartBody(req, config.limits.audioBytes + config.limits.imageBytes);
          const audioFile = files.find((f) => f.fieldName === "audio") || files[0];
          const coverFile = files.find((f) => f.fieldName === "cover") || null;
          if (!audioFile) throw Object.assign(new Error("No audio file uploaded."), { statusCode: 400 });
          const track = await uploadMusicTrack(db, config, { audioFile, coverFile, fields }, auth.user, ctx);
          sendJson(res, 201, { track });
          return;
        }
        if (pathname.startsWith("/api/admin/music/tracks/") && method === "PUT") {
          const id = pathname.slice("/api/admin/music/tracks/".length);
          const body = await readJsonBody(req, config.limits.jsonBytes);
          const track = await updateMusicTrack(db, id, body, auth.user, ctx);
          sendJson(res, 200, { track });
          return;
        }
        if (pathname.startsWith("/api/admin/music/tracks/") && method === "DELETE") {
          const id = pathname.slice("/api/admin/music/tracks/".length);
          await deleteMusicTrack(db, config, id, auth.user, ctx);
          sendJson(res, 200, { ok: true });
          return;
        }
        if (pathname === "/api/admin/music/playlists/reorder" && method === "POST") {
          const body = await readJsonBody(req, config.limits.jsonBytes);
          await reorderTable(db, "music_playlists", body.orderedIds || []);
          sendJson(res, 200, { ok: true });
          return;
        }
        if (pathname === "/api/admin/music/playlists" && method === "POST") {
          const body = await readJsonBody(req, config.limits.jsonBytes);
          const playlist = await upsertMusicPlaylist(db, body, auth.user, ctx);
          sendJson(res, 200, { playlist });
          return;
        }
        if (pathname.startsWith("/api/admin/music/playlists/") && method === "DELETE") {
          const id = pathname.slice("/api/admin/music/playlists/".length);
          await deleteMusicPlaylist(db, id, auth.user, ctx);
          sendJson(res, 200, { ok: true });
          return;
        }

        // Safari Links & Social Links
        if (pathname === "/api/admin/safari-links/reorder" && method === "POST") {
          const body = await readJsonBody(req, config.limits.jsonBytes);
          await reorderTable(db, "safari_links", body.orderedIds || []);
          sendJson(res, 200, { ok: true });
          return;
        }
        if (pathname === "/api/admin/safari-links" && method === "POST") {
          const body = await readJsonBody(req, config.limits.jsonBytes);
          const link = await upsertSafariLink(db, body, auth.user, ctx);
          sendJson(res, 200, { link });
          return;
        }
        if (pathname.startsWith("/api/admin/safari-links/") && method === "DELETE") {
          const id = pathname.slice("/api/admin/safari-links/".length);
          await deleteSafariLink(db, id, auth.user, ctx);
          sendJson(res, 200, { ok: true });
          return;
        }

        if (pathname === "/api/admin/social-links/reorder" && method === "POST") {
          const body = await readJsonBody(req, config.limits.jsonBytes);
          await reorderTable(db, "social_links", body.orderedIds || []);
          sendJson(res, 200, { ok: true });
          return;
        }
        if (pathname === "/api/admin/social-links" && method === "POST") {
          const body = await readJsonBody(req, config.limits.jsonBytes);
          const link = await upsertSocialLink(db, body, auth.user, ctx);
          sendJson(res, 200, { link });
          return;
        }
        if (pathname.startsWith("/api/admin/social-links/") && method === "DELETE") {
          const id = pathname.slice("/api/admin/social-links/".length);
          await deleteSocialLink(db, id, auth.user, ctx);
          sendJson(res, 200, { ok: true });
          return;
        }

        // Desktop, SEO, Appearance, Articles
        if (pathname === "/api/admin/desktop-config" && method === "PUT") {
          const body = await readJsonBody(req, config.limits.jsonBytes);
          const updated = await updateKvConfigSection(db, "desktop_config", body, auth.user, ctx);
          sendJson(res, 200, { desktopConfig: updated });
          return;
        }
        if (pathname === "/api/admin/launchpad" && method === "PUT") {
          const body = await readJsonBody(req, config.limits.jsonBytes);
          const updated = await updateLaunchpadConfig(db, body, auth.user, ctx);
          sendJson(res, 200, { launchpad: updated });
          return;
        }
        if (pathname === "/api/admin/seo" && method === "PUT") {
          const body = await readJsonBody(req, config.limits.jsonBytes);
          const updated = await updateKvConfigSection(db, "seo_settings", body, auth.user, ctx);
          sendJson(res, 200, { seo: updated });
          return;
        }
        if (pathname === "/api/admin/appearance" && method === "PUT") {
          const body = await readJsonBody(req, config.limits.jsonBytes);
          const updated = await updateKvConfigSection(db, "appearance_settings", body, auth.user, ctx);
          sendJson(res, 200, { appearance: updated });
          return;
        }
        if (pathname === "/api/admin/recruiter-mode" && method === "PUT") {
          const body = await readJsonBody(req, config.limits.jsonBytes);
          const updated = await updateRecruiterMode(db, body, auth.user, ctx);
          sendJson(res, 200, { recruiterMode: updated });
          return;
        }
        if (pathname === "/api/admin/portfolio-moments" && method === "PUT") {
          const body = await readJsonBody(req, config.limits.jsonBytes);
          const updated = await updatePortfolioMoments(db, body, auth.user, ctx);
          sendJson(res, 200, { portfolioMoments: updated });
          return;
        }
        if (pathname === "/api/admin/portfolio-moments/analytics" && method === "GET") {
          const analytics = await getPortfolioMomentsAnalytics(db);
          sendJson(res, 200, analytics);
          return;
        }
        if (pathname === "/api/admin/contact-submissions" && method === "GET") {
          const submissions = await listContactSubmissions(db, urlObj.searchParams.get("limit") || 100);
          sendJson(res, 200, { submissions });
          return;
        }
        if (pathname.startsWith("/api/admin/contact-submissions/") && method === "PUT") {
          const id = pathname.slice("/api/admin/contact-submissions/".length);
          const body = await readJsonBody(req, config.limits.jsonBytes);
          await updateContactSubmissionStatus(db, id, body.status, auth.user, ctx);
          sendJson(res, 200, { ok: true });
          return;
        }
        if (pathname.startsWith("/api/admin/contact-submissions/") && method === "DELETE") {
          const id = pathname.slice("/api/admin/contact-submissions/".length);
          await deleteContactSubmission(db, id, auth.user, ctx);
          sendJson(res, 200, { ok: true });
          return;
        }
        if (pathname === "/api/admin/analytics" && method === "GET") {
          const summary = await getAnalyticsSummary(db);
          sendJson(res, 200, summary);
          return;
        }

        // Media Library
        if (pathname === "/api/admin/media" && method === "GET") {
          const data = await listMediaAssetsWithUsage(db, {
            category: urlObj.searchParams.get("category") || "all",
            query: urlObj.searchParams.get("q") || "",
            limit: urlObj.searchParams.get("limit") || 40,
            offset: urlObj.searchParams.get("offset") || 0,
          });
          sendJson(res, 200, data);
          return;
        }
        if (pathname === "/api/admin/media/upload" && method === "POST") {
          const { fields, files } = await readMultipartBody(
            req,
            Math.max(config.limits.videoBytes || 0, config.limits.audioBytes || 0, config.limits.imageBytes || 0) +
              256 * 1024
          );
          const file = files[0];
          if (!file) throw Object.assign(new Error("No media file uploaded."), { statusCode: 400 });
          const asset = await uploadMediaAsset(
            db,
            config,
            {
              file,
              category: fields.category || "general",
              displayLabel: fields.displayLabel,
              altText: fields.altText,
            },
            auth.user,
            ctx
          );
          sendJson(res, 201, { asset });
          return;
        }
        if (pathname.startsWith("/api/admin/media/") && method === "PUT") {
          const id = pathname.slice("/api/admin/media/".length);
          const body = await readJsonBody(req, config.limits.jsonBytes);
          await db.query(
            "UPDATE media_assets SET display_label = $1, alt_text = $2, updated_at = NOW() WHERE id = $3",
            [sanitizePlainText(body.displayLabel || "Asset", 140), sanitizePlainText(body.altText || "", 240), id]
          );
          const asset = await queryOne(db, "SELECT * FROM media_assets WHERE id = $1", [id]);
          sendJson(res, 200, { asset });
          return;
        }
        if (pathname.startsWith("/api/admin/media/") && method === "DELETE") {
          const id = pathname.slice("/api/admin/media/".length);
          const force = urlObj.searchParams.get("force") === "1";
          await deleteMediaAsset(db, config, id, { force }, auth.user, ctx);
          sendJson(res, 200, { ok: true });
          return;
        }

        // Publish, Version History, Audit Logs, Backup
        if (pathname === "/api/admin/publish" && method === "POST") {
          const body = await readJsonBody(req, config.limits.jsonBytes);
          const published = await publishAllChanges(db, auth.user, sanitizePlainText(body.notes || "", 300), ctx);
          sendJson(res, 200, {
            ok: true,
            publishedVersion: published.publishedVersion,
            publishedAt: published.publishedAt,
          });
          return;
        }

        if (pathname === "/api/admin/versions" && method === "GET") {
          const entityType = urlObj.searchParams.get("entityType") || "";
          const rows = entityType
            ? await queryAll(
                db,
                "SELECT id, entity_type, entity_id, operation, summary, admin_username, created_at FROM content_versions WHERE entity_type = $1 ORDER BY created_at DESC LIMIT 80",
                [entityType]
              )
            : await queryAll(
                db,
                "SELECT id, entity_type, entity_id, operation, summary, admin_username, created_at FROM content_versions ORDER BY created_at DESC LIMIT 80"
              );
          sendJson(res, 200, { versions: rows });
          return;
        }

        const restoreMatch = pathname.match(/^\/api\/admin\/versions\/([^/]+)\/restore$/);
        if (restoreMatch && method === "POST") {
          const restored = await restoreContentVersion(db, restoreMatch[1], auth.user, ctx);
          sendJson(res, 200, { ok: true, restored });
          return;
        }

        if (pathname === "/api/admin/audit-logs" && method === "GET") {
          const limit = Math.min(200, Math.max(1, Number(urlObj.searchParams.get("limit")) || 80));
          const rows = await queryAll(
            db,
            "SELECT id, admin_username, action, resource_type, resource_id, ip_address, details_json, created_at FROM audit_logs ORDER BY created_at DESC LIMIT $1",
            [limit]
          );
          sendJson(res, 200, { logs: rows });
          return;
        }

        if (pathname === "/api/admin/backup/export" && method === "GET") {
          const backup = await exportFullBackup(db);
          await recordAudit(db, {
            user: auth.user,
            action: "cms.backup_export",
            resourceType: "backup",
            resourceId: String(backup.publishedVersion),
            ip: ctx.ip,
            userAgent: ctx.userAgent,
          });
          res.setHeader(
            "Content-Disposition",
            `attachment; filename="portfolio-cms-backup-v${backup.publishedVersion}.json"`
          );
          sendJson(res, 200, backup);
          return;
        }

        sendJson(res, 404, { error: "Admin API endpoint not found." });
        return;
      }

      if (typeof next === "function") next();
    } catch (err) {
      const status = err?.statusCode || 500;
      const body = {
        error: err?.message || "Internal CMS server error.",
        ...(err?.references ? { references: err.references } : {}),
      };
      sendJson(res, status, body);
    }
  };

  handleCmsRequest.close = async () => {
    if (readyPromise) {
      const db = await readyPromise;
      await db.end();
      readyPromise = null;
    }
  };

  return handleCmsRequest;
}
