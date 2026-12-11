import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const PROJECT_ROOT = path.resolve(__dirname, "../..");

export function loadDotEnvIfPresent() {
  const envPath = path.join(PROJECT_ROOT, ".env");
  if (!fs.existsSync(envPath)) return;
  try {
    const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
    for (const raw of lines) {
      const line = raw.trim();
      if (!line || line.startsWith("#")) continue;
      const eq = line.indexOf("=");
      if (eq === -1) continue;
      const key = line.slice(0, eq).trim();
      let val = line.slice(eq + 1).trim();
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.slice(1, -1);
      }
      if (key && process.env[key] === undefined) {
        process.env[key] = val;
      }
    }
  } catch {
    // Ignore .env parse errors
  }
}

export function getCmsConfig(env = process.env) {
  loadDotEnvIfPresent();
  const dataDir = path.resolve(PROJECT_ROOT, env.CMS_DATA_DIR || "data");
  const uploadDir = path.resolve(PROJECT_ROOT, env.CMS_UPLOAD_DIR || path.join(dataDir, "uploads"));
  const sessionTtlHours = Math.max(1, Math.min(168, Number(env.CMS_SESSION_TTL_HOURS) || 24));
  const defaultUser = env.PGUSER || env.USER || "sourav";
  const databaseUrl =
    env.DATABASE_URL ||
    env.POSTGRES_URL ||
    `postgresql://${encodeURIComponent(defaultUser)}@127.0.0.1:5432/souravdubey_cms`;

  return {
    projectRoot: PROJECT_ROOT,
    dataDir,
    databaseUrl,
    uploadDir,
    sessionTtlMs: sessionTtlHours * 3600 * 1000,
    sessionCookieName: "sd_admin_session",
    csrfHeaderName: "x-csrf-token",
    limits: {
      jsonBytes: 2 * 1024 * 1024, // 2 MB JSON payload limit
      resumeBytes: 15 * 1024 * 1024, // 15 MB PDF
      finderPdfBytes: 25 * 1024 * 1024, // 25 MB Finder PDF
      imageBytes: 25 * 1024 * 1024, // 25 MB image/wallpaper
      heicBytes: 120 * 1024 * 1024, // 120 MB multi-frame HEIC
      audioBytes: 50 * 1024 * 1024, // 50 MB audio
      videoBytes: 100 * 1024 * 1024, // 100 MB video
      documentBytes: 2 * 1024 * 1024, // 2 MB text/md/json
    },
  };
}

export const SUPPORTED_IMAGE_MIME = new Map([
  [".jpg", "image/jpeg"],
  [".jpeg", "image/jpeg"],
  [".png", "image/png"],
  [".webp", "image/webp"],
  [".gif", "image/gif"],
  [".avif", "image/avif"],
  [".svg", "image/svg+xml"],
  [".heic", "image/heic"],
  [".heif", "image/heif"],
]);

export const SUPPORTED_AUDIO_MIME = new Map([
  [".mp3", "audio/mpeg"],
  [".m4a", "audio/mp4"],
  [".aac", "audio/aac"],
  [".ogg", "audio/ogg"],
  [".wav", "audio/wav"],
  [".flac", "audio/flac"],
  [".webm", "audio/webm"],
]);

export const SUPPORTED_VIDEO_MIME = new Map([
  [".mp4", "video/mp4"],
  [".webm", "video/webm"],
  [".mov", "video/quicktime"],
]);

export const SUPPORTED_DOC_MIME = new Map([
  [".pdf", "application/pdf"],
  [".txt", "text/plain; charset=utf-8"],
  [".md", "text/markdown; charset=utf-8"],
  [".json", "application/json; charset=utf-8"],
]);
