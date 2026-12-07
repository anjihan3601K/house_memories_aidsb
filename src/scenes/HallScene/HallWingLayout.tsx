import { lazy, Suspense } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Archive, ArrowUp } from 'lucide-react';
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
    <div className="min-h-[calc(100vh-57px)] bg-[#F5F4F0]">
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

      {activeWall === 'center' && (
        <div className="hall-wall px-4 py-6 text-center text-xs font-bold text-[#0e0e2c]">
          <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-center gap-3">
            <span className="ink-card rounded-full px-3.5 py-1.5">
              Keys: <kbd className="font-mono">WASD</kbd> Walk · <kbd className="font-mono">Tab</kbd> Walk/Orbital · <kbd className="font-mono">P</kbd> Floor Plan · <kbd className="font-mono">T</kbd> Toggle Roof
            </span>
            <Link
              to="/store"
              className="ink-pill inline-flex items-center gap-1.5 rounded-full bg-[#ff8a3d] px-4 py-1.5 font-extrabold text-[#0e0e2c]"
            >
              <Archive className="h-3.5 w-3.5" />
              Enter Memory Store Room
            </Link>
            <Link
              to="/floor"
              className="ink-pill inline-flex items-center gap-1.5 rounded-full bg-[#8fb8ff] px-4 py-1.5 font-extrabold text-[#0e0e2c]"
            >
              <ArrowUp className="h-3.5 w-3.5" />
              Hostel Corridor (First Floor)
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
