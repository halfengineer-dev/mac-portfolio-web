import { useMemo, useState } from "react";
import {
  ArrowDownUp,
  Heart,
  MoreHorizontal,
  Music,
  Pause,
  Play,
  Shuffle,
} from "lucide-react";
import { useAudioPlayback } from "../hooks/useAudioPlayback.js";
import { filterAndSortSongs } from "../services/musicLibrary.js";
import { useMusicStore } from "../store/musicStore.js";
import {
  SORT_OPTIONS,
  formatDuration,
  formatTotalDuration,
  slugify,
} from "../types/music.types.js";
import { ArtworkCover } from "./ArtworkCover.jsx";
import SongActionMenu from "./SongActionMenu.jsx";

export default function SongsView({
  title = "Songs",
  subtitle = null,
  songs = [],
  playlistId = null,
  emptyTitle = "No Songs Found",
  emptyDescription = "Add audio files to public/music/songs/ or adjust your filter.",
  onCreatePlaylistWithSong,
}) {
  const { currentTrack, isPlaying, playTrack, togglePlayPause } = useAudioPlayback();
  const favorites = useMusicStore((s) => s.favorites);
  const toggleFavorite = useMusicStore((s) => s.toggleFavorite);
  const playCollection = useMusicStore((s) => s.playCollection);
  const openAlbum = useMusicStore((s) => s.openAlbum);
  const openArtist = useMusicStore((s) => s.openArtist);
  const sortBy = useMusicStore((s) => s.sortBy);
  const sortDir = useMusicStore((s) => s.sortDir);
  const setSort = useMusicStore((s) => s.setSort);

  const [localFilter, setLocalFilter] = useState("");
  const [menuState, setMenuState] = useState(null); // { song, rect }

  const displayedSongs = useMemo(() => {
    if (playlistId && !localFilter.trim() && sortBy === "recent") {
      return songs;
    }
    return filterAndSortSongs(songs, {
      query: localFilter,
      sortBy,
      sortDir,
    });
  }, [songs, localFilter, sortBy, sortDir, playlistId]);

  const totalDuration = useMemo(
    () => displayedSongs.reduce((sum, s) => sum + (s.duration || 0), 0),
    [displayedSongs]
  );

  const handleRowClick = (song) => {
    if (currentTrack?.id === song.id) {
      togglePlayPause();
    } else {
      playTrack(song.id, displayedSongs, { type: "list", label: title });
    }
  };

  const handleRowDoubleClick = (song) => {
    playTrack(song.id, displayedSongs, { type: "list", label: title });
  };

  return (
    <div className="p-4 sm:p-6 space-y-4 pb-10">
      {/* Header & Action Controls */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-[24px] sm:text-[26px] font-bold tracking-tight leading-tight">
            {title}
          </h1>
          <p className="text-[12px] opacity-60 mt-0.5">
            {subtitle ||
              `${displayedSongs.length} ${displayedSongs.length === 1 ? "song" : "songs"} · ${formatTotalDuration(totalDuration)}`}
          </p>
        </div>

        {songs.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() =>
                playCollection(displayedSongs, {
                  shuffle: false,
                  contextMeta: { type: "list", label: title },
                })
              }
              disabled={displayedSongs.length === 0}
              className="px-3.5 py-1.5 rounded-full bg-[#fa243c] hover:bg-[#ff364d] text-white text-[12px] font-semibold inline-flex items-center gap-1.5 disabled:opacity-45"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Play</span>
            </button>
            <button
              type="button"
              onClick={() =>
                playCollection(displayedSongs, {
                  shuffle: true,
                  contextMeta: { type: "list", label: title },
                })
              }
              disabled={displayedSongs.length === 0}
              className="px-3.5 py-1.5 rounded-full bg-black/[0.06] dark:bg-white/[0.1] hover:bg-black/[0.12] dark:hover:bg-white/[0.16] text-[12px] font-semibold inline-flex items-center gap-1.5 disabled:opacity-45"
            >
              <Shuffle className="w-3.5 h-3.5" />
              <span>Shuffle</span>
            </button>
          </div>
        )}
      </div>

      {/* Filter & Sort Toolbar */}
      {songs.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[var(--os-separator)]">
          <input
            type="search"
            value={localFilter}
            onChange={(e) => setLocalFilter(e.target.value)}
            placeholder={`Filter ${title.toLowerCase()}...`}
            aria-label={`Filter ${title}`}
            className="h-8 px-3 rounded-[9px] bg-black/[0.05] dark:bg-white/[0.08] border border-[var(--os-separator)] text-[12.5px] w-full sm:w-60 outline-none focus:ring-2 focus:ring-[#fa243c]/50"
          />

          <div className="flex items-center gap-1.5 text-[12px]">
            <ArrowDownUp className="w-3.5 h-3.5 opacity-55" />
            <label htmlFor="music-sort-select" className="opacity-60">
              Sort:
            </label>
            <select
              id="music-sort-select"
              value={sortBy}
              onChange={(e) => setSort(e.target.value)}
              className="h-8 px-2 rounded-[8px] bg-black/[0.05] dark:bg-white/[0.08] border border-[var(--os-separator)] text-[12px] outline-none cursor-pointer"
            >
              {SORT_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => setSort(sortBy, sortDir === "asc" ? "desc" : "asc")}
              aria-label="Toggle sort direction"
              className="h-8 px-2.5 rounded-[8px] bg-black/[0.05] dark:bg-white/[0.08] border border-[var(--os-separator)] text-[11.5px] font-medium hover:bg-black/10 dark:hover:bg-white/14"
            >
              {sortDir === "asc" ? "A → Z" : "Z → A"}
            </button>
          </div>
        </div>
      )}

      {/* Empty State */}
      {displayedSongs.length === 0 ? (
        <div className="py-14 flex flex-col items-center justify-center text-center">
          <Music className="w-10 h-10 opacity-30 mb-3" />
          <div className="text-[15px] font-semibold">{emptyTitle}</div>
          <p className="text-[12.5px] opacity-60 mt-1 max-w-sm">{emptyDescription}</p>
        </div>
      ) : (
        <div className="w-full overflow-x-auto">
          {/* Table Header (Desktop/Tablet) */}
          <div className="hidden md:grid grid-cols-[minmax(200px,2fr)_minmax(120px,1.1fr)_minmax(120px,1.1fr)_100px_44px_60px_36px] gap-3 px-3 py-2 text-[11px] font-semibold uppercase tracking-wider opacity-50 border-b border-[var(--os-separator)]">
            <button type="button" onClick={() => setSort("title")} className="text-left hover:opacity-100">
              Song
            </button>
            <button type="button" onClick={() => setSort("artist")} className="text-left hover:opacity-100">
              Artist
            </button>
            <button type="button" onClick={() => setSort("album")} className="text-left hover:opacity-100">
              Album
            </button>
            <button type="button" onClick={() => setSort("genre")} className="text-left hover:opacity-100">
              Genre
            </button>
            <span />
            <button type="button" onClick={() => setSort("duration")} className="text-right hover:opacity-100">
              Time
            </button>
            <span />
          </div>

          <div className="divide-y divide-[var(--os-separator)]/60">
            {displayedSongs.map((song) => {
              const isCurrent = currentTrack?.id === song.id;
              const isFav = favorites.includes(song.id);
              const albumKey = `${slugify(song.album)}::${slugify(song.artist)}`;

              return (
                <div
                  key={song.id}
                  onClick={() => handleRowClick(song)}
                  onDoubleClick={() => handleRowDoubleClick(song)}
                  className={`group grid grid-cols-[1fr_auto] md:grid-cols-[minmax(200px,2fr)_minmax(120px,1.1fr)_minmax(120px,1.1fr)_100px_44px_60px_36px] items-center gap-3 px-3 py-2 rounded-[10px] cursor-pointer transition-colors ${
                    isCurrent
                      ? "bg-[#fa243c]/10"
                      : "hover:bg-black/[0.045] dark:hover:bg-white/[0.055]"
                  }`}
                >
                  {/* Artwork + Title */}
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="relative shrink-0">
                      <ArtworkCover
                        src={song.cover}
                        title={song.title}
                        palette={song.palette}
                        className="w-10 h-10 rounded-[8px]"
                        iconClassName="w-4 h-4"
                      />
                      <span
                        className={`absolute inset-0 rounded-[8px] bg-black/45 flex items-center justify-center text-white transition-opacity ${
                          isCurrent ? "opacity-100" : "opacity-0 group-hover:opacity-100"
                        }`}
                      >
                        {isCurrent && isPlaying ? (
                          <Pause className="w-3.5 h-3.5 fill-current" />
                        ) : (
                          <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                        )}
                      </span>
                    </div>

                    <div className="min-w-0">
                      <div
                        className={`text-[13px] font-semibold truncate ${
                          isCurrent ? "text-[#fa243c]" : ""
                        }`}
                      >
                        {song.title}
                      </div>
                      <div className="md:hidden text-[11.5px] opacity-60 truncate">
                        {song.artist} · {song.album}
                      </div>
                    </div>
                  </div>

                  {/* Artist (Desktop/Tablet) */}
                  <div className="hidden md:block min-w-0">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        openArtist(song.artist);
                      }}
                      className="text-[12.5px] opacity-75 hover:opacity-100 hover:underline truncate max-w-full text-left"
                    >
                      {song.artist}
                    </button>
                  </div>

                  {/* Album (Desktop/Tablet) */}
                  <div className="hidden md:block min-w-0">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        openAlbum(albumKey);
                      }}
                      className="text-[12.5px] opacity-75 hover:opacity-100 hover:underline truncate max-w-full text-left"
                    >
                      {song.album}
                    </button>
                  </div>

                  {/* Genre */}
                  <div className="hidden md:block min-w-0">
                    <span className="inline-block px-2 py-0.5 rounded-full bg-black/[0.05] dark:bg-white/[0.08] text-[10.5px] opacity-75 truncate max-w-full">
                      {song.genre}
                    </span>
                  </div>

                  {/* Favorite + Mobile Actions */}
                  <div className="flex items-center justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleFavorite(song.id);
                      }}
                      aria-label={isFav ? "Remove from Favorites" : "Add to Favorites"}
                      className={`p-1.5 rounded-full transition-opacity ${
                        isFav
                          ? "opacity-100 text-[#fa243c]"
                          : "opacity-40 md:opacity-0 group-hover:opacity-80 hover:!opacity-100"
                      }`}
                    >
                      <Heart className={`w-3.5 h-3.5 ${isFav ? "fill-current" : ""}`} />
                    </button>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setMenuState({
                          song,
                          rect: e.currentTarget.getBoundingClientRect(),
                        });
                      }}
                      aria-label={`More actions for ${song.title}`}
                      className="md:hidden p-1.5 rounded-full opacity-75 hover:bg-black/10 dark:hover:bg-white/15"
                    >
                      <MoreHorizontal className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Duration */}
                  <div className="hidden md:block text-right text-[12px] opacity-60 tabular-nums">
                    {formatDuration(song.duration)}
                  </div>

                  {/* More Button */}
                  <div className="hidden md:flex justify-end">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setMenuState({
                          song,
                          rect: e.currentTarget.getBoundingClientRect(),
                        });
                      }}
                      aria-label={`More actions for ${song.title}`}
                      className="p-1.5 rounded-full opacity-0 group-hover:opacity-100 focus-visible:opacity-100 hover:bg-black/10 dark:hover:bg-white/15 transition-opacity"
                    >
                      <MoreHorizontal className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {menuState && (
        <SongActionMenu
          song={menuState.song}
          anchorRect={menuState.rect}
          playlistId={playlistId}
          onClose={() => setMenuState(null)}
          onCreatePlaylistWithSong={onCreatePlaylistWithSong}
        />
      )}
    </div>
  );
}
