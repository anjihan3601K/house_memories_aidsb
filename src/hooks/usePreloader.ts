import { useEffect, useState } from 'react';
import { CLASS_REPRESENTATIVES } from '@/data/crs';

interface UsePreloaderResult {
  progress: number;
  isReady: boolean;
  skip: () => void;
}

function preloadImage(src: string): Promise<void> {
  return new Promise((resolve) => {
    const img = new Image();
    const timer = window.setTimeout(() => resolve(), 2500);
    img.onload = () => {
      window.clearTimeout(timer);
      resolve();
    };
    img.onerror = () => {
      window.clearTimeout(timer);
      // Gracefully handle missing or failed assets
      resolve();
    };
    img.src = src;
  });
}

export function usePreloader(skipImmediately = false): UsePreloaderResult {
  const [progress, setProgress] = useState<number>(skipImmediately ? 100 : 12);
  const [isReady, setIsReady] = useState<boolean>(skipImmediately);

  useEffect(() => {
    if (skipImmediately) {
      setProgress(100);
      setIsReady(true);
      return;
    }

    let cancelled = false;
    const startTime = performance.now();
    const MIN_MS = 1500;
    const MAX_MS = 4000;

    const assetsToLoad: Promise<void>[] = [];

    // 1. Wait for web fonts
    if (document.fonts && document.fonts.ready) {
      assetsToLoad.push(
        document.fonts.ready
          .then(() => undefined)
          .catch(() => undefined),
      );
    }

    // 2. Preload CR photographs (outside-scene + hall CRs per Section 15)
    for (const cr of CLASS_REPRESENTATIVES) {
      if (cr.photo) {
        assetsToLoad.push(preloadImage(cr.photo));
      }
    }

    const totalTasks = Math.max(1, assetsToLoad.length);
    let completed = 0;

    const tracked = assetsToLoad.map((promise) =>
      promise.then(() => {
        completed += 1;
        if (!cancelled) {
          const pct = Math.min(92, Math.round(20 + (completed / totalTasks) * 72));
          setProgress((prev) => Math.max(prev, pct));
        }
      }),
    );

    const finish = () => {
      if (cancelled) return;
      setProgress(100);
      setIsReady(true);
    };

    const maxTimer = window.setTimeout(finish, MAX_MS);

    Promise.all(tracked).then(() => {
      if (cancelled) return;
      const elapsed = performance.now() - startTime;
      const remaining = Math.max(0, MIN_MS - elapsed);
      window.setTimeout(finish, remaining);
    });

    return () => {
      cancelled = true;
      window.clearTimeout(maxTimer);
    };
  }, [skipImmediately]);

  const skip = () => {
    setProgress(100);
    setIsReady(true);
  };

  return { progress, isReady, skip };
}
