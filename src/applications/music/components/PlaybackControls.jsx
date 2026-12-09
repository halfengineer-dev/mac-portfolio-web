import { useRef, useState } from "react";
import {
  AlignLeft,
  AlertCircle,
  Heart,
  ListMusic,
  Loader2,
  Maximize2,
  Pause,
  PictureInPicture2,
  Play,
  Repeat,
  Repeat1,
  RotateCcw,
  Shuffle,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from "lucide-react";
import { useAudioPlayback } from "../hooks/useAudioPlayback.js";
import { useMusicStore } from "../store/musicStore.js";
import { formatDuration, slugify } from "../types/music.types.js";
import { ArtworkCover } from "./ArtworkCover.jsx";

export function SeekBar({ currentTime, duration, onSeek, className = "", dark = false }) {
  const barRef = useRef(null);
  const [draggingPct, setDraggingPct] = useState(null);

  const safeDuration = Number.isFinite(duration) && duration > 0 ? duration : 0;
  const pct =
    draggingPct !== null
      ? draggingPct
      : safeDuration > 0
      ? Math.min(100, Math.max(0, (currentTime / safeDuration) * 100))
      : 0;

  const displayTime = draggingPct !== null && safeDuration > 0 ? (draggingPct / 100) * safeDuration : currentTime;

  const computePct = (clientX) => {
    const rect = barRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0) return 0;
    return Math.max(0, Math.min(100, ((clientX - rect.left) / rect.width) * 100));
  };

  const handlePointerDown = (e) => {
    if (!safeDuration) return;
    e.stopPropagation();
    const initialPct = computePct(e.clientX);
    setDraggingPct(initialPct);

    const onMove = (ev) => {
      setDraggingPct(computePct(ev.clientX));
    };

    const onUp = (ev) => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      const finalPct = computePct(ev.clientX);
      setDraggingPct(null);
      onSeek?.((finalPct / 100) * safeDuration);
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  return (
    <div className={`flex items-center gap-2 text-[10.5px] tabular-nums select-none ${className}`}>
      <span className="w-9 text-right opacity-65 shrink-0">
        {formatDuration(displayTime)}
      </span>
      <div
        ref={barRef}
        role="slider"
        tabIndex={0}
        aria-label="Seek audio position"
        aria-valuemin={0}
        aria-valuemax={Math.round(safeDuration)}
        aria-valuenow={Math.round(displayTime)}
        onPointerDown={handlePointerDown}
        onKeyDown={(e) => {
          if (!safeDuration) return;
          if (e.key === "ArrowRight") {
            e.preventDefault();
            onSeek?.(Math.min(safeDuration, currentTime + 5));
          } else if (e.key === "ArrowLeft") {
            e.preventDefault();
            onSeek?.(Math.max(0, currentTime - 5));
          }
        }}
        className="group relative flex-1 h-4 flex items-center cursor-pointer"
      >
        <div
          className={`w-full h-1 group-hover:h-1.5 rounded-full overflow-hidden transition-[height] ${
            dark ? "bg-white/25" : "bg-black/15 dark:bg-white/20"
          }`}
        >
          <div
            className="h-full bg-[#fa243c] rounded-full transition-[width] duration-75"
            style={{ width: `${pct}%` }}
          />
        </div>
        {safeDuration > 0 && (
          <span
            style={{ left: `calc(${pct}% - 5px)` }}
            className="opacity-0 group-hover:opacity-100 transition-opacity absolute w-2.5 h-2.5 rounded-full bg-white shadow border border-black/20 pointer-events-none"
          />
        )}
      </div>
      <span className="w-9 opacity-65 shrink-0">
        {safeDuration > 0 ? formatDuration(safeDuration) : "--:--"}
      </span>
    </div>
  );
}

export default function PlaybackControls({ isMobile = false }) {
  const {
    currentTrack,
    isPlaying,
    isBuffering,
    currentTime,
    duration,
    volume,
    muted,
    shuffle,
    repeatMode,
    playbackError,
    isCurrentFavorite,
    togglePlayPause,
    nextTrack,
    previousTrack,
    seek,
    setVolume,
    toggleMute,
    toggleShuffle,
    cycleRepeatMode,
    toggleFavorite,
    retryCurrentTrack,
  } = useAudioPlayback();

  const isQueueOpen = useMusicStore((s) => s.isQueueOpen);
  const isLyricsOpen = useMusicStore((s) => s.isLyricsOpen);
  const miniPlayerOpen = useMusicStore((s) => s.miniPlayerOpen);
  const toggleQueue = useMusicStore((s) => s.toggleQueue);
  const toggleLyrics = useMusicStore((s) => s.toggleLyrics);
  const toggleMiniPlayer = useMusicStore((s) => s.toggleMiniPlayer);
  const setNowPlayingOpen = useMusicStore((s) => s.setNowPlayingOpen);
  const openAlbum = useMusicStore((s) => s.openAlbum);
  const openArtist = useMusicStore((s) => s.openArtist);

  return (
    <div className="shrink-0 border-t border-[var(--os-separator)] bg-black/[0.04] dark:bg-black/45 backdrop-blur-2xl select-none">
      {/* Error Notification Strip */}
      {playbackError && (
        <div className="px-4 py-1.5 bg-[#ff3b30]/15 border-b border-[#ff3b30]/25 flex items-center justify-between gap-3 text-[11.5px]">
          <div className="flex items-center gap-2 min-w-0 text-[#ff3b30] dark:text-[#ff6961]">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate font-medium">{playbackError}</span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={retryCurrentTrack}
              className="px-2 py-0.5 rounded-full bg-[#ff3b30]/20 hover:bg-[#ff3b30]/30 font-semibold inline-flex items-center gap-1"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Retry</span>
            </button>
            <button
              type="button"
              onClick={() => nextTrack(false)}
              className="px-2 py-0.5 rounded-full bg-black/10 dark:bg-white/15 hover:bg-black/20 font-semibold"
            >
              Skip
            </button>
          </div>
        </div>
      )}

      {/* Mobile Compact Bottom Bar */}
      {isMobile ? (
        <div className="px-3 py-2 flex flex-col gap-1.5">
          <div className="flex items-center justify-between gap-2.5">
            <button
              type="button"
              onClick={() => currentTrack && setNowPlayingOpen(true)}
              className="flex items-center gap-2.5 min-w-0 flex-1 text-left"
            >
              <ArtworkCover
                src={currentTrack?.cover}
                title={currentTrack?.title || "Not Playing"}
                palette={currentTrack?.palette}
                className="w-10 h-10 rounded-[8px]"
                iconClassName="w-4 h-4"
              />
              <div className="min-w-0 flex-1">
                <div className="text-[13px] font-semibold truncate">
                  {currentTrack ? currentTrack.title : "Not Playing"}
                </div>
                <div className="text-[11px] opacity-60 truncate">
                  {currentTrack ? currentTrack.artist : "Select a song"}
                </div>
              </div>
            </button>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={previousTrack}
                disabled={!currentTrack}
                aria-label="Previous track"
                className="p-2 rounded-full hover:bg-black/10 dark:hover:bg-white/10 disabled:opacity-35"
              >
                <SkipBack className="w-4 h-4 fill-current" />
              </button>
              <button
                type="button"
                onClick={togglePlayPause}
                disabled={!currentTrack}
                aria-label={isPlaying ? "Pause" : "Play"}
                className="w-9 h-9 rounded-full bg-[#fa243c] text-white flex items-center justify-center disabled:opacity-40"
              >
                {isBuffering ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : isPlaying ? (
                  <Pause className="w-4 h-4 fill-current" />
                ) : (
                  <Play className="w-4 h-4 fill-current ml-0.5" />
                )}
              </button>
              <button
                type="button"
                onClick={() => nextTrack(false)}
                disabled={!currentTrack}
                aria-label="Next track"
                className="p-2 rounded-full hover:bg-black/10 dark:hover:bg-white/10 disabled:opacity-35"
              >
                <SkipForward className="w-4 h-4 fill-current" />
              </button>
            </div>
          </div>

          <SeekBar
            currentTime={currentTime}
            duration={duration}
            onSeek={seek}
          />
        </div>
      ) : (
        /* Desktop / Tablet Apple Music Transport Bar */
        <div className="px-4 py-2.5 grid grid-cols-[minmax(180px,1fr)_minmax(240px,1.5fr)_minmax(160px,1fr)] items-center gap-4">
          {/* Left: Track Info */}
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => currentTrack && setNowPlayingOpen(true)}
              aria-label="Open Now Playing view"
              title="Open Now Playing"
              className="group relative shrink-0 rounded-[9px] overflow-hidden"
            >
              <ArtworkCover
                src={currentTrack?.cover}
                title={currentTrack?.title || "Not Playing"}
                palette={currentTrack?.palette}
                className="w-11 h-11 rounded-[9px] shadow"
                iconClassName="w-5 h-5"
              />
              {currentTrack && (
                <span className="opacity-0 group-hover:opacity-100 transition-opacity absolute inset-0 bg-black/45 flex items-center justify-center text-white">
                  <Maximize2 className="w-3.5 h-3.5" />
                </span>
              )}
            </button>

            <div className="min-w-0 flex-1">
              <button
                type="button"
                onClick={() =>
                  currentTrack &&
                  openAlbum(`${slugify(currentTrack.album)}::${slugify(currentTrack.artist)}`)
                }
                className="text-[13px] font-semibold truncate block max-w-full hover:underline text-left"
              >
                {currentTrack ? currentTrack.title : "Not Playing"}
              </button>
              <button
                type="button"
                onClick={() => currentTrack && openArtist(currentTrack.artist)}
                className="text-[11.5px] opacity-65 truncate block max-w-full hover:underline text-left"
              >
                {currentTrack
                  ? `${currentTrack.artist} — ${currentTrack.album}`
                  : "Pick a song to play"}
              </button>
            </div>

            {currentTrack && (
              <button
                type="button"
                onClick={() => toggleFavorite(currentTrack.id)}
                aria-label={isCurrentFavorite ? "Remove from Favorites" : "Add to Favorites"}
                className={`p-1.5 rounded-full shrink-0 transition-colors ${
                  isCurrentFavorite ? "text-[#fa243c]" : "opacity-50 hover:opacity-100"
                }`}
              >
                <Heart className={`w-4 h-4 ${isCurrentFavorite ? "fill-current" : ""}`} />
              </button>
            )}
          </div>

          {/* Center: Transport + Seek Bar */}
          <div className="flex flex-col items-center gap-1 min-w-0">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={toggleShuffle}
                aria-label={shuffle ? "Disable shuffle" : "Enable shuffle"}
                aria-pressed={shuffle}
                title="Shuffle"
                className={`p-1.5 rounded-full transition-colors ${
                  shuffle
                    ? "text-[#fa243c] bg-[#fa243c]/12"
                    : "opacity-65 hover:opacity-100 hover:bg-black/8 dark:hover:bg-white/10"
                }`}
              >
                <Shuffle className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={previousTrack}
                disabled={!currentTrack}
                aria-label="Previous track"
                title="Previous (⌘←)"
                className="p-1.5 rounded-full opacity-85 hover:opacity-100 hover:bg-black/8 dark:hover:bg-white/10 disabled:opacity-30"
              >
                <SkipBack className="w-4.5 h-4.5 fill-current" />
              </button>

              <button
                type="button"
                onClick={togglePlayPause}
                disabled={!currentTrack}
                aria-label={isPlaying ? "Pause" : "Play"}
                title="Play / Pause (Space)"
                className="w-8 h-8 rounded-full bg-[#fa243c] hover:bg-[#ff364d] text-white shadow flex items-center justify-center disabled:opacity-35 transition-transform active:scale-95"
              >
                {isBuffering ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : isPlaying ? (
                  <Pause className="w-4 h-4 fill-current" />
                ) : (
                  <Play className="w-4 h-4 fill-current ml-0.5" />
                )}
              </button>

              <button
                type="button"
                onClick={() => nextTrack(false)}
                disabled={!currentTrack}
                aria-label="Next track"
                title="Next (⌘→)"
                className="p-1.5 rounded-full opacity-85 hover:opacity-100 hover:bg-black/8 dark:hover:bg-white/10 disabled:opacity-30"
              >
                <SkipForward className="w-4.5 h-4.5 fill-current" />
              </button>

              <button
                type="button"
                onClick={cycleRepeatMode}
                aria-label={`Repeat mode: ${repeatMode}`}
                title={`Repeat: ${repeatMode}`}
                className={`p-1.5 rounded-full transition-colors ${
                  repeatMode !== "off"
                    ? "text-[#fa243c] bg-[#fa243c]/12"
                    : "opacity-65 hover:opacity-100 hover:bg-black/8 dark:hover:bg-white/10"
                }`}
              >
                {repeatMode === "one" ? (
                  <Repeat1 className="w-3.5 h-3.5" />
                ) : (
                  <Repeat className="w-3.5 h-3.5" />
                )}
              </button>
            </div>

            <SeekBar
              currentTime={currentTime}
              duration={duration}
              onSeek={seek}
              className="w-full max-w-[440px]"
            />
          </div>

          {/* Right: Volume + Lyrics + Queue + MiniPlayer */}
          <div className="flex items-center justify-end gap-1.5">
            <div className="hidden lg:flex items-center gap-1.5 mr-1 w-28">
              <button
                type="button"
                onClick={toggleMute}
                aria-label={muted ? "Unmute" : "Mute"}
                className="p-1 rounded hover:bg-black/8 dark:hover:bg-white/10 opacity-75 hover:opacity-100"
              >
                {muted || volume === 0 ? (
                  <VolumeX className="w-3.5 h-3.5" />
                ) : (
                  <Volume2 className="w-3.5 h-3.5" />
                )}
              </button>
              <input
                type="range"
                min={0}
                max={100}
                value={muted ? 0 : volume}
                aria-label="Volume"
                onChange={(e) => setVolume(Number(e.target.value))}
                className="w-full accent-[#fa243c] h-1 cursor-pointer"
              />
            </div>

            <button
              type="button"
              onClick={toggleLyrics}
              aria-label="Toggle Lyrics"
              aria-pressed={isLyricsOpen}
              title="Lyrics"
              className={`p-1.5 rounded-[8px] transition-colors ${
                isLyricsOpen
                  ? "bg-[#fa243c]/15 text-[#fa243c]"
                  : "opacity-65 hover:opacity-100 hover:bg-black/8 dark:hover:bg-white/10"
              }`}
            >
              <AlignLeft className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={toggleQueue}
              aria-label="Toggle Playback Queue"
              aria-pressed={isQueueOpen}
              title="Playing Next Queue"
              className={`p-1.5 rounded-[8px] transition-colors ${
                isQueueOpen
                  ? "bg-[#fa243c]/15 text-[#fa243c]"
                  : "opacity-65 hover:opacity-100 hover:bg-black/8 dark:hover:bg-white/10"
              }`}
            >
              <ListMusic className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={toggleMiniPlayer}
              aria-label="Toggle Mini Player"
              aria-pressed={miniPlayerOpen}
              title="Pop Out Mini Player"
              className={`p-1.5 rounded-[8px] transition-colors ${
                miniPlayerOpen
                  ? "bg-[#fa243c]/15 text-[#fa243c]"
                  : "opacity-65 hover:opacity-100 hover:bg-black/8 dark:hover:bg-white/10"
              }`}
            >
              <PictureInPicture2 className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
