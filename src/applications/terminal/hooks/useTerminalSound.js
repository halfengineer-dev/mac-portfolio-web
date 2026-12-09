import { useCallback, useRef } from "react";

export function useTerminalSound(enabled) {
  const ctxRef = useRef(null);

  const playTone = useCallback(
    (freq = 520, duration = 0.025, gainVal = 0.02) => {
      if (!enabled || typeof window === "undefined") return;
      try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        if (!ctxRef.current) ctxRef.current = new AudioCtx();
        const ctx = ctxRef.current;
        if (ctx.state === "suspended") ctx.resume().catch(() => {});
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.value = freq;
        gain.gain.value = gainVal;
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + duration);
      } catch {
        // Ignore Web Audio blocks
      }
    },
    [enabled]
  );

  const playKeyClick = useCallback(() => playTone(440, 0.014, 0.012), [playTone]);
  const playBell = useCallback(() => playTone(680, 0.08, 0.025), [playTone]);

  return { playKeyClick, playBell };
}
