import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { getAudioMuted, getAudioVolume, setAudioMuted, setAudioVolume } from '@/lib/storage';

export interface SongTrack {
  id: string;
  title: string;
  artist: string;
  mood: string;
  src: string;
}

export const HOUSE_SONGS: SongTrack[] = [
  {
    id: 'veediponidhi',
    title: 'Veediponidhi Okateley',
    artist: 'Vivek Sagar',
    mood: 'Warm & Nostalgic',
    src: 'https://res.cloudinary.com/bljeddkg/video/upload/ac_aac,br_96k/v1796321163/wom/songs/Veediponidhi_Okateley_-_Vivek_Sagar.m4a',
  },
  {
    id: 'farewell',
    title: 'Farewell',
    artist: 'Kirrak Party',
    mood: 'Campus Anthem',
    src: 'https://res.cloudinary.com/bljeddkg/video/upload/ac_aac,br_96k/v1796325165/wom/songs/Farewell_Full_Video_Song_Kirrak_Party_Video_Songs_Nikhil_Siddharth_Simran_Sharan_Koppisetty.m4a',
  },
];

type SfxKey = 'doorOpen' | 'footsteps' | 'doorCreak' | 'cameraMove';

interface AudioContextValue {
  songs: SongTrack[];
  currentSongIndex: number;
  currentSong: SongTrack;
  currentTime: number;
  duration: number;
  isMuted: boolean;
  volume: number;
  isPlaying: boolean;
  hasInteracted: boolean;
  hasSelectedSong: boolean;
  songPromptDismissed: boolean;
  isRoomLocked: boolean;
  setRoomLocked: (locked: boolean) => void;
  unlockAndStart: () => void;
  selectSong: (index: number) => void;
  togglePlayPause: () => void;
  nextSong: () => void;
  prevSong: () => void;
  seekTo: (seconds: number) => void;
  toggleMute: () => void;
  changeVolume: (next: number) => void;
  setRoomAudio: (roomKey: string | null) => void;
  playSfx: (sfx: SfxKey) => void;
  dismissSongPrompt: () => void;
  reopenSongPrompt: () => void;
}

const AudioContext = createContext<AudioContextValue | null>(null);

const NOSTALGIC_PROGRESSION = [
  [174.61, 220.0, 261.63, 329.63, 440.0],
  [196.0, 246.94, 293.66, 329.63, 392.0],
  [164.81, 196.0, 246.94, 293.66, 392.0],
  [220.0, 261.63, 329.63, 392.0, 523.25],
];

export function AudioProvider({ children }: { children: React.ReactNode }) {
  const [currentSongIndex, setCurrentSongIndex] = useState<number>(0);
  const [isMuted, setIsMutedState] = useState<boolean>(() => getAudioMuted());
  const [volume, setVolumeState] = useState<number>(() => getAudioVolume());
  const [hasInteracted, setHasInteracted] = useState<boolean>(false);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [duration, setDuration] = useState<number>(0);
  const [hasSelectedSong, setHasSelectedSong] = useState<boolean>(false);
  const [songPromptDismissed, setSongPromptDismissed] = useState<boolean>(false);
  const [isRoomLocked, setRoomLocked] = useState<boolean>(false);

  // One persistent Audio element ensures synchronous play() works reliably on iOS Safari & Android Chrome
  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const songIndexRef = useRef<number>(0);
  const shouldAutoPlayRef = useRef<boolean>(false);
  const errorStreakRef = useRef<number>(0);
  const pausedByHiddenRef = useRef<boolean>(false);

  const synthCtxRef = useRef<globalThis.AudioContext | null>(null);
  const synthMasterGainRef = useRef<GainNode | null>(null);
  const synthTimerRef = useRef<number | null>(null);
  const synthChordIdxRef = useRef<number>(0);
  const usingSynthFallbackRef = useRef<boolean>(false);

  const currentSong = HOUSE_SONGS[currentSongIndex] ?? HOUSE_SONGS[0];

  const stopSynth = useCallback(() => {
    if (synthTimerRef.current) {
      window.clearInterval(synthTimerRef.current);
      synthTimerRef.current = null;
    }
    if (synthCtxRef.current && synthCtxRef.current.state === 'running') {
      synthCtxRef.current.suspend().catch(() => {});
    }
  }, []);

  const playWarmNote = useCallback(
    (
      ctx: globalThis.AudioContext,
      dest: AudioNode,
      freq: number,
      delaySec: number,
      durSec: number,
      gainPeak: number,
    ) => {
      const now = ctx.currentTime + delaySec;
      const osc = ctx.createOscillator();
      const noteGain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);

      noteGain.gain.setValueAtTime(0.0001, now);
      noteGain.gain.linearRampToValueAtTime(gainPeak, now + 0.14);
      noteGain.gain.exponentialRampToValueAtTime(0.0008, now + durSec);

      osc.connect(noteGain);
      noteGain.connect(dest);
      osc.start(now);
      osc.stop(now + durSec + 0.05);
    },
    [],
  );

  const startSynthFallback = useCallback(() => {
    usingSynthFallbackRef.current = true;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof window.AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    if (!synthCtxRef.current) {
      const ctx = new AudioCtx();
      const master = ctx.createGain();
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 1150;

      master.gain.value = isMuted ? 0.0001 : Math.max(0.0001, volume * 0.24);
      filter.connect(master);
      master.connect(ctx.destination);

      synthCtxRef.current = ctx;
      synthMasterGainRef.current = master;

      const triggerBar = () => {
        if (document.hidden || !synthCtxRef.current || synthCtxRef.current.state !== 'running') {
          return;
        }
        const chord = NOSTALGIC_PROGRESSION[synthChordIdxRef.current % NOSTALGIC_PROGRESSION.length];
        synthChordIdxRef.current += 1;
        chord.forEach((freq, i) => {
          playWarmNote(ctx, filter, freq, i * 0.42, 3.6, i === 0 ? 0.18 : 0.11);
        });
      };

      triggerBar();
      synthTimerRef.current = window.setInterval(triggerBar, 3200);
    }

    if (synthCtxRef.current.state === 'suspended') {
      synthCtxRef.current.resume().catch(() => {});
    }
    setIsPlaying(true);
  }, [isMuted, playWarmNote, volume]);

  // Lazily create and wire persistent HTMLAudioElement once + pre-warm secondary tracks
  useEffect(() => {
    const audio = new Audio(HOUSE_SONGS[0].src);
    audio.preload = 'auto';
    audio.setAttribute('playsinline', 'true');
    audio.loop = HOUSE_SONGS.length === 1;
    audio.volume = volume;
    audio.muted = isMuted;
    audioElRef.current = audio;

    // Warm secondary song streams in browser cache so switching tracks starts instantaneously
    const warmers = HOUSE_SONGS.slice(1).map((song) => {
      const pre = new Audio(song.src);
      pre.preload = 'auto';
      pre.muted = true;
      return pre;
    });

    const onPlay = () => {
      usingSynthFallbackRef.current = false;
      setIsPlaying(true);
    };
    const onPlaying = () => {
      errorStreakRef.current = 0;
    };
    const onPause = () => {
      if (!usingSynthFallbackRef.current) {
        setIsPlaying(false);
      }
    };
    const onLoadedMetadata = () => {
      setDuration(Number.isFinite(audio.duration) ? audio.duration : 0);
    };
    const onTimeUpdate = () => {
      setCurrentTime(audio.currentTime || 0);
      if (Number.isFinite(audio.duration)) {
        setDuration(audio.duration);
      }
    };
    const onEnded = () => {
      const nextIdx = (songIndexRef.current + 1) % HOUSE_SONGS.length;
      songIndexRef.current = nextIdx;
      setCurrentSongIndex(nextIdx);
      audio.src = HOUSE_SONGS[nextIdx].src;
      audio.load();
      audio.play().catch(() => {});
    };
    const onError = () => {
      errorStreakRef.current += 1;
      if (errorStreakRef.current >= HOUSE_SONGS.length) {
        if (shouldAutoPlayRef.current) {
          startSynthFallback();
        }
      } else if (shouldAutoPlayRef.current) {
        const nextIdx = (songIndexRef.current + 1) % HOUSE_SONGS.length;
        songIndexRef.current = nextIdx;
        setCurrentSongIndex(nextIdx);
        audio.src = HOUSE_SONGS[nextIdx].src;
        audio.load();
        audio.play().catch(() => {});
      }
    };

    audio.addEventListener('play', onPlay);
    audio.addEventListener('playing', onPlaying);
    audio.addEventListener('pause', onPause);
    audio.addEventListener('loadedmetadata', onLoadedMetadata);
    audio.addEventListener('timeupdate', onTimeUpdate);
    audio.addEventListener('ended', onEnded);
    audio.addEventListener('error', onError);

    return () => {
      audio.pause();
      warmers.forEach((pre) => {
        pre.src = '';
      });
      audio.removeEventListener('play', onPlay);
      audio.removeEventListener('playing', onPlaying);
      audio.removeEventListener('pause', onPause);
      audio.removeEventListener('loadedmetadata', onLoadedMetadata);
      audio.removeEventListener('timeupdate', onTimeUpdate);
      audio.removeEventListener('ended', onEnded);
      audio.removeEventListener('error', onError);
    };
  }, []);

  useEffect(() => {
    setAudioMuted(isMuted);
    setAudioVolume(volume);
    if (audioElRef.current) {
      audioElRef.current.muted = isMuted;
      audioElRef.current.volume = volume;
    }
    if (synthMasterGainRef.current && synthCtxRef.current) {
      const target = isMuted ? 0.0001 : Math.max(0.0001, volume * 0.24);
      synthMasterGainRef.current.gain.setTargetAtTime(target, synthCtxRef.current.currentTime, 0.12);
    }
  }, [isMuted, volume]);

  const tryPlayCurrent = useCallback(() => {
    const audio = audioElRef.current;
    if (!audio) return;
    if (usingSynthFallbackRef.current) {
      startSynthFallback();
      return;
    }
    audio.muted = isMuted;
    audio.volume = volume;
    audio.play().catch(() => {});
  }, [isMuted, startSynthFallback, volume]);

  useEffect(() => {
    const handleVisibility = () => {
      const hidden = document.hidden;
      document.documentElement.setAttribute('data-tab-hidden', hidden ? 'true' : 'false');
      if (!hasInteracted) return;

      if (hidden) {
        if (audioElRef.current && !audioElRef.current.paused) {
          audioElRef.current.pause();
          pausedByHiddenRef.current = true;
        } else if (usingSynthFallbackRef.current && synthCtxRef.current?.state === 'running') {
          synthCtxRef.current.suspend().catch(() => {});
          pausedByHiddenRef.current = true;
        }
      } else if (pausedByHiddenRef.current) {
        pausedByHiddenRef.current = false;
        if (!isMuted) {
          tryPlayCurrent();
        }
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, [hasInteracted, isMuted, tryPlayCurrent]);

  // Synchronous swap & play right inside user gesture for iOS Safari & Android Chrome
  const selectSong = useCallback(
    (index: number) => {
      const normalized = ((index % HOUSE_SONGS.length) + HOUSE_SONGS.length) % HOUSE_SONGS.length;
      const track = HOUSE_SONGS[normalized];
      songIndexRef.current = normalized;
      setCurrentSongIndex(normalized);
      setHasInteracted(true);
      setHasSelectedSong(true);
      setSongPromptDismissed(true);
      setIsMutedState(false);
      shouldAutoPlayRef.current = true;
      usingSynthFallbackRef.current = false;
      stopSynth();
      setCurrentTime(0);

      const audio = audioElRef.current;
      if (audio) {
        if (audio.src !== track.src) {
          audio.src = track.src;
          audio.load();
        } else {
          audio.currentTime = 0;
        }
        audio.muted = false;
        audio.volume = volume;
        audio.play().catch(() => startSynthFallback());
      }
    },
    [startSynthFallback, stopSynth, volume],
  );

  const togglePlayPause = useCallback(() => {
    setHasInteracted(true);
    setHasSelectedSong(true);
    if (usingSynthFallbackRef.current) {
      if (isPlaying) {
        stopSynth();
        setIsPlaying(false);
      } else {
        setIsMutedState(false);
        startSynthFallback();
      }
      return;
    }

    const audio = audioElRef.current;
    if (!audio) return;
    if (audio.paused) {
      setIsMutedState(false);
      shouldAutoPlayRef.current = true;
      audio.muted = false;
      audio.volume = volume;
      audio.play().catch(() => startSynthFallback());
    } else {
      shouldAutoPlayRef.current = false;
      audio.pause();
    }
  }, [isPlaying, startSynthFallback, stopSynth, volume]);

  const nextSong = useCallback(() => {
    selectSong(songIndexRef.current + 1);
  }, [selectSong]);

  const prevSong = useCallback(() => {
    selectSong(songIndexRef.current - 1);
  }, [selectSong]);

  const seekTo = useCallback((seconds: number) => {
    if (!audioElRef.current) return;
    audioElRef.current.currentTime = Math.max(0, seconds);
    setCurrentTime(seconds);
  }, []);

  useEffect(() => {
    if (!('mediaSession' in navigator)) return;
    navigator.mediaSession.metadata = new MediaMetadata({
      title: currentSong.title,
      artist: currentSong.artist,
    });
    navigator.mediaSession.setActionHandler('play', () => togglePlayPause());
    navigator.mediaSession.setActionHandler('pause', () => togglePlayPause());
    navigator.mediaSession.setActionHandler('nexttrack', () => nextSong());
    navigator.mediaSession.setActionHandler('previoustrack', () => prevSong());
  }, [currentSong, nextSong, prevSong, togglePlayPause]);

  useEffect(() => {
    return () => {
      stopSynth();
      synthCtxRef.current?.close().catch(() => {});
    };
  }, [stopSynth]);

  const unlockAndStart = useCallback(() => {
    setHasInteracted(true);
    shouldAutoPlayRef.current = true;
    if (!isMuted) {
      tryPlayCurrent();
    }
  }, [isMuted, tryPlayCurrent]);

  const setRoomAudio = useCallback((_roomKey: string | null) => {}, []);

  const playSfx = useCallback(
    (sfx: SfxKey) => {
      if (!hasInteracted || isMuted) return;
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof window.AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      try {
        const ctx = synthCtxRef.current ?? new AudioCtx();
        synthCtxRef.current = ctx;
        if (ctx.state === 'suspended') {
          ctx.resume().catch(() => {});
        }
        if (sfx === 'doorOpen' || sfx === 'doorCreak') {
          playWarmNote(ctx, ctx.destination, 293.66, 0, 0.45, volume * 0.06);
          playWarmNote(ctx, ctx.destination, 440.0, 0.1, 0.6, volume * 0.06);
        }
      } catch {
        // Ignore audio context restriction
      }
    },
    [hasInteracted, isMuted, playWarmNote, volume],
  );

  const toggleMute = useCallback(() => {
    setIsMutedState((prev) => {
      const next = !prev;
      if (!next) {
        shouldAutoPlayRef.current = true;
        if (audioElRef.current) {
          audioElRef.current.muted = false;
          if (audioElRef.current.paused && hasSelectedSong) {
            audioElRef.current.play().catch(() => {});
          }
        }
      }
      return next;
    });
  }, [hasSelectedSong]);

  const changeVolume = useCallback((next: number) => {
    const clamped = Math.min(1, Math.max(0, next));
    setVolumeState(clamped);
    if (clamped > 0) {
      setIsMutedState(false);
    }
  }, []);

  const dismissSongPrompt = useCallback(() => {
    setSongPromptDismissed(true);
  }, []);

  const reopenSongPrompt = useCallback(() => {
    setSongPromptDismissed(false);
  }, []);

  return (
    <AudioContext.Provider
      value={{
        songs: HOUSE_SONGS,
        currentSongIndex,
        currentSong,
        currentTime,
        duration,
        isMuted,
        volume,
        isPlaying,
        hasInteracted,
        hasSelectedSong,
        songPromptDismissed,
        isRoomLocked,
        setRoomLocked,
        unlockAndStart,
        selectSong,
        togglePlayPause,
        nextSong,
        prevSong,
        seekTo,
        toggleMute,
        changeVolume,
        setRoomAudio,
        playSfx,
        dismissSongPrompt,
        reopenSongPrompt,
      }}
    >
      {children}
    </AudioContext.Provider>
  );
}

export function useAudio(): AudioContextValue {
  const ctx = useContext(AudioContext);
  if (!ctx) {
    throw new Error('useAudio must be used within an AudioProvider');
  }
  return ctx;
}
