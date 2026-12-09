import { checkAudioFormatSupport } from "./musicLibrary.js";

/**
 * Centralized singleton audio engine using a single persistent HTMLAudioElement.
 * Lives outside React components so playback survives window close, minimize,
 * app switching, and mini-player toggles.
 */
class CentralizedAudioEngine {
  constructor() {
    this.audio = null;
    this.currentSrc = null;
    this.listeners = new Set();
    this.pendingSeek = null;
    this.lastEmitTime = 0;
  }

  _ensureAudio() {
    if (this.audio) return this.audio;
    if (typeof Audio === "undefined") return null;

    const audio = new Audio();
    audio.preload = "metadata";
    audio.crossOrigin = "anonymous";

    audio.addEventListener("loadedmetadata", () => {
      if (this.pendingSeek !== null && Number.isFinite(audio.duration) && audio.duration > 0) {
        const clamped = Math.max(0, Math.min(audio.duration, this.pendingSeek));
        audio.currentTime = clamped;
        this.pendingSeek = null;
      }
      this._emit({
        type: "loadedmetadata",
        duration: Number.isFinite(audio.duration) ? audio.duration : null,
        currentTime: audio.currentTime || 0,
      });
    });

    audio.addEventListener("durationchange", () => {
      this._emit({
        type: "durationchange",
        duration: Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : null,
      });
    });

    audio.addEventListener("timeupdate", () => {
      const now = Date.now();
      if (now - this.lastEmitTime < 120 && !audio.paused) return;
      this.lastEmitTime = now;
      this._emit({
        type: "timeupdate",
        currentTime: audio.currentTime || 0,
        duration: Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : null,
      });
    });

    audio.addEventListener("play", () => {
      this._emit({ type: "play" });
    });

    audio.addEventListener("pause", () => {
      this._emit({ type: "pause", currentTime: audio.currentTime || 0 });
    });

    audio.addEventListener("waiting", () => {
      this._emit({ type: "waiting" });
    });

    audio.addEventListener("canplay", () => {
      this._emit({ type: "canplay" });
    });

    audio.addEventListener("ended", () => {
      this._emit({ type: "ended" });
    });

    audio.addEventListener("error", () => {
      const code = audio.error?.code;
      let message = "Unable to play this audio file.";
      if (code === 1) message = "Audio loading was aborted.";
      else if (code === 2) message = "Network interruption while loading audio.";
      else if (code === 3) message = "Audio file could not be decoded (corrupted or invalid stream).";
      else if (code === 4) {
        message = "Audio file is missing or its format is unsupported by your browser.";
      }
      this._emit({ type: "error", message, code });
    });

    this.audio = audio;
    return audio;
  }

  subscribe(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  _emit(event) {
    this.listeners.forEach((fn) => {
      try {
        fn(event);
      } catch {
        // Keep engine resilient
      }
    });
  }

  setVolume(volumePercent, muted) {
    const audio = this._ensureAudio();
    if (!audio) return;
    const clamped = Math.max(0, Math.min(100, Number(volumePercent) || 0));
    audio.volume = clamped / 100;
    audio.muted = Boolean(muted);
  }

  async loadAndPlay(track, { autoplay = true, startTime = 0 } = {}) {
    if (!track || !track.hasValidSrc || !track.src) {
      this._emit({
        type: "error",
        message: "This track does not have a valid audio file path.",
      });
      return false;
    }

    const formatCheck = checkAudioFormatSupport(track.src);
    if (!formatCheck.supported) {
      this._emit({ type: "error", message: formatCheck.reason });
      return false;
    }

    const audio = this._ensureAudio();
    if (!audio) return false;

    const targetUrl = encodeURI(track.src);
    const sameSrc = this.currentSrc === targetUrl;

    if (!sameSrc) {
      this.currentSrc = targetUrl;
      this.pendingSeek = startTime > 0 ? startTime : null;
      audio.src = targetUrl;
      audio.load();
    } else if (startTime >= 0) {
      if (audio.readyState >= 1 && Number.isFinite(audio.duration) && audio.duration > 0) {
        audio.currentTime = Math.max(0, Math.min(audio.duration, startTime));
      } else {
        this.pendingSeek = startTime;
      }
    }

    this._updateMediaSession(track);

    if (!autoplay) {
      return true;
    }

    return this.play();
  }

  async play() {
    const audio = this._ensureAudio();
    if (!audio || !this.currentSrc) return false;

    try {
      await audio.play();
      this._setMediaSessionPlaybackState("playing");
      return true;
    } catch (err) {
      if (err?.name === "NotAllowedError") {
        this._emit({
          type: "autoplay_blocked",
          message: "Browser blocked playback until you click Play.",
        });
      } else if (err?.name === "AbortError") {
        // Track switched mid-load; safe to ignore
        return false;
      } else {
        this._emit({
          type: "error",
          message: err?.message || "Playback failed. Check the audio file and try again.",
        });
      }
      return false;
    }
  }

  pause() {
    const audio = this._ensureAudio();
    if (!audio) return;
    audio.pause();
    this._setMediaSessionPlaybackState("paused");
  }

  seek(seconds) {
    const audio = this._ensureAudio();
    if (!audio) return 0;
    const target = Math.max(0, Number(seconds) || 0);
    if (Number.isFinite(audio.duration) && audio.duration > 0) {
      const clamped = Math.min(audio.duration, target);
      audio.currentTime = clamped;
      this._emit({ type: "timeupdate", currentTime: clamped, duration: audio.duration });
      return clamped;
    }
    this.pendingSeek = target;
    return target;
  }

  getSnapshot() {
    if (!this.audio) {
      return { currentTime: 0, duration: null, paused: true };
    }
    return {
      currentTime: this.audio.currentTime || 0,
      duration:
        Number.isFinite(this.audio.duration) && this.audio.duration > 0
          ? this.audio.duration
          : null,
      paused: this.audio.paused,
    };
  }

  registerMediaSessionHandlers(handlers) {
    if (typeof navigator === "undefined" || !("mediaSession" in navigator)) return;
    try {
      navigator.mediaSession.setActionHandler("play", handlers.onPlay || null);
      navigator.mediaSession.setActionHandler("pause", handlers.onPause || null);
      navigator.mediaSession.setActionHandler("previoustrack", handlers.onPrevious || null);
      navigator.mediaSession.setActionHandler("nexttrack", handlers.onNext || null);
      navigator.mediaSession.setActionHandler("seekto", (details) => {
        if (typeof details.seekTime === "number") handlers.onSeek?.(details.seekTime);
      });
    } catch {
      // Some browsers restrict specific MediaSession actions
    }
  }

  _updateMediaSession(track) {
    if (typeof navigator === "undefined" || !("mediaSession" in navigator)) return;
    if (typeof MediaMetadata === "undefined") return;
    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: track.title,
        artist: track.artist,
        album: track.album,
        artwork: track.cover ? [{ src: track.cover, sizes: "512x512" }] : [],
      });
    } catch {
      // ignore
    }
  }

  _setMediaSessionPlaybackState(state) {
    if (typeof navigator === "undefined" || !("mediaSession" in navigator)) return;
    try {
      navigator.mediaSession.playbackState = state;
    } catch {
      // ignore
    }
  }
}

export const audioEngine = new CentralizedAudioEngine();
