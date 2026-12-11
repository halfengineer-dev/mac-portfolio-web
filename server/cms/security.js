import crypto from "node:crypto";
import path from "node:path";

// ---------------------------------------------------------------------------
// Password Hashing & Session Cryptography (Node scrypt + timingSafeEqual)
// ---------------------------------------------------------------------------
const SCRYPT_N = 16384;
const SCRYPT_R = 8;
const SCRYPT_P = 1;
const KEY_LEN = 64;

export function hashPassword(password, { minLength = 8 } = {}) {
  if (typeof password !== "string" || password.length < minLength || password.length > 256) {
    throw new Error(`Password must be between ${minLength} and 256 characters.`);
  }
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto
    .scryptSync(password, salt, KEY_LEN, { N: SCRYPT_N, r: SCRYPT_R, p: SCRYPT_P })
    .toString("hex");
  return `scrypt$${SCRYPT_N}$${SCRYPT_R}$${SCRYPT_P}$${salt}$${derived}`;
}

export function verifyPassword(password, storedHash) {
  if (typeof password !== "string" || typeof storedHash !== "string") return false;
  const parts = storedHash.split("$");
  if (parts.length !== 6 || parts[0] !== "scrypt") return false;
  const N = Number(parts[1]);
  const r = Number(parts[2]);
  const p = Number(parts[3]);
  const salt = parts[4];
  const expectedHex = parts[5];
  if (!N || !r || !p || !salt || !expectedHex) return false;

  try {
    const derived = crypto.scryptSync(password, salt, expectedHex.length / 2, { N, r, p });
    const expectedBuf = Buffer.from(expectedHex, "hex");
    if (derived.length !== expectedBuf.length) return false;
    return crypto.timingSafeEqual(derived, expectedBuf);
  } catch {
    return false;
  }
}

export function generateRandomToken(bytes = 32) {
  return crypto.randomBytes(bytes).toString("base64url");
}

export function sha256Hex(value) {
  return crypto.createHash("sha256").update(value).digest("hex");
}

export function signPreviewToken(secret, payloadObj) {
  const payload = Buffer.from(JSON.stringify(payloadObj), "utf8").toString("base64url");
  const sig = crypto.createHmac("sha256", secret).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}

export function verifyPreviewToken(secret, token) {
  if (typeof token !== "string" || !token.includes(".")) return null;
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;
  const expectedSig = crypto.createHmac("sha256", secret).update(payload).digest("base64url");
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (!parsed || typeof parsed.exp !== "number" || Date.now() > parsed.exp) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------------------
// Rate Limiting (Auth + Mutations)
// ---------------------------------------------------------------------------
const rateLimitBuckets = new Map();

export function checkSlidingRateLimit(key, { windowMs = 60_000, maxAttempts = 10 } = {}) {
  const now = Date.now();
  if (rateLimitBuckets.size > 2000) {
    for (const [k, list] of rateLimitBuckets.entries()) {
      const fresh = list.filter((ts) => now - ts < windowMs);
      if (fresh.length === 0) rateLimitBuckets.delete(k);
      else rateLimitBuckets.set(k, fresh);
    }
  }
  const existing = (rateLimitBuckets.get(key) || []).filter((ts) => now - ts < windowMs);
  if (existing.length >= maxAttempts) {
    const retryAfterSec = Math.max(1, Math.ceil((windowMs - (now - existing[0])) / 1000));
    return { allowed: false, retryAfterSec, remaining: 0 };
  }
  existing.push(now);
  rateLimitBuckets.set(key, existing);
  return { allowed: true, retryAfterSec: 0, remaining: Math.max(0, maxAttempts - existing.length) };
}

export function resetRateLimitKey(key) {
  rateLimitBuckets.delete(key);
}

// ---------------------------------------------------------------------------
// Input, URL, Path, and Rich-Text Sanitization
// ---------------------------------------------------------------------------
export function sanitizePlainText(val, maxLen = 5000) {
  if (val === null || val === undefined) return "";
  // eslint-disable-next-line no-control-regex
  return String(val).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim().slice(0, maxLen);
}

export function sanitizeSlug(val, fallback = "item") {
  const cleaned = String(val || "")
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
  return cleaned || fallback;
}

export function isSafeUrl(raw, { allowRelative = true, allowPortfolio = true, allowMailto = false } = {}) {
  if (typeof raw !== "string") return false;
  const trimmed = raw.trim();
  if (!trimmed) return false;
  // Block control chars & whitespace tricks
  // eslint-disable-next-line no-control-regex
  if (/[\u0000-\u001F\u007F]/.test(trimmed)) return false;

  if (allowRelative && trimmed.startsWith("/") && !trimmed.startsWith("//")) {
    return !trimmed.includes("..");
  }
  if (allowPortfolio && /^portfolio:\/\/[a-z0-9/_-]+$/i.test(trimmed)) {
    return true;
  }
  if (allowMailto && /^mailto:[^\s@]+@[^\s@]+\.[^\s@]+$/i.test(trimmed)) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export function sanitizeOptionalUrl(raw, options = {}) {
  if (raw === null || raw === undefined) return null;
  const trimmed = String(raw).trim();
  if (!trimmed) return null;
  if (!isSafeUrl(trimmed, options)) {
    throw new Error(`Invalid or unsafe URL: ${trimmed.slice(0, 80)}`);
  }
  return trimmed;
}

export function sanitizeMarkdownText(raw, maxLen = 200_000) {
  if (raw === null || raw === undefined) return "";
  // Preserve newlines & indentation; strip null bytes and dangerous inline script/event patterns
  // eslint-disable-next-line no-control-regex
  let text = String(raw).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "");
  text = text.replace(/<\s*script\b[^>]*>[\s\S]*?<\s*\/\s*script\s*>/gi, "");
  text = text.replace(/<\s*iframe\b[^>]*>[\s\S]*?<\s*\/\s*iframe\s*>/gi, "");
  text = text.replace(/javascript\s*:/gi, "blocked:");
  return text.slice(0, maxLen);
}

export function sanitizeSvgBuffer(buffer) {
  const raw = buffer.toString("utf8");
  if (/<script\b/i.test(raw) || /\son[a-z]+\s*=/i.test(raw) || /javascript\s*:/i.test(raw) || /<foreignObject\b/i.test(raw)) {
    throw new Error("SVG contains disallowed executable scripts or event handlers.");
  }
  return buffer;
}

export function resolveSafeStoragePath(baseDir, relPath) {
  const cleanRel = String(relPath || "").replace(/^[/\\]+/, "");
  if (!cleanRel || cleanRel.includes("\0")) {
    throw new Error("Invalid storage path.");
  }
  const absBase = path.resolve(baseDir);
  const absTarget = path.resolve(absBase, cleanRel);
  if (absTarget !== absBase && !absTarget.startsWith(absBase + path.sep)) {
    throw new Error("Path traversal blocked.");
  }
  return absTarget;
}

// ---------------------------------------------------------------------------
// Magic-Byte File Content Validation (Never Trust File Extension Alone)
// ---------------------------------------------------------------------------
export function detectBinaryFileType(buffer, extHint = "") {
  if (!Buffer.isBuffer(buffer) || buffer.length < 4) {
    return { valid: false, reason: "File is empty or unreadable." };
  }

  const ext = extHint.toLowerCase();

  // PDF: %PDF-
  if (ext === ".pdf") {
    const head = buffer.subarray(0, 1024).toString("latin1");
    if (!head.includes("%PDF-")) {
      return { valid: false, reason: "Invalid PDF signature: file is not a genuine PDF document." };
    }
    return { valid: true, mime: "application/pdf", kind: "pdf" };
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (buffer.length >= 8 && buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47) {
    return { valid: true, mime: "image/png", kind: "image" };
  }

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { valid: true, mime: "image/jpeg", kind: "image" };
  }

  // GIF: GIF87a / GIF89a
  if (buffer.length >= 6) {
    const gifHead = buffer.subarray(0, 6).toString("ascii");
    if (gifHead === "GIF87a" || gifHead === "GIF89a") {
      return { valid: true, mime: "image/gif", kind: "image" };
    }
  }

  // WEBP: RIFF....WEBP
  if (
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return { valid: true, mime: "image/webp", kind: "image" };
  }

  // WAV: RIFF....WAVE
  if (
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WAVE"
  ) {
    return { valid: true, mime: "audio/wav", kind: "audio" };
  }

  // ISO BMFF (ftyp): AVIF, HEIC, HEIF, MP4/MOV/M4A
  if (buffer.length >= 12 && buffer.subarray(4, 8).toString("ascii") === "ftyp") {
    const brand = buffer.subarray(8, 12).toString("ascii").toLowerCase();
    const fullBox = buffer.subarray(8, Math.min(buffer.length, 64)).toString("ascii").toLowerCase();
    if (brand === "avif" || brand === "avis") {
      return { valid: true, mime: "image/avif", kind: "image" };
    }
    if (
      ["heic", "heix", "hevc", "hevx", "mif1", "msf1"].includes(brand) ||
      fullBox.includes("heic") ||
      fullBox.includes("mif1")
    ) {
      return { valid: true, mime: "image/heic", kind: "heic" };
    }
    if (ext === ".mov" || brand === "qt  ") {
      return { valid: true, mime: "video/quicktime", kind: "video" };
    }
    if (ext === ".mp4" || ["mp41", "avc1", "m4v "].includes(brand)) {
      return { valid: true, mime: "video/mp4", kind: "video" };
    }
    if (["m4a ", "m4b ", "mp42", "isom"].includes(brand) || ext === ".m4a") {
      if (ext === ".mp4") {
        return { valid: true, mime: "video/mp4", kind: "video" };
      }
      return { valid: true, mime: "audio/mp4", kind: "audio" };
    }
  }

  // SVG (text XML check)
  if (ext === ".svg") {
    const head = buffer.subarray(0, 512).toString("utf8").trimStart();
    if (head.startsWith("<svg") || head.startsWith("<?xml")) {
      sanitizeSvgBuffer(buffer);
      return { valid: true, mime: "image/svg+xml", kind: "image" };
    }
    return { valid: false, reason: "Invalid SVG file content." };
  }

  // MP3: ID3 or MPEG frame sync (0xFF 0xE0 mask)
  if (
    buffer.subarray(0, 3).toString("ascii") === "ID3" ||
    (buffer[0] === 0xff && (buffer[1] & 0xe0) === 0xe0 && ext === ".mp3")
  ) {
    return { valid: true, mime: "audio/mpeg", kind: "audio" };
  }

  // AAC ADTS
  if (buffer[0] === 0xff && (buffer[1] & 0xf6) === 0xf0 && ext === ".aac") {
    return { valid: true, mime: "audio/aac", kind: "audio" };
  }

  // OGG: OggS
  if (buffer.subarray(0, 4).toString("ascii") === "OggS") {
    return { valid: true, mime: "audio/ogg", kind: "audio" };
  }

  // FLAC: fLaC
  if (buffer.subarray(0, 4).toString("ascii") === "fLaC") {
    return { valid: true, mime: "audio/flac", kind: "audio" };
  }

  // WebM audio or video: 1A 45 DF A3 (EBML)
  if (buffer[0] === 0x1a && buffer[1] === 0x45 && buffer[2] === 0xdf && buffer[3] === 0xa3 && ext === ".webm") {
    const headerSample = buffer.subarray(0, Math.min(buffer.length, 4096)).toString("latin1");
    if (/V_VP8|V_VP9|V_AV1|V_MPEG4/i.test(headerSample)) {
      return { valid: true, mime: "video/webm", kind: "video" };
    }
    return { valid: true, mime: "audio/webm", kind: "audio" };
  }

  return { valid: false, reason: `Unsupported or mismatched file signature for extension '${ext}'.` };
}

export function parseCookies(cookieHeader = "") {
  const out = {};
  if (!cookieHeader || typeof cookieHeader !== "string") return out;
  const pairs = cookieHeader.split(";");
  for (const pair of pairs) {
    const eq = pair.indexOf("=");
    if (eq === -1) continue;
    const k = pair.slice(0, eq).trim();
    const v = pair.slice(eq + 1).trim();
    if (k) {
      try {
        out[k] = decodeURIComponent(v);
      } catch {
        out[k] = v;
      }
    }
  }
  return out;
}
