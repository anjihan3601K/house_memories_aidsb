import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Volume2, VolumeX } from 'lucide-react';
import { useAudio } from '@/hooks/useAudio';

const NOTE_COLORS = ['var(--flame)', 'var(--bubblegum)', 'var(--sun)', 'var(--flame)'];

interface FloatingNote {
  id: number;
  x: number;
  dx: number;
  dy: number;
  rot: number;
  dur: number;
  sway: number;
  size: number;
  color: string;
  kind: 0 | 1;
}

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec <= 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

function NoteIcon({ kind, size }: { kind: 0 | 1; size: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="currentColor" aria-hidden="true">
      {kind === 0 ? (
        <>
          <circle cx="7" cy="18" r="3.4" />
          <path
            d="M9.4 18V4.4l9.2-2.2V15"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="16" cy="16" r="3.4" />
        </>
      ) : (
        <>
          <circle cx="8" cy="18" r="3.6" />
          <path
            d="M10.6 18V3.5c3.6.6 6.4 2.8 6.4 6.2"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      )}
    </svg>
  );
}

export function MusicDock() {
  const { pathname } = useLocation();
  const {
    songs,
    currentSongIndex,
    currentSong,
    currentTime,
    duration,
    isMuted,
    volume,
    isPlaying,
    selectSong,
    togglePlayPause,
    nextSong,
    prevSong,
    seekTo,
    toggleMute,
    changeVolume,
  } = useAudio();

  const [open, setOpen] = useState(false);
  const [showList, setShowList] = useState(false);
  const [notes, setNotes] = useState<FloatingNote[]>([]);
  const containerRef = useRef<HTMLDivElement>(null);
  const noteIdRef = useRef(0);

  // Floating rising musical notes whenever song plays (exact wallofmemories.page effect)
  useEffect(() => {
    if (!isPlaying || isMuted) return;
    const spawn = () => {
      const next: FloatingNote = {
        id: ++noteIdRef.current,
        x: (Math.random() - 0.5) * 34,
        dx: (Math.random() - 0.5) * 60,
        dy: -(170 + 120 * Math.random()),
        rot: (Math.random() - 0.5) * 70,
        dur: 2.2 + 1.2 * Math.random(),
        sway: 0.9 + 0.8 * Math.random(),
        size: 16 + 14 * Math.random(),
        color: NOTE_COLORS[Math.floor(Math.random() * NOTE_COLORS.length)],
        kind: Math.random() < 0.5 ? 0 : 1,
      };
      setNotes((prev) => [...prev.slice(-15), next]);
    };
    spawn();
    const timer = window.setInterval(spawn, 240);
    return () => window.clearInterval(timer);
  }, [isPlaying, isMuted]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  if (pathname === '/') return null;

  const seekPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  return (
    <div
      ref={containerRef}
      className="fixed bottom-[max(1rem,env(safe-area-inset-bottom))] right-3 z-40 sm:bottom-8 sm:right-8"
    >
      {open && (
        <>
          <button
            type="button"
            aria-label="Close music player"
            tabIndex={-1}
            onClick={() => setOpen(false)}
            className="fixed inset-0 z-40 sm:hidden"
          />

          <div
            role="dialog"
            aria-label="Music player"
            className="fixed inset-x-3 bottom-[max(1rem,env(safe-area-inset-bottom))] z-50 mx-auto max-w-[360px] sm:inset-x-auto sm:bottom-8 sm:right-8 sm:w-[340px]"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute right-10 top-0 h-0 w-0"
            >
              {notes.map((n) => (
                <span
                  key={n.id}
                  className="anim-note absolute block"
                  style={
                    {
                      left: n.x,
                      bottom: 0,
                      color: n.color,
                      '--dx': `${n.dx}px`,
                      '--dy': `${n.dy}px`,
                      '--rot': `${n.rot}deg`,
                      '--dur': `${n.dur}s`,
                    } as React.CSSProperties
                  }
                  onAnimationEnd={() => setNotes((prev) => prev.filter((item) => item.id !== n.id))}
                >
                  <span
                    className="anim-sway block"
                    style={{ '--sway': `${n.sway}s` } as React.CSSProperties}
                  >
                    <NoteIcon kind={n.kind} size={n.size} />
                  </span>
                </span>
              ))}
            </div>

            <div className="max-h-[88dvh] overflow-y-auto rounded-[26px] border-[2.5px] border-[#0e0e2c] bg-white shadow-[0_6px_0_0_#0e0e2c,0_18px_40px_rgba(14,14,44,0.22)]">
              {/* Bubblegum Vinyl Header */}
              <div className="rounded-t-[23px] border-b-[2.5px] border-[#0e0e2c] bg-[#ff86b8] px-3.5 pb-3 pt-2">
                <span
                  aria-hidden="true"
                  className="mx-auto mb-1.5 block h-1 w-9 rounded-full bg-[#0e0e2c]/30"
                />
                <div className="flex items-center gap-3">
                  <div
                    className="anim-spin relative h-12 w-12 shrink-0 rounded-full border-2 border-[#0e0e2c] bg-[repeating-radial-gradient(circle,#14143a_0_2px,#26265a_2px_4px)]"
                    style={{ animationPlayState: isPlaying && !isMuted ? 'running' : 'paused' }}
                  >
                    <span className="absolute inset-[30%] rounded-full border-2 border-[#0e0e2c] bg-[#ffd93b]" />
                    <span className="absolute inset-[45%] rounded-full bg-[#0e0e2c]" />
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="truncate font-display text-base font-extrabold leading-tight tracking-tight text-[#0e0e2c]">
                      {currentSong.title}
                    </p>
                    <p className="truncate text-xs font-semibold text-[#0e0e2c]/75">
                      {currentSong.artist}
                    </p>
                  </div>

                  <button
                    type="button"
                    aria-label="Close music player"
                    onClick={() => setOpen(false)}
                    className="grid h-10 w-10 shrink-0 place-items-center rounded-full border-2 border-[#0e0e2c] bg-white text-[#0e0e2c] shadow-[0_3px_0_0_#0e0e2c] active:translate-y-0.5 active:shadow-none"
                  >
                    <svg
                      viewBox="0 0 24 24"
                      className="h-4 w-4"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="3"
                      strokeLinecap="round"
                      aria-hidden="true"
                    >
                      <path d="M6 9l6 6 6-6" />
                    </svg>
                  </button>
                </div>
              </div>

              {/* Controls Body */}
              <div className="px-4 pb-4 pt-3">
                <input
                  type="range"
                  className="wom-seek block"
                  min={0}
                  max={duration || 0}
                  step={0.1}
                  value={currentTime}
                  aria-label="Seek"
                  style={{ '--p': `${seekPct}%` } as React.CSSProperties}
                  onChange={(e) => seekTo(Number(e.target.value))}
                />

                <div className="mt-1 flex justify-between text-[11px] font-bold tabular-nums text-[#4b4b63]">
                  <span>{formatTime(currentTime)}</span>
                  <span>{formatTime(duration)}</span>
                </div>

                <div className="mt-1.5 grid grid-cols-[2.75rem_1fr_2.75rem] items-center">
                  <button
                    type="button"
                    aria-label={showList ? 'Hide song list' : 'Show song list'}
                    aria-expanded={showList}
                    onClick={() => setShowList((v) => !v)}
                    className={`grid h-11 w-11 place-items-center rounded-full border-2 border-[#0e0e2c] transition-colors ${
                      showList ? 'bg-[#ffd3e6]' : 'bg-white hover:bg-[#f1f3f9]'
                    }`}
                  >
                    <svg
                      viewBox="0 0 24 24"
                      className="h-5 w-5 text-[#0e0e2c]"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.6"
                      strokeLinecap="round"
                      aria-hidden="true"
                    >
                      <path d="M4 7h16M4 12h16M4 17h9" />
                    </svg>
                  </button>

                  <div className="flex items-center justify-center gap-3">
                    <button
                      type="button"
                      aria-label="Previous song"
                      onClick={prevSong}
                      className="grid h-11 w-11 place-items-center rounded-full border-2 border-[#0e0e2c] bg-white text-[#0e0e2c] shadow-[0_3px_0_0_#0e0e2c] transition-transform active:translate-y-0.5 active:shadow-none"
                    >
                      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden="true">
                        <path d="M18 6.2v11.6a.9.9 0 0 1-1.4.75l-8-5.8a.9.9 0 0 1 0-1.5l8-5.8A.9.9 0 0 1 18 6.2z" />
                        <rect x="4.9" y="5.5" width="2.6" height="13" rx="1.1" />
                      </svg>
                    </button>

                    <button
                      type="button"
                      aria-label={isPlaying && !isMuted ? 'Pause' : 'Play'}
                      onClick={togglePlayPause}
                      className="grid h-14 w-14 place-items-center rounded-full border-[2.5px] border-[#0e0e2c] bg-[#0e0e2c] text-white shadow-[0_4px_0_0_#ff86b8] transition-transform active:translate-y-1 active:shadow-none"
                    >
                      {isPlaying && !isMuted ? (
                        <svg viewBox="0 0 24 24" className="h-6 w-6" fill="currentColor" aria-hidden="true">
                          <rect x="6" y="5" width="4.5" height="14" rx="1.6" />
                          <rect x="13.5" y="5" width="4.5" height="14" rx="1.6" />
                        </svg>
                      ) : (
                        <svg viewBox="0 0 24 24" className="h-6 w-6" fill="currentColor" aria-hidden="true">
                          <path d="M8 5.5v13a1 1 0 0 0 1.5.86l10-6.5a1 1 0 0 0 0-1.72l-10-6.5A1 1 0 0 0 8 5.5z" />
                        </svg>
                      )}
                    </button>

                    <button
                      type="button"
                      aria-label="Next song"
                      onClick={nextSong}
                      className="grid h-11 w-11 place-items-center rounded-full border-2 border-[#0e0e2c] bg-white text-[#0e0e2c] shadow-[0_3px_0_0_#0e0e2c] transition-transform active:translate-y-0.5 active:shadow-none"
                    >
                      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden="true">
                        <path d="M6 6.2v11.6a.9.9 0 0 0 1.4.75l8-5.8a.9.9 0 0 0 0-1.5l-8-5.8A.9.9 0 0 0 6 6.2z" />
                        <rect x="16.5" y="5.5" width="2.6" height="13" rx="1.1" />
                      </svg>
                    </button>
                  </div>

                  <span className="text-right text-[11px] font-extrabold tabular-nums text-[#4b4b63]">
                    {currentSongIndex + 1}/{songs.length}
                  </span>
                </div>

                {/* Volume Row */}
                <div className="mt-3 flex items-center gap-2 border-t-2 border-dashed border-[#0e0e2c]/15 pt-2.5">
                  <button
                    type="button"
                    onClick={toggleMute}
                    aria-label={isMuted ? 'Unmute' : 'Mute'}
                    className="grid h-7 w-7 shrink-0 place-items-center rounded-full border-2 border-[#0e0e2c] bg-[#fff8ec] text-[#0e0e2c]"
                  >
                    {isMuted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
                  </button>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={isMuted ? 0 : volume}
                    onChange={(e) => changeVolume(Number(e.target.value))}
                    aria-label="Volume"
                    className="w-full accent-[#ff86b8]"
                  />
                  <span className="w-8 text-right text-[10px] font-extrabold tabular-nums text-[#4b4b63]">
                    {isMuted ? '0%' : `${Math.round(volume * 100)}%`}
                  </span>
                </div>

                {showList && (
                  <ul className="mt-3 max-h-[156px] space-y-1 overflow-y-auto border-t-2 border-dashed border-[#0e0e2c]/20 pt-2">
                    {songs.map((song, idx) => {
                      const active = idx === currentSongIndex;
                      return (
                        <li key={song.id}>
                          <button
                            type="button"
                            aria-current={active ? 'true' : undefined}
                            onClick={() => (active ? togglePlayPause() : selectSong(idx))}
                            className={`flex min-h-11 w-full items-center gap-2.5 rounded-xl px-2.5 py-1 text-left transition-colors ${
                              active ? 'bg-[#ffd3e6]' : 'hover:bg-[#f1f3f9]'
                            }`}
                          >
                            <span className="grid w-5 shrink-0 place-items-center text-[11px] font-bold tabular-nums text-[#4b4b63]">
                              {active && isPlaying && !isMuted ? (
                                <span className="flex h-3.5 items-end gap-[2px]">
                                  {[0, 0.2, 0.4].map((delay) => (
                                    <span
                                      key={delay}
                                      className="anim-eq w-[3px] rounded-full bg-[#0e0e2c]"
                                      style={{ height: '100%', animationDelay: `${delay}s` }}
                                    />
                                  ))}
                                </span>
                              ) : (
                                idx + 1
                              )}
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-[13px] font-bold leading-tight text-[#0e0e2c]">
                                {song.title}
                              </span>
                              <span className="block truncate text-[11px] font-semibold text-[#4b4b63]">
                                {song.artist}
                              </span>
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </div>
          </div>
        </>
      )}

      {!open && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-6 right-6 h-0 w-0 sm:bottom-7 sm:right-7"
        >
          {notes.map((n) => (
            <span
              key={n.id}
              className="anim-note absolute block"
              style={
                {
                  left: n.x,
                  bottom: 0,
                  color: n.color,
                  '--dx': `${n.dx}px`,
                  '--dy': `${n.dy}px`,
                  '--rot': `${n.rot}deg`,
                  '--dur': `${n.dur}s`,
                } as React.CSSProperties
              }
              onAnimationEnd={() => setNotes((prev) => prev.filter((item) => item.id !== n.id))}
            >
              <span
                className="anim-sway block"
                style={{ '--sway': `${n.sway}s` } as React.CSSProperties}
              >
                <NoteIcon kind={n.kind} size={n.size} />
              </span>
            </span>
          ))}
        </div>
      )}

      {/* Bubblegum Tactile Music Pill */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? 'Close music player' : 'Open music player'}
        aria-expanded={open}
        className={`group relative grid h-12 w-12 place-items-center rounded-full border-[2.5px] border-[#0e0e2c] bg-[#ff86b8] text-[#0e0e2c] shadow-[0_5px_0_0_#0e0e2c] transition-[transform,box-shadow,opacity] duration-150 hover:-translate-y-0.5 hover:shadow-[0_7px_0_0_#0e0e2c] active:translate-y-1 active:shadow-[0_1px_0_0_#0e0e2c] sm:h-14 sm:w-14 ${
          open ? 'pointer-events-none scale-75 opacity-0' : ''
        }`}
      >
        {isPlaying && !isMuted && (
          <span
            aria-hidden="true"
            className="anim-ring absolute inset-0 rounded-full border-[2.5px] border-[#ff86b8]"
          />
        )}
        {isPlaying && !isMuted ? (
          <span className="flex h-6 items-end gap-[3px]" aria-hidden="true">
            {[0, 0.25, 0.1, 0.35].map((delay) => (
              <span
                key={delay}
                className="anim-eq w-[5px] rounded-full bg-[#0e0e2c]"
                style={{ height: '100%', animationDelay: `${delay}s` }}
              />
            ))}
          </span>
        ) : (
          <NoteIcon kind={0} size={28} />
        )}
      </button>
    </div>
  );
}
