import { create } from "zustand";
import { audioEngine } from "../services/audioEngine.js";
import { parseLrc } from "../services/metadataService.js";
import { fetchMusicLibrary, parseMusicLibraryManifest } from "../services/musicLibrary.js";
import { getCmsRuntimeData } from "../../../store/cmsRuntimeBridge.js";
import {
  DEFAULT_PERSISTED_MUSIC_STATE,
  loadMusicStateFromIndexedDB,
  loadMusicStateSync,
  saveMusicStateSync,
} from "../services/musicStorage.js";
import { MUSIC_VIEWS, REPEAT_MODES } from "../types/music.types.js";

const initialPersisted = loadMusicStateSync();
const lyricsCache = new Map();
let engineSubscribed = false;
let lastPositionSaveAt = 0;

function pickRandomUnplayedId(queueIds, playedIds, excludeId) {
  const candidates = queueIds.filter((id) => !playedIds.includes(id) && id !== excludeId);
  if (candidates.length > 0) {
    return candidates[Math.floor(Math.random() * candidates.length)];
  }
  return null;
}

function buildPersistedSnapshot(state) {
  return {
    volume: state.volume,
    muted: state.muted,
    shuffle: state.shuffle,
    repeatMode: state.repeatMode,
    favorites: state.favorites,
    playlists: state.playlists,
    recentlyPlayed: state.recentlyPlayed,
    lastTrackId: state.currentTrackId,
    lastPosition: state.currentTime || 0,
    queueIds: state.queueIds,
    queueIndex: state.queueIndex,
    playContext: state.playContext,
    miniPlayerOpen: state.miniPlayerOpen,
  };
}

function persistNow(get) {
  saveMusicStateSync(buildPersistedSnapshot(get()));
}

export const useMusicStore = create((set, get) => ({
  // Library state
  songs: [],
  songsById: {},
  isLibraryLoading: false,
  libraryLoaded: false,
  libraryError: null,

  // Navigation & View state
  activeView: MUSIC_VIEWS.HOME,
  selectedAlbumKey: null,
  selectedArtistName: null,
  selectedPlaylistId: null,
  selectedGenre: null,
  searchQuery: "",
  sortBy: "recent",
  sortDir: "desc",
  sidebarCollapsed: false,

  // Panels & Overlays
  isQueueOpen: false,
  isLyricsOpen: false,
  isNowPlayingOpen: false,
  miniPlayerOpen: initialPersisted.miniPlayerOpen,
  newPlaylistModalOpen: false,

  // Playback state
  currentTrackId: initialPersisted.lastTrackId,
  isPlaying: false,
  isBuffering: false,
  currentTime: initialPersisted.lastPosition || 0,
  duration: 0,
  volume: initialPersisted.volume,
  muted: initialPersisted.muted,
  shuffle: initialPersisted.shuffle,
  repeatMode: initialPersisted.repeatMode,
  playbackError: null,

  // Queue & History state
  queueIds: initialPersisted.queueIds || [],
  queueIndex: initialPersisted.queueIndex ?? -1,
  playContext: initialPersisted.playContext || null,
  shufflePlayedIds: initialPersisted.lastTrackId ? [initialPersisted.lastTrackId] : [],
  playHistoryIds: [],

  // User data
  favorites: initialPersisted.favorites || [],
  playlists: initialPersisted.playlists || [],
  recentlyPlayed: initialPersisted.recentlyPlayed || [],

  // Lyrics state
  lyricsTrackId: null,
  lyricsLines: [],
  lyricsStatus: "idle", // 'idle' | 'loading' | 'ready' | 'unavailable' | 'error'

  // ---------------------------------------------------------------------------
  // Engine Binding & Hydration
  // ---------------------------------------------------------------------------
  initAudioEngine: () => {
    const state = get();
    audioEngine.setVolume(state.volume, state.muted);

    if (engineSubscribed) return;
    engineSubscribed = true;

    audioEngine.subscribe((event) => {
      const s = get();
      switch (event.type) {
        case "loadedmetadata":
        case "durationchange": {
          const track = s.songsById[s.currentTrackId];
          const resolvedDuration = event.duration || track?.duration || s.duration || 0;
          set({
            duration: resolvedDuration,
            ...(event.type === "loadedmetadata" && typeof event.currentTime === "number"
              ? { currentTime: event.currentTime }
              : {}),
          });
          // Backfill duration onto track if manifest lacked duration
          if (track && !track.duration && event.duration) {
            set((prev) => ({
              songs: prev.songs.map((item) =>
                item.id === track.id ? { ...item, duration: event.duration } : item
              ),
              songsById: {
                ...prev.songsById,
                [track.id]: { ...track, duration: event.duration },
              },
            }));
          }
          break;
        }
        case "timeupdate": {
          const nextTime = event.currentTime || 0;
          const nextDuration = event.duration || s.duration || 0;
          set({
            currentTime: nextTime,
            ...(nextDuration > 0 ? { duration: nextDuration } : {}),
          });
          const now = Date.now();
          if (now - lastPositionSaveAt > 2000) {
            lastPositionSaveAt = now;
            persistNow(get);
          }
          break;
        }
        case "play":
          set({ isPlaying: true, isBuffering: false, playbackError: null });
          break;
        case "pause":
          set({ isPlaying: false, isBuffering: false });
          persistNow(get);
          break;
        case "waiting":
          set({ isBuffering: true });
          break;
        case "canplay":
          set({ isBuffering: false, playbackError: null });
          break;
        case "ended":
          s.nextTrack(true);
          break;
        case "autoplay_blocked":
          set({
            isPlaying: false,
            isBuffering: false,
            playbackError: event.message,
          });
          break;
        case "error":
          set({
            isPlaying: false,
            isBuffering: false,
            playbackError: event.message || "Audio playback failed.",
          });
          break;
        default:
          break;
      }
    });

    audioEngine.registerMediaSessionHandlers({
      onPlay: () => get().play(),
      onPause: () => get().pause(),
      onPrevious: () => get().previousTrack(),
      onNext: () => get().nextTrack(false),
      onSeek: (sec) => get().seek(sec),
    });
  },

  loadLibrary: async ({ force = false } = {}) => {
    const state = get();
    if (state.isLibraryLoading) return;
    if (state.libraryLoaded && !force) return;

    get().initAudioEngine();
    set({ isLibraryLoading: true, libraryError: null });

    try {
      // Check IndexedDB backup if localStorage had no user playlists yet
      let persisted = loadMusicStateSync();
      if (
        persisted.playlists.length === 0 &&
        persisted.favorites.length === 0 &&
        !persisted.lastTrackId
      ) {
        const idbSnapshot = await loadMusicStateFromIndexedDB();
        if (idbSnapshot) persisted = idbSnapshot;
      }

      let songs = [];
      let cmsPlaylists = [];
      const cmsMusic = getCmsRuntimeData()?.music;
      if (cmsMusic && Array.isArray(cmsMusic.songs) && cmsMusic.songs.length > 0) {
        songs = parseMusicLibraryManifest({ songs: cmsMusic.songs }).songs;
        cmsPlaylists = Array.isArray(cmsMusic.playlists) ? cmsMusic.playlists : [];
      } else {
        try {
          const res = await fetch("/api/public/music", {
            cache: "no-store",
            headers: { Accept: "application/json" },
          });
          if (res.ok && (res.headers.get("content-type") || "").includes("json")) {
            const payload = await res.json();
            songs = parseMusicLibraryManifest({ songs: payload.songs || [] }).songs;
            cmsPlaylists = Array.isArray(payload.playlists) ? payload.playlists : [];
          }
        } catch {
          // Fallback below to static manifest
        }
        if (songs.length === 0) {
          const loaded = await fetchMusicLibrary();
          songs = loaded.songs;
        }
      }
      const songsById = Object.fromEntries(songs.map((song) => [song.id, song]));

      // Merge manifest default favorites on first visit if user hasn't customized
      const mergedFavorites =
        persisted.favorites.length > 0
          ? persisted.favorites.filter((id) => Boolean(songsById[id]))
          : songs.filter((s) => s.defaultFavorite).map((s) => s.id);

      // Clean playlists & queue against available songs
      const validQueueIds = (persisted.queueIds || []).filter((id) => Boolean(songsById[id]));
      const fallbackQueueIds = validQueueIds.length > 0 ? validQueueIds : songs.map((s) => s.id);

      let restoredTrackId =
        persisted.lastTrackId && songsById[persisted.lastTrackId]
          ? persisted.lastTrackId
          : fallbackQueueIds[0] || null;

      let restoredIndex = restoredTrackId ? fallbackQueueIds.indexOf(restoredTrackId) : -1;
      if (restoredIndex === -1 && fallbackQueueIds.length > 0) {
        restoredIndex = 0;
        restoredTrackId = fallbackQueueIds[0];
      }

      const restoredTrack = restoredTrackId ? songsById[restoredTrackId] : null;
      const restoredPos =
        restoredTrack && persisted.lastTrackId === restoredTrackId
          ? persisted.lastPosition || 0
          : 0;

      const userPlaylists = (persisted.playlists || []).filter(
        (p) => !cmsPlaylists.some((cp) => cp.id === p.id)
      );
      const mergedPlaylists = [
        ...cmsPlaylists.map((cp) => ({
          id: cp.id,
          name: cp.name,
          description: cp.description || "",
          songIds: (cp.songIds || []).filter((id) => Boolean(songsById[id])),
          isCmsPlaylist: true,
          isDefault: Boolean(cp.isDefault),
        })),
        ...userPlaylists,
      ];

      set({
        songs,
        songsById,
        isLibraryLoading: false,
        libraryLoaded: true,
        libraryError: null,
        favorites: mergedFavorites,
        playlists: mergedPlaylists,
        recentlyPlayed: (persisted.recentlyPlayed || []).filter((r) => Boolean(songsById[r.songId])),
        queueIds: fallbackQueueIds,
        queueIndex: restoredIndex,
        currentTrackId: restoredTrackId,
        currentTime: restoredPos,
        duration: restoredTrack?.duration || 0,
        volume: persisted.volume ?? DEFAULT_PERSISTED_MUSIC_STATE.volume,
        muted: Boolean(persisted.muted),
        shuffle: Boolean(persisted.shuffle),
        repeatMode: persisted.repeatMode || "off",
        miniPlayerOpen: Boolean(persisted.miniPlayerOpen),
      });

      audioEngine.setVolume(persisted.volume, persisted.muted);

      // Prepare restored track in paused state (never auto-play on initial load)
      if (restoredTrack && restoredTrack.hasValidSrc) {
        await audioEngine.loadAndPlay(restoredTrack, {
          autoplay: false,
          startTime: restoredPos,
        });
        get().loadLyricsForTrack(restoredTrack);
      }
    } catch (err) {
      set({
        isLibraryLoading: false,
        libraryLoaded: true,
        libraryError: err?.message || "Failed to load music library.",
      });
    }
  },

  // ---------------------------------------------------------------------------
  // Navigation & View Actions
  // ---------------------------------------------------------------------------
  setActiveView: (view, params = {}) => {
    set({
      activeView: view,
      ...(params.albumKey !== undefined ? { selectedAlbumKey: params.albumKey } : {}),
      ...(params.artistName !== undefined ? { selectedArtistName: params.artistName } : {}),
      ...(params.playlistId !== undefined ? { selectedPlaylistId: params.playlistId } : {}),
      ...(params.genre !== undefined ? { selectedGenre: params.genre } : {}),
    });
  },

  openAlbum: (albumKey) =>
    set({ activeView: MUSIC_VIEWS.ALBUM_DETAIL, selectedAlbumKey: albumKey }),

  openArtist: (artistName) =>
    set({ activeView: MUSIC_VIEWS.ARTIST_DETAIL, selectedArtistName: artistName }),

  openPlaylist: (playlistId) =>
    set({ activeView: MUSIC_VIEWS.PLAYLIST_DETAIL, selectedPlaylistId: playlistId }),

  openGenre: (genre) =>
    set({ activeView: MUSIC_VIEWS.GENRE_DETAIL, selectedGenre: genre }),

  setSearchQuery: (searchQuery) => set({ searchQuery }),
  setSort: (sortBy, sortDir) =>
    set((s) => ({
      sortBy,
      sortDir:
        sortDir ||
        (s.sortBy === sortBy ? (s.sortDir === "asc" ? "desc" : "asc") : sortBy === "recent" ? "desc" : "asc"),
    })),

  toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
  toggleQueue: () => set((s) => ({ isQueueOpen: !s.isQueueOpen, isLyricsOpen: false })),
  setQueueOpen: (open) => set({ isQueueOpen: Boolean(open), ...(open ? { isLyricsOpen: false } : {}) }),
  toggleLyrics: () => set((s) => ({ isLyricsOpen: !s.isLyricsOpen, isQueueOpen: false })),
  setLyricsOpen: (open) => set({ isLyricsOpen: Boolean(open), ...(open ? { isQueueOpen: false } : {}) }),
  setNowPlayingOpen: (open) => set({ isNowPlayingOpen: Boolean(open) }),
  setMiniPlayerOpen: (open) => {
    set({ miniPlayerOpen: Boolean(open) });
    persistNow(get);
  },
  toggleMiniPlayer: () => {
    set((s) => ({ miniPlayerOpen: !s.miniPlayerOpen }));
    persistNow(get);
  },
  setNewPlaylistModalOpen: (open) => set({ newPlaylistModalOpen: Boolean(open) }),

  // ---------------------------------------------------------------------------
  // Playback Actions
  // ---------------------------------------------------------------------------
  recordRecentlyPlayed: (songId) => {
    if (!songId) return;
    set((s) => {
      const next = [
        { songId, playedAt: new Date().toISOString() },
        ...s.recentlyPlayed.filter((r) => r.songId !== songId),
      ].slice(0, 30);
      return { recentlyPlayed: next };
    });
  },

  loadLyricsForTrack: async (track) => {
    if (!track || !track.lyrics) {
      set({ lyricsTrackId: track?.id || null, lyricsLines: [], lyricsStatus: "unavailable" });
      return;
    }

    if (lyricsCache.has(track.id)) {
      const cached = lyricsCache.get(track.id);
      set({
        lyricsTrackId: track.id,
        lyricsLines: cached.lines,
        lyricsStatus: cached.lines.length > 0 ? "ready" : "unavailable",
      });
      return;
    }

    set({ lyricsTrackId: track.id, lyricsLines: [], lyricsStatus: "loading" });

    try {
      const res = await fetch(encodeURI(track.lyrics));
      if (!res.ok) throw new Error("Lyrics file not found");
      const text = await res.text();
      const parsed = parseLrc(text);
      lyricsCache.set(track.id, parsed);
      if (get().currentTrackId === track.id) {
        set({
          lyricsTrackId: track.id,
          lyricsLines: parsed.lines,
          lyricsStatus: parsed.lines.length > 0 ? "ready" : "unavailable",
        });
      }
    } catch {
      if (get().currentTrackId === track.id) {
        set({ lyricsTrackId: track.id, lyricsLines: [], lyricsStatus: "unavailable" });
      }
    }
  },

  playTrack: async (songId, contextTracks = null, contextMeta = null) => {
    const state = get();
    state.initAudioEngine();
    const track = state.songsById[songId];
    if (!track) return false;

    let nextQueueIds = state.queueIds;
    if (Array.isArray(contextTracks) && contextTracks.length > 0) {
      nextQueueIds = contextTracks.map((t) => (typeof t === "string" ? t : t.id));
    } else if (!nextQueueIds.includes(songId)) {
      nextQueueIds = state.songs.map((s) => s.id);
    }

    let nextIndex = nextQueueIds.indexOf(songId);
    if (nextIndex === -1) {
      nextQueueIds = [songId, ...nextQueueIds];
      nextIndex = 0;
    }

    const prevId = state.currentTrackId;
    const nextHistory =
      prevId && prevId !== songId
        ? [...state.playHistoryIds.slice(-49), prevId]
        : state.playHistoryIds;

    set({
      currentTrackId: songId,
      queueIds: nextQueueIds,
      queueIndex: nextIndex,
      playContext: contextMeta || state.playContext,
      currentTime: 0,
      duration: track.duration || 0,
      playbackError: null,
      isBuffering: true,
      shufflePlayedIds: [songId],
      playHistoryIds: nextHistory,
    });

    get().recordRecentlyPlayed(songId);
    get().loadLyricsForTrack(track);
    persistNow(get);

    return audioEngine.loadAndPlay(track, { autoplay: true, startTime: 0 });
  },

  play: async () => {
    const state = get();
    state.initAudioEngine();
    if (!state.currentTrackId) {
      const first = state.queueIds[0] || state.songs[0]?.id;
      if (first) return state.playTrack(first);
      return false;
    }
    const track = state.songsById[state.currentTrackId];
    if (!track) return false;

    set({ playbackError: null });
    if (audioEngine.currentSrc !== encodeURI(track.src || "")) {
      return audioEngine.loadAndPlay(track, {
        autoplay: true,
        startTime: state.currentTime || 0,
      });
    }
    return audioEngine.play();
  },

  pause: () => {
    audioEngine.pause();
    set({ isPlaying: false });
    persistNow(get);
  },

  togglePlayPause: async () => {
    const state = get();
    if (state.isPlaying) {
      state.pause();
      return false;
    }
    return state.play();
  },

  retryCurrentTrack: async () => {
    const state = get();
    const track = state.songsById[state.currentTrackId];
    if (!track) return false;
    audioEngine.currentSrc = null; // force reload
    set({ playbackError: null, isBuffering: true });
    return audioEngine.loadAndPlay(track, {
      autoplay: true,
      startTime: state.currentTime || 0,
    });
  },

  seek: (seconds) => {
    const clamped = audioEngine.seek(seconds);
    set({ currentTime: clamped });
    persistNow(get);
  },

  nextTrack: async (autoAdvance = false) => {
    const state = get();
    const { queueIds, queueIndex, currentTrackId, shuffle, repeatMode, shufflePlayedIds } = state;
    if (queueIds.length === 0) return false;

    // Repeat One on automatic track completion
    if (autoAdvance && repeatMode === "one" && currentTrackId) {
      audioEngine.seek(0);
      set({ currentTime: 0 });
      return audioEngine.play();
    }

    let nextId;
    let nextIndex;
    let nextShufflePlayed = shufflePlayedIds;

    if (shuffle) {
      nextId = pickRandomUnplayedId(queueIds, shufflePlayedIds, currentTrackId);
      if (!nextId) {
        if (autoAdvance && repeatMode === "off") {
          set({ isPlaying: false, currentTime: 0 });
          audioEngine.pause();
          audioEngine.seek(0);
          persistNow(get);
          return false;
        }
        // Exhausted shuffle cycle — start a fresh cycle
        nextShufflePlayed = currentTrackId ? [currentTrackId] : [];
        nextId =
          pickRandomUnplayedId(queueIds, nextShufflePlayed, currentTrackId) || queueIds[0];
      }
      nextIndex = queueIds.indexOf(nextId);
      nextShufflePlayed = [...nextShufflePlayed, nextId];
    } else {
      if (queueIndex + 1 < queueIds.length) {
        nextIndex = queueIndex + 1;
        nextId = queueIds[nextIndex];
      } else if (repeatMode === "all" || !autoAdvance) {
        if (repeatMode === "off" && autoAdvance) {
          set({ isPlaying: false, currentTime: 0 });
          audioEngine.pause();
          audioEngine.seek(0);
          persistNow(get);
          return false;
        }
        nextIndex = 0;
        nextId = queueIds[0];
      } else {
        set({ isPlaying: false, currentTime: 0 });
        audioEngine.pause();
        audioEngine.seek(0);
        persistNow(get);
        return false;
      }
    }

    const track = state.songsById[nextId];
    if (!track) return false;

    const shouldPlay = true;
    const nextHistory =
      currentTrackId && currentTrackId !== nextId
        ? [...state.playHistoryIds.slice(-49), currentTrackId]
        : state.playHistoryIds;

    set({
      currentTrackId: nextId,
      queueIndex: nextIndex,
      currentTime: 0,
      duration: track.duration || 0,
      playbackError: null,
      isBuffering: shouldPlay,
      shufflePlayedIds: nextShufflePlayed,
      playHistoryIds: nextHistory,
    });

    get().recordRecentlyPlayed(nextId);
    get().loadLyricsForTrack(track);
    persistNow(get);

    return audioEngine.loadAndPlay(track, { autoplay: shouldPlay, startTime: 0 });
  },

  previousTrack: async () => {
    const state = get();
    const { queueIds, queueIndex, currentTime, repeatMode, playHistoryIds, shuffle } =
      state;
    if (queueIds.length === 0) return false;

    const liveTime = audioEngine.getSnapshot().currentTime || currentTime || 0;
    if (liveTime > 3) {
      audioEngine.seek(0);
      set({ currentTime: 0 });
      if (!state.isPlaying) {
        return audioEngine.play();
      }
      return true;
    }

    let prevId = null;
    let prevIndex = queueIndex;
    let nextHistory = playHistoryIds;

    if (shuffle && playHistoryIds.length > 0) {
      const candidate = playHistoryIds[playHistoryIds.length - 1];
      if (state.songsById[candidate] && queueIds.includes(candidate)) {
        prevId = candidate;
        prevIndex = queueIds.indexOf(candidate);
        nextHistory = playHistoryIds.slice(0, -1);
      }
    }

    if (!prevId) {
      if (queueIndex > 0) {
        prevIndex = queueIndex - 1;
        prevId = queueIds[prevIndex];
      } else if (repeatMode === "all" && queueIds.length > 1) {
        prevIndex = queueIds.length - 1;
        prevId = queueIds[prevIndex];
      } else {
        // Beginning of playlist: restart current track
        audioEngine.seek(0);
        set({ currentTime: 0 });
        return state.isPlaying ? true : audioEngine.play();
      }
    }

    const track = state.songsById[prevId];
    if (!track) return false;

    set({
      currentTrackId: prevId,
      queueIndex: prevIndex,
      currentTime: 0,
      duration: track.duration || 0,
      playbackError: null,
      isBuffering: true,
      playHistoryIds: nextHistory,
    });

    get().recordRecentlyPlayed(prevId);
    get().loadLyricsForTrack(track);
    persistNow(get);

    return audioEngine.loadAndPlay(track, { autoplay: true, startTime: 0 });
  },

  setVolume: (vol) => {
    const clamped = Math.max(0, Math.min(100, Number(vol) || 0));
    const shouldUnmute = clamped > 0 && get().muted;
    set({ volume: clamped, ...(shouldUnmute ? { muted: false } : {}) });
    audioEngine.setVolume(clamped, shouldUnmute ? false : get().muted);
    persistNow(get);
  },

  toggleMute: () => {
    const nextMuted = !get().muted;
    set({ muted: nextMuted });
    audioEngine.setVolume(get().volume, nextMuted);
    persistNow(get);
  },

  toggleShuffle: () => {
    const state = get();
    const nextShuffle = !state.shuffle;
    set({
      shuffle: nextShuffle,
      shufflePlayedIds: state.currentTrackId ? [state.currentTrackId] : [],
    });
    persistNow(get);
  },

  cycleRepeatMode: () => {
    const current = get().repeatMode;
    const idx = REPEAT_MODES.indexOf(current);
    const next = REPEAT_MODES[(idx + 1) % REPEAT_MODES.length];
    set({ repeatMode: next });
    persistNow(get);
  },

  setRepeatMode: (mode) => {
    if (!REPEAT_MODES.includes(mode)) return;
    set({ repeatMode: mode });
    persistNow(get);
  },

  // ---------------------------------------------------------------------------
  // Queue Management
  // ---------------------------------------------------------------------------
  playNextInQueue: (songId) => {
    const state = get();
    if (!state.songsById[songId]) return;
    const queue = [...state.queueIds];
    const insertAt = state.queueIndex >= 0 ? state.queueIndex + 1 : 0;
    queue.splice(insertAt, 0, songId);
    set({ queueIds: queue });
    persistNow(get);
  },

  addToQueue: (songId) => {
    const state = get();
    if (!state.songsById[songId]) return;
    const nextQueue = [...state.queueIds, songId];
    set({ queueIds: nextQueue });
    if (!state.currentTrackId) {
      get().playTrack(songId, nextQueue);
      return;
    }
    persistNow(get);
  },

  removeFromQueue: (index) => {
    const state = get();
    if (index < 0 || index >= state.queueIds.length) return;
    if (index === state.queueIndex) return; // Keep active playing row intact
    const nextQueue = [...state.queueIds];
    nextQueue.splice(index, 1);
    const nextIndex = index < state.queueIndex ? state.queueIndex - 1 : state.queueIndex;
    set({ queueIds: nextQueue, queueIndex: nextIndex });
    persistNow(get);
  },

  reorderQueue: (fromIndex, toIndex) => {
    const state = get();
    const queue = [...state.queueIds];
    if (
      fromIndex < 0 ||
      toIndex < 0 ||
      fromIndex >= queue.length ||
      toIndex >= queue.length ||
      fromIndex === toIndex
    ) {
      return;
    }
    const activeId = state.queueIndex >= 0 ? queue[state.queueIndex] : null;
    const [moved] = queue.splice(fromIndex, 1);
    queue.splice(toIndex, 0, moved);

    // Track where the active track index landed after reorder
    let nextActiveIndex = state.queueIndex;
    if (fromIndex === state.queueIndex) {
      nextActiveIndex = toIndex;
    } else if (activeId) {
      if (fromIndex < state.queueIndex && toIndex >= state.queueIndex) {
        nextActiveIndex -= 1;
      } else if (fromIndex > state.queueIndex && toIndex <= state.queueIndex) {
        nextActiveIndex += 1;
      }
    }

    set({ queueIds: queue, queueIndex: nextActiveIndex });
    persistNow(get);
  },

  playQueueIndex: async (index) => {
    const state = get();
    const songId = state.queueIds[index];
    const track = songId ? state.songsById[songId] : null;
    if (!track) return false;

    set({
      currentTrackId: songId,
      queueIndex: index,
      currentTime: 0,
      duration: track.duration || 0,
      playbackError: null,
      isBuffering: true,
    });
    get().recordRecentlyPlayed(songId);
    get().loadLyricsForTrack(track);
    persistNow(get);
    return audioEngine.loadAndPlay(track, { autoplay: true, startTime: 0 });
  },

  clearUpcomingQueue: () => {
    const state = get();
    if (!state.currentTrackId || state.queueIndex < 0) {
      set({ queueIds: [], queueIndex: -1 });
    } else {
      set({ queueIds: [state.currentTrackId], queueIndex: 0 });
    }
    persistNow(get);
  },

  playCollection: async (songs, { shuffle = false, contextMeta = null, startIndex = 0 } = {}) => {
    if (!Array.isArray(songs) || songs.length === 0) return false;
    const ids = songs.map((s) => (typeof s === "string" ? s : s.id));
    const chosenId = shuffle
      ? ids[Math.floor(Math.random() * ids.length)]
      : ids[Math.max(0, Math.min(ids.length - 1, startIndex))];

    set({ shuffle });
    return get().playTrack(chosenId, ids, contextMeta);
  },

  // ---------------------------------------------------------------------------
  // Favorites
  // ---------------------------------------------------------------------------
  toggleFavorite: (songId) => {
    if (!songId) return;
    set((s) => {
      const exists = s.favorites.includes(songId);
      const favorites = exists
        ? s.favorites.filter((id) => id !== songId)
        : [songId, ...s.favorites];
      return { favorites };
    });
    persistNow(get);
  },

  // ---------------------------------------------------------------------------
  // Playlists CRUD
  // ---------------------------------------------------------------------------
  createPlaylist: (name, initialSongIds = [], description = "") => {
    const cleanName = String(name || "").trim() || "New Playlist";
    const id = `pl-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    const now = new Date().toISOString();
    const playlist = {
      id,
      name: cleanName,
      description: String(description || "").trim(),
      songIds: Array.isArray(initialSongIds) ? [...initialSongIds] : [],
      createdAt: now,
      updatedAt: now,
    };
    set((s) => ({ playlists: [playlist, ...s.playlists] }));
    persistNow(get);
    return playlist;
  },

  renamePlaylist: (playlistId, newName) => {
    const clean = String(newName || "").trim();
    if (!clean) return;
    set((s) => ({
      playlists: s.playlists.map((p) =>
        p.id === playlistId ? { ...p, name: clean, updatedAt: new Date().toISOString() } : p
      ),
    }));
    persistNow(get);
  },

  deletePlaylist: (playlistId) => {
    set((s) => ({
      playlists: s.playlists.filter((p) => p.id !== playlistId),
      ...(s.selectedPlaylistId === playlistId && s.activeView === MUSIC_VIEWS.PLAYLIST_DETAIL
        ? { activeView: MUSIC_VIEWS.PLAYLISTS, selectedPlaylistId: null }
        : {}),
    }));
    persistNow(get);
  },

  addSongToPlaylist: (playlistId, songId) => {
    set((s) => ({
      playlists: s.playlists.map((p) => {
        if (p.id !== playlistId) return p;
        if (p.songIds.includes(songId)) return p;
        return {
          ...p,
          songIds: [...p.songIds, songId],
          updatedAt: new Date().toISOString(),
        };
      }),
    }));
    persistNow(get);
  },

  removeSongFromPlaylist: (playlistId, songId) => {
    set((s) => ({
      playlists: s.playlists.map((p) =>
        p.id === playlistId
          ? {
              ...p,
              songIds: p.songIds.filter((id) => id !== songId),
              updatedAt: new Date().toISOString(),
            }
          : p
      ),
    }));
    persistNow(get);
  },

  reorderPlaylistSongs: (playlistId, fromIndex, toIndex) => {
    set((s) => ({
      playlists: s.playlists.map((p) => {
        if (p.id !== playlistId) return p;
        if (
          fromIndex < 0 ||
          toIndex < 0 ||
          fromIndex >= p.songIds.length ||
          toIndex >= p.songIds.length ||
          fromIndex === toIndex
        ) {
          return p;
        }
        const nextIds = [...p.songIds];
        const [moved] = nextIds.splice(fromIndex, 1);
        nextIds.splice(toIndex, 0, moved);
        return { ...p, songIds: nextIds, updatedAt: new Date().toISOString() };
      }),
    }));
    persistNow(get);
  },
}));
