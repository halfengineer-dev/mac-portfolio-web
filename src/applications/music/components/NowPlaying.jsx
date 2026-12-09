import { useState } from "react";
import {
  AlignLeft,
  ChevronDown,
  Heart,
  ListMusic,
  Loader2,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from "lucide-react";
import { useAudioPlayback } from "../hooks/useAudioPlayback.js";
import { useMusicStore } from "../store/musicStore.js";
import { ArtworkCover } from "./ArtworkCover.jsx";
import LyricsView from "./LyricsView.jsx";
import { SeekBar } from "./PlaybackControls.jsx";
import PlaybackQueue from "./PlaybackQueue.jsx";

export default function NowPlaying({ onClose }) {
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
  } = useAudioPlayback();

  const openArtist = useMusicStore((s) => s.openArtist);
  const [rightTab, setRightTab] = useState("lyrics"); // 'none' | 'lyrics' | 'queue'

  if (!currentTrack) return null;

  return (
    <div
      role="region"
      aria-label="Now Playing"
      className="absolute inset-0 z-40 flex flex-col text-white overflow-hidden select-none"
      style={{ background: currentTrack.palette.gradient }}
    >
      {currentTrack.cover && (
        <img
          src={currentTrack.cover}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-cover opacity-40 blur-3xl scale-110 pointer-events-none"
        />
      )}
      <div className="absolute inset-0 bg-black/55 backdrop-blur-2xl pointer-events-none" />

      {/* Top Bar */}
      <div className="relative z-10 px-4 py-3 flex items-center justify-between border-b border-white/10 shrink-0">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close Now Playing"
          className="px-3 py-1 rounded-full bg-white/12 hover:bg-white/22 text-[12px] font-medium inline-flex items-center gap-1"
        >
          <ChevronDown className="w-4 h-4" />
          <span>Back</span>
        </button>

        <div className="text-[12px] font-semibold tracking-wide uppercase opacity-75">
          Now Playing
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setRightTab((t) => (t === "lyrics" ? "none" : "lyrics"))}
            aria-label="Toggle Lyrics"
            className={`p-2 rounded-full transition-colors ${
              rightTab === "lyrics" ? "bg-white/25" : "hover:bg-white/15 opacity-75"
            }`}
          >
            <AlignLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setRightTab((t) => (t === "queue" ? "none" : "queue"))}
            aria-label="Toggle Queue"
            className={`p-2 rounded-full transition-colors ${
              rightTab === "queue" ? "bg-white/25" : "hover:bg-white/15 opacity-75"
            }`}
          >
            <ListMusic className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="relative z-10 flex-1 min-h-0 flex flex-col md:flex-row overflow-y-auto md:overflow-hidden p-5 sm:p-8 gap-6 items-center justify-center">
        {/* Left: Cover + Controls */}
        <div className="w-full max-w-sm flex flex-col items-center gap-5 shrink-0">
          <ArtworkCover
            src={currentTrack.cover}
            title={currentTrack.title}
            palette={currentTrack.palette}
            className="w-56 h-56 sm:w-64 sm:h-64 rounded-[20px] shadow-[0_24px_64px_rgba(0,0,0,0.55)] border border-white/20"
            iconClassName="w-16 h-16"
          />

          <div className="w-full flex items-center justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-[20px] font-bold truncate leading-tight">
                {currentTrack.title}
              </h2>
              <button
                type="button"
                onClick={() => {
                  openArtist(currentTrack.artist);
                  onClose?.();
                }}
                className="text-[14px] text-white/75 hover:text-white hover:underline truncate block"
              >
                {currentTrack.artist} · {currentTrack.album}
              </button>
            </div>

            <button
              type="button"
              onClick={() => toggleFavorite(currentTrack.id)}
              aria-label={isCurrentFavorite ? "Remove from Favorites" : "Add to Favorites"}
              className={`p-2 rounded-full bg-white/10 hover:bg-white/20 ${
                isCurrentFavorite ? "text-[#ff375f]" : "text-white/80"
              }`}
            >
              <Heart className={`w-5 h-5 ${isCurrentFavorite ? "fill-current" : ""}`} />
            </button>
          </div>

          <SeekBar
            currentTime={currentTime}
            duration={duration}
            onSeek={seek}
            dark
            className="w-full text-white"
          />

          {/* Transport Controls */}
          <div className="w-full flex items-center justify-between px-2">
            <button
              type="button"
              onClick={toggleShuffle}
              aria-label="Toggle Shuffle"
              className={`p-2 rounded-full ${
                shuffle ? "text-[#ff375f] bg-white/15" : "text-white/70 hover:text-white"
              }`}
            >
              <Shuffle className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={previousTrack}
              aria-label="Previous track"
              className="p-2.5 rounded-full hover:bg-white/15"
            >
              <SkipBack className="w-6 h-6 fill-current" />
            </button>

            <button
              type="button"
              onClick={togglePlayPause}
              aria-label={isPlaying ? "Pause" : "Play"}
              className="w-14 h-14 rounded-full bg-white text-black shadow-xl flex items-center justify-center hover:scale-105 transition-transform"
            >
              {isBuffering ? (
                <Loader2 className="w-6 h-6 animate-spin" />
              ) : isPlaying ? (
                <Pause className="w-6 h-6 fill-current" />
              ) : (
                <Play className="w-6 h-6 fill-current ml-0.5" />
              )}
            </button>

            <button
              type="button"
              onClick={() => nextTrack(false)}
              aria-label="Next track"
              className="p-2.5 rounded-full hover:bg-white/15"
            >
              <SkipForward className="w-6 h-6 fill-current" />
            </button>

            <button
              type="button"
              onClick={cycleRepeatMode}
              aria-label={`Repeat mode ${repeatMode}`}
              className={`p-2 rounded-full ${
                repeatMode !== "off"
                  ? "text-[#ff375f] bg-white/15"
                  : "text-white/70 hover:text-white"
              }`}
            >
              {repeatMode === "one" ? (
                <Repeat1 className="w-4 h-4" />
              ) : (
                <Repeat className="w-4 h-4" />
              )}
            </button>
          </div>

          {/* Volume */}
          <div className="w-full flex items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={toggleMute}
              aria-label={muted ? "Unmute" : "Mute"}
              className="p-1 text-white/75 hover:text-white"
            >
              {muted || volume === 0 ? (
                <VolumeX className="w-4 h-4" />
              ) : (
                <Volume2 className="w-4 h-4" />
              )}
            </button>
            <input
              type="range"
              min={0}
              max={100}
              value={muted ? 0 : volume}
              aria-label="Volume"
              onChange={(e) => setVolume(Number(e.target.value))}
              className="w-full accent-white h-1 cursor-pointer"
            />
          </div>
        </div>

        {/* Right: Lyrics or Queue */}
        {rightTab !== "none" && (
          <div className="w-full md:flex-1 h-72 md:h-full max-w-md rounded-[18px] bg-black/25 border border-white/12 overflow-hidden flex flex-col">
            {rightTab === "lyrics" ? <LyricsView embedded /> : <PlaybackQueue />}
          </div>
        )}
      </div>
    </div>
  );
}
