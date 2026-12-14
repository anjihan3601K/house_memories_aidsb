import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, DoorOpen, KeyRound, Lock } from 'lucide-react';
import { MEMBERS } from '@/data/members';
import { useAudio } from '@/hooks/useAudio';

const ROOM_META: Record<string, { label: string; backTo: string; backLabel: string; accent: string }> = {
  '/store': {
    label: 'Memory Store Room',
    backTo: '/hall',
    backLabel: 'Back to Hall',
    accent: '#ff8a3d',
  },
  '/room/trips': {
    label: 'Trips Room',
    backTo: '/floor',
    backLabel: 'Back to First Floor',
    accent: '#3ed48c',
  },
  '/room/exams': {
    label: 'Exams Room',
    backTo: '/floor',
    backLabel: 'Back to First Floor',
    accent: '#ffd93b',
  },
  '/room/signature-day': {
    label: 'Signature Day Room',
    backTo: '/floor',
    backLabel: 'Back to First Floor',
    accent: '#ff86b8',
  },
  '/room/special-guests': {
    label: 'Special Guests Room',
    backTo: '/floor',
    backLabel: 'Back to First Floor',
    accent: '#8fb8ff',
  },
  '/room/heroes': {
    label: 'Heroes Room',
    backTo: '/floor',
    backLabel: 'Back to First Floor',
    accent: '#ffd93b',
  },
  '/room/cinema': {
    label: 'Cinema Room',
    backTo: '/floor',
    backLabel: 'Back to First Floor',
    accent: '#ff86b8',
  },
  '/room/terrace': {
    label: 'Cinema Room',
    backTo: '/floor',
    backLabel: 'Back to First Floor',
    accent: '#ff86b8',
  },
};

export function RoomAccessGate() {
  const { pathname } = useLocation();
  const { setRoomLocked, playSfx } = useAudio();

  const roomMeta = ROOM_META[pathname] ?? null;
  const [unlockedPath, setUnlockedPath] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const isLocked = Boolean(roomMeta && unlockedPath !== pathname);

  useEffect(() => {
    setRoomLocked(isLocked);
  }, [isLocked, setRoomLocked]);

  useEffect(() => {
    setCode('');
    setError(null);
    if (roomMeta && unlockedPath !== pathname) {
      const timer = window.setTimeout(() => {
        inputRef.current?.focus();
      }, 150);
      return () => window.clearTimeout(timer);
    }
  }, [pathname, roomMeta, unlockedPath]);

  const normalizedCode = code.trim().toUpperCase();
  const matchedMember = useMemo(() => {
    if (normalizedCode.length !== 2) return null;
    return MEMBERS.find((m) => m.regNo.slice(-2).toUpperCase() === normalizedCode) ?? null;
  }, [normalizedCode]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!roomMeta) return;
    if (normalizedCode.length !== 2) {
      setError('Please enter 2 characters.');
      return;
    }
    if (!matchedMember) {
      setError('Invalid code. Please try again.');
      return;
    }
    playSfx('doorOpen');
    setError(null);
    setUnlockedPath(pathname);
  };

  if (!isLocked || !roomMeta) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="wom-dot-bg fixed inset-0 z-50 flex items-center justify-center p-4"
      >
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="room-gate-title"
          initial={{ opacity: 0, y: 18, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.25 }}
          className="w-full max-w-md overflow-hidden rounded-[28px] border-[2.5px] border-[#0e0e2c] bg-white shadow-[0_8px_0_0_#0e0e2c,0_24px_50px_rgba(14,14,44,0.22)]"
        >
          {/* Header */}
          <div
            className="border-b-[2.5px] border-[#0e0e2c] px-5 pb-4 pt-5"
            style={{ backgroundColor: roomMeta.accent }}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#0e0e2c] bg-white px-3 py-1 text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#0e0e2c]">
                <Lock className="h-3 w-3" />
                Room Check-In
              </span>
            </div>

            <h2
              id="room-gate-title"
              className="mt-3 font-display text-2xl font-extrabold leading-tight text-[#0e0e2c]"
            >
              Enter {roomMeta.label}
            </h2>
          </div>

          {/* Form Body */}
          <form onSubmit={handleSubmit} className="space-y-4 bg-[#fff8ec] p-5">
            <div>
              <label
                htmlFor="room-reg-last2"
                className="mb-1.5 flex items-center text-xs font-extrabold text-[#0e0e2c]"
              >
                <span className="inline-flex items-center gap-1.5">
                  <KeyRound className="h-3.5 w-3.5" />
                  Room Passcode
                </span>
              </label>

              <div className="flex items-center justify-center rounded-2xl border-[2.5px] border-[#0e0e2c] bg-white px-3.5 py-2.5 shadow-[0_3px_0_0_#0e0e2c]">
                <input
                  ref={inputRef}
                  id="room-reg-last2"
                  type="text"
                  inputMode="text"
                  autoComplete="off"
                  autoCapitalize="characters"
                  autoCorrect="off"
                  spellCheck={false}
                  maxLength={2}
                  value={code}
                  onChange={(e) => {
                    const cleaned = e.target.value.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 2);
                    setCode(cleaned);
                    setError(null);
                  }}
                  className="w-full bg-transparent text-center font-mono text-[24px] font-extrabold uppercase tracking-[0.35em] text-[#0e0e2c] focus:outline-none"
                />
              </div>
            </div>

            {error && (
              <p
                role="alert"
                className="rounded-xl border-2 border-[#0e0e2c] bg-[#ffd3e6] px-3 py-2 text-xs font-extrabold text-[#0e0e2c]"
              >
                {error}
              </p>
            )}

            <div className="flex flex-col gap-2.5 sm:flex-row">
              <button
                type="submit"
                className="ink-pill inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-[#3ed48c] px-5 font-display text-sm font-extrabold text-[#0e0e2c]"
              >
                <DoorOpen className="h-4 w-4" />
                Unlock &amp; Enter Room
              </button>
              <Link
                to={roomMeta.backTo}
                className="ink-pill inline-flex h-12 items-center justify-center gap-1.5 rounded-full bg-white px-4 text-xs font-extrabold text-[#0e0e2c]"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                {roomMeta.backLabel}
              </Link>
            </div>
          </form>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
