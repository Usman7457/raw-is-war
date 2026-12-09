import { useEffect, useRef, useState } from 'react';
import { Play, Pause, Volume2, VolumeX, Music } from 'lucide-react';

export default function EntranceMusicPlayer({
  title,
  audioUrl,
  badgeLabel = 'Arena Entrance Theme',
  autoPlay = false,
}) {
  const audioRef = useRef(null);
  const userPausedRef = useRef(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState(0.7);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  // Clean up and optionally auto-start entrance/event theme when page mounts or audioUrl changes
  useEffect(() => {
    const audio = audioRef.current;
    userPausedRef.current = false;
    setIsPlaying(false);
    setCurrentTime(0);

    let active = true;
    let onUnlockHandler = null;

    const cleanupUnlock = () => {
      if (onUnlockHandler) {
        window.removeEventListener('click', onUnlockHandler);
        window.removeEventListener('keydown', onUnlockHandler);
        onUnlockHandler = null;
      }
    };

    const tryAutoPlay = async () => {
      if (!autoPlay || !audio || !audioUrl || userPausedRef.current || !active) return;
      try {
        audio.volume = volume;
        await audio.play();
        if (active) setIsPlaying(true);
      } catch {
        if (!active || onUnlockHandler) return;
        onUnlockHandler = () => {
          cleanupUnlock();
          if (active && !userPausedRef.current && audioRef.current) {
            audioRef.current.play().then(() => {
              if (active) setIsPlaying(true);
            }).catch(() => {});
          }
        };
        window.addEventListener('click', onUnlockHandler, { passive: true });
        window.addEventListener('keydown', onUnlockHandler, { passive: true });
      }
    };

    if (autoPlay && audioUrl) {
      tryAutoPlay();
    }

    return () => {
      active = false;
      cleanupUnlock();
      if (audio) {
        audio.pause();
      }
    };
  }, [audioUrl, autoPlay]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = volume;
    }
  }, [volume]);

  // Hide the player completely if no authorized audio exists
  if (!audioUrl) {
    return null;
  }

  const togglePlay = async () => {
    const audio = audioRef.current;
    if (!audio) return;

    if (isPlaying) {
      userPausedRef.current = true;
      audio.pause();
      setIsPlaying(false);
    } else {
      userPausedRef.current = false;
      try {
        await audio.play();
        setIsPlaying(true);
      } catch {
        setIsPlaying(false);
      }
    }
  };

  const formatTime = (sec) => {
    if (!sec || Number.isNaN(sec)) return '0:00';
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${String(s).padStart(2, '0')}`;
  };

  return (
    <div className="rounded-2xl border border-zinc-800 bg-gradient-to-r from-red-950/35 via-arena-charcoal to-arena-obsidian p-5 shadow-arena">
      <audio
        ref={audioRef}
        src={audioUrl}
        loop
        preload="metadata"
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        onTimeUpdate={() => setCurrentTime(audioRef.current?.currentTime || 0)}
        onLoadedMetadata={() => setDuration(audioRef.current?.duration || 0)}
        onEnded={() => setIsPlaying(false)}
      />

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={togglePlay}
            aria-label={isPlaying ? 'Pause music' : 'Play music'}
            aria-pressed={isPlaying}
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-red-600 text-white shadow-crimson transition hover:bg-red-500"
          >
            {isPlaying ? <Pause className="h-5 w-5" /> : <Play className="ml-0.5 h-5 w-5" />}
          </button>

          <div>
            <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.22em] text-amber-400">
              <Music className="h-3.5 w-3.5" aria-hidden="true" /> {badgeLabel}
            </p>
            <h3 className="mt-0.5 font-arena text-2xl tracking-wider text-white">
              {title || 'Arena Entrance Theme'}
            </h3>
            <p className="text-xs text-zinc-300" aria-live="polite">
              {formatTime(currentTime)} / {formatTime(duration)} &bull; {isPlaying ? 'Playing' : 'Paused (click play to listen)'}
            </p>
          </div>
        </div>

        {/* Volume Control */}
        <div className="flex items-center gap-3 rounded-xl border border-zinc-800 bg-arena-black/80 px-4 py-2.5">
          <button
            type="button"
            onClick={() => setVolume((v) => (v === 0 ? 0.7 : 0))}
            aria-label={volume === 0 ? 'Unmute audio' : 'Mute audio'}
            aria-pressed={volume === 0}
            className="text-zinc-300 hover:text-amber-300"
          >
            {volume === 0 ? <VolumeX className="h-4 w-4 text-red-400" /> : <Volume2 className="h-4 w-4 text-amber-400" />}
          </button>
          <input
            type="range"
            min="0"
            max="1"
            step="0.05"
            value={volume}
            onChange={(e) => setVolume(Number(e.target.value))}
            aria-label="Music volume"
            aria-valuetext={`${Math.round(volume * 100)}%`}
            className="h-1.5 w-28 cursor-pointer accent-red-600"
          />
          <span className="w-8 text-right text-[11px] font-semibold text-zinc-300">
            {Math.round(volume * 100)}%
          </span>
        </div>
      </div>
    </div>
  );
}
