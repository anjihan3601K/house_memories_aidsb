import { useCallback, useRef } from 'react';

const routePrefetchMap: Record<string, () => Promise<unknown>> = {
  '/hall': () => import('@/scenes/HallScene/HallWingLayout'),
  '/hall/people': () => import('@/scenes/HallScene/HallWingLayout'),
  '/hall/photos': () => import('@/scenes/HallScene/HallWingLayout'),
  '/store': () => import('@/pages/StorePage'),
  '/floor': () => import('@/pages/FloorPage'),
  '/room/trips': () => import('@/rooms/Trips/TripsRoom'),
  '/room/exams': () => import('@/rooms/Exams/ExamsRoom'),
  '/room/signature-day': () => import('@/rooms/SignatureDay/SignatureDayRoom'),
  '/room/special-guests': () => import('@/rooms/SpecialGuests/SpecialGuestsRoom'),
  '/room/heroes': () => import('@/rooms/Heroes/HeroesRoom'),
  '/room/cinema': () => import('@/rooms/Terrace/TerraceRoom'),
  '/room/terrace': () => import('@/rooms/Terrace/TerraceRoom'),
};

export function usePrefetch() {
  const prefetchedRef = useRef<Set<string>>(new Set());

  const prefetchRoute = useCallback((route: string) => {
    if (prefetchedRef.current.has(route)) return;
    const loader = routePrefetchMap[route];
    if (loader) {
      prefetchedRef.current.add(route);
      loader().catch(() => {
        prefetchedRef.current.delete(route);
      });
    }
  }, []);

  const prefetchImages = useCallback((urls: string[]) => {
    for (const url of urls) {
      if (!url || prefetchedRef.current.has(url)) continue;
      prefetchedRef.current.add(url);
      const img = new Image();
      img.decoding = 'async';
      img.src = url;
    }
  }, []);

  return { prefetchRoute, prefetchImages };
}
