import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, Mic2, Sparkles } from 'lucide-react';
import { SPECIAL_GUESTS } from '@/data/guests';
import { ProgressiveImage } from '@/components/common/ProgressiveImage';
import { EmptyState } from '@/components/common/EmptyState';
import { AddPhotoBox } from '@/components/common/AddPhotoBox';
import { Room3DGallery } from '@/components/room-3d/Room3DGallery';
import { Lightbox, type LightboxItem } from '@/components/lightbox/Lightbox';
import { getStoredRoomPhotos, type StoredRoomPhoto } from '@/lib/storage';
import { useAudio } from '@/hooks/useAudio';

export default function SpecialGuestsRoom() {
  const { setRoomAudio } = useAudio();
  const [addedPhotos, setAddedPhotos] = useState<StoredRoomPhoto[]>(() =>
    getStoredRoomPhotos('special-guests'),
  );
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  useEffect(() => {
    setRoomAudio('special-guests');
  }, [setRoomAudio]);

  const lightboxItems: LightboxItem[] = useMemo(
    () => [
      ...SPECIAL_GUESTS.filter((g) => Boolean(g.photo)).map((g) => ({
        id: g.id,
        src: g.photo!,
        title: g.name,
        caption: g.designation,
        meta: g.description,
      })),
      ...addedPhotos.map((p) => ({
        id: p.id,
        src: p.src,
        title: p.title,
        caption: p.caption,
        meta: 'Special Guests',
      })),
    ],
    [addedPhotos],
  );

  return (
    <main className="hall-wall min-h-[calc(100vh-57px)] pb-16">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="ink-card flex h-12 w-12 items-center justify-center rounded-2xl bg-[#ff8a3d] text-[#0e0e2c]">
              <Mic2 className="h-6 w-6" />
            </span>
            <div>
              <span className="text-xs font-extrabold uppercase tracking-[0.2em] text-[#4b4b63]">
                Room 104 · Red Carpet Stage
              </span>
              <h1 className="font-display text-3xl font-extrabold text-[#0e0e2c]">
                Special Guests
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

        <div className="ink-card rounded-3xl bg-[#ff8a3d] p-5 text-center">
          <div className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-[0.2em] text-[#0e0e2c]">
            <Sparkles className="h-4 w-4" />
            Honouring Special Guests & Classmates (23B91A5473 – 23B91A5489)
          </div>
        </div>

        <Room3DGallery
          roomKey="special-guests"
          roomNumber="104"
          roomTitle="Special Guests"
          roomSubtitle="Red Carpet Stage"
          accentColor="#ff8a3d"
          photos={lightboxItems.map((item) => ({
            id: item.id,
            src: item.src,
            title: item.title || 'Special Guest',
            caption: item.caption,
            meta: item.caption || item.meta,
          }))}
          onOpenLightbox={(id) => {
            const idx = lightboxItems.findIndex((x) => x.id === id);
            if (idx >= 0) setLightboxIndex(idx);
          }}
        />

        <AddPhotoBox
          roomKey="special-guests"
          roomLabel="Special Guests"
          accentColor="#ff8a3d"
          uploadedPhotos={addedPhotos}
          onPhotosChange={setAddedPhotos}
          onOpenLightbox={(id) => {
            const idx = lightboxItems.findIndex((x) => x.id === id);
            if (idx >= 0) setLightboxIndex(idx);
          }}
        />

        {SPECIAL_GUESTS.length === 0 && addedPhotos.length === 0 ? (
          <EmptyState
            icon={<Mic2 className="h-6 w-6" />}
            title="No special guests added yet"
            description="Add photographs, names, designations, and visit stories in /src/data/guests.ts or click Add Photo above."
            hint="/src/data/guests.ts"
          />
        ) : SPECIAL_GUESTS.length === 0 ? null : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {SPECIAL_GUESTS.map((guest, idx) => {
              const lbIdx = lightboxItems.findIndex((x) => x.id === guest.id);
              return (
                <motion.article
                  key={guest.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, delay: Math.min(0.4, idx * 0.03) }}
                  className="ink-card flex flex-col gap-3 rounded-3xl bg-white p-4"
                >
                  <button
                    type="button"
                    onClick={() => lbIdx >= 0 && setLightboxIndex(lbIdx)}
                    className="aspect-[4/5] w-full overflow-hidden rounded-2xl border-2 border-[#0e0e2c] bg-[#fff8ec]"
                  >
                    <ProgressiveImage
                      src={guest.photo}
                      alt={`${guest.name} (${guest.designation})`}
                      width={360}
                      height={450}
                      fallbackName={guest.name}
                      fallbackSeed={guest.id}
                      className="h-full w-full transition-transform duration-300 hover:scale-105"
                    />
                  </button>
                  <div>
                    {(guest.visitEvent || guest.dateLabel) && (
                      <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#ff8a3d]">
                        {[guest.visitEvent, guest.dateLabel].filter(Boolean).join(' · ')}
                      </span>
                    )}
                    <h2 className="mt-1 font-display text-lg font-extrabold text-[#0e0e2c]">
                      {guest.name}
                    </h2>
                    <p className="font-mono text-xs font-bold text-[#4b4b63]">{guest.designation}</p>
                    <p className="mt-1.5 text-xs font-medium text-[#4b4b63]">
                      {guest.description}
                    </p>
                  </div>
                </motion.article>
              );
            })}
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
