import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, ArrowUpRight, Sparkles, X } from 'lucide-react';
import type { Member } from '@/types';
import { GROUP_PHOTOS } from '@/data/groupPhotos';
import { ProgressiveImage } from '@/components/common/ProgressiveImage';
import { ScrapbookSticker } from '@/components/common/ScrapbookStickers';
import { AddPhotoBox } from '@/components/common/AddPhotoBox';
import { Lightbox, type LightboxItem } from '@/components/lightbox/Lightbox';
import { getStoredRoomPhotos, type StoredRoomPhoto } from '@/lib/storage';

const LETTER_COLORS = ['#ffd93b', '#3ed48c', '#ff86b8', '#8fb8ff'];
const LETTER_TILTS = [-4, 3, -2, 4];

/** Mini graduation-cap mascot face used inside the "Lost?" finder button */
export function WomMiniMascotFace({ className = 'h-8 w-8' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      {/* Graduation cap */}
      <path
        d="M10 21 L32 11 L54 21 L32 30 Z"
        fill="#ffd93b"
        stroke="#0e0e2c"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path d="M50 22 V33" stroke="#0e0e2c" strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="50" cy="34" r="2.5" fill="#ff86b8" stroke="#0e0e2c" strokeWidth="1.5" />
      {/* Blob face */}
      <circle cx="32" cy="39" r="17" fill="#4f6bff" stroke="#0e0e2c" strokeWidth="3" />
      <circle cx="25.5" cy="37" r="4" fill="#ffffff" />
      <circle cx="26" cy="37.5" r="2.1" fill="#0e0e2c" />
      <circle cx="38.5" cy="37" r="4" fill="#ffffff" />
      <circle cx="39" cy="37.5" r="2.1" fill="#0e0e2c" />
      <ellipse cx="21" cy="43" rx="3" ry="1.8" fill="#ff86b8" opacity="0.65" />
      <ellipse cx="43" cy="43" rx="3" ry="1.8" fill="#ff86b8" opacity="0.65" />
      <path
        d="M27 45 Q32 49 37 44"
        fill="none"
        stroke="#0e0e2c"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** Full animated SVG graduation mascot from wallofmemories.page with chalkboard */
export function WomBlobMascot({
  boardLines,
  panning = false,
  onClick,
}: {
  boardLines: string[];
  panning?: boolean;
  onClick?: () => void;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [eyeOffset, setEyeOffset] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || !rootRef.current) return;
      const rect = rootRef.current.getBoundingClientRect();
      const cx = rect.left + rect.width * 0.35;
      const cy = rect.top + rect.height * 0.4;
      const nx = Math.max(-1, Math.min(1, (e.clientX - cx) / (window.innerWidth * 0.32)));
      const ny = Math.max(-1, Math.min(1, (e.clientY - cy) / (window.innerHeight * 0.32)));
      setEyeOffset({ x: nx * 4, y: ny * 3.5 });
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, []);

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Toggle gallery view"
      className="group pointer-events-auto relative block cursor-pointer select-none focus:outline-none"
    >
      <div
        ref={rootRef}
        className={`m-host w-[170px] sm:w-[225px] transition-transform duration-300 ${
          panning ? '-rotate-3 scale-95' : 'group-hover:scale-105'
        }`}
      >
        <svg
          viewBox="0 0 412 280"
          className="block h-auto w-full overflow-visible"
          aria-hidden="true"
        >
          <g className="m-lean">
            <ellipse cx="120" cy="263" rx="74" ry="9" fill="#0e0e2c" opacity="0.14" />
            <g className="m-breathe">
              <ellipse cx="86" cy="250" rx="27" ry="13" fill="#3347d6" />
              <ellipse cx="154" cy="250" rx="27" ry="13" fill="#3347d6" />
              <g className="m-ear">
                <circle cx="62" cy="62" r="23" fill="#4f6bff" />
                <circle cx="62" cy="62" r="11" fill="#3347d6" opacity="0.45" />
              </g>
              <g className="m-ear">
                <circle cx="178" cy="62" r="23" fill="#4f6bff" />
                <circle cx="178" cy="62" r="11" fill="#3347d6" opacity="0.45" />
              </g>
              <path
                d="M120 40 C160 40 190 62 192 100 C194 130 206 150 206 190 C206 232 170 252 120 252 C70 252 34 232 34 190 C34 150 46 130 48 100 C50 62 80 40 120 40Z"
                fill="#4f6bff"
              />
              <path
                d="M35 198 C36 236 72 252 120 252 C168 252 204 236 205 198 C190 224 160 236 120 236 C80 236 50 224 35 198Z"
                fill="#3347d6"
                opacity="0.55"
              />
              <ellipse
                cx="80"
                cy="72"
                rx="22"
                ry="9"
                transform="rotate(-30 80 72)"
                fill="#ffffff"
                opacity="0.48"
              />
              {/* Lanyard / ID badge */}
              <path
                d="M84 170 L114 200 M156 170 L126 200"
                fill="none"
                stroke="#ffd93b"
                strokeWidth="5"
                strokeLinecap="round"
              />
              <rect x="116" y="196" width="8" height="6" rx="2" fill="#0e0e2c" />
              <rect
                x="105"
                y="201"
                width="30"
                height="38"
                rx="5"
                fill="#ffffff"
                stroke="#0e0e2c"
                strokeWidth="2.5"
              />
              <rect x="111" y="207" width="18" height="15" rx="3" fill="#8fb8ff" />
              <rect x="111" y="226" width="18" height="3" rx="1.5" fill="#4b4b63" />
              <rect x="111" y="232" width="11" height="3" rx="1.5" fill="#4b4b63" opacity="0.7" />

              {/* Face */}
              <g>
                <g className="m-blink">
                  <ellipse cx="95" cy="114" rx="18" ry="20" fill="#ffffff" />
                  <g transform={`translate(${eyeOffset.x}, ${eyeOffset.y})`}>
                    <circle cx="97" cy="117" r="10.5" fill="#0e0e2c" />
                    <circle cx="101" cy="112" r="3.6" fill="#ffffff" />
                    <circle cx="92" cy="121" r="1.8" fill="#ffffff" />
                  </g>
                </g>
                <g className="m-blink">
                  <ellipse cx="145" cy="114" rx="18" ry="20" fill="#ffffff" />
                  <g transform={`translate(${eyeOffset.x}, ${eyeOffset.y})`}>
                    <circle cx="147" cy="117" r="10.5" fill="#0e0e2c" />
                    <circle cx="151" cy="112" r="3.6" fill="#ffffff" />
                    <circle cx="142" cy="121" r="1.8" fill="#ffffff" />
                  </g>
                </g>
                <ellipse cx="66" cy="141" rx="10" ry="6" fill="#ff86b8" opacity="0.38" />
                <ellipse cx="174" cy="141" rx="10" ry="6" fill="#ff86b8" opacity="0.38" />
                <path
                  d="M108 142 Q121 151 134 139"
                  fill="none"
                  stroke="#0e0e2c"
                  strokeWidth="4.5"
                  strokeLinecap="round"
                />
              </g>

              {/* Graduation Cap */}
              <path
                d="M88 46 L88 62 Q120 76 152 62 L152 46 Z"
                fill="#0e0e2c"
                stroke="#0e0e2c"
                strokeWidth="3"
                strokeLinejoin="round"
              />
              <path
                d="M120 16 L186 36 L120 56 L54 36 Z"
                fill="#0e0e2c"
                stroke="#0e0e2c"
                strokeWidth="3"
                strokeLinejoin="round"
              />
              <path d="M120 22 L168 36 L120 50 L72 36 Z" fill="#4b4b63" opacity="0.35" />
              <path
                d="M120 36 L176 40"
                stroke="#ffd93b"
                strokeWidth="3"
                strokeLinecap="round"
              />
              <g className="m-tassel">
                <path
                  d="M176 40 L178 64"
                  stroke="#ffd93b"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                />
                <circle cx="178" cy="67" r="4.5" fill="#ff8a3d" />
              </g>
            </g>

            {/* Wooden Chalkboard Held by Mascot */}
            <g transform="translate(194, 48)">
              <rect
                x="0"
                y="0"
                width="198"
                height="136"
                rx="16"
                fill="#85522d"
                stroke="#0e0e2c"
                strokeWidth="4"
              />
              <rect
                x="10"
                y="10"
                width="178"
                height="116"
                rx="10"
                fill="#2d5a4a"
                stroke="#1d3d32"
                strokeWidth="3"
              />
              <text
                x="99"
                y={boardLines.length === 1 ? 74 : boardLines.length === 2 ? 56 : 44}
                textAnchor="middle"
                fill="#f4f1e8"
                style={{
                  fontFamily: 'Caveat, cursive',
                  fontSize: boardLines.length === 1 ? '32px' : '26px',
                  fontWeight: 700,
                }}
              >
                {boardLines.map((line, i) => (
                  <tspan key={`${line}-${i}`} x="99" dy={i === 0 ? 0 : 28}>
                    {line}
                  </tspan>
                ))}
              </text>
            </g>
          </g>
        </svg>
      </div>
    </button>
  );
}

/** Bouncy Title Lockup ("SRKR - AIDS-B · 2023 - 2027 · signing off") with loading squiggle choreography */
export function WomTitleHero({
  ready,
  panning,
  boardLines,
  onIntroComplete,
  onMascotClick,
}: {
  ready: boolean;
  panning: boolean;
  boardLines: string[];
  onIntroComplete: () => void;
  onMascotClick: () => void;
}) {
  const [phase, setPhase] = useState<'drawing' | 'settled'>('drawing');
  const onIntroCompleteRef = useRef(onIntroComplete);

  useEffect(() => {
    onIntroCompleteRef.current = onIntroComplete;
  }, [onIntroComplete]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setPhase('settled');
      onIntroCompleteRef.current();
    }, 1100);
    return () => window.clearTimeout(timer);
  }, []);

  const renderWord = (word: string, offset: number) =>
    [...word].map((ch, i) => {
      const color = LETTER_COLORS[(offset + i) % LETTER_COLORS.length];
      const tilt = LETTER_TILTS[(offset + i) % LETTER_TILTS.length];
      return (
        <motion.span
          key={`${offset}-${i}`}
          initial={{ opacity: 0, y: 18, scale: 0.7, rotate: tilt * 2 }}
          animate={{ opacity: 1, y: 0, scale: 1, rotate: ch === '-' ? 0 : tilt }}
          transition={{
            duration: 0.55,
            delay: (offset + i) * 0.055,
            type: 'spring',
            stiffness: 240,
            damping: 16,
          }}
          style={{
            color: ch === '-' ? '#4f6bff' : color,
            WebkitTextStroke: '0.07em #0e0e2c',
            paintOrder: 'stroke fill',
            textShadow:
              '0 0.035em 0 #0e0e2c, 0 0.07em 0 #0e0e2c, 0 0.105em 0 #0e0e2c, 0 0.14em 0 #0e0e2c',
            display: 'inline-block',
          }}
        >
          {ch}
        </motion.span>
      );
    });

  return (
    <div
      role="img"
      aria-label="SRKR - AIDS-B, 2023 to 2027, signing off"
      className="relative flex flex-col items-center text-[clamp(28px,7.2vw,68px)] font-extrabold leading-none tracking-[-0.02em] whitespace-nowrap"
    >
      <div className="relative flex items-center justify-center">
        <span className="flex">{renderWord('SRKR', 0)}</span>

        {/* Animated squiggle -> blue hyphen */}
        <span className="relative mx-[0.18em] block h-[0.72em] w-[0.55em] shrink-0">
          {phase === 'drawing' ? (
            <motion.svg
              viewBox="0 0 120 90"
              className="absolute -left-5 -top-4 h-[1.3em] w-[1.6em] overflow-visible"
              initial={{ opacity: 0, scale: 0.7 }}
              animate={{ opacity: [0, 1, 1, 0], scale: [0.7, 1.08, 1, 0.85] }}
              transition={{ duration: 1.4, times: [0, 0.2, 0.8, 1] }}
            >
              <motion.path
                d="M12 52 C28 12, 58 84, 74 26 C86 8, 108 66, 114 44"
                fill="none"
                stroke="#0e0e2c"
                strokeWidth="16"
                strokeLinecap="round"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 1.1, ease: 'easeInOut' }}
              />
              <motion.path
                d="M12 52 C28 12, 58 84, 74 26 C86 8, 108 66, 114 44"
                fill="none"
                stroke="#4f6bff"
                strokeWidth="9"
                strokeLinecap="round"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 1.1, ease: 'easeInOut' }}
              />
            </motion.svg>
          ) : (
            <motion.span
              initial={{ scaleX: 1.7, scaleY: 0.65, opacity: 0.4 }}
              animate={{ scaleX: 1, scaleY: 1, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 320, damping: 14 }}
              className="absolute left-1/2 top-1/2 block h-[0.2em] w-[0.52em] -translate-x-1/2 -translate-y-1/2 rounded-full border-[0.05em] border-[#0e0e2c] bg-[#4f6bff] shadow-[0_0.07em_0_0_#0e0e2c]"
            />
          )}
        </span>

        <span className="flex">{renderWord('AIDS-B', 4)}</span>
      </div>

      {/* Years & Signing Off + Mascot */}
      <div className="relative mt-[0.42em] flex flex-col items-center">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={ready ? { opacity: 1, y: 0 } : { opacity: 0, y: 10 }}
          transition={{ duration: 0.4 }}
          className="flex items-center gap-[0.65em] text-[0.3em] font-extrabold tracking-[0.22em] text-[#0e0e2c]"
        >
          <span>2023</span>
          <span className="block h-[0.16em] w-[1.6em] rounded-full bg-[#4f6bff]" />
          <span>2027</span>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.85 }}
          animate={ready ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.85 }}
          transition={{ duration: 0.45, delay: 0.15 }}
          className="relative mt-[0.22em] px-3"
        >
          <span className="inline-block -rotate-3 font-hand text-[0.66em] font-bold leading-none text-[#0e0e2c]">
            signing off
          </span>
          <motion.svg
            viewBox="0 0 200 16"
            className="absolute -bottom-[0.14em] left-1 w-[calc(100%-0.5rem)] -rotate-3 overflow-visible"
          >
            <motion.path
              d="M4 10 C 40 2, 70 15, 110 8 S 175 3, 196 9"
              fill="none"
              stroke="#ff8a3d"
              strokeWidth="4"
              strokeLinecap="round"
              initial={{ pathLength: 0 }}
              animate={ready ? { pathLength: 1 } : { pathLength: 0 }}
              transition={{ duration: 0.5, delay: 0.25 }}
            />
          </motion.svg>
          <Sparkles className="anim-twinkle absolute -right-3 -top-1 h-5 w-5 text-[#ffd93b]" />
        </motion.div>

        {/* Graduation Mascot positioned beside or below lockup */}
        {ready && (
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.45, delay: 0.25 }}
            className="mt-3 sm:absolute sm:left-full sm:top-[-0.5em] sm:ml-4 sm:mt-0"
          >
            <WomBlobMascot
              boardLines={boardLines}
              panning={panning}
              onClick={onMascotClick}
            />
          </motion.div>
        )}
      </div>
    </div>
  );
}

/** Sunlit Bottom-Sheet Student Dialog matching wallofmemories.page */
export function WomMemberBottomSheet({
  member,
  onClose,
}: {
  member: Member | null;
  onClose: () => void;
}) {
  useEffect(() => {
    if (!member) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [member, onClose]);

  return (
    <AnimatePresence>
      {member && (
        <div className="fixed inset-0 z-50">
          <motion.button
            type="button"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            aria-label="Close member details"
            onClick={onClose}
            className="absolute inset-0 cursor-default bg-[#0e0e2c]/55"
          />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 flex justify-center px-2 sm:px-0">
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label={`${member.name}, ${member.regNo}`}
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ duration: 0.35, ease: [0.2, 0.8, 0.2, 1] }}
              className="pointer-events-auto max-h-[88dvh] w-full max-w-[540px] overflow-y-auto rounded-t-[28px] border-[2.5px] border-b-0 border-[#0e0e2c] bg-[#ffd93b] shadow-[0_-10px_40px_rgba(14,14,44,0.28)]"
            >
              <div className="relative rounded-t-[25px] bg-[radial-gradient(circle,rgba(14,14,44,0.12)_1.5px,transparent_1.6px)] [background-size:22px_22px]">
                <div className="grid place-items-center pb-1 pt-2.5">
                  <span className="h-1.5 w-11 rounded-full bg-[#0e0e2c]/30" />
                </div>

                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close"
                  className="ink-pill absolute right-3.5 top-3.5 grid h-11 w-11 place-items-center rounded-full bg-white text-[#0e0e2c]"
                >
                  <X className="h-4 w-4" />
                </button>

                <div className="flex flex-col gap-4 px-5 pt-3 pb-[max(1.75rem,env(safe-area-inset-bottom))] sm:flex-row sm:items-end sm:gap-6">
                  <div className="aspect-[4/5] w-36 shrink-0 overflow-hidden rounded-2xl border-[2.5px] border-[#0e0e2c] bg-[#dce8ff] shadow-[0_5px_0_0_#0e0e2c] sm:w-44">
                    {member.photo?.full ? (
                      <img
                        src={member.photo.full}
                        alt={member.name}
                        className="h-full w-full object-cover object-[50%_12%]"
                      />
                    ) : (
                      <span className="grid h-full w-full place-items-center text-5xl font-extrabold text-[#0e0e2c]">
                        {member.name[0]}
                      </span>
                    )}
                  </div>

                  <div className="min-w-0 flex-1 pb-1">
                    <span className="inline-block rounded-full border-2 border-[#0e0e2c] bg-white px-3 py-1 text-xs font-extrabold tabular-nums tracking-wide text-[#0e0e2c] shadow-[0_2px_0_0_#0e0e2c]">
                      {member.regNo}
                    </span>

                    <h2 className="mt-3 font-display text-2xl font-extrabold leading-[1.1] tracking-tight text-[#0e0e2c] sm:text-3xl">
                      <span className="inline-block -rotate-1 rounded-md border-2 border-[#0e0e2c] bg-[#3ed48c] px-2.5 py-0.5 shadow-[0_3px_0_0_#0e0e2c]">
                        {member.name}
                      </span>
                    </h2>

                    {member.nickname && (
                      <p className="mt-2 font-hand text-xl font-bold text-[#0e0e2c]">
                        &ldquo;{member.nickname}&rdquo;
                      </p>
                    )}

                    <p className="mt-2 text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#0e0e2c]/70">
                      SRKR · AIDS-B · 2023 - 2027
                    </p>

                    <div className="mt-4">
                      <Link
                        to={`/member/${member.regNo}`}
                        className="ink-pill inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-extrabold text-[#0e0e2c]"
                      >
                        Full Student Profile
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      )}
    </AnimatePresence>
  );
}

/** Full "#memories" gallery overlay matching wallofmemories.page /memories */
export function WomMemoriesAlbumModal({
  isOpen,
  onClose,
}: {
  isOpen: boolean;
  onClose: () => void;
}) {
  const [addedPhotos, setAddedPhotos] = useState<StoredRoomPhoto[]>(() =>
    getStoredRoomPhotos('store'),
  );
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  if (!isOpen) return null;

  const lightboxItems: LightboxItem[] = [
    ...GROUP_PHOTOS.map((p) => ({
      id: p.id,
      src: p.full,
      title: p.title,
      caption: p.caption,
      meta: [p.event, p.year].filter(Boolean).join(' · '),
    })),
    ...addedPhotos.map((p) => ({
      id: p.id,
      src: p.src,
      title: p.title,
      caption: p.caption,
      meta: 'Memory Store',
    })),
  ];

  return (
    <div className="wom-dot-bg fixed inset-0 z-50 overflow-y-auto pb-24">
      <button
        type="button"
        onClick={onClose}
        className="ink-pill fixed left-4 top-4 z-30 inline-flex h-11 items-center gap-2 rounded-full bg-white px-4 text-sm font-extrabold text-[#0e0e2c] sm:left-8 sm:top-6"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Wall
      </button>

      {/* Corner Scrapbook Stickers */}
      <div className="pointer-events-none fixed right-6 top-16 z-0 hidden opacity-85 sm:block rotate-6">
        <ScrapbookSticker kind="camera" className="h-24 w-24" />
      </div>
      <div className="pointer-events-none fixed left-6 top-20 z-0 hidden opacity-85 sm:block -rotate-6">
        <ScrapbookSticker kind="graduation-cap" className="h-24 w-24" />
      </div>

      <div className="relative z-10 flex flex-col items-center px-6 pb-10 pt-24 text-center sm:pt-28">
        <span className="rounded-full border-2 border-[#0e0e2c] bg-white px-4 py-1.5 text-[11px] font-extrabold uppercase tracking-[0.22em] text-[#0e0e2c] shadow-[0_3px_0_0_#0e0e2c]">
          SRKR AIDS-B · 2023 - 2027
        </span>
        <h1 className="relative mt-6 font-display text-[clamp(2.6rem,9vw,5rem)] font-extrabold leading-[1.05] tracking-[-0.04em] text-[#0e0e2c]">
          Our{' '}
          <span className="inline-block -rotate-2 rounded-md border-[2.5px] border-[#0e0e2c] bg-[#3ed48c] px-3 py-0.5 text-[#0e0e2c] shadow-[0_5px_0_0_#0e0e2c]">
            memories
          </span>
        </h1>
        <p className="mt-5 max-w-sm text-base font-semibold text-[#4b4b63]">
          Group moments, funny moments, everything in between.
        </p>
        <span className="mt-7 block h-1.5 w-24 rounded-full border-2 border-[#0e0e2c] bg-[#3ed48c]" />
      </div>

      <div className="relative z-10 mx-auto max-w-6xl space-y-8 px-4">
        <AddPhotoBox
          roomKey="store"
          roomLabel="Memory Store"
          accentColor="#ff86b8"
          uploadedPhotos={addedPhotos}
          onPhotosChange={setAddedPhotos}
          onOpenLightbox={(id) => {
            const idx = lightboxItems.findIndex((x) => x.id === id);
            if (idx >= 0) setLightboxIndex(idx);
          }}
        />

        <div className="columns-1 gap-5 space-y-5 sm:columns-2 lg:columns-3">
          {GROUP_PHOTOS.map((photo, idx) => (
            <button
              key={photo.id}
              type="button"
              onClick={() => setLightboxIndex(idx)}
              className="ink-card group block w-full break-inside-avoid overflow-hidden rounded-2xl p-3 text-left transition hover:-translate-y-1 hover:bg-[#fff3b0]"
            >
              <div className="overflow-hidden rounded-xl border-2 border-[#0e0e2c] bg-[#fff8ec]">
                <ProgressiveImage
                  src={photo.thumbnail}
                  alt={photo.caption || photo.title}
                  width={700}
                  height={500}
                  className="h-auto w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
              </div>
              <div className="px-1 pt-2.5">
                <div className="text-[10px] font-extrabold uppercase tracking-widest text-[#4b4b63]">
                  {[photo.event, photo.year].filter(Boolean).join(' · ')}
                </div>
                <div className="font-display text-sm font-extrabold text-[#0e0e2c]">
                  {photo.title}
                </div>
              </div>
            </button>
          ))}
        </div>

        <div className="flex flex-col items-center gap-3 pb-10 pt-6">
          <span className="block h-1.5 w-24 rounded-full border-2 border-[#0e0e2c] bg-[#3ed48c]" />
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#4b4b63]">
            SRKR AIDS-B · 2023 - 2027
          </p>
        </div>
      </div>

      <Lightbox
        items={lightboxItems}
        currentIndex={lightboxIndex}
        onClose={() => setLightboxIndex(null)}
        onChangeIndex={setLightboxIndex}
      />
    </div>
  );
}
