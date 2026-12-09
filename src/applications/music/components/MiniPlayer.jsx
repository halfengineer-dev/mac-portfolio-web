import { useRef, useState } from "react";
import {
  Maximize2,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { useDesktopStore } from "../../../store/desktopStore.js";
import { useAudioPlayback } from "../hooks/useAudioPlayback.js";
import { useMusicStore } from "../store/musicStore.js";
import { ArtworkCover } from "./ArtworkCover.jsx";
import { SeekBar } from "./PlaybackControls.jsx";

/**
 * Persistent floating macOS Liquid Glass Mini-Player.
 * Rendered outside MusicWindow so playback and controls survive closing or minimizing Music.
 */
export default function MiniPlayer() {
  const miniPlayerOpen = useMusicStore((s) => s.miniPlayerOpen);
  const setMiniPlayerOpen = useMusicStore((s) => s.setMiniPlayerOpen);
  const openWindow = useDesktopStore((s) => s.openWindow);

  const {
    currentTrack,
    isPlaying,
    currentTime,
    duration,
    volume,
    muted,
    togglePlayPause,
    nextTrack,
    previousTrack,
    seek,
    setVolume,
    toggleMute,
  } = useAudioPlayback();

  const [pos, setPos] = useState({ x: 0, y: 0 });
  const dragRef = useRef({ dragging: false, startX: 0, startY: 0, baseX: 0, baseY: 0 });

  if (!miniPlayerOpen) return null;

  const handleDragStart = (e) => {
    if (e.target.closest("button, input, [role='slider']")) return;
    dragRef.current = {
      dragging: true,
      startX: e.clientX,
      startY: e.clientY,
      baseX: pos.x,
      baseY: pos.y,
    };

    const onMove = (ev) => {
      if (!dragRef.current.dragging) return;
      setPos({
        x: dragRef.current.baseX + (ev.clientX - dragRef.current.startX),
        y: dragRef.current.baseY + (ev.clientY - dragRef.current.startY),
      });
    };

    const onUp = () => {
      dragRef.current.dragging = false;
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  return (
    <aside
      role="region"
      aria-label="Music Mini Player"
      onPointerDown={handleDragStart}
      style={{ transform: `translate3d(${pos.x}px, ${pos.y}px, 0)` }}
      className="os-surface tahoe-glass-elevated fixed bottom-20 right-3 sm:right-6 z-[8800] w-[min(calc(100vw-24px),320px)] rounded-[20px] p-3 space-y-2.5 select-none cursor-grab active:cursor-grabbing shadow-2xl"
    >
      <div className="flex items-center justify-between gap-2.5">
        <button
          type="button"
          onClick={() => openWindow("music")}
          className="flex items-center gap-2.5 min-w-0 flex-1 text-left group"
          title="Open Music App"
        >
          <ArtworkCover
            src={currentTrack?.cover}
            title={currentTrack?.title || "Music"}
            palette={currentTrack?.palette}
            className="w-11 h-11 rounded-[10px] shadow"
            iconClassName="w-5 h-5"
          />
          <div className="min-w-0 flex-1">
            <div className="text-[13px] font-semibold truncate group-hover:text-[#fa243c] transition-colors">
              {currentTrack ? currentTrack.title : "Music"}
            </div>
            <div className="text-[11px] opacity-65 truncate">
              {currentTrack ? currentTrack.artist : "Open Music to pick a song"}
            </div>
          </div>
        </button>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => openWindow("music")}
            aria-label="Expand Music Window"
            title="Open Full Music Player"
            className="p-1.5 rounded-full hover:bg-black/8 dark:hover:bg-white/12 opacity-75 hover:opacity-100"
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setMiniPlayerOpen(false)}
            aria-label="Close Mini Player"
            title="Close Mini Player (audio keeps playing)"
            className="p-1.5 rounded-full hover:bg-black/8 dark:hover:bg-white/12 opacity-75 hover:opacity-100"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <SeekBar currentTime={currentTime} duration={duration} onSeek={seek} />

      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={previousTrack}
            disabled={!currentTrack}
            aria-label="Previous track"
            className="p-1.5 rounded-full hover:bg-black/8 dark:hover:bg-white/12 disabled:opacity-35"
          >
            <SkipBack className="w-4 h-4 fill-current" />
          </button>
          <button
            type="button"
            onClick={togglePlayPause}
            disabled={!currentTrack}
            aria-label={isPlaying ? "Pause" : "Play"}
            className="w-8 h-8 rounded-full bg-[#fa243c] text-white flex items-center justify-center disabled:opacity-35"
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
            className="p-1.5 rounded-full hover:bg-black/8 dark:hover:bg-white/12 disabled:opacity-35"
          >
            <SkipForward className="w-4 h-4 fill-current" />
          </button>
        </div>

        <div className="flex items-center gap-1.5 w-24">
          <button
            type="button"
            onClick={toggleMute}
            aria-label={muted ? "Unmute" : "Mute"}
            className="p-1 rounded hover:bg-black/8 dark:hover:bg-white/12 opacity-70"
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
            aria-label="Mini player volume"
            onChange={(e) => setVolume(Number(e.target.value))}
            className="w-full accent-[#fa243c] h-1 cursor-pointer"
          />
        </div>
      </div>
    </aside>
  );
}
