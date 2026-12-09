import { useMemo, useState } from "react";
import { ArrowLeft, Heart, MoreHorizontal, Pause, Play, Shuffle } from "lucide-react";
import { useAudioPlayback } from "../hooks/useAudioPlayback.js";
import { useMusicLibrary } from "../hooks/useMusicLibrary.js";
import { useMusicStore } from "../store/musicStore.js";
import {
  MUSIC_VIEWS,
  formatDuration,
  formatTotalDuration,
  slugify,
} from "../types/music.types.js";
import { ArtistAvatar, ArtworkCover } from "./ArtworkCover.jsx";
import SongActionMenu from "./SongActionMenu.jsx";

export default function ArtistDetail({ onCreatePlaylistWithSong }) {
  const selectedArtistName = useMusicStore((s) => s.selectedArtistName);
  const setActiveView = useMusicStore((s) => s.setActiveView);
  const openAlbum = useMusicStore((s) => s.openAlbum);
  const playCollection = useMusicStore((s) => s.playCollection);
  const favorites = useMusicStore((s) => s.favorites);
  const toggleFavorite = useMusicStore((s) => s.toggleFavorite);

  const { artists, albums } = useMusicLibrary();
  const { currentTrack, isPlaying, playTrack, togglePlayPause } = useAudioPlayback();
  const [menuState, setMenuState] = useState(null);

  const artist =
    artists.find(
      (a) => a.name === selectedArtistName || a.key === slugify(selectedArtistName)
    ) ||
    artists[0] ||
    null;

  const artistAlbums = useMemo(() => {
    if (!artist) return [];
    return albums.filter((alb) => slugify(alb.artist) === artist.key);
  }, [albums, artist]);

  if (!artist) {
    return (
      <div className="p-6">
        <button
          type="button"
          onClick={() => setActiveView(MUSIC_VIEWS.ARTISTS)}
          className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[#fa243c]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Artists</span>
        </button>
        <p className="mt-4 text-[13px] opacity-65">Artist not found.</p>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 space-y-6 pb-10">
      <button
        type="button"
        onClick={() => setActiveView(MUSIC_VIEWS.ARTISTS)}
        className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[#fa243c] hover:underline"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Artists</span>
      </button>

      {/* Artist Banner */}
      <div className="flex flex-col sm:flex-row items-center sm:items-end gap-5 pb-5 border-b border-[var(--os-separator)]">
        <ArtistAvatar
          image={artist.image}
          fallbackCover={artist.fallbackCover}
          name={artist.name}
          palette={artist.palette}
          className="w-32 h-32 sm:w-40 sm:h-40 rounded-full shadow-2xl border border-white/25"
        />

        <div className="text-center sm:text-left min-w-0 flex-1">
          <div className="text-[11px] font-semibold uppercase tracking-widest opacity-55">
            Artist
          </div>
          <h1 className="text-[24px] sm:text-[30px] font-bold tracking-tight leading-tight mt-0.5">
            {artist.name}
          </h1>
          <div className="text-[12px] opacity-60 mt-1">
            {artist.genres.join(" · ") || "Music"} · {artistAlbums.length}{" "}
            {artistAlbums.length === 1 ? "album" : "albums"} · {artist.songs.length}{" "}
            {artist.songs.length === 1 ? "song" : "songs"} ·{" "}
            {formatTotalDuration(artist.totalDuration)}
          </div>

          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5 mt-4">
            <button
              type="button"
              onClick={() =>
                playCollection(artist.songs, {
                  shuffle: false,
                  contextMeta: { type: "artist", label: artist.name },
                })
              }
              className="px-5 py-2 rounded-full bg-[#fa243c] hover:bg-[#ff364d] text-white text-[12.5px] font-semibold inline-flex items-center gap-1.5 shadow-md"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Play All</span>
            </button>
            <button
              type="button"
              onClick={() =>
                playCollection(artist.songs, {
                  shuffle: true,
                  contextMeta: { type: "artist", label: artist.name },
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

      {/* Top Songs / All Songs */}
      <section className="space-y-2.5">
        <h2 className="text-[17px] font-bold tracking-tight">Top Songs</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
          {artist.songs.map((song) => {
            const isCurrent = currentTrack?.id === song.id;
            const isFav = favorites.includes(song.id);
            return (
              <div
                key={song.id}
                onClick={() =>
                  isCurrent
                    ? togglePlayPause()
                    : playTrack(song.id, artist.songs, {
                        type: "artist",
                        label: artist.name,
                      })
                }
                className={`group flex items-center justify-between gap-3 p-2.5 rounded-[12px] cursor-pointer transition-colors ${
                  isCurrent
                    ? "bg-[#fa243c]/12"
                    : "hover:bg-black/[0.045] dark:hover:bg-white/[0.055]"
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="relative shrink-0">
                    <ArtworkCover
                      src={song.cover}
                      title={song.title}
                      palette={song.palette}
                      className="w-11 h-11 rounded-[8px]"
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
                    <div className="text-[11.5px] opacity-60 truncate">
                      {song.album} · {formatDuration(song.duration)}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleFavorite(song.id);
                    }}
                    aria-label={isFav ? "Remove from Favorites" : "Add to Favorites"}
                    className={`p-1.5 rounded-full ${
                      isFav ? "text-[#fa243c]" : "opacity-45 hover:opacity-100"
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
                    className="p-1.5 rounded-full opacity-60 hover:opacity-100"
                  >
                    <MoreHorizontal className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Albums by Artist */}
      {artistAlbums.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-[17px] font-bold tracking-tight">Albums</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {artistAlbums.map((alb) => (
              <button
                key={alb.key}
                type="button"
                onClick={() => openAlbum(alb.key)}
                className="group text-left flex flex-col gap-2 min-w-0"
              >
                <ArtworkCover
                  src={alb.cover}
                  title={alb.title}
                  palette={alb.palette}
                  className="w-full aspect-square rounded-[14px] shadow-md group-hover:-translate-y-0.5 transition-transform"
                  iconClassName="w-9 h-9"
                />
                <div className="min-w-0">
                  <div className="text-[13px] font-semibold truncate group-hover:underline">
                    {alb.title}
                  </div>
                  <div className="text-[11px] opacity-60">
                    {alb.year || "Album"} · {alb.tracks.length}{" "}
                    {alb.tracks.length === 1 ? "track" : "tracks"}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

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
