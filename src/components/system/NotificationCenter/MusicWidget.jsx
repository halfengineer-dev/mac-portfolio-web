import { Pause, Play, SkipBack, SkipForward, Volume2, VolumeX } from "lucide-react";
import { ArtworkCover } from "../../../applications/music/components/ArtworkCover";
import { useAudioPlayback } from "../../../applications/music/hooks/useAudioPlayback";
import { formatDuration } from "../../../applications/music/types/music.types";
import { useDesktopStore } from "../../../store/desktopStore";

export default function MusicWidget() {
  const openWindow = useDesktopStore((s) => s.openWindow);
  const closeNotificationCenter = useDesktopStore((s) => s.closeNotificationCenter);

  const {
    currentTrack,
    isPlaying,
    currentTime,
    duration,
    progressPercent,
    volume,
    muted,
    togglePlayPause,
    nextTrack,
    previousTrack,
    setVolume,
    toggleMute,
  } = useAudioPlayback();

  const openMusicApp = () => {
    closeNotificationCenter();
    openWindow("music");
  };

  return (
    <section aria-label="Music widget" className="os-widget-card rounded-[18px] p-4">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={openMusicApp}
          aria-label="Open Music application"
          className="shrink-0 rounded-[10px] overflow-hidden hover:opacity-90 transition-opacity"
        >
          <ArtworkCover
            src={currentTrack?.cover}
            title={currentTrack?.title || "Music"}
            palette={currentTrack?.palette}
            className="w-11 h-11 rounded-[10px] shadow-sm"
            iconClassName="w-5 h-5"
          />
        </button>

        <button
          type="button"
          onClick={openMusicApp}
          className="min-w-0 flex-1 text-left"
        >
          <div className="text-[12.5px] font-semibold truncate hover:underline">
            {currentTrack ? currentTrack.title : "Apple Music"}
          </div>
          <div className="text-[11px] opacity-65 truncate">
            {currentTrack
              ? `${currentTrack.artist} · ${currentTrack.album}`
              : "Open Music to browse library"}
          </div>
        </button>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={previousTrack}
            disabled={!currentTrack}
            aria-label="Previous track"
            className="w-7 h-7 rounded-full hover:bg-black/10 dark:hover:bg-white/15 flex items-center justify-center disabled:opacity-35"
          >
            <SkipBack className="w-3.5 h-3.5 fill-current" />
          </button>
          <button
            type="button"
            onClick={togglePlayPause}
            aria-label={isPlaying ? "Pause music" : "Play music"}
            className="w-8 h-8 rounded-full bg-[#fa243c] text-white hover:brightness-105 flex items-center justify-center shrink-0"
          >
            {isPlaying ? (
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
            className="w-7 h-7 rounded-full hover:bg-black/10 dark:hover:bg-white/15 flex items-center justify-center disabled:opacity-35"
          >
            <SkipForward className="w-3.5 h-3.5 fill-current" />
          </button>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="mt-2.5 flex items-center gap-2 text-[10px] opacity-60 tabular-nums">
        <span>{formatDuration(currentTime)}</span>
        <div className="flex-1 h-1.5 rounded-full bg-black/10 dark:bg-white/12 overflow-hidden">
          <div
            className="h-full bg-[#fa243c] rounded-full transition-[width] duration-150"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
        <span>{duration > 0 ? formatDuration(duration) : "--:--"}</span>
      </div>

      {/* Volume + Open Music */}
      <div className="mt-2.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 flex-1">
          <button
            type="button"
            onClick={toggleMute}
            aria-label={muted ? "Unmute" : "Mute"}
            className="p-1 rounded hover:bg-black/8 dark:hover:bg-white/10"
          >
            {muted || volume === 0 ? (
              <VolumeX className="w-3.5 h-3.5 opacity-65" />
            ) : (
              <Volume2 className="w-3.5 h-3.5 opacity-80" />
            )}
          </button>
          <input
            type="range"
            min={0}
            max={100}
            value={muted ? 0 : volume}
            aria-label="Music volume"
            onChange={(e) => setVolume(Number(e.target.value))}
            className="w-full accent-[#fa243c] h-1 cursor-pointer"
          />
        </div>
        <button
          type="button"
          onClick={openMusicApp}
          className="text-[10.5px] font-semibold text-[#fa243c] hover:underline px-1.5"
        >
          Open App
        </button>
      </div>
    </section>
  );
}
