import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, Medal, Trophy } from 'lucide-react';
import { HEROES } from '@/data/heroes';
import type { HeroCategory } from '@/types';
import { ProgressiveImage } from '@/components/common/ProgressiveImage';
import { EmptyState } from '@/components/common/EmptyState';
import { ScrapbookSticker } from '@/components/common/ScrapbookStickers';
import { AddPhotoBox } from '@/components/common/AddPhotoBox';
import { Room3DGallery } from '@/components/room-3d/Room3DGallery';
import { Lightbox, type LightboxItem } from '@/components/lightbox/Lightbox';
import { getStoredRoomPhotos, type StoredRoomPhoto } from '@/lib/storage';
import { useAudio } from '@/hooks/useAudio';

const HERO_CATEGORIES: { id: HeroCategory; label: string }[] = [
  { id: 'academic-toppers', label: 'Academic Toppers' },
  { id: 'helpers', label: 'Helpers' },
  { id: 'sports-champions', label: 'Sports Champions' },
  { id: 'cultural-champions', label: 'Cultural Champions' },
  { id: 'hackathon-winners', label: 'Hackathon Winners' },
  { id: 'project-winners', label: 'Project Winners' },
];

export default function HeroesRoom() {
  const { setRoomAudio } = useAudio();
  const [selectedCategory, setSelectedCategory] = useState<'ALL' | HeroCategory>('ALL');
  const [addedPhotos, setAddedPhotos] = useState<StoredRoomPhoto[]>(() =>
    getStoredRoomPhotos('heroes'),
  );
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  useEffect(() => {
    setRoomAudio('heroes');
  }, [setRoomAudio]);

  const lightboxItems: LightboxItem[] = useMemo(
    () => [
      ...HEROES.filter((h) => Boolean(h.photo)).map((h) => ({
        id: h.id,
        src: h.photo!,
        title: h.name,
        caption: h.story,
        meta: h.achievementTitle,
      })),
      ...addedPhotos.map((p) => ({
        id: p.id,
        src: p.src,
        title: p.title,
        caption: p.caption,
        meta: p.category || 'Heroes',
      })),
    ],
    [addedPhotos],
  );

  const filteredHeroes = useMemo(() => {
    if (selectedCategory === 'ALL') return HEROES;
    return HEROES.filter((h) => h.category === selectedCategory);
  }, [selectedCategory]);

  return (
    <main className="hall-wall min-h-[calc(100vh-57px)] pb-16">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="ink-card flex h-12 w-12 items-center justify-center rounded-2xl bg-[#3ed48c] text-[#0e0e2c]">
              <Trophy className="h-6 w-6" />
            </span>
            <div>
              <span className="text-xs font-extrabold uppercase tracking-[0.2em] text-[#4b4b63]">
                Room 105 · Trophy Room
              </span>
              <h1 className="font-display text-3xl font-extrabold text-[#0e0e2c]">
                Class Heroes
              </h1>
            </div>
          </div>

          <Link
            to="/floor"
            className="ink-pill inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-xs font-extrabold text-[#0e0e2c]"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to First Floor
          </Link>
        </div>

        <div className="ink-card rounded-3xl bg-[#cff5e2] p-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Medal className="h-8 w-8 text-[#0e0e2c]" />
              <div>
                <h2 className="font-display text-lg font-extrabold text-[#0e0e2c]">
                  Shelves of Pride & Gratitude
                </h2>
                <p className="text-xs font-semibold text-[#4b4b63]">
                  Celebrating toppers, helpers, athletes, performers, and builders
                </p>
              </div>
            </div>
            <ScrapbookSticker kind="graduation-cap" className="h-10 w-10" />
          </div>
        </div>

        <Room3DGallery
          roomKey="heroes"
          roomNumber="105"
          roomTitle="Class Heroes"
          roomSubtitle="Trophy Room"
          accentColor="#3ed48c"
          photos={lightboxItems.map((item) => ({
            id: item.id,
            src: item.src,
            title: item.title || 'Class Hero',
            caption: item.caption,
            meta: item.meta,
          }))}
          onOpenLightbox={(id) => {
            const idx = lightboxItems.findIndex((x) => x.id === id);
            if (idx >= 0) setLightboxIndex(idx);
          }}
        />

        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter hero categories">
          <button
            type="button"
            role="tab"
            aria-selected={selectedCategory === 'ALL'}
            onClick={() => setSelectedCategory('ALL')}
            className={`ink-pill rounded-full px-4 py-1.5 text-xs font-extrabold text-[#0e0e2c] ${
              selectedCategory === 'ALL' ? 'bg-[#3ed48c]' : 'bg-white'
            }`}
          >
            All ({HEROES.length})
          </button>
          {HERO_CATEGORIES.map((cat) => {
            const count = HEROES.filter((h) => h.category === cat.id).length;
            const active = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedCategory(cat.id)}
                className={`ink-pill rounded-full px-4 py-1.5 text-xs font-extrabold text-[#0e0e2c] ${
                  active ? 'bg-[#ffd93b]' : 'bg-white'
                }`}
              >
                {cat.label} ({count})
              </button>
            );
          })}
        </div>

        <AddPhotoBox
          roomKey="heroes"
          roomLabel="Heroes"
          accentColor="#3ed48c"
          categories={HERO_CATEGORIES.map((c) => ({ value: c.label, label: c.label }))}
          uploadedPhotos={addedPhotos}
          onPhotosChange={setAddedPhotos}
          onOpenLightbox={(id) => {
            const idx = lightboxItems.findIndex((x) => x.id === id);
            if (idx >= 0) setLightboxIndex(idx);
          }}
        />

        {HEROES.length === 0 && addedPhotos.length === 0 ? (
          <EmptyState
            icon={<Trophy className="h-6 w-6" />}
            title="Trophy shelves await your champions"
            description="Add toppers, helpers, sports & cultural champions, hackathon winners, and project winners in /src/data/heroes.ts or click Add Photo above."
            hint="/src/data/heroes.ts"
          />
        ) : HEROES.length === 0 ? null : filteredHeroes.length === 0 ? (
          <EmptyState
            title="No entries in this category yet"
            description="Try another category or add entries in /src/data/heroes.ts."
          />
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filteredHeroes.map((hero, idx) => (
              <motion.article
                key={hero.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: idx * 0.04 }}
                className="ink-card rounded-3xl bg-white p-4 space-y-3"
              >
                <div className="aspect-[4/3] w-full overflow-hidden rounded-2xl border-2 border-[#0e0e2c] bg-[#fff8ec]">
                  <ProgressiveImage
                    src={hero.photo}
                    alt={hero.name}
                    width={480}
                    height={360}
                    fallbackName={hero.name}
                    fallbackSeed={hero.regNo || hero.id}
                    className="h-full w-full"
                  />
                </div>
                <div>
                  <span className="inline-block rounded-full border border-[#0e0e2c] bg-[#cff5e2] px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#0e0e2c]">
                    {HERO_CATEGORIES.find((c) => c.id === hero.category)?.label}
                  </span>
                  <h2 className="mt-2 font-display text-lg font-extrabold text-[#0e0e2c]">
                    {hero.name}
                  </h2>
                  <p className="text-xs font-extrabold text-[#4b4b63]">
                    {hero.achievementTitle}
                  </p>
                  <p className="mt-2 text-sm leading-relaxed text-[#0e0e2c]/90">
                    {hero.story}
                  </p>
                </div>
              </motion.article>
            ))}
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
