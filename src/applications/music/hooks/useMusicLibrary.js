import { useMemo } from "react";
import {
  filterAndSortSongs,
  groupAlbums,
  groupArtists,
  groupGenres,
} from "../services/musicLibrary.js";
import { useMusicStore } from "../store/musicStore.js";

export function useMusicLibrary() {
  const songs = useMusicStore((s) => s.songs);
  const songsById = useMusicStore((s) => s.songsById);
  const favorites = useMusicStore((s) => s.favorites);
  const recentlyPlayed = useMusicStore((s) => s.recentlyPlayed);
  const isLibraryLoading = useMusicStore((s) => s.isLibraryLoading);
  const libraryLoaded = useMusicStore((s) => s.libraryLoaded);
  const libraryError = useMusicStore((s) => s.libraryError);

  const albums = useMemo(() => groupAlbums(songs), [songs]);
  const artists = useMemo(() => groupArtists(songs), [songs]);
  const genres = useMemo(() => groupGenres(songs), [songs]);

  const recentlyAdded = useMemo(
    () => filterAndSortSongs(songs, { sortBy: "recent", sortDir: "desc" }),
    [songs]
  );

  const recentTracks = useMemo(
    () =>
      recentlyPlayed
        .map((entry) => songsById[entry.songId])
        .filter(Boolean),
    [recentlyPlayed, songsById]
  );

  const favoriteSongs = useMemo(
    () => favorites.map((id) => songsById[id]).filter(Boolean),
    [favorites, songsById]
  );

  return {
    songs,
    songsById,
    albums,
    artists,
    genres,
    recentlyAdded,
    recentTracks,
    favoriteSongs,
    favorites,
    isLibraryLoading,
    libraryLoaded,
    libraryError,
  };
}
