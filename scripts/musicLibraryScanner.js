import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

const SUPPORTED_AUDIO_EXTS = new Set([".mp3", ".wav", ".m4a", ".aac", ".ogg", ".flac", ".webm"]);
const IMAGE_EXTS = [".jpg", ".jpeg", ".png", ".webp", ".avif", ".svg"];

export function slugify(str) {
  return String(str || "")
    .toLowerCase()
    .replace(/\.[^/.]+$/, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function titleFromFilename(filename) {
  const base = path.basename(filename, path.extname(filename));
  return base
    .replace(/[-_]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function decodeId3Text(buffer) {
  if (!buffer || buffer.length === 0) return "";
  const encoding = buffer[0];
  const payload = buffer.subarray(1);
  if (encoding === 0) {
    return payload.toString("latin1").replace(/\0/g, "").trim();
  }
  if (encoding === 1) {
    // UTF-16 with BOM
    if (payload.length >= 2 && payload[0] === 0xff && payload[1] === 0xfe) {
      return payload.subarray(2).toString("utf16le").replace(/\0/g, "").trim();
    }
    if (payload.length >= 2 && payload[0] === 0xfe && payload[1] === 0xff) {
      const swapped = Buffer.alloc(payload.length - 2);
      for (let i = 2; i + 1 < payload.length; i += 2) {
        swapped[i - 2] = payload[i + 1];
        swapped[i - 1] = payload[i];
      }
      return swapped.toString("utf16le").replace(/\0/g, "").trim();
    }
    return payload.toString("utf16le").replace(/\0/g, "").trim();
  }
  if (encoding === 2) {
    const swapped = Buffer.alloc(payload.length);
    for (let i = 0; i + 1 < payload.length; i += 2) {
      swapped[i] = payload[i + 1];
      swapped[i + 1] = payload[i];
    }
    return swapped.toString("utf16le").replace(/\0/g, "").trim();
  }
  return payload.toString("utf8").replace(/\0/g, "").trim();
}

function syncSafeInt(b0, b1, b2, b3) {
  return ((b0 & 0x7f) << 21) | ((b1 & 0x7f) << 14) | ((b2 & 0x7f) << 7) | (b3 & 0x7f);
}

/**
 * Pure-JS ID3v2 tag reader for MP3 files (no external npm deps required).
 */
export function parseId3v2Tags(filePath) {
  const tags = {};
  try {
    const fd = fs.openSync(filePath, "r");
    try {
      const header = Buffer.alloc(10);
      const readBytes = fs.readSync(fd, header, 0, 10, 0);
      if (readBytes < 10 || header.toString("ascii", 0, 3) !== "ID3") {
        return { tags, tagSize: 0 };
      }
      const majorVersion = header[3];
      const tagSize = syncSafeInt(header[6], header[7], header[8], header[9]);
      const maxRead = Math.min(tagSize, 512 * 1024);
      const body = Buffer.alloc(maxRead);
      fs.readSync(fd, body, 0, maxRead, 10);

      let offset = 0;
      while (offset + 10 <= body.length) {
        const frameId = body.toString("ascii", offset, offset + 4);
        if (!/^[A-Z0-9]{4}$/.test(frameId)) break;
        const frameSize =
          majorVersion >= 4
            ? syncSafeInt(body[offset + 4], body[offset + 5], body[offset + 6], body[offset + 7])
            : body.readUInt32BE(offset + 4);
        if (frameSize <= 0 || offset + 10 + frameSize > body.length) break;

        const frameData = body.subarray(offset + 10, offset + 10 + frameSize);
        if (frameId === "TIT2") tags.title = decodeId3Text(frameData);
        else if (frameId === "TPE1") tags.artist = decodeId3Text(frameData);
        else if (frameId === "TALB") tags.album = decodeId3Text(frameData);
        else if (frameId === "TCON") tags.genre = decodeId3Text(frameData).replace(/^\(\d+\)/, "").trim();
        else if (frameId === "TYER" || frameId === "TDRC") {
          const yr = parseInt(decodeId3Text(frameData).slice(0, 4), 10);
          if (Number.isFinite(yr) && yr > 1900 && yr < 2100) tags.year = yr;
        }
        offset += 10 + frameSize;
      }
      return { tags, tagSize: tagSize + 10 };
    } finally {
      fs.closeSync(fd);
    }
  } catch {
    return { tags, tagSize: 0 };
  }
}

function parseWavDuration(filePath) {
  try {
    const buf = Buffer.alloc(64);
    const fd = fs.openSync(filePath, "r");
    try {
      fs.readSync(fd, buf, 0, 64, 0);
    } finally {
      fs.closeSync(fd);
    }
    if (buf.toString("ascii", 0, 4) !== "RIFF" || buf.toString("ascii", 8, 12) !== "WAVE") {
      return null;
    }
    const byteRate = buf.readUInt32LE(28);
    if (!byteRate) return null;
    const stats = fs.statSync(filePath);
    const dataBytes = Math.max(0, stats.size - 44);
    return Math.round((dataBytes / byteRate) * 10) / 10;
  } catch {
    return null;
  }
}

function probeDurationWithFfprobe(filePath) {
  try {
    const out = execFileSync(
      "ffprobe",
      ["-v", "error", "-show_entries", "format=duration", "-of", "default=noprint_wrappers=1:nokey=1", filePath],
      { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], timeout: 3000 }
    );
    const sec = parseFloat(out.trim());
    return Number.isFinite(sec) && sec > 0 ? Math.round(sec * 10) / 10 : null;
  } catch {
    return null;
  }
}

function extractAudioMetadata(filePath, ext) {
  const result = {
    title: null,
    artist: null,
    album: null,
    genre: null,
    year: null,
    duration: null,
  };

  if (ext === ".mp3") {
    const { tags } = parseId3v2Tags(filePath);
    Object.assign(result, tags);
  } else if (ext === ".wav") {
    result.duration = parseWavDuration(filePath);
  }

  if (result.duration === null) {
    result.duration = probeDurationWithFfprobe(filePath);
  }

  return result;
}

function findMatchingAsset(dirPath, urlPrefix, candidates) {
  if (!fs.existsSync(dirPath)) return null;
  const files = fs.readdirSync(dirPath);
  const byStem = new Map();
  for (const file of files) {
    const ext = path.extname(file).toLowerCase();
    const stem = slugify(file);
    if (!byStem.has(stem)) {
      byStem.set(stem, { file, ext });
    }
  }
  for (const candidate of candidates) {
    if (!candidate) continue;
    const stem = slugify(candidate);
    const match = byStem.get(stem);
    if (match && IMAGE_EXTS.includes(match.ext)) {
      return `${urlPrefix}/${match.file}`;
    }
  }
  return null;
}

function findMatchingLyrics(dirPath, candidates) {
  if (!fs.existsSync(dirPath)) return null;
  const files = fs.readdirSync(dirPath);
  const byStem = new Map();
  for (const file of files) {
    if (path.extname(file).toLowerCase() === ".lrc") {
      byStem.set(slugify(file), file);
    }
  }
  for (const candidate of candidates) {
    if (!candidate) continue;
    const hit = byStem.get(slugify(candidate));
    if (hit) return `/music/lyrics/${hit}`;
  }
  return null;
}

/**
 * Scans `public/music/songs/` and merges discovered tracks with manual overrides
 * from `public/music/music-library.json`.
 */
export function scanAndBuildMusicLibrary(projectRoot = process.cwd(), options = {}) {
  const { write = false } = options;
  const musicDir = path.join(projectRoot, "public", "music");
  const songsDir = path.join(musicDir, "songs");
  const coversDir = path.join(musicDir, "covers");
  const artistsDir = path.join(musicDir, "artists");
  const lyricsDir = path.join(musicDir, "lyrics");
  const manifestPath = path.join(musicDir, "music-library.json");

  let existingManifest = { songs: [] };
  if (fs.existsSync(manifestPath)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
      if (parsed && Array.isArray(parsed.songs)) {
        existingManifest = parsed;
      }
    } catch {
      // Preserve resilience if manifest is momentarily malformed
    }
  }

  const existingBySrc = new Map();
  const manualOnlyEntries = [];

  for (const entry of existingManifest.songs) {
    if (!entry || typeof entry !== "object") continue;
    if (entry.src) {
      existingBySrc.set(entry.src, entry);
    } else {
      manualOnlyEntries.push(entry);
    }
  }

  const discoveredSrcs = new Set();
  const mergedSongs = [];

  if (fs.existsSync(songsDir)) {
    const songFiles = fs
      .readdirSync(songsDir)
      .filter((f) => !f.startsWith(".") && SUPPORTED_AUDIO_EXTS.has(path.extname(f).toLowerCase()))
      .sort((a, b) => a.localeCompare(b));

    songFiles.forEach((file, idx) => {
      const fullPath = path.join(songsDir, file);
      const stat = fs.statSync(fullPath);
      if (!stat.isFile()) return;

      const ext = path.extname(file).toLowerCase();
      const stem = path.basename(file, ext);
      const src = `/music/songs/${file}`;
      discoveredSrcs.add(src);

      const extracted = extractAudioMetadata(fullPath, ext);
      const existing = existingBySrc.get(src) || {};

      const title = existing.title || extracted.title || titleFromFilename(file);
      const artist = existing.artist || extracted.artist || "Unknown Artist";
      const album = existing.album || extracted.album || "Singles";
      const genre = existing.genre || extracted.genre || "Music";
      const year = existing.year ?? extracted.year ?? null;
      const duration =
        typeof existing.duration === "number" && existing.duration > 0
          ? existing.duration
          : extracted.duration;

      const cover =
        existing.cover !== undefined
          ? existing.cover
          : findMatchingAsset(coversDir, "/music/covers", [stem, title, album]);

      const artistImage =
        existing.artistImage !== undefined
          ? existing.artistImage
          : findMatchingAsset(artistsDir, "/music/artists", [artist]);

      const lyrics =
        existing.lyrics !== undefined
          ? existing.lyrics
          : findMatchingLyrics(lyricsDir, [stem, title]);

      mergedSongs.push({
        id: existing.id || `song-${slugify(stem) || idx + 1}`,
        title,
        artist,
        album,
        genre,
        year,
        duration,
        src,
        cover: cover || null,
        artistImage: artistImage || null,
        lyrics: lyrics || null,
        favorite: Boolean(existing.favorite),
        addedAt: existing.addedAt || stat.mtime.toISOString(),
      });
    });
  }

  // Keep any manual entries in music-library.json that point to custom/external/missing files
  for (const entry of existingManifest.songs) {
    if (!entry || typeof entry !== "object") continue;
    if (entry.src && !discoveredSrcs.has(entry.src)) {
      mergedSongs.push(entry);
    }
  }
  for (const entry of manualOnlyEntries) {
    mergedSongs.push(entry);
  }

  const nextManifest = {
    version: 1,
    generatedAt: new Date().toISOString(),
    songs: mergedSongs,
  };

  if (write) {
    fs.mkdirSync(musicDir, { recursive: true });
    const prevSongsStr = JSON.stringify(existingManifest.songs || []);
    const nextSongsStr = JSON.stringify(nextManifest.songs);
    if (prevSongsStr !== nextSongsStr || !fs.existsSync(manifestPath)) {
      fs.writeFileSync(manifestPath, JSON.stringify(nextManifest, null, 2) + "\n", "utf8");
    }
  }

  return nextManifest;
}
