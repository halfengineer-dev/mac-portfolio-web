import { ChevronRight, Disc, Heart, Music, Play, Shuffle } from "lucide-react";
import { useAudioPlayback } from "../hooks/useAudioPlayback.js";
import { useMusicLibrary } from "../hooks/useMusicLibrary.js";
import { useMusicStore } from "../store/musicStore.js";
import { MUSIC_VIEWS, formatDuration } from "../types/music.types.js";
import { ArtworkCover } from "./ArtworkCover.jsx";

function AlbumCard({ album, onOpen, onPlay }) {
  return (
    <div className="group flex flex-col gap-2 min-w-0">
      <div className="relative aspect-square rounded-[14px] overflow-hidden shadow-md border border-black/8 dark:border-white/10 bg-black/10 transition-transform duration-200 group-hover:-translate-y-0.5">
        <button
          type="button"
          onClick={() => onOpen(album.key)}
          className="w-full h-full block text-left"
          aria-label={`Open album ${album.title}`}
        >
          <ArtworkCover
            src={album.cover}
            title={album.title}
            palette={album.palette}
            className="w-full h-full"
            iconClassName="w-10 h-10"
          />
        </button>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onPlay(album);
          }}
          aria-label={`Play ${album.title}`}
          className="opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-all duration-150 absolute bottom-2.5 right-2.5 w-9 h-9 rounded-full bg-[#fa243c] text-white shadow-lg flex items-center justify-center hover:scale-105"
        >
          <Play className="w-4 h-4 fill-current ml-0.5" />
        </button>
      </div>

      <button
        type="button"
        onClick={() => onOpen(album.key)}
        className="text-left min-w-0"
      >
        <div className="text-[13px] font-semibold truncate hover:underline">{album.title}</div>
        <div className="text-[11.5px] opacity-60 truncate">
          {album.artist}
          {album.year ? ` · ${album.year}` : ""}
        </div>
      </button>
    </div>
  );
}

function SongTile({ song, isCurrent, isPlaying, onPlay }) {
  return (
    <button
      type="button"
      onClick={() => onPlay(song)}
      className={`group flex items-center gap-3 p-2.5 rounded-[12px] border text-left transition-all min-w-0 ${
        isCurrent
          ? "bg-[#fa243c]/12 border-[#fa243c]/35"
          : "bg-black/[0.03] dark:bg-white/[0.04] border-[var(--os-separator)] hover:bg-black/[0.06] dark:hover:bg-white/[0.08]"
      }`}
    >
      <div className="relative shrink-0">
        <ArtworkCover
          src={song.cover}
          title={song.title}
          palette={song.palette}
          className="w-12 h-12 rounded-[9px]"
          iconClassName="w-5 h-5"
        />
        <span
          className={`absolute inset-0 rounded-[9px] bg-black/45 flex items-center justify-center text-white transition-opacity ${
            isCurrent ? "opacity-100" : "opacity-0 group-hover:opacity-100"
          }`}
        >
          {isCurrent && isPlaying ? (
            <span className="flex items-end gap-0.5 h-3.5">
              <span className="w-0.5 h-full bg-white animate-pulse rounded-full" />
              <span className="w-0.5 h-2 bg-white animate-pulse rounded-full" />
              <span className="w-0.5 h-3 bg-white animate-pulse rounded-full" />
            </span>
          ) : (
            <Play className="w-4 h-4 fill-current ml-0.5" />
          )}
        </span>
      </div>

      <div className="min-w-0 flex-1">
        <div
          className={`text-[13px] font-semibold truncate ${
            isCurrent ? "text-[#fa243c]" : ""
          }`}
        >
          {song.title}
        </div>
        <div className="text-[11.5px] opacity-65 truncate">
          {song.artist} · {song.album}
        </div>
      </div>

      <span className="text-[11px] opacity-50 tabular-nums shrink-0">
        {formatDuration(song.duration)}
      </span>
    </button>
  );
}

export default function MusicHome() {
  const {
    songs,
    albums,
    recentlyAdded,
    recentTracks,
    favoriteSongs,
    isLibraryLoading,
    libraryError,
  } = useMusicLibrary();
  const { currentTrack, isPlaying, playTrack } = useAudioPlayback();

  const playCollection = useMusicStore((s) => s.playCollection);
  const setActiveView = useMusicStore((s) => s.setActiveView);
  const openAlbum = useMusicStore((s) => s.openAlbum);
  const loadLibrary = useMusicStore((s) => s.loadLibrary);

  if (isLibraryLoading) {
    return (
      <div className="p-5 sm:p-7 space-y-6 animate-pulse">
        <div className="h-44 rounded-[20px] bg-black/10 dark:bg-white/10" />
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="aspect-square rounded-[14px] bg-black/10 dark:bg-white/10" />
          ))}
        </div>
      </div>
    );
  }

  if (libraryError) {
    return (
      <div className="p-8 flex flex-col items-center justify-center text-center h-full">
        <Music className="w-10 h-10 opacity-40 mb-3" />
        <h3 className="text-[16px] font-bold">Could Not Load Music Library</h3>
        <p className="text-[12.5px] opacity-65 mt-1 max-w-md">{libraryError}</p>
        <button
          type="button"
          onClick={() => loadLibrary({ force: true })}
          className="mt-4 px-4 py-1.5 rounded-full bg-[#fa243c] text-white text-[12.5px] font-semibold"
        >
          Retry
        </button>
      </div>
    );
  }

  if (songs.length === 0) {
    return (
      <div className="p-8 flex flex-col items-center justify-center text-center h-full">
        <div className="w-16 h-16 rounded-2xl bg-[#fa243c]/15 text-[#fa243c] flex items-center justify-center mb-4">
          <Disc className="w-8 h-8" />
        </div>
        <h3 className="text-[18px] font-bold">Your Music Library is Empty</h3>
        <p className="text-[13px] opacity-70 mt-1.5 max-w-md">
          Add audio files to <code className="px-1.5 py-0.5 rounded bg-black/10 dark:bg-white/10">public/music/songs/</code> and update{" "}
          <code className="px-1.5 py-0.5 rounded bg-black/10 dark:bg-white/10">public/music/music-library.json</code> to listen here.
        </p>
      </div>
    );
  }

  const featuredTrack = currentTrack || recentlyAdded[0] || songs[0];

  return (
    <div className="p-4 sm:p-6 space-y-7 pb-10">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-[24px] sm:text-[28px] font-bold tracking-tight leading-tight">
            Listen Now
          </h1>
          <p className="text-[12.5px] opacity-60 mt-0.5">
            {songs.length} {songs.length === 1 ? "song" : "songs"} · {albums.length}{" "}
            {albums.length === 1 ? "album" : "albums"} in your local library
          </p>
        </div>
      </div>

      {/* Featured Music Banner (uses real library track) */}
      {featuredTrack && (
        <section
          aria-label="Featured Music"
          className="relative overflow-hidden rounded-[20px] border border-white/15 shadow-xl text-white"
          style={{ background: featuredTrack.palette.gradient }}
        >
          {featuredTrack.cover && (
            <img
              src={featuredTrack.cover}
              alt=""
              aria-hidden="true"
              className="absolute inset-0 w-full h-full object-cover opacity-35 blur-2xl scale-110 pointer-events-none"
            />
          )}
          <div className="relative z-10 p-5 sm:p-6 bg-gradient-to-r from-black/55 via-black/35 to-transparent flex flex-col sm:flex-row items-start sm:items-center gap-5">
            <ArtworkCover
              src={featuredTrack.cover}
              title={featuredTrack.title}
              palette={featuredTrack.palette}
              className="w-24 h-24 sm:w-32 sm:h-32 rounded-[14px] shadow-2xl border border-white/20"
              iconClassName="w-10 h-10"
            />

            <div className="min-w-0 flex-1">
              <div className="text-[10.5px] font-semibold uppercase tracking-widest text-white/75">
                {currentTrack ? "Up Next in Your Library" : "Featured from Library"}
              </div>
              <h2 className="text-[20px] sm:text-[24px] font-bold tracking-tight mt-0.5 truncate">
                {featuredTrack.title}
              </h2>
              <p className="text-[13px] text-white/85 truncate">
                {featuredTrack.artist} — {featuredTrack.album}
                {featuredTrack.year ? ` (${featuredTrack.year})` : ""}
              </p>

              <div className="flex flex-wrap items-center gap-2.5 mt-4">
                <button
                  type="button"
                  onClick={() =>
                    playTrack(featuredTrack.id, songs, { type: "library", label: "Listen Now" })
                  }
                  className="px-4 py-2 rounded-full bg-[#fa243c] hover:bg-[#ff364d] text-white text-[12.5px] font-semibold inline-flex items-center gap-1.5 shadow-lg transition-transform active:scale-95"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Play</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    playCollection(songs, {
                      shuffle: true,
                      contextMeta: { type: "library", label: "All Songs" },
                    })
                  }
                  className="px-4 py-2 rounded-full bg-white/18 hover:bg-white/28 backdrop-blur-md text-white text-[12.5px] font-semibold inline-flex items-center gap-1.5 transition-colors"
                >
                  <Shuffle className="w-3.5 h-3.5" />
                  <span>Shuffle All</span>
                </button>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Recently Added */}
      <section aria-label="Recently Added" className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-[17px] font-bold tracking-tight">Recently Added</h2>
          <button
            type="button"
            onClick={() => setActiveView(MUSIC_VIEWS.RECENTLY_ADDED)}
            className="text-[12px] font-medium text-[#fa243c] hover:underline inline-flex items-center gap-0.5"
          >
            <span>See All</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          {recentlyAdded.slice(0, 6).map((song) => (
            <SongTile
              key={song.id}
              song={song}
              isCurrent={currentTrack?.id === song.id}
              isPlaying={isPlaying}
              onPlay={(s) =>
                playTrack(s.id, recentlyAdded, {
                  type: "recent",
                  label: "Recently Added",
                })
              }
            />
          ))}
        </div>
      </section>

      {/* Recently Played */}
      {recentTracks.length > 0 && (
        <section aria-label="Recently Played" className="space-y-3">
          <h2 className="text-[17px] font-bold tracking-tight">Recently Played</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {recentTracks.slice(0, 4).map((song) => (
              <SongTile
                key={`rp-${song.id}`}
                song={song}
                isCurrent={currentTrack?.id === song.id}
                isPlaying={isPlaying}
                onPlay={(s) =>
                  playTrack(s.id, recentTracks, {
                    type: "history",
                    label: "Recently Played",
                  })
                }
              />
            ))}
          </div>
        </section>
      )}

      {/* Favorites */}
      {favoriteSongs.length > 0 && (
        <section aria-label="Favorites" className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-[17px] font-bold tracking-tight flex items-center gap-1.5">
              <Heart className="w-4 h-4 text-[#fa243c] fill-[#fa243c]" />
              <span>Favorites</span>
            </h2>
            <button
              type="button"
              onClick={() => setActiveView(MUSIC_VIEWS.FAVORITES)}
              className="text-[12px] font-medium text-[#fa243c] hover:underline inline-flex items-center gap-0.5"
            >
              <span>See All</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {favoriteSongs.slice(0, 4).map((song) => (
              <SongTile
                key={`fav-${song.id}`}
                song={song}
                isCurrent={currentTrack?.id === song.id}
                isPlaying={isPlaying}
                onPlay={(s) =>
                  playTrack(s.id, favoriteSongs, {
                    type: "favorites",
                    label: "Favorites",
                  })
                }
              />
            ))}
          </div>
        </section>
      )}

      {/* Albums Grid */}
      {albums.length > 0 && (
        <section aria-label="Albums" className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-[17px] font-bold tracking-tight">Albums</h2>
            <button
              type="button"
              onClick={() => setActiveView(MUSIC_VIEWS.ALBUMS)}
              className="text-[12px] font-medium text-[#fa243c] hover:underline inline-flex items-center gap-0.5"
            >
              <span>See All</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {albums.map((album) => (
              <AlbumCard
                key={album.key}
                album={album}
                onOpen={openAlbum}
                onPlay={(alb) =>
                  playCollection(alb.tracks, {
                    contextMeta: { type: "album", id: alb.key, label: alb.title },
                  })
                }
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
