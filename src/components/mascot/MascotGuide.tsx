import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { useMascot } from '@/hooks/useMascot';
import { useReducedMotion } from '@/hooks/useReducedMotion';

const ROUTE_TIPS: Record<string, string> = {
  '/hall': 'Walk with WASD, drag to look, or climb the split stairs!',
  '/hall/people': 'Browse all classmates on the family wall!',
  '/hall/photos': '36 memories on the right wall! Click any frame for details.',
  '/store': 'Welcome to the Memory Store — all friends & other photos!',
  '/floor': 'Pick a room from the Hostel Directory or walk into any door!',
  '/room/trips': 'Pick a trip postcard to browse its photo gallery.',
  '/room/exams': 'Midnight notes, viva tales, and Toppers Hall of Fame!',
  '/room/signature-day': 'Draw your own signature and pin it to the wall!',
  '/room/special-guests': 'Celebrate the mentors and guests who inspired us.',
  '/room/heroes': 'Filter by category to meet our class champions.',
  '/room/cinema': 'Click the 3D Cinema Projector to turn it ON and play the AIDS-B video!',
  '/room/terrace': 'Click the 3D Cinema Projector to turn it ON and play the AIDS-B video!',
};

export function MascotGuide() {
  const { pathname } = useLocation();
  const { enabled, state, message, confettiKey, guide } = useMascot();
  const reducedMotion = useReducedMotion();

  const [isTouch, setIsTouch] = useState(false);
  const [pos, setPos] = useState({ x: 80, y: 140 });
  const [eyeOffset, setEyeOffset] = useState({ x: 0, y: 0 });
  const targetRef = useRef({ x: 80, y: 140 });
  const currentRef = useRef({ x: 80, y: 140 });
  const lastRouteTipRef = useRef<string>('');

  useEffect(() => {
    const coarse = window.matchMedia?.('(pointer: coarse)').matches || 'ontouchstart' in window;
    setIsTouch(Boolean(coarse));
  }, []);

  useEffect(() => {
    if (!enabled || pathname === '/') return;
    const tip = ROUTE_TIPS[pathname];
    if (tip && lastRouteTipRef.current !== pathname) {
      lastRouteTipRef.current = pathname;
      const timer = window.setTimeout(() => {
        guide(tip, 4200);
      }, 900);
      return () => window.clearTimeout(timer);
    }
  }, [enabled, pathname, guide]);

  useEffect(() => {
    if (!enabled || isTouch || reducedMotion || pathname === '/') return;

    const onMouseMove = (e: MouseEvent) => {
      const clampedX = Math.min(window.innerWidth - 96, Math.max(16, e.clientX + 30));
      const clampedY = Math.min(window.innerHeight - 104, Math.max(82, e.clientY + 26));
      targetRef.current = { x: clampedX, y: clampedY };

      const dx = e.clientX - currentRef.current.x;
      const dy = e.clientY - currentRef.current.y;
      const dist = Math.hypot(dx, dy) || 1;
      setEyeOffset({
        x: Math.max(-2.2, Math.min(2.2, (dx / dist) * 2.2)),
        y: Math.max(-2.2, Math.min(2.2, (dy / dist) * 2.2)),
      });
    };

    window.addEventListener('mousemove', onMouseMove, { passive: true });

    let rafId = 0;
    const tick = () => {
      if (!document.hidden) {
        const nx = currentRef.current.x + (targetRef.current.x - currentRef.current.x) * 0.1;
        const ny = currentRef.current.y + (targetRef.current.y - currentRef.current.y) * 0.1;
        if (Math.abs(nx - currentRef.current.x) > 0.2 || Math.abs(ny - currentRef.current.y) > 0.2) {
          currentRef.current = { x: nx, y: ny };
          setPos({ x: nx, y: ny });
        }
      }
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.cancelAnimationFrame(rafId);
    };
  }, [enabled, isTouch, reducedMotion, pathname]);

  if (!enabled || pathname === '/' || pathname === '/store') return null;

  const isPinnedCorner = isTouch || reducedMotion;

  return (
    <div
      aria-hidden="true"
      className={
        isPinnedCorner
          ? 'pointer-events-none fixed bottom-20 right-4 z-30 flex flex-col items-end'
          : 'pointer-events-none fixed top-0 left-0 z-30'
      }
      style={
        isPinnedCorner
          ? undefined
          : {
              transform: `translate3d(${pos.x}px, ${pos.y}px, 0)`,
              willChange: 'transform',
            }
      }
    >
      <AnimatePresence>
        {(message || state === 'sleeping') && (
          <motion.div
            initial={{ opacity: 0, y: 6, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.94 }}
            transition={{ duration: 0.2 }}
            className={`ink-card mb-2 max-w-[220px] rounded-2xl px-3.5 py-2 text-xs font-bold text-[#0e0e2c] ${
              isPinnedCorner ? 'self-end' : '-translate-x-1/4'
            }`}
          >
            {state === 'sleeping' ? (
              <span className="font-hand text-lg text-[#4b4b63]">zzz... resting between lectures</span>
            ) : (
              <span>{message}</span>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {state === 'celebrating' && !reducedMotion && (
          <motion.div
            key={confettiKey}
            initial={{ opacity: 1, scale: 0.5 }}
            animate={{ opacity: 0, scale: 1.7, y: -24 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1.1 }}
            className="absolute -top-4 left-2 flex gap-1"
          >
            <span className="h-2.5 w-2.5 rounded-full border border-[#0e0e2c] bg-[#ffd93b]" />
            <span className="h-2.5 w-2.5 rounded-full border border-[#0e0e2c] bg-[#3ed48c]" />
            <span className="h-2.5 w-2.5 rounded-full border border-[#0e0e2c] bg-[#ff86b8]" />
            <span className="h-2.5 w-2.5 rounded-full border border-[#0e0e2c] bg-[#8fb8ff]" />
          </motion.div>
        )}
      </AnimatePresence>

      {/* 64px Expressive Graduation-Cap Mascot (inspired by wallofmemories.page) */}
      <motion.div
        animate={
          reducedMotion
            ? undefined
            : state === 'celebrating'
              ? { y: [0, -10, 0, -8, 0], rotate: [0, -8, 8, -4, 0] }
              : state === 'sleeping'
                ? { y: [0, 2, 0] }
                : { y: [0, -4, 0] }
        }
        transition={{
          duration: state === 'celebrating' ? 0.9 : 2.6,
          repeat: state === 'celebrating' ? 2 : Infinity,
          ease: 'easeInOut',
        }}
        className="h-16 w-16 drop-shadow-[0_4px_0_rgba(14,14,44,0.85)]"
      >
        <svg viewBox="0 0 64 64" className="h-16 w-16" fill="none">
          {/* Graduation Cap Mortarboard */}
          <path
            d="M10 21 L32 12 L54 21 L32 30 Z"
            fill="#0e0e2c"
            stroke="#0e0e2c"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <path d="M51 22 V33" stroke="#ffd93b" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="51" cy="34.5" r="2.2" fill="#ffd93b" stroke="#0e0e2c" strokeWidth="1.2" />
          <path d="M20 25 V31 Q32 36 44 31 V25" fill="#1d1d42" stroke="#0e0e2c" strokeWidth="2" />

          {/* Mint / Sun Mascot Body */}
          <circle cx="32" cy="41" r="16" fill="#3ed48c" stroke="#0e0e2c" strokeWidth="2.5" />

          {/* Rosy Cheeks */}
          <ellipse cx="22.5" cy="43.5" rx="2.6" ry="1.6" fill="#ff86b8" opacity="0.75" />
          <ellipse cx="41.5" cy="43.5" rx="2.6" ry="1.6" fill="#ff86b8" opacity="0.75" />

          {/* Eyes */}
          {state === 'sleeping' ? (
            <>
              <path d="M23 39 Q25.5 41.5 28 39" stroke="#0e0e2c" strokeWidth="2.2" strokeLinecap="round" />
              <path d="M36 39 Q38.5 41.5 41 39" stroke="#0e0e2c" strokeWidth="2.2" strokeLinecap="round" />
            </>
          ) : (
            <>
              <circle cx="25.5" cy="38.5" r="3.4" fill="#ffffff" stroke="#0e0e2c" strokeWidth="1.8" />
              <circle cx="38.5" cy="38.5" r="3.4" fill="#ffffff" stroke="#0e0e2c" strokeWidth="1.8" />
              <circle cx={25.5 + eyeOffset.x} cy={38.5 + eyeOffset.y} r="1.7" fill="#0e0e2c" />
              <circle cx={38.5 + eyeOffset.x} cy={38.5 + eyeOffset.y} r="1.7" fill="#0e0e2c" />
            </>
          )}

          {/* Grin */}
          {state === 'celebrating' ? (
            <path
              d="M26 45 Q32 52 38 45 Z"
              fill="#ffd93b"
              stroke="#0e0e2c"
              strokeWidth="2"
              strokeLinejoin="round"
            />
          ) : (
            <path
              d="M27.5 45.5 Q32 49.5 36.5 45.5"
              stroke="#0e0e2c"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
          )}
        </svg>
      </motion.div>
    </div>
  );
}
