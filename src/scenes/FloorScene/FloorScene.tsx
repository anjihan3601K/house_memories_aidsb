import { lazy, Suspense, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowDown, ChevronRight, DoorOpen, List } from 'lucide-react';
import { FIRST_FLOOR_ROOMS } from '@/data/rooms';
import { useAudio } from '@/hooks/useAudio';
import { usePrefetch } from '@/hooks/usePrefetch';
import { PageLoader } from '@/components/common/PageLoader';

const House3DWorld = lazy(() =>
  import('@/scenes/HallScene/House3DWorld').then((m) => ({ default: m.House3DWorld })),
);

export function FloorScene() {
  const navigate = useNavigate();
  const { setRoomAudio, playSfx } = useAudio();
  const { prefetchRoute } = usePrefetch();
  const [openingSlug, setOpeningSlug] = useState<string | null>(null);

  useEffect(() => {
    setRoomAudio('floor');
  }, [setRoomAudio]);

  const handleOpenRoom = (slug: string, route: string) => {
    if (openingSlug) return;
    playSfx('doorCreak');
    setOpeningSlug(slug);
    window.setTimeout(() => navigate(route), 340);
  };

  const handleDownstairs = () => {
    playSfx('footsteps');
    navigate('/hall');
  };

  return (
    <motion.main
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.35 }}
      className="hall-wall min-h-[calc(100vh-57px)] pb-14"
    >
      {/* 3D Walkable Hostel Corridor */}
      <Suspense fallback={<PageLoader label="Stepping onto the First Floor..." />}>
        <House3DWorld activeWall="floor" />
      </Suspense>

      {/* Start-of-Floor Hostel Directory Menu */}
      <section className="mx-auto max-w-7xl px-4 pt-8 sm:px-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="inline-block rounded-full border-2 border-[#0e0e2c] bg-[#ffd93b] px-3 py-0.5 text-[11px] font-extrabold uppercase tracking-widest text-[#0e0e2c]">
              First Floor · Hostel Directory
            </span>
            <h1 className="mt-2 font-display text-2xl font-extrabold text-[#0e0e2c] sm:text-4xl">
              Rooms 101 – 106
            </h1>
            <p className="text-sm font-medium text-[#4b4b63]">
              Walk down the 3D hostel corridor above (doors open automatically) or jump straight into a room below
            </p>
          </div>

          <button
            type="button"
            onClick={handleDownstairs}
            onMouseEnter={() => prefetchRoute('/hall')}
            className="ink-pill inline-flex items-center gap-2 rounded-full bg-[#fff3b0] px-5 py-2.5 text-xs font-extrabold text-[#0e0e2c]"
          >
            <ArrowDown className="h-4 w-4" />
            Go downstairs to Hall
          </button>
        </div>

        <div className="ink-card rounded-3xl p-5">
          <div className="mb-4 flex items-center gap-2 border-b-2 border-[#0e0e2c]/10 pb-3">
            <List className="h-5 w-5 text-[#0e0e2c]" />
            <h2 className="font-display text-lg font-extrabold text-[#0e0e2c]">
              Floor Room Directory
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FIRST_FLOOR_ROOMS.map((room, idx) => (
              <button
                key={room.slug}
                type="button"
                onClick={() => handleOpenRoom(room.slug, room.route)}
                onMouseEnter={() => prefetchRoute(room.route)}
                className="ink-card group flex items-center justify-between rounded-2xl bg-[#fff8ec] p-4 text-left transition hover:-translate-y-1 hover:bg-[#fff3b0]"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className="flex h-11 w-12 shrink-0 items-center justify-center rounded-xl border-2 border-[#0e0e2c] font-mono text-sm font-extrabold text-[#0e0e2c]"
                    style={{ backgroundColor: room.accent }}
                  >
                    10{idx + 1}
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 font-display text-base font-extrabold text-[#0e0e2c]">
                      <DoorOpen className="h-4 w-4 shrink-0" />
                      <span className="truncate">{room.title}</span>
                    </div>
                    <div className="truncate text-xs font-semibold text-[#4b4b63]">
                      {room.subtitle}
                    </div>
                  </div>
                </div>
                <ChevronRight className="h-5 w-5 shrink-0 text-[#0e0e2c] transition-transform group-hover:translate-x-1" />
              </button>
            ))}
          </div>
        </div>
      </section>
    </motion.main>
  );
}
