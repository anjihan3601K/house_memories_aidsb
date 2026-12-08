import { lazy, Suspense } from 'react';
import { useLocation } from 'react-router-dom';
import { Hall3DStage, type HallWallView } from './Hall3DStage';
import { PageLoader } from '@/components/common/PageLoader';

const PeoplePageContent = lazy(() => import('@/pages/PeoplePage'));
const PhotosPageContent = lazy(() => import('@/pages/PhotosPage'));

function getWallFromPath(pathname: string): HallWallView {
  if (pathname === '/hall/people') return 'left';
  if (pathname === '/hall/photos') return 'right';
  return 'center';
}

export default function HallWingLayout() {
  const { pathname } = useLocation();
  const activeWall = getWallFromPath(pathname);

  return (
    <div className="min-h-[calc(100dvh-58px)] w-full bg-[#F5F4F0]">
      <Hall3DStage activeWall={activeWall} />

      {activeWall === 'left' && (
        <Suspense fallback={<PageLoader label="Loading 72 friends..." />}>
          <PeoplePageContent embedded />
        </Suspense>
      )}

      {activeWall === 'right' && (
        <Suspense fallback={<PageLoader label="Loading photo wall..." />}>
          <PhotosPageContent embedded />
        </Suspense>
      )}
    </div>
  );
}
