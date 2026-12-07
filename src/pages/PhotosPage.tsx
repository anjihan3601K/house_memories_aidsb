import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, Camera } from 'lucide-react';
import { GROUP_PHOTOS } from '@/data/groupPhotos';
import { ProgressiveImage } from '@/components/common/ProgressiveImage';
import { EmptyState } from '@/components/common/EmptyState';
import { Lightbox, type LightboxItem } from '@/components/lightbox/Lightbox';
import { useAudio } from '@/hooks/useAudio';

interface PhotosPageProps {
  embedded?: boolean;
}

export default function PhotosPage({ embedded = false }: PhotosPageProps) {
  const { setRoomAudio, playSfx } = useAudio();
  const [selectedFilter, setSelectedFilter] = useState<string>('ALL');
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  useEffect(() => {
    setRoomAudio('hall');
  }, [setRoomAudio]);

  const filterTags = useMemo(() => {
    const tags = new Set<string>();
    for (const p of GROUP_PHOTOS) {
      if (p.event) tags.add(p.event);
      if (p.year) tags.add(p.year);
    }
    return ['ALL', ...Array.from(tags)];
  }, []);

  const filteredPhotos = useMemo(() => {
    if (selectedFilter === 'ALL') return GROUP_PHOTOS;
    return GROUP_PHOTOS.filter(
      (p) => p.event === selectedFilter || p.year === selectedFilter,
    );
  }, [selectedFilter]);

  const lightboxItems: LightboxItem[] = useMemo(
    () =>
      filteredPhotos.map((p) => ({
        id: p.id,
        src: p.full,
        title: p.title,
        caption: p.caption,
        meta: [p.event, p.year].filter(Boolean).join(' · '),
      })),
    [filteredPhotos],
  );

  return (
    <main className={`hall-wall ${embedded ? 'pt-6' : 'min-h-[calc(100vh-57px)] pt-6'} pb-16`}>
      <div className="mx-auto max-w-7xl px-4 sm:px-6 space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="inline-block rounded-full border-2 border-[#0e0e2c] bg-[#ff86b8] px-3 py-0.5 text-xs font-extrabold uppercase tracking-[0.16em] text-[#0e0e2c]">
              Right Wall · Gallery Wing
            </span>
            <h1 className="mt-2 font-display text-3xl font-extrabold text-[#0e0e2c] sm:text-4xl">
              Group & Memory Photo Wall
            </h1>
            <p className="mt-1 text-sm font-semibold text-[#4b4b63]">
              Click any photo on the 3D wall above or filter all uploaded group memories below
            </p>
          </div>

          <Link
            to="/hall"
            onClick={() => playSfx('cameraMove')}
            className="ink-pill inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-xs font-extrabold text-[#0e0e2c]"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Hall Centre
          </Link>
        </div>

        {filterTags.length > 1 && (
          <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter photos by event or year">
            {filterTags.map((tag) => {
              const active = selectedFilter === tag;
              return (
                <button
                  key={tag}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedFilter(tag)}
                  className={`ink-pill rounded-full px-4 py-1.5 text-xs font-extrabold text-[#0e0e2c] ${
                    active ? 'bg-[#ff86b8]' : 'bg-white'
                  }`}
                >
                  {tag === 'ALL' ? `All (${GROUP_PHOTOS.length})` : tag}
                </button>
              );
            })}
          </div>
        )}

        {GROUP_PHOTOS.length === 0 ? (
          <EmptyState
            icon={<Camera className="h-6 w-6" />}
            title="36 wall frames ready for your group photos"
            description="No photos added yet. Add your group and memory photos in /src/data/groupPhotos.ts to paste them onto the gallery wall."
            hint="/src/data/groupPhotos.ts"
          />
        ) : (
          <div className="relative pt-4">
            {/* Draped copper wire garland across group photo rows */}
            <svg
              aria-hidden="true"
              viewBox="0 0 1200 44"
              preserveAspectRatio="none"
              className="pointer-events-none mb-2 h-8 w-full"
            >
              <path
                d="M0,6 Q200,38 400,8 Q600,38 800,8 Q1000,38 1200,6"
                fill="none"
                stroke="#c98e38"
                strokeWidth="2.4"
              />
              {[100, 260, 400, 560, 720, 860, 1020, 1140].map((x, idx) => (
                <g key={x} transform={`translate(${x}, ${idx % 2 === 0 ? 18 : 22})`}>
                  <circle cx="0" cy="0" r="12" fill="rgba(255, 217, 59, 0.38)" />
                  <circle cx="0" cy="0" r="4.5" fill="#ffd93b" stroke="#0e0e2c" strokeWidth="1" />
                </g>
              ))}
            </svg>
            <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3">
              {filteredPhotos.map((photo, index) => (
                <motion.button
                  key={photo.id}
                  type="button"
                  onClick={() => setLightboxIndex(index)}
                  whileHover={{ y: -5 }}
                  className="wood-frame content-auto group relative block rounded-2xl p-4 text-left transition hover:bg-[#fff3b0]"
                >
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute -top-3 left-1/2 z-10 h-5 w-3.5 -translate-x-1/2 rounded-sm border border-[#0e0e2c] bg-[#ffd93b] shadow-[0_0_12px_4px_rgba(255,217,59,0.75)]"
                  />
                <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl border-2 border-[#0e0e2c] bg-[#fff8ec]">
                  <ProgressiveImage
                    src={photo.thumbnail}
                    alt={photo.caption || photo.title}
                    width={photo.width || 600}
                    height={photo.height || 450}
                    className="h-full w-full transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="pointer-events-none absolute inset-x-2 bottom-2 rounded-xl border-2 border-[#0e0e2c] bg-white/95 px-3 py-1.5 opacity-0 transition-opacity duration-200 group-hover:opacity-100">
                    <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#0e0e2c]">
                      {[photo.event, photo.year].filter(Boolean).join(' · ')}
                    </div>
                    <div className="text-[11px] font-bold text-[#4b4b63]">
                      Click to view full photo & details →
                    </div>
                  </div>
                </div>
                <div className="mt-3 px-1">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="truncate font-display text-base font-extrabold text-[#0e0e2c]">
                      {photo.title}
                    </h2>
                    <span className="shrink-0 rounded-full border border-[#0e0e2c] bg-[#ffd93b] px-2 py-0.5 text-[10px] font-extrabold text-[#0e0e2c]">
                      {photo.year}
                    </span>
                  </div>
                  {photo.caption && (
                    <p className="mt-1 truncate font-hand text-xl font-bold text-[#4b4b63]">
                      {photo.caption}
                    </p>
                  )}
                </div>
              </motion.button>
            ))}
            </div>
          </div>
        )}
      </div>

      <Lightbox
        items={lightboxItems}
        currentIndex={lightboxIndex}
        onClose={() => setLightboxIndex(null)}
        onChangeIndex={(next) => setLightboxIndex(next)}
      />
    </main>
  );
}
