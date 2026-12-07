import { useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Archive, Camera, Search, Users, X } from 'lucide-react';
import { MEMBERS } from '@/data/members';
import { GROUP_PHOTOS } from '@/data/groupPhotos';
import { MemberCard } from '@/components/portraits/MemberCard';
import { ProgressiveImage } from '@/components/common/ProgressiveImage';
import { EmptyState } from '@/components/common/EmptyState';
import { Lightbox, type LightboxItem } from '@/components/lightbox/Lightbox';
import { ScrapbookSticker } from '@/components/common/ScrapbookStickers';
import { AddPhotoBox } from '@/components/common/AddPhotoBox';
import { getStoredRoomPhotos, type StoredRoomPhoto } from '@/lib/storage';

interface MemoryStoreSectionProps {
  defaultTab?: 'friends' | 'photos';
}

export function MemoryStoreSection({ defaultTab = 'friends' }: MemoryStoreSectionProps) {
  const [activeTab, setActiveTab] = useState<'friends' | 'photos'>(defaultTab);
  const [searchQuery, setSearchQuery] = useState('');
  const [photoFilter, setPhotoFilter] = useState<string>('ALL');
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [addedPhotos, setAddedPhotos] = useState<StoredRoomPhoto[]>(() =>
    getStoredRoomPhotos('store'),
  );
  const searchInputRef = useRef<HTMLInputElement>(null);

  const filteredMembers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return MEMBERS.filter((member) => {
      if (!q) return true;
      return (
        member.name.toLowerCase().includes(q) ||
        member.regNo.toLowerCase().includes(q) ||
        (member.nickname && member.nickname.toLowerCase().includes(q))
      );
    });
  }, [searchQuery]);

  const photoTags = useMemo(() => {
    const tags = new Set<string>();
    for (const p of GROUP_PHOTOS) {
      if (p.event) tags.add(p.event);
      if (p.year) tags.add(p.year);
    }
    return ['ALL', ...Array.from(tags)];
  }, []);

  const filteredPhotos = useMemo(() => {
    if (photoFilter === 'ALL') return GROUP_PHOTOS;
    return GROUP_PHOTOS.filter((p) => p.event === photoFilter || p.year === photoFilter);
  }, [photoFilter]);

  const lightboxItems: LightboxItem[] = useMemo(
    () => [
      ...filteredPhotos.map((p) => ({
        id: p.id,
        src: p.full,
        title: p.title,
        caption: p.caption,
        meta: [p.event, p.year].filter(Boolean).join(' · '),
      })),
      ...addedPhotos.map((p) => ({
        id: p.id,
        src: p.src,
        title: p.title,
        caption: p.caption,
        meta: 'Memory Store',
      })),
    ],
    [filteredPhotos, addedPhotos],
  );

  return (
    <section
      id="memory-store"
      aria-labelledby="memory-store-heading"
      className="pb-20 pt-4"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 space-y-8">
        <div className="ink-card relative flex flex-col gap-4 rounded-3xl bg-white p-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border-2 border-[#0e0e2c] bg-[#ffd93b] text-[#0e0e2c]">
              <Archive className="h-6 w-6" />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#4b4b63]">
                  Memory Store Room
                </span>
                <ScrapbookSticker kind="polaroid" className="h-6 w-6" />
              </div>
              <h2 id="memory-store-heading" className="font-display text-2xl font-extrabold text-[#0e0e2c] sm:text-3xl">
                All Friends & Other Photos
              </h2>
              <p className="mt-0.5 text-xs font-medium text-[#4b4b63]">
                Shelves holding all {MEMBERS.length} friends and every group & event album
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('friends')}
              className={`ink-pill inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-extrabold text-[#0e0e2c] ${
                activeTab === 'friends' ? 'bg-[#3ed48c]' : 'bg-[#fff8ec]'
              }`}
            >
              <Users className="h-3.5 w-3.5" />
              All Friends ({MEMBERS.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('photos')}
              className={`ink-pill inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-extrabold text-[#0e0e2c] ${
                activeTab === 'photos' ? 'bg-[#ff86b8]' : 'bg-[#fff8ec]'
              }`}
            >
              <Camera className="h-3.5 w-3.5" />
              Other Photos ({GROUP_PHOTOS.length + addedPhotos.length})
            </button>
          </div>
        </div>

        {activeTab === 'friends' ? (
          <div className="space-y-8">
            <div className="space-y-5">
              <div className="ink-card flex flex-col gap-4 rounded-3xl bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h3 className="font-display text-xl font-extrabold text-[#0e0e2c]">
                    {MEMBERS.length} friends · Complete Store Shelf
                  </h3>
                  <p className="text-xs font-semibold text-[#4b4b63]">
                    Showing {filteredMembers.length} of {MEMBERS.length} friends
                  </p>
                </div>

                <div className="relative w-full sm:max-w-xs">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#4b4b63]" />
                  <input
                    ref={searchInputRef}
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search name, regNo, nickname"
                    aria-label="Search students by name, registration number, or nickname"
                    className="w-full rounded-full border-2 border-[#0e0e2c] bg-[#fff8ec] py-2 pl-10 pr-9 text-sm font-medium text-[#0e0e2c] placeholder:text-[#4b4b63]/65 focus:bg-white focus:outline-none"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label="Clear search"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-[#0e0e2c]"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {MEMBERS.length === 0 ? (
                <EmptyState
                  icon={<Users className="h-6 w-6" />}
                  title="Frames ready in the Store"
                  description="No student records have been imported yet. Run the data importer or edit /src/data/members.ts to fill the shelf."
                  hint="pnpm run import-data -- --members ./students.xlsx --photos ./photos"
                />
              ) : filteredMembers.length === 0 ? (
                <EmptyState
                  icon={<Search className="h-6 w-6" />}
                  title="No students found"
                  description="No students found. Try another name or registration number."
                />
              ) : (
                <motion.div
                  layout
                  className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6"
                >
                  <AnimatePresence mode="popLayout">
                    {filteredMembers.map((member, index) => (
                      <MemberCard key={member.regNo} member={member} index={index} />
                    ))}
                  </AnimatePresence>
                </motion.div>
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            <AddPhotoBox
              roomKey="store"
              roomLabel="Memory Store"
              accentColor="#ff86b8"
              uploadedPhotos={addedPhotos}
              onPhotosChange={setAddedPhotos}
              onOpenLightbox={(id) => {
                const idx = lightboxItems.findIndex((x) => x.id === id);
                if (idx >= 0) setLightboxIndex(idx);
              }}
            />

            {photoTags.length > 1 && (
              <div className="flex flex-wrap gap-2">
                {photoTags.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => setPhotoFilter(tag)}
                    className={`ink-pill rounded-full px-4 py-1.5 text-xs font-extrabold text-[#0e0e2c] ${
                      photoFilter === tag ? 'bg-[#ff86b8]' : 'bg-white'
                    }`}
                  >
                    {tag === 'ALL' ? `All (${GROUP_PHOTOS.length})` : tag}
                  </button>
                ))}
              </div>
            )}

            {GROUP_PHOTOS.length === 0 ? (
              <EmptyState
                icon={<Camera className="h-6 w-6" />}
                title="Other Photos shelf is ready"
                description="No photos added yet. Add your class group photos, event photos, and candid memories in /src/data/groupPhotos.ts."
                hint="/src/data/groupPhotos.ts"
              />
            ) : (
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {filteredPhotos.map((photo, index) => (
                  <motion.button
                    key={photo.id}
                    type="button"
                    onClick={() => setLightboxIndex(index)}
                    whileHover={{ y: -4 }}
                    className="wood-frame content-auto group block rounded-2xl p-3 text-left transition hover:bg-[#fff3b0]"
                  >
                    <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl border-2 border-[#0e0e2c] bg-[#fff8ec]">
                      <ProgressiveImage
                        src={photo.thumbnail}
                        alt={photo.caption || photo.title}
                        width={600}
                        height={450}
                        className="h-full w-full transition-transform duration-500 group-hover:scale-105"
                      />
                      <div className="pointer-events-none absolute inset-x-2 bottom-2 rounded-xl border-2 border-[#0e0e2c] bg-white/95 px-3 py-1.5 opacity-0 transition-opacity duration-200 group-hover:opacity-100">
                        <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#0e0e2c]">
                          {[photo.event, photo.year].filter(Boolean).join(' · ')}
                        </div>
                        <div className="text-[11px] font-bold text-[#4b4b63]">
                          Click to inspect full photo →
                        </div>
                      </div>
                    </div>
                    <div className="mt-3 px-1">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="truncate font-display text-base font-extrabold text-[#0e0e2c]">
                          {photo.title}
                        </h3>
                        <span className="rounded-full border border-[#0e0e2c] bg-[#ffd93b] px-2 py-0.5 text-[10px] font-extrabold text-[#0e0e2c]">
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
            )}
          </div>
        )}
      </div>

      <Lightbox
        items={lightboxItems}
        currentIndex={lightboxIndex}
        onClose={() => setLightboxIndex(null)}
        onChangeIndex={(next) => setLightboxIndex(next)}
      />
    </section>
  );
}
