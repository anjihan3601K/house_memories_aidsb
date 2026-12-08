import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Bookmark,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Tag,
  X,
} from 'lucide-react';
import { ProgressiveImage } from '@/components/common/ProgressiveImage';
import { InitialsAvatar } from '@/components/common/InitialsAvatar';

export interface BookMemoryPage {
  id: string;
  title: string;
  image?: string;
  isMissingPhoto?: boolean;
  regNo?: string;
  caption?: string;
  story: string;
  subtitle?: string;
  tags: string[];
  accent?: string;
}

export interface MemoryBookData {
  id: string;
  volumeLabel: string;
  title: string;
  subtitle: string;
  coverColor: string;
  spineColor: string;
  accentHex: string;
  pages: BookMemoryPage[];
}

interface MemoryBookReaderModalProps {
  book: MemoryBookData | null;
  onClose: () => void;
  onZoomImage?: (id: string) => void;
}

interface ActiveTurnState {
  id: number;
  from: number;
  to: number;
  dir: 1 | -1;
}

function LeftPhotoPage({
  book,
  page,
  spreadIndex,
  onZoomImage,
}: {
  book: MemoryBookData;
  page: BookMemoryPage;
  spreadIndex: number;
  onZoomImage?: (id: string) => void;
}) {
  const pageNum = spreadIndex * 2 + 1;
  return (
    <div
      className="relative flex h-full w-full flex-col justify-between bg-[#fffaf0] p-4 sm:p-6"
      style={{
        backgroundImage:
          'radial-gradient(rgba(120,90,40,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(0,0,0,0) 82%, rgba(56,36,12,0.13) 100%)',
        backgroundSize: '18px 18px, 100% 100%',
      }}
    >
      <div className="mb-2 flex items-center justify-between text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#7a6443]">
        <span className="truncate">{book.subtitle}</span>
        <span className="shrink-0 font-mono">P.{String(pageNum).padStart(2, '0')}</span>
      </div>

      <div className="relative my-auto flex flex-col items-center">
        <div className="relative w-full overflow-hidden rounded-xl border-[2.5px] border-[#0e0e2c] bg-[#f6ecd7] p-2 shadow-[0_6px_0_0_#c9b58e]">
          <div className="relative aspect-[4/3] w-full overflow-hidden rounded-lg border border-[#0e0e2c]/30 bg-[#f7efe0]">
            {page.image && !page.isMissingPhoto ? (
              <ProgressiveImage
                key={page.image}
                src={page.image}
                alt={page.title}
                width={640}
                height={480}
                priority
                fallbackName={page.title}
                fallbackSeed={page.id}
                imgClassName="h-full w-full object-contain bg-[#f5ebd6]"
                className="h-full w-full"
              />
            ) : page.isMissingPhoto ? (
              <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-[#fff3b0]/45 p-4 text-center">
                <div className="h-20 w-20 overflow-hidden rounded-2xl border-2 border-[#0e0e2c] shadow-[0_4px_0_0_#0e0e2c]">
                  <InitialsAvatar
                    name={page.title}
                    seed={page.regNo || page.id}
                    className="h-full w-full text-xl"
                  />
                </div>
                {page.regNo && (
                  <span className="rounded-full border border-[#0e0e2c] bg-white px-2.5 py-0.5 font-mono text-[11px] font-extrabold text-[#0e0e2c]">
                    {page.regNo}
                  </span>
                )}
                <span className="text-[11px] font-bold text-[#4b4b63]">
                  Portrait pending upload
                </span>
              </div>
            ) : (
              <div className="grid h-full w-full place-items-center bg-[#fff3b0]/50 p-6 text-center">
                <Bookmark className="h-8 w-8 text-[#4b4b63]" />
              </div>
            )}

            {onZoomImage && page.image && !page.isMissingPhoto && (
              <button
                type="button"
                onClick={() => onZoomImage(page.id)}
                aria-label="Inspect full size photo"
                className="ink-pill absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-[10px] font-extrabold text-[#0e0e2c]"
              >
                <Maximize2 className="h-3 w-3" />
                Zoom
              </button>
            )}
          </div>

          {page.caption && (
            <p className="mt-2 truncate px-1 text-center font-hand text-xl font-bold text-[#0e0e2c]">
              {page.caption}
            </p>
          )}
        </div>
      </div>

      <div className="mt-3 flex items-center justify-between text-[10px] font-bold text-[#7a6443]">
        <span>SRKR · AIDS-B Archive</span>
        <span>Plate #{spreadIndex + 1}</span>
      </div>
    </div>
  );
}

function RightNotesPage({
  book,
  page,
  spreadIndex,
}: {
  book: MemoryBookData;
  page: BookMemoryPage;
  spreadIndex: number;
}) {
  const pageNum = spreadIndex * 2 + 2;
  return (
    <div
      className="relative flex h-full w-full flex-col justify-between bg-[#fffdf7] p-4 sm:p-6"
      style={{
        backgroundImage:
          'repeating-linear-gradient(180deg, transparent 0px, transparent 27px, rgba(160,136,92,0.12) 28px), linear-gradient(270deg, rgba(0,0,0,0) 82%, rgba(56,36,12,0.13) 100%)',
      }}
    >
      <div>
        <div className="flex items-center justify-between gap-2 text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#7a6443]">
          <span className="inline-flex items-center gap-1">
            <Bookmark className="h-3 w-3" />
            Memory Notes
          </span>
          <span className="font-mono">P.{String(pageNum).padStart(2, '0')}</span>
        </div>

        <div
          className="my-2.5 h-1.5 w-16 rounded-full border border-[#0e0e2c]"
          style={{ backgroundColor: page.accent || book.accentHex }}
        />

        <h3 className="font-display text-xl font-extrabold leading-tight text-[#0e0e2c] sm:text-2xl">
          {page.title}
        </h3>

        {page.subtitle && (
          <p className="mt-1 font-mono text-xs font-bold text-[#4b4b63]">{page.subtitle}</p>
        )}

        <div className="mt-4 rounded-2xl border-2 border-[#0e0e2c]/15 bg-[#fff8ec]/90 p-3.5 shadow-xs">
          <p className="font-hand text-xl font-bold leading-relaxed text-[#0e0e2c] sm:text-2xl">
            “{page.story}”
          </p>
        </div>
      </div>

      <div className="mt-4 space-y-2.5 border-t-2 border-dashed border-[#d4c4a2] pt-3">
        <div className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-[#7a6443]">
          <Tag className="h-3 w-3" />
          <span>Tags &amp; Chapter Info</span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {page.tags.map((tag) => (
            <span
              key={tag}
              className="rounded-full border-[1.5px] border-[#0e0e2c] bg-[#fff3b0] px-2.5 py-0.5 font-mono text-[10px] font-extrabold text-[#0e0e2c]"
            >
              #{tag.replace(/^#/, '')}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

/**
 * Interactive leather-bound 2-page spread book reader with a genuine
 * 2-sided 3D hinged page leaf turning physically across the book spine.
 */
export function MemoryBookReaderModal({
  book,
  onClose,
  onZoomImage,
}: MemoryBookReaderModalProps) {
  const [pageIdx, setPageIdx] = useState(0);
  const [turn, setTurn] = useState<ActiveTurnState | null>(null);
  const [touchStartX, setTouchStartX] = useState<number | null>(null);
  const turnTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setPageIdx(0);
    setTurn(null);
    if (turnTimerRef.current) {
      window.clearTimeout(turnTimerRef.current);
      turnTimerRef.current = null;
    }
  }, [book?.id]);

  useEffect(() => {
    return () => {
      if (turnTimerRef.current) window.clearTimeout(turnTimerRef.current);
    };
  }, []);

  const totalPages = book?.pages.length ?? 0;

  const goTo = useCallback(
    (next: number) => {
      if (!book || next < 0 || next >= book.pages.length) return;
      const activeFrom = turn ? turn.to : pageIdx;
      if (next === activeFrom) return;

      if (turnTimerRef.current) window.clearTimeout(turnTimerRef.current);
      const dir: 1 | -1 = next > activeFrom ? 1 : -1;
      const turnId = Date.now() + Math.random();

      setTurn({ id: turnId, from: activeFrom, to: next, dir });
      turnTimerRef.current = window.setTimeout(() => {
        setPageIdx(next);
        setTurn(null);
        turnTimerRef.current = null;
      }, 540);
    },
    [book, pageIdx, turn],
  );

  useEffect(() => {
    if (!book) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault();
        e.stopPropagation();
      }
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowRight') goTo((turn ? turn.to : pageIdx) + 1);
      else if (e.key === 'ArrowLeft') goTo((turn ? turn.to : pageIdx) - 1);
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [book, goTo, onClose, pageIdx, turn]);

  if (!book || totalPages === 0) return null;

  const activeIdx = turn ? turn.to : pageIdx;
  // Underlying left & right stationary pages during an active turn:
  const baseLeftIdx = turn ? (turn.dir === 1 ? turn.from : turn.to) : pageIdx;
  const baseRightIdx = turn ? (turn.dir === 1 ? turn.to : turn.from) : pageIdx;

  const baseLeftPage = book.pages[baseLeftIdx] ?? book.pages[0];
  const baseRightPage = book.pages[baseRightIdx] ?? book.pages[0];

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.16 }}
        className="fixed inset-0 z-50 flex items-center justify-center bg-[#0e0e2c]/72 p-2.5 sm:p-6"
        onClick={onClose}
      >
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={`${book.title} Open Book Reader`}
          initial={{ opacity: 0, scale: 0.72, y: 40, rotateX: 16 }}
          animate={{ opacity: 1, scale: 1, y: 0, rotateX: 0 }}
          exit={{ opacity: 0, scale: 0.78, y: 30 }}
          transition={{ type: 'spring', stiffness: 280, damping: 24 }}
          onClick={(e) => e.stopPropagation()}
          onTouchStart={(e) => setTouchStartX(e.touches[0]?.clientX ?? null)}
          onTouchEnd={(e) => {
            if (touchStartX === null) return;
            const dx = (e.changedTouches[0]?.clientX ?? touchStartX) - touchStartX;
            setTouchStartX(null);
            if (dx < -45) goTo(activeIdx + 1);
            else if (dx > 45) goTo(activeIdx - 1);
          }}
          className="relative flex max-h-[92dvh] w-full max-w-4xl flex-col"
        >
          {/* Top Book Header Strip */}
          <div className="mb-2 flex items-center justify-between gap-2 px-1">
            <div className="inline-flex items-center gap-2 rounded-full border-2 border-[#0e0e2c] bg-[#fff8ec] px-3 py-1 shadow-[0_3px_0_0_#0e0e2c]">
              <BookOpen className="h-3.5 w-3.5 text-[#0e0e2c]" />
              <span className="font-mono text-[10px] font-extrabold uppercase tracking-wider text-[#0e0e2c]">
                {book.volumeLabel}
              </span>
              <span className="hidden font-display text-xs font-extrabold text-[#4b4b63] sm:inline">
                · {book.title}
              </span>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Put book back on shelf"
              className="ink-pill inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 text-xs font-extrabold text-[#0e0e2c]"
            >
              <X className="h-3.5 w-3.5" />
              <span>Close Book</span>
            </button>
          </div>

          {/* Hardcover Leather Outer Frame */}
          <div
            className="relative flex flex-1 flex-col overflow-hidden rounded-[26px] border-[3px] border-[#0e0e2c] p-2 shadow-[0_14px_0_0_#0e0e2c,0_26px_60px_rgba(0,0,0,0.5)] sm:p-3.5"
            style={{ backgroundColor: book.coverColor }}
          >
            {/* Gold Bookmark Ribbon dangling from center spine */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute left-1/2 top-0 z-30 hidden h-12 w-4 -translate-x-1/2 rounded-b-sm border-x border-b border-[#0e0e2c] shadow-sm md:block"
              style={{
                backgroundColor: book.accentHex,
                clipPath: 'polygon(0 0, 100% 0, 100% 100%, 50% 78%, 0 100%)',
              }}
            />

            {/* Open Book Paper Block with Real Deep 3D Perspective */}
            <div
              className="relative flex-1 overflow-y-auto md:overflow-hidden rounded-[18px] border-2 border-[#0e0e2c] bg-[#f4ead2] shadow-inner"
              style={{ perspective: '2200px', perspectiveOrigin: '50% 45%' }}
            >
              {/* Stationary Two-Page Spread */}
              <div
                className="relative grid min-h-[340px] grid-cols-1 md:min-h-[440px] md:grid-cols-2"
                style={{ transformStyle: 'preserve-3d' }}
              >
                {/* Left Resting Page */}
                <div className="relative border-b-2 border-[#d4c4a2] md:border-b-0 md:border-r md:border-[#b7a581]">
                  <LeftPhotoPage
                    book={book}
                    page={baseLeftPage}
                    spreadIndex={baseLeftIdx}
                    onZoomImage={onZoomImage}
                  />
                </div>

                {/* Right Resting Page */}
                <div className="relative">
                  <RightNotesPage
                    book={book}
                    page={baseRightPage}
                    spreadIndex={baseRightIdx}
                  />
                </div>

                {/* Deep Physical Spine Gutter Shadow */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 left-1/2 z-10 hidden w-8 -translate-x-1/2 md:block"
                  style={{
                    background:
                      'linear-gradient(90deg, rgba(0,0,0,0) 0%, rgba(45,28,10,0.16) 46%, rgba(30,18,6,0.28) 50%, rgba(45,28,10,0.16) 54%, rgba(0,0,0,0) 100%)',
                  }}
                />

                {/* REAL 3D HINGED TURNING PAPER LEAF (Desktop 2-Page Physical Page Flip) */}
                {turn && turn.dir === 1 && (
                  <motion.div
                    key={`turn-fwd-${turn.id}`}
                    initial={{ rotateY: 0 }}
                    animate={{ rotateY: -180 }}
                    transition={{ duration: 0.54, ease: [0.645, 0.045, 0.355, 1] }}
                    style={{
                      transformOrigin: 'left center',
                      transformStyle: 'preserve-3d',
                    }}
                    className="pointer-events-none absolute inset-y-0 left-1/2 right-0 z-20 hidden md:block"
                  >
                    {/* Front side of lifting right sheet (old Right Notes page) */}
                    <div
                      className="absolute inset-0 overflow-hidden shadow-2xl"
                      style={{ backfaceVisibility: 'hidden' }}
                    >
                      <RightNotesPage
                        book={book}
                        page={book.pages[turn.from]}
                        spreadIndex={turn.from}
                      />
                      <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 0.28 }}
                        transition={{ duration: 0.27 }}
                        className="pointer-events-none absolute inset-0 bg-gradient-to-l from-black/25 via-transparent to-black/15"
                      />
                    </div>

                    {/* Back side of turning sheet (new Left Photo page landing smoothly on Left!) */}
                    <div
                      className="absolute inset-0 overflow-hidden shadow-2xl"
                      style={{
                        backfaceVisibility: 'hidden',
                        transform: 'rotateY(180deg)',
                      }}
                    >
                      <LeftPhotoPage
                        book={book}
                        page={book.pages[turn.to]}
                        spreadIndex={turn.to}
                      />
                    </div>
                  </motion.div>
                )}

                {turn && turn.dir === -1 && (
                  <motion.div
                    key={`turn-back-${turn.id}`}
                    initial={{ rotateY: 0 }}
                    animate={{ rotateY: 180 }}
                    transition={{ duration: 0.54, ease: [0.645, 0.045, 0.355, 1] }}
                    style={{
                      transformOrigin: 'right center',
                      transformStyle: 'preserve-3d',
                    }}
                    className="pointer-events-none absolute inset-y-0 left-0 right-1/2 z-20 hidden md:block"
                  >
                    {/* Front side of lifting left sheet (old Left Photo page) */}
                    <div
                      className="absolute inset-0 overflow-hidden shadow-2xl"
                      style={{ backfaceVisibility: 'hidden' }}
                    >
                      <LeftPhotoPage
                        book={book}
                        page={book.pages[turn.from]}
                        spreadIndex={turn.from}
                      />
                      <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 0.28 }}
                        transition={{ duration: 0.27 }}
                        className="pointer-events-none absolute inset-0 bg-gradient-to-r from-black/25 via-transparent to-black/15"
                      />
                    </div>

                    {/* Back side landing onto Right side (previous Right Notes page!) */}
                    <div
                      className="absolute inset-0 overflow-hidden shadow-2xl"
                      style={{
                        backfaceVisibility: 'hidden',
                        transform: 'rotateY(-180deg)',
                      }}
                    >
                      <RightNotesPage
                        book={book}
                        page={book.pages[turn.to]}
                        spreadIndex={turn.to}
                      />
                    </div>
                  </motion.div>
                )}

                {/* Mobile 3D Hinge Leaf Curl for Single-Column Portrait Screens */}
                {turn && (
                  <motion.div
                    key={`turn-mob-${turn.id}`}
                    initial={{ rotateY: 0, opacity: 1 }}
                    animate={{
                      rotateY: turn.dir === 1 ? -110 : 110,
                      opacity: 0,
                    }}
                    transition={{ duration: 0.44, ease: [0.645, 0.045, 0.355, 1] }}
                    style={{
                      transformOrigin: turn.dir === 1 ? 'left center' : 'right center',
                      transformStyle: 'preserve-3d',
                    }}
                    className="pointer-events-none absolute inset-0 z-20 bg-[#fffaf0] shadow-2xl md:hidden"
                  >
                    <RightNotesPage
                      book={book}
                      page={book.pages[turn.from]}
                      spreadIndex={turn.from}
                    />
                  </motion.div>
                )}
              </div>
            </div>
          </div>

          {/* Bottom Page Turning Controls */}
          <div className="mt-2.5 flex items-center justify-between gap-3 px-1">
            <button
              type="button"
              onClick={() => goTo(activeIdx - 1)}
              disabled={activeIdx === 0}
              className="ink-pill inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-extrabold text-[#0e0e2c] disabled:cursor-not-allowed disabled:opacity-45"
            >
              <ChevronLeft className="h-4 w-4" />
              <span>Prev Page</span>
            </button>

            <span className="rounded-full border-2 border-[#0e0e2c] bg-[#ffd93b] px-3.5 py-1 font-mono text-xs font-extrabold text-[#0e0e2c]">
              {activeIdx + 1} / {totalPages}
            </span>

            <button
              type="button"
              onClick={() => goTo(activeIdx + 1)}
              disabled={activeIdx >= totalPages - 1}
              className="ink-pill inline-flex items-center gap-1.5 rounded-full bg-[#3ed48c] px-4 py-2 text-xs font-extrabold text-[#0e0e2c] disabled:cursor-not-allowed disabled:opacity-45"
            >
              <span>Flip Page</span>
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
