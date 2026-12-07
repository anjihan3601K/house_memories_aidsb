import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, ArrowUp, Camera, Users } from 'lucide-react';
import { CLASS_REPRESENTATIVES } from '@/data/crs';
import { HOUSE_CONFIG } from '@/data/house';
import { useAudio } from '@/hooks/useAudio';
import { useMascot } from '@/hooks/useMascot';
import { usePrefetch } from '@/hooks/usePrefetch';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { ProgressiveImage } from '@/components/common/ProgressiveImage';

export function HallScene() {
  const navigate = useNavigate();
  const reducedMotion = useReducedMotion();
  const { setRoomAudio, playSfx } = useAudio();
  const { guide } = useMascot();
  const { prefetchRoute } = usePrefetch();

  const [panShift, setPanShift] = useState(0);
  const [climbing, setClimbing] = useState(false);
  const touchStartX = useRef<number | null>(null);

  useEffect(() => {
    setRoomAudio('hall');
  }, [setRoomAudio]);

  // Desktop arrow keys for Left (/hall/people), Right (/hall/photos), Up (/floor)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;

      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        playSfx('cameraMove');
        navigate('/hall/people');
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        playSfx('cameraMove');
        navigate('/hall/photos');
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        handleClimbStairs();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  // Subtle 3-layer mouse parallax
  useEffect(() => {
    if (reducedMotion) return;
    const onMove = (e: MouseEvent) => {
      const norm = (e.clientX / window.innerWidth - 0.5) * 2;
      setPanShift(norm);
    };
    window.addEventListener('mousemove', onMove, { passive: true });
    return () => window.removeEventListener('mousemove', onMove);
  }, [reducedMotion]);

  const handleClimbStairs = () => {
    if (climbing) return;
    playSfx('footsteps');
    setClimbing(true);
    window.setTimeout(() => {
      navigate('/floor');
    }, reducedMotion ? 150 : 550);
  };

  const handleTurn = (dir: 'left' | 'right') => {
    playSfx('cameraMove');
    if (dir === 'left') {
      guide('Meet all your classmates in the family wing!');
      navigate('/hall/people');
    } else {
      guide('Explore our group & memory photos!');
      navigate('/hall/photos');
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={
        climbing && !reducedMotion
          ? { opacity: 0, y: -60, scale: 1.06 }
          : { opacity: 1, y: 0, scale: 1 }
      }
      transition={{ duration: 0.5, ease: 'easeInOut' }}
      onTouchStart={(e) => {
        touchStartX.current = e.touches[0]?.clientX ?? null;
      }}
      onTouchEnd={(e) => {
        if (touchStartX.current === null) return;
        const delta = (e.changedTouches[0]?.clientX ?? 0) - touchStartX.current;
        if (delta > 65) handleTurn('left');
        else if (delta < -65) handleTurn('right');
        touchStartX.current = null;
      }}
      className="hall-wall relative min-h-[calc(100vh-57px)] overflow-hidden flex flex-col justify-between"
    >
      {/* Parallax Layer 1: Hanging Fairy / Pendant Lights */}
      <div
        aria-hidden="true"
        className="pointer-events-none relative z-10 flex justify-around px-6"
        style={
          reducedMotion
            ? undefined
            : { transform: `translate3d(${panShift * -10}px, 0, 0)`, transition: 'transform 220ms ease-out' }
        }
      >
        {[0, 1, 2].map((lamp) => (
          <div key={lamp} className="flex flex-col items-center">
            <div className="h-8 w-[2px] bg-[#3a2212]" />
            <div className="h-5 w-8 rounded-t-full bg-[#5e381e] border border-[#ffd23f]/30" />
            <div className="h-4 w-4 -mt-1 rounded-full bg-[#ffd23f] shadow-[0_0_28px_10px_rgba(255,210,63,0.4)]" />
          </div>
        ))}
      </div>

      {/* Main Hall Content */}
      <div
        className="relative z-10 mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:py-10"
        style={
          reducedMotion
            ? undefined
            : { transform: `translate3d(${panShift * -4}px, 0, 0)`, transition: 'transform 220ms ease-out' }
        }
      >
        {/* Welcome Banner */}
        <div className="text-center">
          <span className="inline-block rounded-full border border-[#ffd23f]/30 bg-[#0d2b36]/70 px-4 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-[#ffd23f]">
            {HOUSE_CONFIG.houseName} · Welcome Hall
          </span>
          <h1 className="mt-3 font-display text-3xl font-extrabold text-[#faf3e0] sm:text-5xl">
            {HOUSE_CONFIG.welcomeMessage}
          </h1>
          <p className="mt-2 font-hand text-2xl text-[#ffd23f]/95">
            Four years of engineering life under one roof
          </p>
        </div>

        {/* Central Layout: Left Wing Link | CR Portraits + Staircase | Right Wing Link */}
        <div className="mt-8 grid grid-cols-1 items-center gap-6 lg:grid-cols-12">
          {/* Left Turn Card */}
          <div className="order-2 lg:order-1 lg:col-span-3">
            <Link
              to="/hall/people"
              onMouseEnter={() => prefetchRoute('/hall/people')}
              onClick={() => playSfx('cameraMove')}
              className="group flex flex-col items-center rounded-3xl border border-[#ffd23f]/20 bg-[#102d37]/85 p-5 text-center shadow-xl backdrop-blur-md transition hover:-translate-y-1 hover:border-[#ffd23f]"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#ffd23f]/15 text-[#ffd23f] transition group-hover:scale-110">
                <Users className="h-6 w-6" />
              </div>
              <h2 className="mt-3 font-display text-lg font-bold text-[#faf3e0]">
                People Wall
              </h2>
              <p className="mt-1 text-xs text-[#e6d8b9]/80">
                All framed friends & classmate profiles
              </p>
              <span className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[#ffd23f]/15 px-3.5 py-1.5 text-xs font-semibold text-[#ffd23f]">
                <ArrowLeft className="h-3.5 w-3.5" /> Turn left
              </span>
            </Link>
          </div>

          {/* Centre: Class Representatives + Staircase */}
          <div className="order-1 lg:order-2 lg:col-span-6 space-y-6">
            {/* CR Framed Portraits */}
            <div className="rounded-3xl border border-white/10 bg-[#0d2630]/80 p-5 shadow-2xl backdrop-blur-md">
              <div className="mb-4 text-center">
                <h2 className="font-display text-sm font-semibold uppercase tracking-widest text-[#ffd23f]">
                  Your Class Representatives
                </h2>
              </div>

              {CLASS_REPRESENTATIVES.length > 0 ? (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {CLASS_REPRESENTATIVES.slice(0, 2).map((cr, idx) => (
                    <motion.article
                      key={cr.id}
                      initial={
                        reducedMotion
                          ? { opacity: 0 }
                          : { opacity: 0, x: idx === 0 ? -34 : 34 }
                      }
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.65, delay: 0.15 * idx }}
                      className="wood-frame rounded-2xl p-3 text-center"
                    >
                      <div className="mx-auto aspect-[4/5] w-36 overflow-hidden rounded-xl border border-[#ffd23f]/25 bg-[#123744]">
                        <ProgressiveImage
                          src={cr.photo}
                          alt={`${cr.name} - ${cr.role}`}
                          width={320}
                          height={400}
                          priority
                          fallbackName={cr.name}
                          fallbackSeed={cr.regNo || cr.id}
                          className="h-full w-full"
                        />
                      </div>
                      <h3 className="mt-3 font-display text-base font-bold text-[#faf3e0]">
                        {cr.name}
                      </h3>
                      <p className="text-xs font-medium text-[#ffd23f]">{cr.role}</p>
                      {cr.regNo && (
                        <p className="mt-0.5 font-mono text-[11px] text-[#e6d8b9]/70">
                          {cr.regNo}
                        </p>
                      )}
                      {cr.quote && (
                        <p className="mt-2 font-hand text-lg leading-snug text-[#faf3e0]/90">
                          “{cr.quote}”
                        </p>
                      )}
                    </motion.article>
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {[1, 2].map((slot) => (
                    <div
                      key={slot}
                      className="wood-frame flex flex-col items-center justify-center rounded-2xl p-5 text-center"
                    >
                      <div className="flex h-28 w-24 items-center justify-center rounded-xl border border-dashed border-[#ffd23f]/35 bg-[#113542]/70 font-hand text-xl text-[#ffd23f]">
                        CR {slot}
                      </div>
                      <p className="mt-3 text-xs font-medium text-[#faf3e0]">
                        CR details pending upload
                      </p>
                      <p className="mt-1 font-mono text-[11px] text-[#e6d8b9]/65">
                        /src/data/crs.ts
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Illustrated Wooden Staircase to First Floor */}
            <div className="flex flex-col items-center">
              <button
                type="button"
                onClick={handleClimbStairs}
                onMouseEnter={() => prefetchRoute('/floor')}
                className="group relative w-full max-w-md overflow-hidden rounded-3xl border border-[#ffd23f]/35 bg-gradient-to-b from-[#5e381e] to-[#3a2212] px-6 py-5 text-center shadow-2xl transition hover:-translate-y-1 hover:border-[#ffd23f]"
              >
                {/* Illustrated stair steps */}
                <div className="mx-auto mb-3 flex w-48 flex-col items-center gap-1" aria-hidden="true">
                  <div className="h-2 w-24 rounded bg-[#ad7244]/70 transition-all group-hover:w-28" />
                  <div className="h-2 w-32 rounded bg-[#85522d]/80 transition-all group-hover:w-36" />
                  <div className="h-2 w-40 rounded bg-[#754626] transition-all group-hover:w-44" />
                </div>
                <div className="inline-flex items-center gap-2 font-display text-lg font-bold text-[#ffd23f]">
                  <ArrowUp className="h-5 w-5 transition-transform group-hover:-translate-y-1" />
                  <span>Climb up to the First Floor</span>
                </div>
                <p className="mt-1 text-xs text-[#e6d8b9]/80">
                  Trips · Exams · Signature Day · Special Guests · Heroes · The Terrace
                </p>
              </button>
            </div>
          </div>

          {/* Right Turn Card */}
          <div className="order-3 lg:col-span-3">
            <Link
              to="/hall/photos"
              onMouseEnter={() => prefetchRoute('/hall/photos')}
              onClick={() => playSfx('cameraMove')}
              className="group flex flex-col items-center rounded-3xl border border-[#ffd23f]/20 bg-[#102d37]/85 p-5 text-center shadow-xl backdrop-blur-md transition hover:-translate-y-1 hover:border-[#ffd23f]"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#f08a4b]/20 text-[#f08a4b] transition group-hover:scale-110">
                <Camera className="h-6 w-6" />
              </div>
              <h2 className="mt-3 font-display text-lg font-bold text-[#faf3e0]">
                Group & Photo Wall
              </h2>
              <p className="mt-1 text-xs text-[#e6d8b9]/80">
                Class group frames, event snapshots & shared memories
              </p>
              <span className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[#f08a4b]/20 px-3.5 py-1.5 text-xs font-semibold text-[#f08a4b]">
                Turn right <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </Link>
          </div>
        </div>
      </div>

      {/* Parallax Layer 3: Potted Indoor Plants & Wooden Floor */}
      <div className="relative mt-6">
        <div
          aria-hidden="true"
          className="pointer-events-none mx-auto flex max-w-6xl justify-between px-6"
          style={
            reducedMotion
              ? undefined
              : { transform: `translate3d(${panShift * 8}px, 0, 0)`, transition: 'transform 220ms ease-out' }
          }
        >
          {/* Left Plant SVG */}
          <svg viewBox="0 0 80 90" className="h-20 w-16 -mb-2 opacity-90">
            <path d="M24 62 H56 L50 88 H30 Z" fill="#8b4d2b" />
            <path d="M40 62 C30 42 14 38 14 24 C26 24 38 36 40 62Z" fill="#2c6e58" />
            <path d="M40 62 C40 36 40 16 44 10 C52 24 48 44 40 62Z" fill="#3a8b70" />
            <path d="M40 62 C50 42 66 36 66 22 C54 24 44 38 40 62Z" fill="#245b49" />
          </svg>
          {/* Right Plant SVG */}
          <svg viewBox="0 0 80 90" className="h-20 w-16 -mb-2 opacity-90">
            <path d="M24 62 H56 L50 88 H30 Z" fill="#8b4d2b" />
            <path d="M40 62 C30 42 14 38 14 24 C26 24 38 36 40 62Z" fill="#245b49" />
            <path d="M40 62 C40 36 40 16 36 10 C28 24 32 44 40 62Z" fill="#3a8b70" />
            <path d="M40 62 C50 42 66 36 66 22 C54 24 44 38 40 62Z" fill="#2c6e58" />
          </svg>
        </div>

        <div className="wooden-floor border-t-4 border-[#2b170b] px-4 py-4 text-center text-xs text-[#e6d8b9]/75">
          <span>
            Tip: Use <kbd className="rounded bg-black/30 px-1.5 py-0.5 font-mono">←</kbd>{' '}
            <kbd className="rounded bg-black/30 px-1.5 py-0.5 font-mono">↑</kbd>{' '}
            <kbd className="rounded bg-black/30 px-1.5 py-0.5 font-mono">→</kbd> keys or swipe to walk through the hall
          </span>
        </div>
      </div>
    </motion.div>
  );
}
