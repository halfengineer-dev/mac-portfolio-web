import { useEffect, useMemo, useState } from "react";
import { Disc, ListMusic, Mic2, Play, Search, Tag, X } from "lucide-react";
import { useAudioPlayback } from "../hooks/useAudioPlayback.js";
import { useMusicLibrary } from "../hooks/useMusicLibrary.js";
import { usePlaylists } from "../hooks/usePlaylists.js";
import { useMusicStore } from "../store/musicStore.js";
import { formatDuration } from "../types/music.types.js";
import { ArtistAvatar, ArtworkCover, PlaylistArtwork } from "./ArtworkCover.jsx";

function HighlightMatch({ text, query }) {
  const q = query.trim();
  if (!q || !text) return text;
  const idx = text.toLowerCase().indexOf(q.toLowerCase());
  if (idx === -1) return text;
  return (
    <>
      {text.slice(0, idx)}
      <mark className="bg-[#fa243c]/25 text-inherit rounded px-0.5">
        {text.slice(idx, idx + q.length)}
      </mark>
      {text.slice(idx + q.length)}
    </>
  );
}

export default function MusicSearch() {
  const rawQuery = useMusicStore((s) => s.searchQuery);
  const setSearchQuery = useMusicStore((s) => s.setSearchQuery);
  const openAlbum = useMusicStore((s) => s.openAlbum);
  const openArtist = useMusicStore((s) => s.openArtist);
  const openPlaylist = useMusicStore((s) => s.openPlaylist);
  const openGenre = useMusicStore((s) => s.openGenre);

  const [debouncedQuery, setDebouncedQuery] = useState(rawQuery);
  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedQuery(rawQuery), 110);
    return () => window.clearTimeout(timer);
  }, [rawQuery]);

  const { songs, albums, artists, genres } = useMusicLibrary();
  const { playlists } = usePlaylists();
  const { currentTrack, playTrack } = useAudioPlayback();

  const q = debouncedQuery.trim().toLowerCase();

  const results = useMemo(() => {
    if (!q) {
      return { songs: [], albums: [], artists: [], genres: [], playlists: [] };
    }
    return {
      songs: songs.filter(
        (s) =>
          s.title.toLowerCase().includes(q) ||
          s.artist.toLowerCase().includes(q) ||
          s.album.toLowerCase().includes(q) ||
          s.genre.toLowerCase().includes(q)
      ),
      albums: albums.filter(
        (a) => a.title.toLowerCase().includes(q) || a.artist.toLowerCase().includes(q)
      ),
      artists: artists.filter((a) => a.name.toLowerCase().includes(q)),
      genres: genres.filter((g) => g.name.toLowerCase().includes(q)),
      playlists: playlists.filter((p) => p.name.toLowerCase().includes(q)),
    };
  }, [q, songs, albums, artists, genres, playlists]);

  const totalMatches =
    results.songs.length +
    results.albums.length +
    results.artists.length +
    results.genres.length +
    results.playlists.length;

  return (
    <div className="p-4 sm:p-6 space-y-6 pb-10">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-[22px] sm:text-[26px] font-bold tracking-tight">
            Results for “{rawQuery.trim()}”
          </h1>
          <p className="text-[12px] opacity-60 mt-0.5">
            {totalMatches} {totalMatches === 1 ? "match" : "matches"} in your library
          </p>
        </div>

        <button
          type="button"
          onClick={() => setSearchQuery("")}
          className="px-3 py-1 rounded-full bg-black/[0.06] dark:bg-white/[0.1] hover:bg-black/[0.12] text-[12px] font-medium inline-flex items-center gap-1"
        >
          <X className="w-3.5 h-3.5" />
          <span>Clear</span>
        </button>
      </div>

      {totalMatches === 0 ? (
        <div className="py-16 flex flex-col items-center justify-center text-center">
          <Search className="w-10 h-10 opacity-30 mb-3" />
          <div className="text-[15px] font-semibold">No Matches Found</div>
          <p className="text-[12.5px] opacity-60 mt-1 max-w-sm">
            Try searching for another song title, artist, album, genre, or playlist.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Songs */}
          {results.songs.length > 0 && (
            <section className="space-y-2.5">
              <h2 className="text-[15px] font-bold tracking-tight">Songs</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {results.songs.map((song) => {
                  const isCurrent = currentTrack?.id === song.id;
                  return (
                    <button
                      key={song.id}
                      type="button"
                      onClick={() =>
                        playTrack(song.id, results.songs, {
                          type: "search",
                          label: `Search: ${rawQuery}`,
                        })
                      }
                      className={`group flex items-center justify-between gap-3 p-2.5 rounded-[12px] text-left transition-colors ${
                        isCurrent
                          ? "bg-[#fa243c]/12"
                          : "bg-black/[0.03] dark:bg-white/[0.04] hover:bg-black/[0.06] dark:hover:bg-white/[0.08]"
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
                          <span className="opacity-0 group-hover:opacity-100 absolute inset-0 rounded-[8px] bg-black/45 flex items-center justify-center text-white">
                            <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                          </span>
                        </div>
                        <div className="min-w-0">
                          <div className="text-[13px] font-semibold truncate">
                            <HighlightMatch text={song.title} query={debouncedQuery} />
                          </div>
                          <div className="text-[11.5px] opacity-65 truncate">
                            <HighlightMatch text={song.artist} query={debouncedQuery} /> ·{" "}
                            <HighlightMatch text={song.album} query={debouncedQuery} />
                          </div>
                        </div>
                      </div>
                      <span className="text-[11px] opacity-55 tabular-nums shrink-0">
                        {formatDuration(song.duration)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {/* Albums */}
          {results.albums.length > 0 && (
            <section className="space-y-2.5">
              <h2 className="text-[15px] font-bold tracking-tight flex items-center gap-1.5">
                <Disc className="w-4 h-4 opacity-70" />
                <span>Albums</span>
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {results.albums.map((alb) => (
                  <button
                    key={alb.key}
                    type="button"
                    onClick={() => {
                      setSearchQuery("");
                      openAlbum(alb.key);
                    }}
                    className="text-left group flex flex-col gap-1.5"
                  >
                    <ArtworkCover
                      src={alb.cover}
                      title={alb.title}
                      palette={alb.palette}
                      className="w-full aspect-square rounded-[12px]"
                      iconClassName="w-8 h-8"
                    />
                    <div className="text-[13px] font-semibold truncate group-hover:underline">
                      <HighlightMatch text={alb.title} query={debouncedQuery} />
                    </div>
                    <div className="text-[11.5px] opacity-60 truncate">{alb.artist}</div>
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* Artists */}
          {results.artists.length > 0 && (
            <section className="space-y-2.5">
              <h2 className="text-[15px] font-bold tracking-tight flex items-center gap-1.5">
                <Mic2 className="w-4 h-4 opacity-70" />
                <span>Artists</span>
              </h2>
              <div className="flex flex-wrap gap-3">
                {results.artists.map((artist) => (
                  <button
                    key={artist.key}
                    type="button"
                    onClick={() => {
                      setSearchQuery("");
                      openArtist(artist.name);
                    }}
                    className="flex items-center gap-3 px-3.5 py-2 rounded-full bg-black/[0.04] dark:bg-white/[0.06] hover:bg-black/[0.08] dark:hover:bg-white/[0.1]"
                  >
                    <ArtistAvatar
                      image={artist.image}
                      fallbackCover={artist.fallbackCover}
                      name={artist.name}
                      palette={artist.palette}
                      className="w-9 h-9 rounded-full"
                    />
                    <span className="text-[13px] font-semibold">
                      <HighlightMatch text={artist.name} query={debouncedQuery} />
                    </span>
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* Genres & Playlists */}
          {(results.genres.length > 0 || results.playlists.length > 0) && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              {results.genres.length > 0 && (
                <section className="space-y-2">
                  <h2 className="text-[15px] font-bold tracking-tight flex items-center gap-1.5">
                    <Tag className="w-4 h-4 opacity-70" />
                    <span>Genres</span>
                  </h2>
                  <div className="flex flex-wrap gap-2">
                    {results.genres.map((g) => (
                      <button
                        key={g.key}
                        type="button"
                        onClick={() => {
                          setSearchQuery("");
                          openGenre(g.name);
                        }}
                        className="px-3.5 py-1.5 rounded-full bg-[#fa243c]/14 text-[#fa243c] text-[12.5px] font-semibold"
                      >
                        <HighlightMatch text={g.name} query={debouncedQuery} /> ({g.songs.length})
                      </button>
                    ))}
                  </div>
                </section>
              )}

              {results.playlists.length > 0 && (
                <section className="space-y-2">
                  <h2 className="text-[15px] font-bold tracking-tight flex items-center gap-1.5">
                    <ListMusic className="w-4 h-4 opacity-70" />
                    <span>Playlists</span>
                  </h2>
                  <div className="space-y-1.5">
                    {results.playlists.map((pl) => (
                      <button
                        key={pl.id}
                        type="button"
                        onClick={() => {
                          setSearchQuery("");
                          openPlaylist(pl.id);
                        }}
                        className="w-full flex items-center gap-3 p-2 rounded-[10px] bg-black/[0.03] dark:bg-white/[0.04] hover:bg-black/[0.07]"
                      >
                        <PlaylistArtwork
                          tracks={pl.tracks}
                          title={pl.name}
                          className="w-9 h-9 rounded-[7px]"
                        />
                        <div className="text-left min-w-0">
                          <div className="text-[13px] font-semibold truncate">
                            <HighlightMatch text={pl.name} query={debouncedQuery} />
                          </div>
                          <div className="text-[11px] opacity-60">{pl.trackCount} songs</div>
                        </div>
                      </button>
                    ))}
                  </div>
                </section>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
