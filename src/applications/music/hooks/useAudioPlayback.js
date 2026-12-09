import { useMusicStore } from "../store/musicStore.js";

export function useAudioPlayback() {
  const currentTrackId = useMusicStore((s) => s.currentTrackId);
  const songsById = useMusicStore((s) => s.songsById);
  const isPlaying = useMusicStore((s) => s.isPlaying);
  const isBuffering = useMusicStore((s) => s.isBuffering);
  const currentTime = useMusicStore((s) => s.currentTime);
  const duration = useMusicStore((s) => s.duration);
  const volume = useMusicStore((s) => s.volume);
  const muted = useMusicStore((s) => s.muted);
  const shuffle = useMusicStore((s) => s.shuffle);
  const repeatMode = useMusicStore((s) => s.repeatMode);
  const playbackError = useMusicStore((s) => s.playbackError);
  const favorites = useMusicStore((s) => s.favorites);

  const play = useMusicStore((s) => s.play);
  const pause = useMusicStore((s) => s.pause);
  const togglePlayPause = useMusicStore((s) => s.togglePlayPause);
  const playTrack = useMusicStore((s) => s.playTrack);
  const nextTrack = useMusicStore((s) => s.nextTrack);
  const previousTrack = useMusicStore((s) => s.previousTrack);
  const seek = useMusicStore((s) => s.seek);
  const setVolume = useMusicStore((s) => s.setVolume);
  const toggleMute = useMusicStore((s) => s.toggleMute);
  const toggleShuffle = useMusicStore((s) => s.toggleShuffle);
  const cycleRepeatMode = useMusicStore((s) => s.cycleRepeatMode);
  const toggleFavorite = useMusicStore((s) => s.toggleFavorite);
  const retryCurrentTrack = useMusicStore((s) => s.retryCurrentTrack);

  const currentTrack = currentTrackId ? songsById[currentTrackId] || null : null;
  const effectiveDuration = duration || currentTrack?.duration || 0;
  const progressPercent =
    effectiveDuration > 0 ? Math.min(100, Math.max(0, (currentTime / effectiveDuration) * 100)) : 0;
  const isCurrentFavorite = currentTrack ? favorites.includes(currentTrack.id) : false;

  return {
    currentTrack,
    isPlaying,
    isBuffering,
    currentTime,
    duration: effectiveDuration,
    progressPercent,
    volume,
    muted,
    shuffle,
    repeatMode,
    playbackError,
    isCurrentFavorite,
    play,
    pause,
    togglePlayPause,
    playTrack,
    nextTrack,
    previousTrack,
    seek,
    setVolume,
    toggleMute,
    toggleShuffle,
    cycleRepeatMode,
    toggleFavorite,
    retryCurrentTrack,
  };
}
