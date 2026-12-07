import { useEffect, useState } from 'react';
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

export interface BookMemoryPage {
  id: string;
  title: string;
  image?: string;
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

/**
 * Interactive leather-bound 2-page spread book reader:
 * left page displays the photograph, right page displays stories, details & tags,
 * with a 3D perspective page-flip animation and mobile touch swipe support.
 */
export function MemoryBookReaderModal({
  book,
  onClose,
  onZoomImage,
}: MemoryBookReaderModalProps) {
  const [pageIdx, setPageIdx] = useState(0);
  const [flipDir, setFlipDir] = useState<1 | -1>(1);
  const [touchStartX, setTouchStartX] = useState<number | null>(null);

  useEffect(() => {
    setPageIdx(0);
    setFlipDir(1);
  }, [book?.id]);

  const totalPages = book?.pages.length ?? 0;
  const current = book?.pages[pageIdx];

  const goTo = (next: number) => {
    if (!book || next < 0 || next >= book.pages.length || next === pageIdx) return;
    setFlipDir(next > pageIdx ? 1 : -1);
    setPageIdx(next);
  };

  useEffect(() => {
    if (!book) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowRight') goTo(pageIdx + 1);
      else if (e.key === 'ArrowLeft') goTo(pageIdx - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (!book || !current) return null;

  const leftPageNum = pageIdx * 2 + 1;
  const rightPageNum = pageIdx * 2 + 2;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.16 }}
        className="fixed inset-0 z-50 flex items-center justify-center bg-[#0e0e2c]/70 p-2.5 sm:p-6"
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
            if (dx < -45) goTo(pageIdx + 1);
            else if (dx > 45) goTo(pageIdx - 1);
          }}
          className="relative flex max-h-[92dvh] w-full max-w-4xl flex-col"
          style={{ perspective: '1600px' }}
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

          {/* Hardcover Outer Binding Frame */}
          <div
            className="relative flex flex-1 flex-col overflow-hidden rounded-[26px] border-[3px] border-[#0e0e2c] p-2 shadow-[0_14px_0_0_#0e0e2c,0_26px_60px_rgba(0,0,0,0.5)] sm:p-3.5"
            style={{ backgroundColor: book.coverColor }}
          >
            {/* Gold Bookmark Ribbon dangling from top spine */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute left-1/2 top-0 z-30 hidden h-12 w-4 -translate-x-1/2 rounded-b-sm border-x border-b border-[#0e0e2c] shadow-sm sm:block"
              style={{
                backgroundColor: book.accentHex,
                clipPath: 'polygon(0 0, 100% 0, 100% 100%, 50% 78%, 0 100%)',
              }}
            />

            {/* Stacked Paper Edge Thickness */}
            <div className="relative flex-1 overflow-y-auto rounded-[18px] border-2 border-[#0e0e2c] bg-[#f4ead2] shadow-inner">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={`${book.id}-page-${pageIdx}`}
                  initial={{
                    opacity: 0,
                    rotateY: flipDir > 0 ? 18 : -18,
                    x: flipDir > 0 ? 22 : -22,
                  }}
                  animate={{ opacity: 1, rotateY: 0, x: 0 }}
                  exit={{
                    opacity: 0,
                    rotateY: flipDir > 0 ? -18 : 18,
                    x: flipDir > 0 ? -22 : 22,
                  }}
                  transition={{ duration: 0.24, ease: 'easeOut' }}
                  style={{ transformStyle: 'preserve-3d' }}
                  className="grid min-h-[340px] grid-cols-1 md:min-h-[430px] md:grid-cols-2"
                >
                  {/* LEFT PAGE: ARCHIVAL PHOTOGRAPH PLATE */}
                  <div
                    className="relative flex flex-col justify-between border-b-2 border-[#d4c4a2] bg-[#fffaf0] p-4 sm:p-6 md:border-b-0 md:border-r-2"
                    style={{
                      backgroundImage:
                        'radial-gradient(rgba(120,90,40,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(0,0,0,0) 88%, rgba(78,52,20,0.09) 100%)',
                      backgroundSize: '18px 18px, 100% 100%',
                    }}
                  >
                    <div className="mb-2 flex items-center justify-between text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#7a6443]">
                      <span>{book.subtitle}</span>
                      <span className="font-mono">P.{String(leftPageNum).padStart(2, '0')}</span>
                    </div>

                    {/* Photo Mounted With Corner Tabs */}
                    <div className="relative my-auto flex flex-col items-center">
                      <div className="relative w-full overflow-hidden rounded-xl border-[2.5px] border-[#0e0e2c] bg-[#f6ecd7] p-2 shadow-[0_6px_0_0_#c9b58e]">
                        <div className="relative aspect-[4/3] w-full overflow-hidden rounded-lg border border-[#0e0e2c]/30 bg-[#fff8ec]">
                          {current.image ? (
                            <ProgressiveImage
                              src={current.image}
                              alt={current.title}
                              width={640}
                              height={480}
                              fallbackName={current.title}
                              fallbackSeed={current.id}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="grid h-full w-full place-items-center bg-[#fff3b0]/50 p-6 text-center">
                              <Bookmark className="h-8 w-8 text-[#4b4b63]" />
                            </div>
                          )}

                          {onZoomImage && current.image && (
                            <button
                              type="button"
                              onClick={() => onZoomImage(current.id)}
                              aria-label="Inspect full size photo"
                              className="ink-pill absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-[10px] font-extrabold text-[#0e0e2c]"
                            >
                              <Maximize2 className="h-3 w-3" />
                              Zoom
                            </button>
                          )}
                        </div>

                        {current.caption && (
                          <p className="mt-2 truncate px-1 text-center font-hand text-xl font-bold text-[#0e0e2c]">
                            {current.caption}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="mt-3 flex items-center justify-between text-[10px] font-bold text-[#7a6443]">
                      <span>SRKR · AIDS-B Archive</span>
                      <span>Plate #{pageIdx + 1}</span>
                    </div>
                  </div>

                  {/* RIGHT PAGE: MEMORY STORY, INFO & TAGS */}
                  <div
                    className="relative flex flex-col justify-between bg-[#fffdf7] p-4 sm:p-6"
                    style={{
                      backgroundImage:
                        'repeating-linear-gradient(180deg, transparent 0px, transparent 27px, rgba(160,136,92,0.12) 28px), linear-gradient(270deg, rgba(0,0,0,0) 88%, rgba(78,52,20,0.09) 100%)',
                    }}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#7a6443]">
                        <span className="inline-flex items-center gap-1">
                          <Bookmark className="h-3 w-3" />
                          Memory Notes
                        </span>
                        <span className="font-mono">P.{String(rightPageNum).padStart(2, '0')}</span>
                      </div>

                      <div
                        className="my-2.5 h-1.5 w-16 rounded-full border border-[#0e0e2c]"
                        style={{ backgroundColor: current.accent || book.accentHex }}
                      />

                      <h3 className="font-display text-xl font-extrabold leading-tight text-[#0e0e2c] sm:text-2xl">
                        {current.title}
                      </h3>

                      {current.subtitle && (
                        <p className="mt-1 font-mono text-xs font-bold text-[#4b4b63]">
                          {current.subtitle}
                        </p>
                      )}

                      <div className="mt-4 rounded-2xl border-2 border-[#0e0e2c]/15 bg-[#fff8ec]/85 p-3.5 shadow-xs">
                        <p className="font-hand text-xl font-bold leading-relaxed text-[#0e0e2c] sm:text-2xl">
                          “{current.story}”
                        </p>
                      </div>
                    </div>

                    {/* Tags & Footer Info */}
                    <div className="mt-4 space-y-2.5 border-t-2 border-dashed border-[#d4c4a2] pt-3">
                      <div className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-[#7a6443]">
                        <Tag className="h-3 w-3" />
                        <span>Tags &amp; Chapter Info</span>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {current.tags.map((tag) => (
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
                </motion.div>
              </AnimatePresence>
            </div>
          </div>

          {/* Bottom Page Turning Controls */}
          <div className="mt-2.5 flex items-center justify-between gap-3 px-1">
            <button
              type="button"
              onClick={() => goTo(pageIdx - 1)}
              disabled={pageIdx === 0}
              className="ink-pill inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-extrabold text-[#0e0e2c] disabled:cursor-not-allowed disabled:opacity-45"
            >
              <ChevronLeft className="h-4 w-4" />
              <span>Prev Page</span>
            </button>

            <span className="rounded-full border-2 border-[#0e0e2c] bg-[#ffd93b] px-3.5 py-1 font-mono text-xs font-extrabold text-[#0e0e2c]">
              {pageIdx + 1} / {totalPages}
            </span>

            <button
              type="button"
              onClick={() => goTo(pageIdx + 1)}
              disabled={pageIdx >= totalPages - 1}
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
