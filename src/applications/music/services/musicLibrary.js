import { normalizeSongEntry } from "./metadataService.js";
import { slugify } from "../types/music.types.js";

const MIME_BY_EXT = {
  mp3: "audio/mpeg",
  wav: "audio/wav",
  m4a: 'audio/mp4; codecs="mp4a.40.2"',
  aac: "audio/aac",
  ogg: "audio/ogg",
  flac: "audio/flac",
  webm: "audio/webm",
};

/**
 * Checks whether the current browser audio element reports support for a track's extension.
 */
export function checkAudioFormatSupport(src) {
  if (!src || typeof src !== "string") {
    return { supported: false, reason: "Missing audio file path." };
  }
  if (typeof Audio === "undefined") {
    return { supported: true, reason: null };
  }
  const clean = src.split("?")[0].split("#")[0];
  const ext = (clean.split(".").pop() || "").toLowerCase();
  const mime = MIME_BY_EXT[ext];
  if (!mime) {
    return { supported: true, reason: null };
  }
  try {
    const audio = new Audio();
    const res = audio.canPlayType(mime);
    if (res === "") {
      return {
        supported: false,
        reason: `Audio format (.${ext}) is not supported by this browser.`,
      };
    }
    return { supported: true, reason: null };
  } catch {
    return { supported: true, reason: null };
  }
}

/**
 * Parses and validates a raw manifest payload into clean normalized songs.
 */
export function parseMusicLibraryManifest(payload) {
  if (!payload || typeof payload !== "object") {
    return { songs: [], warnings: ["Invalid music library manifest format."] };
  }

  const rawSongs = Array.isArray(payload.songs) ? payload.songs : [];
  const songs = [];
  const seenIds = new Set();
  const warnings = [];

  rawSongs.forEach((entry, idx) => {
    const normalized = normalizeSongEntry(entry, idx);
    if (!normalized) {
      warnings.push(`Skipped invalid song entry at index ${idx}.`);
      return;
    }
    let uniqueId = normalized.id;
    let suffix = 2;
    while (seenIds.has(uniqueId)) {
      uniqueId = `${normalized.id}-${suffix}`;
      suffix += 1;
    }
    seenIds.add(uniqueId);
    songs.push({ ...normalized, id: uniqueId });
  });

  return { songs, warnings };
}

/**
 * Fetches `/music/music-library.json` safely without crashing on missing or partial entries.
 */
export async function fetchMusicLibrary(manifestUrl = "/music/music-library.json") {
  const response = await fetch(manifestUrl, {
    cache: "no-store",
    headers: { Accept: "application/json" },
  });
  if (!response.ok) {
    throw new Error(`Unable to load music library (HTTP ${response.status}).`);
  }
  const contentType = (response.headers.get("content-type") || "").toLowerCase();
  if (contentType.includes("text/html")) {
    throw new Error("Music library manifest not found (received HTML instead of JSON).");
  }
  const data = await response.json();
  return parseMusicLibraryManifest(data);
}

/**
 * Groups songs into album objects using real library metadata only.
 */
export function groupAlbums(songs) {
  const albumMap = new Map();

  for (const song of songs) {
    const albumTitle = song.album || "Unknown Album";
    const key = `${slugify(albumTitle)}::${slugify(song.artist)}`;
    if (!albumMap.has(key)) {
      albumMap.set(key, {
        key,
        title: albumTitle,
        artist: song.artist,
        year: song.year,
        genre: song.genre,
        cover: song.cover || null,
        palette: song.palette,
        tracks: [],
        totalDuration: 0,
      });
    }
    const album = albumMap.get(key);
    album.tracks.push(song);
    if (!album.cover && song.cover) album.cover = song.cover;
    if (!album.year && song.year) album.year = song.year;
    if (typeof song.duration === "number" && song.duration > 0) {
      album.totalDuration += song.duration;
    }
  }

  return Array.from(albumMap.values()).sort((a, b) => a.title.localeCompare(b.title));
}

/**
 * Groups songs into artist profiles using real library metadata only.
 */
export function groupArtists(songs) {
  const artistMap = new Map();

  for (const song of songs) {
    const name = song.artist || "Unknown Artist";
    const key = slugify(name) || "unknown-artist";
    if (!artistMap.has(key)) {
      artistMap.set(key, {
        key,
        name,
        image: song.artistImage || null,
        fallbackCover: song.cover || null,
        palette: song.palette,
        songs: [],
        albumKeys: new Set(),
        genres: new Set(),
        totalDuration: 0,
      });
    }
    const artist = artistMap.get(key);
    artist.songs.push(song);
    if (!artist.image && song.artistImage) artist.image = song.artistImage;
    if (!artist.fallbackCover && song.cover) artist.fallbackCover = song.cover;
    artist.albumKeys.add(`${slugify(song.album)}::${slugify(name)}`);
    if (song.genre) artist.genres.add(song.genre);
    if (typeof song.duration === "number" && song.duration > 0) {
      artist.totalDuration += song.duration;
    }
  }

  return Array.from(artistMap.values())
    .map((a) => ({
      ...a,
      albumCount: a.albumKeys.size,
      genres: Array.from(a.genres),
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

/**
 * Groups songs by genre.
 */
export function groupGenres(songs) {
  const genreMap = new Map();
  for (const song of songs) {
    const name = song.genre || "Music";
    const key = slugify(name) || "music";
    if (!genreMap.has(key)) {
      genreMap.set(key, {
        key,
        name,
        songs: [],
        covers: [],
        palette: song.palette,
      });
    }
    const g = genreMap.get(key);
    g.songs.push(song);
    if (song.cover && g.covers.length < 4 && !g.covers.includes(song.cover)) {
      g.covers.push(song.cover);
    }
  }
  return Array.from(genreMap.values()).sort((a, b) => a.name.localeCompare(b.name));
}

/**
 * Filters and sorts songs efficiently for SongsView and Search.
 */
export function filterAndSortSongs(songs, { query = "", sortBy = "recent", sortDir = "desc" } = {}) {
  const q = String(query || "").trim().toLowerCase();
  const filtered = q
    ? songs.filter(
        (s) =>
          s.title.toLowerCase().includes(q) ||
          s.artist.toLowerCase().includes(q) ||
          s.album.toLowerCase().includes(q) ||
          s.genre.toLowerCase().includes(q)
      )
    : [...songs];

  const dir = sortDir === "asc" ? 1 : -1;

  filtered.sort((a, b) => {
    switch (sortBy) {
      case "title":
        return a.title.localeCompare(b.title) * dir;
      case "artist":
        return a.artist.localeCompare(b.artist) * dir || a.title.localeCompare(b.title);
      case "album":
        return a.album.localeCompare(b.album) * dir || a.title.localeCompare(b.title);
      case "genre":
        return a.genre.localeCompare(b.genre) * dir || a.title.localeCompare(b.title);
      case "duration":
        return ((a.duration || 0) - (b.duration || 0)) * dir;
      case "recent":
      default: {
        const ta = a.addedAt ? Date.parse(a.addedAt) : a.orderIndex;
        const tb = b.addedAt ? Date.parse(b.addedAt) : b.orderIndex;
        return (ta - tb) * dir;
      }
    }
  });

  return filtered;
}
