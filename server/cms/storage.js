import { execFileSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { parseId3v2Tags } from "../../scripts/musicLibraryScanner.js";
import {
  SUPPORTED_AUDIO_MIME,
  SUPPORTED_DOC_MIME,
  SUPPORTED_IMAGE_MIME,
  SUPPORTED_VIDEO_MIME,
} from "./config.js";
import {
  detectBinaryFileType,
  resolveSafeStoragePath,
  sanitizeSlug,
  sha256Hex,
} from "./security.js";

// ---------------------------------------------------------------------------
// Request Body Readers (JSON & Multipart/Form-Data without external deps)
// ---------------------------------------------------------------------------
export async function readRequestBuffer(req, maxBytes = 25 * 1024 * 1024) {
  const chunks = [];
  let total = 0;
  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    total += buf.length;
    if (total > maxBytes) {
      const err = new Error(`Request payload exceeds maximum limit of ${Math.round(maxBytes / (1024 * 1024))} MB.`);
      err.statusCode = 413;
      throw err;
    }
    chunks.push(buf);
  }
  return Buffer.concat(chunks);
}

export async function readJsonBody(req, maxBytes = 2 * 1024 * 1024) {
  const buf = await readRequestBuffer(req, maxBytes);
  if (buf.length === 0) return {};
  try {
    const parsed = JSON.parse(buf.toString("utf8"));
    if (!parsed || typeof parsed !== "object") {
      throw new Error("Expected JSON object.");
    }
    return parsed;
  } catch {
    const err = new Error("Invalid JSON request body.");
    err.statusCode = 400;
    throw err;
  }
}

export async function readMultipartBody(req, maxBytes = 120 * 1024 * 1024) {
  const contentType = String(req.headers["content-type"] || "");
  const boundaryMatch = contentType.match(/boundary=(?:"([^"]+)"|([^;\s]+))/i);
  if (!boundaryMatch) {
    const err = new Error("Expected multipart/form-data with boundary.");
    err.statusCode = 400;
    throw err;
  }
  const boundary = boundaryMatch[1] || boundaryMatch[2];
  const raw = await readRequestBuffer(req, maxBytes);
  const boundaryBuf = Buffer.from(`--${boundary}`, "latin1");
  const headerSep = Buffer.from("\r\n\r\n", "latin1");

  const fields = {};
  const files = [];

  let start = raw.indexOf(boundaryBuf);
  while (start !== -1) {
    start += boundaryBuf.length;
    if (raw.subarray(start, start + 2).equals(Buffer.from("--", "latin1"))) {
      break;
    }
    if (raw.subarray(start, start + 2).equals(Buffer.from("\r\n", "latin1"))) {
      start += 2;
    }
    const nextBoundary = raw.indexOf(boundaryBuf, start);
    if (nextBoundary === -1) break;

    const part = raw.subarray(start, nextBoundary - 2); // strip trailing \r\n before boundary
    const sepIdx = part.indexOf(headerSep);
    if (sepIdx !== -1) {
      const headerStr = part.subarray(0, sepIdx).toString("utf8");
      const body = part.subarray(sepIdx + 4);
      const dispMatch = headerStr.match(/content-disposition:\s*form-data;([^\r\n]+)/i);
      if (dispMatch) {
        const nameMatch = dispMatch[1].match(/\bname="([^"]+)"/i);
        const fileMatch = dispMatch[1].match(/\bfilename="([^"]*)"/i);
        const ctMatch = headerStr.match(/content-type:\s*([^\r\n;]+)/i);
        const fieldName = nameMatch ? nameMatch[1] : "field";

        if (fileMatch) {
          files.push({
            fieldName,
            filename: path.basename(fileMatch[1] || "upload"),
            contentType: ctMatch ? ctMatch[1].trim().toLowerCase() : "application/octet-stream",
            buffer: body,
          });
        } else {
          fields[fieldName] = body.toString("utf8");
        }
      }
    }
    start = nextBoundary;
  }

  return { fields, files };
}

// ---------------------------------------------------------------------------
// Dimension & Media Metadata Helpers
// ---------------------------------------------------------------------------
export function probeMediaDimensions(filePath) {
  try {
    const out = execFileSync(
      "ffprobe",
      [
        "-v",
        "error",
        "-select_streams",
        "v:0",
        "-show_entries",
        "stream=width,height",
        "-of",
        "json",
        filePath,
      ],
      { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], timeout: 4000 }
    );
    const parsed = JSON.parse(out);
    const stream = parsed?.streams?.[0];
    if (stream && Number.isFinite(stream.width) && Number.isFinite(stream.height)) {
      return { width: stream.width, height: stream.height };
    }
  } catch {
    // Ignore if ffprobe unavailable for format
  }
  return { width: null, height: null };
}

export function probeAudioMetadata(filePath, ext) {
  const result = { title: null, artist: null, album: null, genre: null, year: null, duration: null };
  if (ext === ".mp3") {
    const { tags } = parseId3v2Tags(filePath);
    Object.assign(result, tags);
  }
  try {
    const out = execFileSync(
      "ffprobe",
      [
        "-v",
        "error",
        "-show_entries",
        "format=duration",
        "-of",
        "default=noprint_wrappers=1:nokey=1",
        filePath,
      ],
      { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], timeout: 4000 }
    );
    const sec = parseFloat(out.trim());
    if (Number.isFinite(sec) && sec > 0) {
      result.duration = Math.round(sec * 10) / 10;
    }
  } catch {
    // Ignore
  }
  return result;
}

// ---------------------------------------------------------------------------
// Managed File Storage Operations
// ---------------------------------------------------------------------------
function badUpload(message) {
  return Object.assign(new Error(message), { statusCode: 400 });
}

export function saveUploadedFile({
  uploadDir,
  category,
  originalFilename,
  buffer,
  allowedKind, // 'pdf' | 'image' | 'wallpaper' | 'audio' | 'video' | 'doc'
  maxBytes,
}) {
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
    throw badUpload("Uploaded file is empty.");
  }
  if (maxBytes && buffer.length > maxBytes) {
    throw badUpload(`File exceeds maximum allowed size (${Math.round(maxBytes / (1024 * 1024))} MB).`);
  }

  const cleanBase = path.basename(originalFilename || "file");
  const ext = path.extname(cleanBase).toLowerCase();

  if (allowedKind === "pdf") {
    if (ext !== ".pdf") throw badUpload("Only .pdf resume files are allowed.");
  } else if (allowedKind === "image") {
    if (!SUPPORTED_IMAGE_MIME.has(ext) || ext === ".heic" || ext === ".heif") {
      throw badUpload(`Unsupported image format '${ext}'. Allowed: jpg, png, webp, gif, avif, svg.`);
    }
  } else if (allowedKind === "wallpaper") {
    if (!SUPPORTED_IMAGE_MIME.has(ext)) {
      throw badUpload(`Unsupported wallpaper format '${ext}'. Allowed: jpg, png, webp, avif, heic, heif.`);
    }
  } else if (allowedKind === "audio") {
    if (!SUPPORTED_AUDIO_MIME.has(ext)) {
      throw badUpload(`Unsupported audio format '${ext}'. Allowed: mp3, m4a, aac, ogg, wav, flac, webm.`);
    }
  } else if (allowedKind === "video") {
    if (!SUPPORTED_VIDEO_MIME.has(ext)) {
      throw badUpload(`Unsupported video format '${ext}'. Allowed: mp4, webm, mov.`);
    }
  } else if (allowedKind === "doc") {
    if (!SUPPORTED_DOC_MIME.has(ext)) {
      throw badUpload(`Unsupported document format '${ext}'. Allowed: txt, md, pdf, json.`);
    }
  }

  // Text documents (.txt, .md, .json) don't have binary magic bytes; validate UTF-8 cleanly
  let detectedMime;
  if (allowedKind === "doc" && ext !== ".pdf") {
    const text = buffer.toString("utf8");
    if (text.includes("\0")) {
      throw badUpload("Binary content is not allowed in text/Markdown/JSON documents.");
    }
    if (ext === ".json") {
      try {
        JSON.parse(text);
      } catch {
        throw badUpload("Uploaded JSON document is not valid JSON.");
      }
    }
    detectedMime = SUPPORTED_DOC_MIME.get(ext);
  } else {
    const signature = detectBinaryFileType(buffer, ext);
    if (!signature.valid) {
      throw badUpload(signature.reason);
    }
    if (allowedKind === "pdf" && signature.kind !== "pdf") {
      throw badUpload("File is not a genuine PDF document.");
    }
    if (allowedKind === "image" && signature.kind !== "image") {
      throw badUpload("File is not a valid browser-compatible image.");
    }
    if (allowedKind === "wallpaper" && signature.kind !== "image" && signature.kind !== "heic") {
      throw badUpload("File is not a valid wallpaper image or HEIC archive.");
    }
    if (allowedKind === "audio" && signature.kind !== "audio") {
      throw badUpload("File is not a valid audio file.");
    }
    if (allowedKind === "video") {
      if (signature.kind === "video") {
        detectedMime = signature.mime;
      } else if (ext === ".webm" && signature.kind === "audio") {
        detectedMime = "video/webm";
      } else {
        throw badUpload("File is not a valid video file.");
      }
    } else {
      detectedMime = signature.mime;
    }
  }

  const safeCategory = sanitizeSlug(category, "general");
  const safeStem = sanitizeSlug(path.basename(cleanBase, ext), "asset");
  const uniqueId = crypto.randomUUID().slice(0, 12);
  const storedName = `${uniqueId}-${safeStem}${ext}`;
  const storageKey = `${safeCategory}/${storedName}`;
  const absPath = resolveSafeStoragePath(uploadDir, storageKey);

  fs.mkdirSync(path.dirname(absPath), { recursive: true });
  fs.writeFileSync(absPath, buffer);

  const hash = sha256Hex(buffer);
  const publicUrl = `/uploads/${storageKey}`;
  const dims =
    detectedMime.startsWith("image/") && detectedMime !== "image/svg+xml" && detectedMime !== "image/heic"
      ? probeMediaDimensions(absPath)
      : { width: null, height: null };

  return {
    id: `asset-${uniqueId}`,
    filename: cleanBase,
    displayLabel: cleanBase,
    mimeType: detectedMime,
    fileSize: buffer.length,
    width: dims.width,
    height: dims.height,
    storageKey,
    absPath,
    publicUrl,
    sha256: hash,
  };
}

export function extractHeicWallpaperAsset({
  projectRoot,
  uploadDir,
  heicAbsPath,
  slug,
  displayName,
}) {
  const extractor = path.join(projectRoot, "scripts", "extractHeicWallpaper.py");
  if (!fs.existsSync(extractor)) {
    throw new Error("HEIC extractor script not found.");
  }

  const outRelDir = `wallpapers/${sanitizeSlug(slug, "heic")}-${crypto.randomUUID().slice(0, 8)}`;
  const outAbsDir = resolveSafeStoragePath(uploadDir, outRelDir);
  fs.mkdirSync(outAbsDir, { recursive: true });

  execFileSync(
    "python3",
    [extractor, heicAbsPath, outAbsDir, "--id", slug, "--name", displayName],
    { stdio: ["ignore", "pipe", "pipe"], timeout: 120_000 }
  );

  const manifestPath = path.join(outAbsDir, "manifest.json");
  if (!fs.existsSync(manifestPath)) {
    throw new Error("HEIC extraction failed to generate scene manifest.");
  }

  const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
  const rawScenes = Array.isArray(manifest.scenes) ? manifest.scenes : [];
  if (rawScenes.length === 0) {
    throw new Error("HEIC file contained no extractable image frames.");
  }

  const scenes = rawScenes.map((sc, idx) => {
    const filename = path.basename(sc.filename || sc.src || `scene-${idx}.webp`);
    const publicUrl = `/uploads/${outRelDir}/${filename}`;
    return {
      sceneKey: sc.id || `scene-${idx + 1}`,
      label: sc.label || `Scene ${idx + 1}`,
      imageUrl: publicUrl,
      startHour: Number.isFinite(Number(sc.startHour)) ? Number(sc.startHour) : idx * (24 / rawScenes.length),
      endHour: Number.isFinite(Number(sc.endHour)) ? Number(sc.endHour) : (idx + 1) * (24 / rawScenes.length),
      appearance: sc.appearance === "light" ? "light" : "dark",
      luma: typeof sc.luma === "number" ? sc.luma : null,
      displayOrder: idx,
    };
  });

  return {
    outRelDir,
    resolution: manifest.resolution || null,
    metadataType: manifest.metadataType || null,
    scenes,
  };
}

export function streamFileResponse(req, res, absPath, mimeType, options = {}) {
  const stat = fs.statSync(absPath);
  if (!stat.isFile()) {
    res.statusCode = 404;
    res.end("Not found");
    return;
  }

  res.setHeader("Content-Type", mimeType || "application/octet-stream");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Accept-Ranges", "bytes");
  res.setHeader(
    "Cache-Control",
    options.cacheControl || "public, max-age=3600"
  );
  if (options.downloadFilename) {
    const safeName = path.basename(options.downloadFilename).replace(/["\r\n]/g, "");
    const disp = options.inline ? "inline" : "attachment";
    res.setHeader("Content-Disposition", `${disp}; filename="${safeName}"`);
  }

  const range = req.headers.range;
  if (range) {
    const match = range.match(/bytes=(\d*)-(\d*)/);
    if (match) {
      const start = match[1] ? parseInt(match[1], 10) : 0;
      const end = match[2] ? Math.min(stat.size - 1, parseInt(match[2], 10)) : stat.size - 1;
      if (start <= end && start < stat.size) {
        res.statusCode = 206;
        res.setHeader("Content-Range", `bytes ${start}-${end}/${stat.size}`);
        res.setHeader("Content-Length", String(end - start + 1));
        if (req.method === "HEAD") {
          res.end();
        } else {
          fs.createReadStream(absPath, { start, end }).pipe(res);
        }
        return;
      }
    }
  }

  res.statusCode = 200;
  res.setHeader("Content-Length", String(stat.size));
  if (req.method === "HEAD") {
    res.end();
  } else {
    fs.createReadStream(absPath).pipe(res);
  }
}

export function deleteStoredFileIfExists(uploadDir, storageKey) {
  if (!storageKey) return;
  try {
    const absPath = resolveSafeStoragePath(uploadDir, storageKey);
    if (fs.existsSync(absPath) && fs.statSync(absPath).isFile()) {
      fs.unlinkSync(absPath);
    }
  } catch {
    // Ignore missing files
  }
}

export function storedAssetExists(config, storageKeyOrUrl) {
  if (!storageKeyOrUrl) return false;
  if (storageKeyOrUrl.startsWith("/uploads/")) {
    const rel = storageKeyOrUrl.slice("/uploads/".length);
    try {
      const abs = resolveSafeStoragePath(config.uploadDir, rel);
      return fs.existsSync(abs);
    } catch {
      return false;
    }
  }
  if (storageKeyOrUrl.startsWith("/")) {
    const rel = storageKeyOrUrl.replace(/^\/+/, "");
    try {
      const abs = resolveSafeStoragePath(path.join(config.projectRoot, "public"), rel);
      return fs.existsSync(abs);
    } catch {
      return false;
    }
  }
  try {
    const abs = resolveSafeStoragePath(config.uploadDir, storageKeyOrUrl);
    return fs.existsSync(abs);
  } catch {
    return false;
  }
}
