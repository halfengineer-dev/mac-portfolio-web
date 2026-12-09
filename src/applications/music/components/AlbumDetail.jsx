import { useState } from "react";
import { ArrowLeft, Heart, MoreHorizontal, Pause, Play, Shuffle } from "lucide-react";
import { useAudioPlayback } from "../hooks/useAudioPlayback.js";
import { useMusicLibrary } from "../hooks/useMusicLibrary.js";
import { useMusicStore } from "../store/musicStore.js";
import {
  MUSIC_VIEWS,
  formatDuration,
  formatTotalDuration,
} from "../types/music.types.js";
import { ArtworkCover } from "./ArtworkCover.jsx";
import SongActionMenu from "./SongActionMenu.jsx";

export default function AlbumDetail({ onCreatePlaylistWithSong }) {
  const selectedAlbumKey = useMusicStore((s) => s.selectedAlbumKey);
  const setActiveView = useMusicStore((s) => s.setActiveView);
  const openArtist = useMusicStore((s) => s.openArtist);
  const playCollection = useMusicStore((s) => s.playCollection);
  const favorites = useMusicStore((s) => s.favorites);
  const toggleFavorite = useMusicStore((s) => s.toggleFavorite);

  const { albums } = useMusicLibrary();
  const { currentTrack, isPlaying, playTrack, togglePlayPause } = useAudioPlayback();
  const [menuState, setMenuState] = useState(null);

  const album = albums.find((a) => a.key === selectedAlbumKey) || albums[0] || null;

  if (!album) {
    return (
      <div className="p-6">
        <button
          type="button"
          onClick={() => setActiveView(MUSIC_VIEWS.ALBUMS)}
          className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[#fa243c]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Albums</span>
        </button>
        <p className="mt-4 text-[13px] opacity-65">Album not found.</p>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 space-y-6 pb-10">
      <button
        type="button"
        onClick={() => setActiveView(MUSIC_VIEWS.ALBUMS)}
        className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[#fa243c] hover:underline"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Albums</span>
      </button>

      {/* Album Hero */}
      <div className="flex flex-col sm:flex-row items-center sm:items-end gap-5 pb-4 border-b border-[var(--os-separator)]">
        <ArtworkCover
          src={album.cover}
          title={album.title}
          palette={album.palette}
          className="w-40 h-40 sm:w-48 sm:h-48 rounded-[16px] shadow-2xl border border-black/10 dark:border-white/15"
          iconClassName="w-14 h-14"
        />

        <div className="text-center sm:text-left min-w-0 flex-1">
          <h1 className="text-[22px] sm:text-[28px] font-bold tracking-tight leading-tight">
            {album.title}
          </h1>
          <button
            type="button"
            onClick={() => openArtist(album.artist)}
            className="text-[15px] font-semibold text-[#fa243c] hover:underline mt-0.5"
          >
            {album.artist}
          </button>
          <div className="text-[12px] opacity-60 mt-1">
            {album.genre || "Music"}
            {album.year ? ` · ${album.year}` : ""} · {album.tracks.length}{" "}
            {album.tracks.length === 1 ? "song" : "songs"} ·{" "}
            {formatTotalDuration(album.totalDuration)}
          </div>

          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5 mt-4">
            <button
              type="button"
              onClick={() =>
                playCollection(album.tracks, {
                  shuffle: false,
                  contextMeta: { type: "album", id: album.key, label: album.title },
                })
              }
              className="px-5 py-2 rounded-full bg-[#fa243c] hover:bg-[#ff364d] text-white text-[12.5px] font-semibold inline-flex items-center gap-1.5 shadow-md"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Play</span>
            </button>
            <button
              type="button"
              onClick={() =>
                playCollection(album.tracks, {
                  shuffle: true,
                  contextMeta: { type: "album", id: album.key, label: album.title },
                })
              }
              className="px-5 py-2 rounded-full bg-black/[0.06] dark:bg-white/[0.1] hover:bg-black/[0.12] dark:hover:bg-white/[0.16] text-[12.5px] font-semibold inline-flex items-center gap-1.5"
            >
              <Shuffle className="w-3.5 h-3.5" />
              <span>Shuffle</span>
            </button>
          </div>
        </div>
      </div>

      {/* Track Listing */}
      <div className="divide-y divide-[var(--os-separator)]/60">
        {album.tracks.map((song, idx) => {
          const isCurrent = currentTrack?.id === song.id;
          const isFav = favorites.includes(song.id);

          return (
            <div
              key={song.id}
              onClick={() =>
                isCurrent
                  ? togglePlayPause()
                  : playTrack(song.id, album.tracks, {
                      type: "album",
                      id: album.key,
                      label: album.title,
                    })
              }
              className={`group flex items-center justify-between gap-3 px-3 py-2.5 rounded-[10px] cursor-pointer transition-colors ${
                isCurrent
                  ? "bg-[#fa243c]/10"
                  : "hover:bg-black/[0.045] dark:hover:bg-white/[0.055]"
              }`}
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-6 text-center text-[12.5px] opacity-50 tabular-nums shrink-0">
                  {isCurrent && isPlaying ? (
                    <Pause className="w-3.5 h-3.5 text-[#fa243c] mx-auto fill-current" />
                  ) : (
                    <>
                      <span className="group-hover:hidden">{idx + 1}</span>
                      <Play className="w-3.5 h-3.5 hidden group-hover:block mx-auto fill-current" />
                    </>
                  )}
                </div>
                <div className="min-w-0">
                  <div
                    className={`text-[13.5px] font-medium truncate ${
                      isCurrent ? "text-[#fa243c] font-semibold" : ""
                    }`}
                  >
                    {song.title}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleFavorite(song.id);
                  }}
                  aria-label={isFav ? "Remove from Favorites" : "Add to Favorites"}
                  className={`p-1.5 rounded-full ${
                    isFav
                      ? "text-[#fa243c] opacity-100"
                      : "opacity-0 group-hover:opacity-75 hover:!opacity-100"
                  }`}
                >
                  <Heart className={`w-3.5 h-3.5 ${isFav ? "fill-current" : ""}`} />
                </button>

                <span className="text-[12px] opacity-55 tabular-nums w-11 text-right">
                  {formatDuration(song.duration)}
                </span>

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
                  className="p-1.5 rounded-full opacity-60 hover:opacity-100 hover:bg-black/10 dark:hover:bg-white/15"
                >
                  <MoreHorizontal className="w-4 h-4" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {menuState && (
        <SongActionMenu
          song={menuState.song}
          anchorRect={menuState.rect}
          onClose={() => setMenuState(null)}
          onCreatePlaylistWithSong={onCreatePlaylistWithSong}
        />
      )}
    </div>
  );
}
