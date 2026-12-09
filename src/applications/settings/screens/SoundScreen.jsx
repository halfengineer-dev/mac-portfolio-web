import { Music, Volume2, VolumeX } from "lucide-react";
import { useAudioPlayback } from "../../music/hooks/useAudioPlayback";
import { useDesktopStore } from "../../../store/desktopStore";
import {
  SettingsGroup,
  SettingsHeroCard,
  SettingsRow,
  SettingsSliderRow,
  SettingsToggleRow,
} from "../components/SettingsPrimitives";

function playPreviewChime(volume = 55) {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const master = ctx.createGain();
    master.gain.value = Math.max(0.02, (volume / 100) * 0.14);
    master.connect(ctx.destination);

    [523.25, 659.25, 783.99].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = freq;
      const start = ctx.currentTime + idx * 0.04;
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(0.3, start + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.45);
      osc.connect(gain);
      gain.connect(master);
      osc.start(start);
      osc.stop(start + 0.5);
    });
    setTimeout(() => ctx.close().catch(() => {}), 700);
  } catch {
    // ignore Web Audio errors
  }
}

export default function SoundScreen() {
  const openWindow = useDesktopStore((s) => s.openWindow);
  const {
    currentTrack,
    isPlaying: musicPlaying,
    muted: musicMuted,
    volume: musicVolume,
    togglePlayPause: toggleMusicPlaying,
    toggleMute: toggleMusicMuted,
    setVolume: setMusicVolume,
  } = useAudioPlayback();
  const startupSoundEnabled = useDesktopStore((s) => s.startupSoundEnabled);
  const setStartupSoundEnabled = useDesktopStore((s) => s.setStartupSoundEnabled);
  const uiSoundsEnabled = useDesktopStore((s) => s.uiSoundsEnabled);
  const setUiSoundsEnabled = useDesktopStore((s) => s.setUiSoundsEnabled);
  const notificationSounds = useDesktopStore((s) => s.notificationSounds);
  const setNotificationSounds = useDesktopStore((s) => s.setNotificationSounds);

  return (
    <div className="space-y-4">
      <SettingsHeroCard
        iconId="sound"
        title="Sound"
        subtitle="Manage the Web Audio ambient harmonic synth, startup chime, and notification sound effects."
      />

      <SettingsGroup title="Music & Audio Output">
        <SettingsRow
          title={currentTrack ? (musicPlaying ? `Playing: ${currentTrack.title}` : `Paused: ${currentTrack.title}`) : "Music Player"}
          subtitle={currentTrack ? `${currentTrack.artist} — ${currentTrack.album}` : "Open Music app to play local tracks"}
          right={
            <div className="flex items-center gap-2">
              {currentTrack && (
                <button
                  type="button"
                  onClick={toggleMusicPlaying}
                  className="px-3 py-1 rounded-[7px] bg-[#fa243c] text-white text-[12px] font-medium inline-flex items-center gap-1.5"
                >
                  <Music className="w-3.5 h-3.5" />
                  <span>{musicPlaying ? "Pause" : "Play"}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => openWindow("music")}
                className="px-3 py-1 rounded-[7px] bg-black/[0.06] dark:bg-white/[0.1] text-[12px] font-medium"
              >
                Open Music
              </button>
            </div>
          }
        />
        <SettingsSliderRow
          title="Output Volume"
          value={musicMuted ? 0 : musicVolume}
          min={0}
          max={100}
          unit="%"
          onChange={setMusicVolume}
        />
        <SettingsToggleRow
          title="Mute Output"
          checked={musicMuted}
          onChange={toggleMusicMuted}
        />
      </SettingsGroup>

      <SettingsGroup title="System Sound Effects">
        <SettingsToggleRow
          title="Play Sound on Startup"
          subtitle="Subtle Web Audio startup chord during boot screen"
          checked={startupSoundEnabled}
          onChange={() => setStartupSoundEnabled(!startupSoundEnabled)}
        />
        <SettingsToggleRow
          title="Play Notification Sounds"
          checked={notificationSounds}
          onChange={() => setNotificationSounds(!notificationSounds)}
        />
        <SettingsToggleRow
          title="Play User Interface Sound Effects"
          checked={uiSoundsEnabled}
          onChange={() => setUiSoundsEnabled(!uiSoundsEnabled)}
        />
        <SettingsRow
          title="Preview System Chime"
          subtitle="Plays a gentle Web Audio triad at current volume"
          right={
            <button
              type="button"
              onClick={() => playPreviewChime(musicMuted ? 0 : musicVolume)}
              className="px-3 py-1 rounded-[7px] bg-black/[0.06] dark:bg-white/[0.1] hover:bg-[var(--accent-primary)] hover:text-white text-[12px] font-medium inline-flex items-center gap-1.5 transition-colors"
            >
              {musicMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
              <span>Test Chime</span>
            </button>
          }
        />
      </SettingsGroup>
    </div>
  );
}
