import { lazy, Suspense, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, FastForward, Sparkles } from 'lucide-react';
import { HOUSE_CONFIG } from '@/data/house';
import { useAudio } from '@/hooks/useAudio';
import { useMascot } from '@/hooks/useMascot';
import { usePreloader } from '@/hooks/usePreloader';
import { usePrefetch } from '@/hooks/usePrefetch';
import { useReducedMotion } from '@/hooks/useReducedMotion';

const OutsideVilla3D = lazy(() =>
  import('./OutsideVilla3D').then((m) => ({ default: m.OutsideVilla3D })),
);

type IntroPhase = 'preloader' | 'drawing' | 'filling' | 'lighting' | 'board' | 'ready' | 'entering';

export function OutsideScene() {
  const navigate = useNavigate();
  const reducedMotion = useReducedMotion();
  const { unlockAndStart, playSfx } = useAudio();
  const { celebrate } = useMascot();
  const { progress, isReady: assetsReady, skip: skipPreloader } = usePreloader(reducedMotion);
  const { prefetchRoute } = usePrefetch();

  const [phase, setPhase] = useState<IntroPhase>(reducedMotion ? 'ready' : 'preloader');
  const [skipped, setSkipped] = useState(false);

  useEffect(() => {
    prefetchRoute('/hall');
  }, [prefetchRoute]);

  useEffect(() => {
    if (reducedMotion || skipped) {
      setPhase('ready');
      return;
    }
    if (!assetsReady) return;

    setPhase('drawing');
    const t1 = window.setTimeout(() => setPhase('filling'), 1200);
    const t2 = window.setTimeout(() => setPhase('lighting'), 1900);
    const t3 = window.setTimeout(() => setPhase('board'), 2850);
    const t4 = window.setTimeout(() => setPhase('ready'), 3900);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      window.clearTimeout(t4);
    };
  }, [assetsReady, reducedMotion, skipped]);

  const handleSkip = () => {
    setSkipped(true);
    skipPreloader();
    setPhase('ready');
  };

  const handleStartExploring = () => {
    if (phase === 'entering') return;
    unlockAndStart();
    playSfx('doorOpen');
    setPhase('entering');
    const delay = reducedMotion ? 350 : 1600;
    window.setTimeout(() => {
      celebrate('Welcome home!');
      navigate('/hall');
    }, delay);
  };

  const isFilled =
    reducedMotion ||
    phase === 'filling' ||
    phase === 'lighting' ||
    phase === 'board' ||
    phase === 'ready' ||
    phase === 'entering';

  const isLit =
    reducedMotion ||
    phase === 'lighting' ||
    phase === 'board' ||
    phase === 'ready' ||
    phase === 'entering';

  const showBoard =
    reducedMotion || phase === 'board' || phase === 'ready' || phase === 'entering';

  const showCta = reducedMotion || phase === 'ready';
  const isEntering = phase === 'entering';

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-gradient-to-b from-[#20163b] via-[#6d3852] to-[#f49f67] select-none">
      {/* Branded Paper-Ink Preloader */}
      <AnimatePresence>
        {phase === 'preloader' && !reducedMotion && (
          <motion.div
            initial={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.45 }}
            className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#F5F4F0] px-6 text-center"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.4 }}
              className="ink-card mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#ffd93b]"
            >
              <svg viewBox="0 0 36 36" className="h-9 w-9" aria-hidden="true">
                <path
                  d="M4 17L18 5l14 12v14H22v-9h-8v9H4V17z"
                  fill="none"
                  stroke="#0e0e2c"
                  strokeWidth="2.5"
                  strokeLinejoin="round"
                />
                <circle cx="18" cy="14" r="2.2" fill="#0e0e2c" />
              </svg>
            </motion.div>
            <h1 className="font-display text-2xl font-extrabold tracking-tight text-[#0e0e2c] sm:text-3xl">
              {HOUSE_CONFIG.houseName}
            </h1>
            <p className="mt-1 font-hand text-2xl font-bold text-[#4b4b63]">
              Preparing our 3D memory house...
            </p>
            <div className="mt-6 h-3 w-64 overflow-hidden rounded-full border-2 border-[#0e0e2c] bg-white">
              <div
                className="h-full bg-[#3ed48c] transition-[width] duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
            <div className="mt-2 font-mono text-xs font-bold text-[#0e0e2c]">{progress}%</div>
            <button
              type="button"
              onClick={handleSkip}
              className="ink-pill mt-6 inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-1.5 text-xs font-extrabold text-[#0e0e2c]"
            >
              <FastForward className="h-3.5 w-3.5" />
              Skip
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Skip intro control */}
      {phase !== 'preloader' && phase !== 'ready' && phase !== 'entering' && !reducedMotion && (
        <button
          type="button"
          onClick={handleSkip}
          className="ink-pill fixed right-4 top-4 z-40 inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-extrabold text-[#0e0e2c]"
        >
          <FastForward className="h-3.5 w-3.5" />
          Skip
        </button>
      )}

      {/* 1.2s Blueprint Drawing Overlay before 3D Villa reveals */}
      <div
        className={`pointer-events-none fixed inset-0 z-10 flex items-center justify-center transition-opacity duration-700 ${
          isFilled ? 'opacity-0' : 'opacity-100'
        }`}
      >
        <svg viewBox="0 0 440 340" className="h-72 w-72 sm:h-96 sm:w-96" aria-hidden="true">
          <path
            d="M70 290 V130 L220 45 L370 130 V290 H70 M95 205 H345 M185 290 V210 H255 V290 M115 225 H165 V265 H115 Z M115 115 H205 V175 H115 Z"
            fill="none"
            stroke="#ffd93b"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={reducedMotion ? '' : 'anim-draw-path'}
            style={{ '--path-length': 2200 } as React.CSSProperties}
          />
        </svg>
      </div>

      {/* Real Three.js 3D Villa Model */}
      <div
        className={`relative z-10 h-full w-full transition-opacity duration-700 ${
          isFilled ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <Suspense fallback={null}>
          <OutsideVilla3D isLit={isLit} isEntering={isEntering} reducedMotion={reducedMotion} />
        </Suspense>
      </div>

      {/* Wooden Name Board + Start Exploring Overlay */}
      <div className="pointer-events-none fixed inset-0 z-20 flex flex-col items-center justify-between px-4 py-5 sm:py-7">
        <AnimatePresence>
          {showBoard && (
            <motion.div
              initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -110, rotate: -4 }}
              animate={
                reducedMotion
                  ? { opacity: 1 }
                  : { opacity: 1, y: 0, rotate: [0, 2.2, -1.6, 0.8, 0] }
              }
              transition={
                reducedMotion
                  ? { duration: 0.35 }
                  : {
                      y: { type: 'spring', stiffness: 120, damping: 14 },
                      rotate: { duration: 1.4, ease: 'easeOut' },
                      opacity: { duration: 0.35 },
                    }
              }
              className="pointer-events-auto flex flex-col items-center"
            >
              <div className="flex w-44 justify-between px-4" aria-hidden="true">
                <span className="h-4 w-1 bg-[#0e0e2c]" />
                <span className="h-4 w-1 bg-[#0e0e2c]" />
              </div>

              <div className="wood-plaque relative rounded-2xl px-6 py-3.5 text-center sm:px-10 sm:py-4">
                <div className="flex items-center justify-center gap-2 text-[#ffd93b]">
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                  <span className="text-[11px] font-extrabold uppercase tracking-[0.22em]">
                    Wall of Memories
                  </span>
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                </div>
                <h1 className="mt-1 font-display text-2xl font-extrabold tracking-tight text-[#fff8ec] sm:text-4xl">
                  {HOUSE_CONFIG.houseName}
                </h1>
                <p className="mt-1 font-hand text-xl font-bold text-[#ffd93b] sm:text-2xl">
                  {HOUSE_CONFIG.subtitle}
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {showCta && (
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              transition={{ duration: 0.45 }}
              className="pointer-events-auto mb-3 flex flex-col items-center gap-2.5 sm:mb-6"
            >
              <motion.button
                type="button"
                onClick={handleStartExploring}
                animate={reducedMotion ? undefined : { scale: [1, 1.03, 1] }}
                transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
                className="ink-pill group inline-flex items-center gap-3 rounded-full bg-[#3ed48c] px-7 py-3.5 font-display text-base font-extrabold text-[#0e0e2c] sm:text-lg"
              >
                <span>Start exploring</span>
                <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" />
              </motion.button>
              <span className="ink-card rounded-full px-3.5 py-1 text-xs font-bold text-[#0e0e2c]">
                Drag to orbit the 3D villa · Scroll to zoom · Click to enter
              </span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </main>
  );
}
