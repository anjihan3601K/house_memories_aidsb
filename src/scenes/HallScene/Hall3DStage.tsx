import { lazy, Suspense } from 'react';
import { PageLoader } from '@/components/common/PageLoader';
import type { HallWallView } from './House3DWorld';

const House3DWorld = lazy(() =>
  import('./House3DWorld').then((m) => ({ default: m.House3DWorld })),
);

export type { HallWallView };

export function Hall3DStage({ activeWall }: { activeWall: HallWallView }) {
  return (
    <Suspense fallback={<PageLoader label="Building 3D house interior..." />}>
      <House3DWorld activeWall={activeWall} />
    </Suspense>
  );
}
