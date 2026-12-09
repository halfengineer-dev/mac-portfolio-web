import { useState } from "react";
import { Cast, Check, Keyboard, Pause, Play, Volume2, VolumeX } from "lucide-react";
import { useAudioPlayback } from "../../../applications/music/hooks/useAudioPlayback";
import { useDesktopStore } from "../../../store/desktopStore";
import { FocusMoonGlyph } from "../../ui/SystemIcons";
import SystemSlider from "../../ui/SystemSlider";

export default function FocusControls() {
  const [showMirrorList, setShowMirrorList] = useState(false);

  const focusMode = useDesktopStore((s) => s.focusMode);
  const setFocusMode = useDesktopStore((s) => s.setFocusMode);

  const screenMirroring = useDesktopStore((s) => s.screenMirroring);
  const setScreenMirroring = useDesktopStore((s) => s.setScreenMirroring);

  const keyboardBrightness = useDesktopStore((s) => s.keyboardBrightness);
  const setKeyboardBrightness = useDesktopStore((s) => s.setKeyboardBrightness);

  const openWindow = useDesktopStore((s) => s.openWindow);
  const closeControlCenter = useDesktopStore((s) => s.closeControlCenter);

  const {
    currentTrack,
    isPlaying,
    volume: musicVolume,
    muted: musicMuted,
    togglePlayPause,
    setVolume: setMusicVolume,
    toggleMute: toggleMusicMuted,
  } = useAudioPlayback();

  return (
    <div className="space-y-2.5">
      {/* Focus + Screen Mirroring + Keyboard */}
      <div data-cc-tile className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => setFocusMode("dnd")}
          aria-pressed={focusMode !== "off"}
          className={`os-widget-card rounded-[18px] p-3 flex items-center gap-2.5 text-left transition-colors ${
            focusMode !== "off" ? "!bg-[#5e5ce6] text-white" : ""
          }`}
        >
          <span
            className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${
              focusMode !== "off"
                ? "bg-white/25 text-white"
                : "bg-black/10 dark:bg-white/15"
            }`}
          >
            <FocusMoonGlyph active={focusMode !== "off"} className="w-3.5 h-3.5" />
          </span>
          <div className="min-w-0">
            <div className="text-[12px] font-semibold leading-tight">Focus</div>
            <div className="text-[10.5px] opacity-75 truncate">
              {focusMode === "off"
                ? "Off"
                : focusMode === "dnd"
                ? "Do Not Disturb"
                : focusMode === "work"
                ? "Deep Work"
                : focusMode === "personal"
                ? "Personal"
                : focusMode === "sleep"
                ? "Sleep"
                : "Coding Flow"}
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setShowMirrorList((v) => !v)}
          aria-expanded={showMirrorList}
          className={`os-widget-card rounded-[18px] p-3 flex items-center gap-2.5 text-left transition-colors ${
            screenMirroring ? "!bg-[#007aff] text-white" : ""
          }`}
        >
          <span
            className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${
              screenMirroring
                ? "bg-white/25 text-white"
                : "bg-black/10 dark:bg-white/15"
            }`}
          >
            <Cast className="w-3.5 h-3.5" />
          </span>
          <div className="min-w-0">
            <div className="text-[12px] font-semibold leading-tight truncate">
              Mirroring
            </div>
            <div className="text-[10.5px] opacity-75 truncate">
              {screenMirroring || "Off"}
            </div>
          </div>
        </button>
      </div>

      {showMirrorList && (
        <div className="os-widget-card rounded-[14px] p-2 space-y-1 text-[11.5px]">
          <div className="px-2 py-0.5 text-[10.5px] opacity-60 font-medium">
            Simulated Displays
          </div>
          {["Studio Display (5K)", "Living Room Apple TV"].map((target) => (
            <button
              key={target}
              type="button"
              onClick={() => setScreenMirroring(target)}
              className="w-full flex items-center justify-between px-2 py-1.5 rounded-[8px] hover:bg-black/7 dark:hover:bg-white/10"
            >
              <span>{target}</span>
              {screenMirroring === target && <Check className="w-3.5 h-3.5 text-[#007aff]" />}
            </button>
          ))}
        </div>
      )}

      {/* Keyboard Brightness + Sound */}
      <div data-cc-tile className="os-widget-card rounded-[18px] p-3.5 space-y-3">
        <SystemSlider
          label="Keyboard Brightness"
          rightLabel={`${keyboardBrightness}%`}
          min={0}
          max={100}
          value={keyboardBrightness}
          onChange={setKeyboardBrightness}
          icon={<Keyboard className="w-3.5 h-3.5" />}
        />

        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[11px] font-medium opacity-80 gap-2">
            <button
              type="button"
              onClick={() => {
                closeControlCenter();
                openWindow("music");
              }}
              className="truncate hover:underline text-left"
            >
              {currentTrack ? `${currentTrack.title} · ${currentTrack.artist}` : "Sound"}
            </button>
            <div className="flex items-center gap-2 shrink-0">
              {currentTrack && (
                <button
                  type="button"
                  onClick={togglePlayPause}
                  aria-label={isPlaying ? "Pause music" : "Play music"}
                  className="p-1 rounded-full bg-black/8 dark:bg-white/12 hover:bg-[#fa243c] hover:text-white"
                >
                  {isPlaying ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                </button>
              )}
              <button
                type="button"
                onClick={toggleMusicMuted}
                className="text-[10.5px] text-[#007aff] hover:underline"
              >
                {musicMuted ? "Unmute" : "Mute"}
              </button>
            </div>
          </div>
          <SystemSlider
            label=""
            min={0}
            max={100}
            value={musicMuted ? 0 : musicVolume}
            onChange={setMusicVolume}
            icon={
              musicMuted ? (
                <VolumeX className="w-3.5 h-3.5" />
              ) : (
                <Volume2 className="w-3.5 h-3.5" />
              )
            }
          />
        </div>
      </div>
    </div>
  );
}
