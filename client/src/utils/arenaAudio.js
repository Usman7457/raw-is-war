// Background music controller for RAW IS WAR
// Plays sitewide Arena Theme ("Burn It To The Ground") across the website,
// automatically yielding whenever a Superstar or Event page has its own defined track active.

const BACKGROUND_TRACK_FILE = 'Nickelback - Burn It To The Ground (Audio) [youaretube.com].mp3';
export const BACKGROUND_TRACK_URL = `/audio/${encodeURIComponent(BACKGROUND_TRACK_FILE)}`;
export const BACKGROUND_TRACK_TITLE = 'Burn It To The Ground';

export function isSuperstarRoute(pathname = '') {
  return /^\/superstars\/[^/]+(\/)?$/i.test(String(pathname || ''));
}

export function isArenaThemeExcluded(pathname = '') {
  return /^\/admin(\/|$)/i.test(String(pathname || ''));
}

class ArenaAudioEngine {
  constructor() {
    this.audio = null;
    this.isPlaying = false;
    this.routeSuppressed = false;
    this.customTrackActive = false;
    this.userPaused = false;
    this.volume = 0.45;
    this.listeners = new Set();
    this.unlockAttached = false;
    this.handleGestureUnlock = this.handleGestureUnlock.bind(this);
  }

  get suppressed() {
    return this.routeSuppressed || this.customTrackActive;
  }

  notify() {
    const state = {
      isPlaying: this.isPlaying,
      suppressed: this.suppressed,
      volume: this.volume,
    };
    this.listeners.forEach((listener) => {
      try {
        listener(state);
      } catch {
        // Ignore subscriber errors
      }
    });
  }

  subscribe(listener) {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  attachUnlockListeners() {
    if (this.unlockAttached || typeof window === 'undefined') return;
    this.unlockAttached = true;
    window.addEventListener('pointerdown', this.handleGestureUnlock, { passive: true });
    window.addEventListener('click', this.handleGestureUnlock, { passive: true });
    window.addEventListener('touchend', this.handleGestureUnlock, { passive: true });
    window.addEventListener('keydown', this.handleGestureUnlock, { passive: true });
  }

  detachUnlockListeners() {
    if (!this.unlockAttached || typeof window === 'undefined') return;
    this.unlockAttached = false;
    window.removeEventListener('pointerdown', this.handleGestureUnlock);
    window.removeEventListener('click', this.handleGestureUnlock);
    window.removeEventListener('touchend', this.handleGestureUnlock);
    window.removeEventListener('keydown', this.handleGestureUnlock);
  }

  handleGestureUnlock() {
    if (typeof window === 'undefined') return;
    setTimeout(() => {
      if (this.userPaused || this.suppressed || isArenaThemeExcluded(window.location.pathname)) {
        this.detachUnlockListeners();
        return;
      }
      if (!this.isPlaying) {
        this.start();
      }
    }, 0);
  }

  init() {
    if (this.audio || typeof Audio === 'undefined') return this.audio;
    const audio = new Audio(BACKGROUND_TRACK_URL);
    audio.loop = true;
    audio.preload = 'auto';
    audio.volume = this.volume;

    audio.addEventListener('play', () => {
      this.isPlaying = true;
      this.detachUnlockListeners();
      this.notify();
    });

    audio.addEventListener('pause', () => {
      this.isPlaying = false;
      this.notify();
    });

    this.audio = audio;
    return this.audio;
  }

  setRoute(pathname) {
    const blocked = isArenaThemeExcluded(pathname);
    const changed = blocked !== this.routeSuppressed;
    this.routeSuppressed = blocked;
    if (this.suppressed) {
      this.detachUnlockListeners();
      this.stop({ byUser: false });
      if (changed) this.notify();
    } else {
      if (changed) this.notify();
      if (!this.userPaused && !this.isPlaying) {
        this.start();
      }
    }
  }

  setCustomThemeActive(active) {
    const next = Boolean(active);
    const changed = next !== this.customTrackActive;
    this.customTrackActive = next;
    if (this.suppressed) {
      this.detachUnlockListeners();
      this.stop({ byUser: false });
      if (changed) this.notify();
    } else {
      if (changed) this.notify();
      if (!this.userPaused && !this.isPlaying) {
        this.start();
      }
    }
  }

  setVolume(nextVolume) {
    const clamped = Math.max(0, Math.min(1, Number(nextVolume)));
    if (Number.isNaN(clamped)) return;
    this.volume = clamped;
    if (this.audio) {
      this.audio.volume = clamped;
    }
    this.notify();
  }

  start() {
    if (this.suppressed) {
      this.stop({ byUser: false });
      return false;
    }
    try {
      this.userPaused = false;
      const audio = this.init();
      if (!audio) return false;
      this.isPlaying = true;
      this.notify();
      const playPromise = audio.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          this.isPlaying = false;
          this.notify();
          if (!this.suppressed && !this.userPaused) {
            this.attachUnlockListeners();
          }
        });
      }
      return true;
    } catch {
      this.isPlaying = false;
      this.notify();
      return false;
    }
  }

  stop({ byUser = false } = {}) {
    if (byUser) {
      this.userPaused = true;
      this.detachUnlockListeners();
    }
    const wasPlaying = this.isPlaying;
    this.isPlaying = false;
    if (this.audio && !this.audio.paused) {
      this.audio.pause();
    }
    if (wasPlaying) {
      this.notify();
    }
  }

  toggle() {
    if (this.suppressed) {
      this.stop({ byUser: false });
      return false;
    }
    if (this.isPlaying) {
      this.stop({ byUser: true });
      return false;
    }
    return this.start();
  }
}

export const arenaAudio = new ArenaAudioEngine();
