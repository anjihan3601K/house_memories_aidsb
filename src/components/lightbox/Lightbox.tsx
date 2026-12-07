import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';

export interface LightboxItem {
  id: string;
  src: string;
  title?: string;
  caption?: string;
  meta?: string;
}

interface LightboxProps {
  items: LightboxItem[];
  currentIndex: number | null;
  onClose: () => void;
  onChangeIndex: (nextIndex: number) => void;
}

export function Lightbox({ items, currentIndex, onClose, onChangeIndex }: LightboxProps) {
  const isOpen = currentIndex !== null && currentIndex >= 0 && currentIndex < items.length;
  const current = isOpen ? items[currentIndex] : null;
  const touchStartX = useRef<number | null>(null);
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [current?.src]);

  const goPrev = useCallback(() => {
    if (!isOpen || items.length <= 1) return;
    onChangeIndex((currentIndex - 1 + items.length) % items.length);
  }, [currentIndex, isOpen, items.length, onChangeIndex]);

  const goNext = useCallback(() => {
    if (!isOpen || items.length <= 1) return;
    onChangeIndex((currentIndex + 1) % items.length);
  }, [currentIndex, isOpen, items.length, onChangeIndex]);

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goPrev();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        goNext();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose, goPrev, goNext]);

  return (
    <AnimatePresence>
      {isOpen && current && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={current.title || 'Photo viewer'}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#0e0e2c]/85 p-4 backdrop-blur-md"
          onClick={onClose}
          onTouchStart={(e) => {
            touchStartX.current = e.touches[0]?.clientX ?? null;
          }}
          onTouchEnd={(e) => {
            if (touchStartX.current === null) return;
            const delta = (e.changedTouches[0]?.clientX ?? 0) - touchStartX.current;
            if (Math.abs(delta) > 48) {
              if (delta > 0) goPrev();
              else goNext();
            }
            touchStartX.current = null;
          }}
        >
          <div className="flex w-full max-w-5xl items-center justify-between pb-3 text-sm">
            <span className="rounded-full border-2 border-[#0e0e2c] bg-[#ffd93b] px-3 py-1 font-mono text-xs font-extrabold text-[#0e0e2c]">
              {currentIndex + 1} / {items.length}
            </span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onClose();
              }}
              aria-label="Close photo viewer"
              className="ink-pill flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#0e0e2c]"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div
            className="relative flex w-full max-w-5xl flex-1 items-center justify-center overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {items.length > 1 && (
              <button
                type="button"
                onClick={goPrev}
                aria-label="Previous photo"
                className="ink-pill absolute left-2 z-10 flex h-11 w-11 items-center justify-center rounded-full bg-white text-[#0e0e2c]"
              >
                <ChevronLeft className="h-6 w-6" />
              </button>
            )}

            <motion.div
              key={current.id}
              initial={{ opacity: 0.4, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.25 }}
              className="wood-frame max-h-[75vh] max-w-full overflow-hidden rounded-2xl p-2 sm:p-3"
            >
              {!imgError ? (
                <img
                  src={current.src}
                  alt={current.caption || current.title || 'Class memory photograph'}
                  decoding="async"
                  onError={() => setImgError(true)}
                  className="max-h-[68vh] w-auto max-w-full rounded-lg border-2 border-[#0e0e2c] object-contain"
                />
              ) : (
                <div className="flex h-64 w-80 items-center justify-center rounded-lg bg-[#fff8ec] text-sm font-bold text-[#4b4b63]">
                  Image could not be loaded.
                </div>
              )}
            </motion.div>

            {items.length > 1 && (
              <button
                type="button"
                onClick={goNext}
                aria-label="Next photo"
                className="ink-pill absolute right-2 z-10 flex h-11 w-11 items-center justify-center rounded-full bg-white text-[#0e0e2c]"
              >
                <ChevronRight className="h-6 w-6" />
              </button>
            )}
          </div>

          {(current.title || current.caption || current.meta) && (
            <div
              className="ink-card mt-3 max-w-2xl rounded-2xl bg-white px-5 py-3 text-center"
              onClick={(e) => e.stopPropagation()}
            >
              {current.title && (
                <h4 className="font-display text-lg font-extrabold text-[#0e0e2c]">
                  {current.title}
                </h4>
              )}
              {current.caption && (
                <p className="mt-0.5 font-hand text-2xl font-bold text-[#0e0e2c]">
                  {current.caption}
                </p>
              )}
              {current.meta && (
                <p className="mt-0.5 text-xs font-bold uppercase tracking-wider text-[#4b4b63]">
                  {current.meta}
                </p>
              )}
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
