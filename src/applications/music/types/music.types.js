export const REPEAT_MODES = ["off", "all", "one"];

export const SORT_OPTIONS = [
  { id: "recent", label: "Recently Added" },
  { id: "title", label: "Title" },
  { id: "artist", label: "Artist" },
  { id: "album", label: "Album" },
  { id: "genre", label: "Genre" },
  { id: "duration", label: "Duration" },
];

export const MUSIC_VIEWS = {
  HOME: "home",
  RECENTLY_ADDED: "recently-added",
  SONGS: "songs",
  ALBUMS: "albums",
  ARTISTS: "artists",
  GENRES: "genres",
  FAVORITES: "favorites",
  PLAYLISTS: "playlists",
  PLAYLIST_DETAIL: "playlist-detail",
  ALBUM_DETAIL: "album-detail",
  ARTIST_DETAIL: "artist-detail",
  GENRE_DETAIL: "genre-detail",
  SEARCH: "search",
};

export function formatDuration(seconds) {
  if (typeof seconds !== "number" || !Number.isFinite(seconds) || seconds < 0) {
    return "--:--";
  }
  const total = Math.floor(seconds);
  const hrs = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

export function formatTotalDuration(seconds) {
  if (typeof seconds !== "number" || !Number.isFinite(seconds) || seconds <= 0) {
    return "0 min";
  }
  const totalMins = Math.round(seconds / 60);
  if (totalMins < 1) {
    return `${Math.round(seconds)} sec`;
  }
  const hrs = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  if (hrs > 0) {
    return mins > 0 ? `${hrs} hr ${mins} min` : `${hrs} hr`;
  }
  return `${mins} min`;
}

export function slugify(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
