let sharedCtx = null;

/**
 * Plays a very soft, non-intrusive macOS glass chime using Web Audio API.
 * Strictly optional and disabled by default.
 */
export function playSubtleMomentChime() {
  if (typeof window === "undefined") return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    if (!sharedCtx) {
      sharedCtx = new AudioCtx();
    }
    if (sharedCtx.state === "suspended") {
      sharedCtx.resume().catch(() => {});
    }

    const now = sharedCtx.currentTime;
    const master = sharedCtx.createGain();
    master.gain.setValueAtTime(0.0001, now);
    master.gain.exponentialRampToValueAtTime(0.045, now + 0.02);
    master.gain.exponentialRampToValueAtTime(0.0001, now + 0.36);
    master.connect(sharedCtx.destination);

    const osc1 = sharedCtx.createOscillator();
    osc1.type = "sine";
    osc1.frequency.setValueAtTime(880, now);
    osc1.frequency.exponentialRampToValueAtTime(1174.66, now + 0.09);
    osc1.connect(master);
    osc1.start(now);
    osc1.stop(now + 0.38);
  } catch {
    // Ignore autoplay restrictions or unsupported audio contexts
  }
}
