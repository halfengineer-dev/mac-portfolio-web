const FALLBACK_PALETTES = [
  ["#fa243c", "#9b1d64", "#1b162e"],
  ["#0a84ff", "#5e5ce6", "#0f172a"],
  ["#ff9f0a", "#ff375f", "#27141f"],
  ["#30d158", "#0a84ff", "#0e2220"],
  ["#bf5af2", "#ff375f", "#1e122d"],
  ["#64d2ff", "#5e5ce6", "#101b33"],
  ["#ff6961", "#ff9f0a", "#2b1615"],
  ["#32ade6", "#30d158", "#0f2027"],
];

function hashString(str) {
  let h = 2166136261;
  const s = String(str || "music");
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function getFallbackCoverPalette(seed) {
  const idx = hashString(seed) % FALLBACK_PALETTES.length;
  const [from, to, base] = FALLBACK_PALETTES[idx];
  return {
    from,
    to,
    base,
    gradient: `linear-gradient(145deg, ${from} 0%, ${to} 62%, ${base} 100%)`,
  };
}

function titleFromSrc(src) {
  if (!src || typeof src !== "string") return "Untitled Track";
  const clean = src.split("?")[0].split("#")[0];
  const file = clean.split("/").pop() || "";
  const stem = file.replace(/\.[^/.]+$/, "");
  if (!stem) return "Untitled Track";
  return stem
    .replace(/[-_]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

/**
 * Safely normalizes any manifest song entry, guaranteeing defaults and never throwing.
 */
export function normalizeSongEntry(raw, index = 0) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return null;
  }

  const rawSrc = typeof raw.src === "string" ? raw.src.trim() : "";
  const hasValidSrc = rawSrc.length > 0;
  const title =
    typeof raw.title === "string" && raw.title.trim()
      ? raw.title.trim()
      : titleFromSrc(rawSrc);

  const artist =
    typeof raw.artist === "string" && raw.artist.trim()
      ? raw.artist.trim()
      : "Unknown Artist";

  const album =
    typeof raw.album === "string" && raw.album.trim()
      ? raw.album.trim()
      : "Unknown Album";

  const genre =
    typeof raw.genre === "string" && raw.genre.trim()
      ? raw.genre.trim()
      : "Music";

  const parsedYear = Number(raw.year);
  const year =
    Number.isInteger(parsedYear) && parsedYear >= 1900 && parsedYear <= 2100
      ? parsedYear
      : null;

  const parsedDuration = Number(raw.duration);
  const duration =
    Number.isFinite(parsedDuration) && parsedDuration > 0 ? parsedDuration : null;

  const cover =
    typeof raw.cover === "string" && raw.cover.trim() ? raw.cover.trim() : null;

  const artistImage =
    typeof raw.artistImage === "string" && raw.artistImage.trim()
      ? raw.artistImage.trim()
      : null;

  const lyrics =
    typeof raw.lyrics === "string" && raw.lyrics.trim() ? raw.lyrics.trim() : null;

  const id =
    typeof raw.id === "string" && raw.id.trim()
      ? raw.id.trim()
      : `song-${index + 1}-${hashString(rawSrc || title).toString(36)}`;

  const addedAt =
    typeof raw.addedAt === "string" && !Number.isNaN(Date.parse(raw.addedAt))
      ? raw.addedAt
      : null;

  return {
    id,
    title,
    artist,
    album,
    genre,
    year,
    duration,
    src: rawSrc,
    hasValidSrc,
    cover,
    artistImage,
    lyrics,
    defaultFavorite: Boolean(raw.favorite),
    addedAt,
    orderIndex: index,
    palette: getFallbackCoverPalette(`${id}:${album}:${artist}`),
  };
}

/**
 * Parses synchronized .lrc lyric files into sorted `{ time, text }` entries.
 * Supports `[mm:ss.xx]`, `[mm:ss.xxx]`, `[mm:ss]`, multi-timestamps, and `[offset:ms]`.
 */
export function parseLrc(lrcContent) {
  if (!lrcContent || typeof lrcContent !== "string") {
    return { metadata: {}, lines: [] };
  }

  const metadata = {};
  let offsetMs = 0;
  const rawLines = lrcContent.split(/\r?\n/);
  const entries = [];

  for (const rawLine of rawLines) {
    const line = rawLine.trim();
    if (!line) continue;

    // Metadata tags like [ar:Artist], [ti:Title], [al:Album], [offset:500]
    const metaMatch = line.match(/^\[([a-zA-Z]+):([^\]]*)\]$/);
    if (metaMatch) {
      const key = metaMatch[1].toLowerCase();
      const val = metaMatch[2].trim();
      if (key === "offset") {
        const parsed = parseInt(val, 10);
        if (Number.isFinite(parsed)) offsetMs = parsed;
      } else {
        metadata[key] = val;
      }
      continue;
    }

    const timeTagRegex = /\[(\d{1,3}):(\d{2})(?:[.:](\d{1,3}))?\]/g;
    const timestamps = [];
    let match;
    while ((match = timeTagRegex.exec(line)) !== null) {
      const mins = parseInt(match[1], 10);
      const secs = parseInt(match[2], 10);
      const fracRaw = match[3] || "0";
      const fracMs =
        fracRaw.length === 1
          ? parseInt(fracRaw, 10) * 100
          : fracRaw.length === 2
          ? parseInt(fracRaw, 10) * 10
          : parseInt(fracRaw.slice(0, 3), 10);
      const totalSeconds = Math.max(0, mins * 60 + secs + fracMs / 1000 + offsetMs / 1000);
      timestamps.push(totalSeconds);
    }

    if (timestamps.length === 0) continue;
    const text = line.replace(timeTagRegex, "").trim();

    for (const time of timestamps) {
      entries.push({ time, text });
    }
  }

  entries.sort((a, b) => a.time - b.time);
  return { metadata, lines: entries };
}

/**
 * Returns the active lyric index for `currentTime`, or -1 before the first timestamp.
 */
export function findActiveLyricIndex(lines, currentTime) {
  if (!Array.isArray(lines) || lines.length === 0) return -1;
  const t = Number(currentTime);
  if (!Number.isFinite(t) || t < 0) return -1;

  let lo = 0;
  let hi = lines.length - 1;
  let result = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (lines[mid].time <= t + 0.08) {
      result = mid;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  return result;
}
