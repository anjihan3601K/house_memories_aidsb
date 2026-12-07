import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, Compass, Luggage, MapPin, Play, Stamp } from 'lucide-react';
import { TRIPS } from '@/data/trips';
import type { Trip } from '@/types';
import { ProgressiveImage } from '@/components/common/ProgressiveImage';
import { EmptyState } from '@/components/common/EmptyState';
import { Lightbox, type LightboxItem } from '@/components/lightbox/Lightbox';
import { ScrapbookSticker } from '@/components/common/ScrapbookStickers';
import { AddPhotoBox } from '@/components/common/AddPhotoBox';
import { Room3DGallery } from '@/components/room-3d/Room3DGallery';
import { getStoredRoomPhotos, type StoredRoomPhoto } from '@/lib/storage';
import { useAudio } from '@/hooks/useAudio';

export default function TripsRoom() {
  const { setRoomAudio } = useAudio();
  const [activeTripId, setActiveTripId] = useState<string | null>(TRIPS[0]?.id ?? null);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [playVideo, setPlayVideo] = useState(false);
  const [addedPhotos, setAddedPhotos] = useState<StoredRoomPhoto[]>(() =>
    getStoredRoomPhotos('trips'),
  );

  useEffect(() => {
    setRoomAudio('trips');
  }, [setRoomAudio]);

  const activeTrip: Trip | undefined = useMemo(
    () => TRIPS.find((t) => t.id === activeTripId) ?? TRIPS[0],
    [activeTripId],
  );

  useEffect(() => {
    setPlayVideo(false);
    setLightboxIndex(null);
  }, [activeTrip?.id]);

  const lightboxItems: LightboxItem[] = useMemo(
    () => [
      ...(activeTrip?.photos ?? []).map((p) => ({
        id: p.id,
        src: p.full,
        title: activeTrip?.title,
        caption: p.caption,
        meta: activeTrip ? `${activeTrip.destination} · ${activeTrip.dateLabel}` : undefined,
      })),
      ...addedPhotos.map((p) => ({
        id: p.id,
        src: p.src,
        title: p.title,
        caption: p.caption,
        meta: 'Trips',
      })),
    ],
    [activeTrip, addedPhotos],
  );

  return (
    <main className="hall-wall min-h-[calc(100vh-57px)] pb-16">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="ink-card flex h-12 w-12 items-center justify-center rounded-2xl bg-[#8fb8ff] text-[#0e0e2c]">
              <Compass className="h-6 w-6" />
            </span>
            <div>
              <span className="text-xs font-extrabold uppercase tracking-[0.2em] text-[#4b4b63]">
                Room 101 · Travel Lounge
              </span>
              <h1 className="font-display text-3xl font-extrabold text-[#0e0e2c]">
                Trips & Journeys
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

        <div className="ink-card rounded-3xl bg-[#dce8ff] p-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Luggage className="h-8 w-8 text-[#0e0e2c]" />
              <div>
                <p className="font-hand text-2xl font-bold text-[#0e0e2c]">
                  “Collect moments, not attendance shortages.”
                </p>
                <p className="text-xs font-semibold text-[#4b4b63]">
                  Select a trip stamp on the timeline to open its masonry photo gallery
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <ScrapbookSticker kind="camera" className="h-9 w-9" />
              <span className="inline-flex -rotate-3 items-center gap-1 rounded-lg border-2 border-dashed border-[#0e0e2c] bg-[#ffd93b] px-3 py-1 font-mono text-[11px] font-extrabold uppercase text-[#0e0e2c]">
                <Stamp className="h-3.5 w-3.5" /> AIDS-B PASSPORT
              </span>
            </div>
          </div>
        </div>

        <Room3DGallery
          roomKey="trips"
          roomNumber="101"
          roomTitle="Trips & Journeys"
          roomSubtitle="Travel Lounge"
          accentColor="#8fb8ff"
          photos={lightboxItems.map((item) => ({
            id: item.id,
            src: item.src,
            title: item.title || 'Trip Memory',
            caption: item.caption,
            meta: item.meta,
          }))}
          onOpenLightbox={(id) => {
            const idx = lightboxItems.findIndex((x) => x.id === id);
            if (idx >= 0) setLightboxIndex(idx);
          }}
        />

        <AddPhotoBox
          roomKey="trips"
          roomLabel="Trips"
          accentColor="#8fb8ff"
          uploadedPhotos={addedPhotos}
          onPhotosChange={setAddedPhotos}
          onOpenLightbox={(id) => {
            const idx = lightboxItems.findIndex((x) => x.id === id);
            if (idx >= 0) setLightboxIndex(idx);
          }}
        />

        {TRIPS.length === 0 && addedPhotos.length === 0 ? (
          <EmptyState
            icon={<Luggage className="h-6 w-6" />}
            title="No trips added yet"
            description="No photos added yet. Add them in /src/data/trips.ts."
            hint="/src/data/trips.ts"
          />
        ) : TRIPS.length === 0 ? null : (
          <>
            <section aria-label="Trip timeline" className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {TRIPS.map((trip) => {
                const active = activeTrip?.id === trip.id;
                return (
                  <button
                    key={trip.id}
                    type="button"
                    onClick={() => setActiveTripId(trip.id)}
                    className={`ink-card group overflow-hidden rounded-3xl text-left transition hover:-translate-y-1 ${
                      active ? 'bg-[#fff3b0]' : 'bg-white'
                    }`}
                  >
                    <div className="relative aspect-[16/9] w-full overflow-hidden border-b-[2.5px] border-[#0e0e2c] bg-[#fff8ec]">
                      <ProgressiveImage
                        src={trip.coverPhoto}
                        alt={trip.title}
                        width={640}
                        height={360}
                        className="h-full w-full transition-transform duration-500 group-hover:scale-105"
                      />
                      <span className="absolute right-3 top-3 rotate-3 rounded-lg border-2 border-[#0e0e2c] bg-[#ffd93b] px-2.5 py-1 font-mono text-[10px] font-extrabold uppercase text-[#0e0e2c]">
                        {trip.stampLabel || trip.dateLabel}
                      </span>
                    </div>
                    <div className="p-4">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-[#4b4b63]">
                        <MapPin className="h-3.5 w-3.5 text-[#0e0e2c]" />
                        <span>{trip.destination}</span>
                        <span>·</span>
                        <span>{trip.dateLabel}</span>
                      </div>
                      <h2 className="mt-1 font-display text-lg font-extrabold text-[#0e0e2c]">
                        {trip.title}
                      </h2>
                      {trip.description && (
                        <p className="mt-1 line-clamp-2 text-xs font-medium text-[#4b4b63]">
                          {trip.description}
                        </p>
                      )}
                    </div>
                  </button>
                );
              })}
            </section>

            {activeTrip && (
              <section className="space-y-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h2 className="font-display text-2xl font-extrabold text-[#0e0e2c]">
                    {activeTrip.title} Gallery
                  </h2>
                  <span className="text-xs font-bold text-[#4b4b63]">
                    {activeTrip.photos.length} photos
                  </span>
                </div>

                {activeTrip.videoUrl && (
                  <div className="wood-frame max-w-2xl overflow-hidden rounded-2xl p-3">
                    {!playVideo ? (
                      <button
                        type="button"
                        onClick={() => setPlayVideo(true)}
                        className="group relative flex aspect-video w-full items-center justify-center overflow-hidden rounded-xl border-2 border-[#0e0e2c] bg-[#fff8ec]"
                      >
                        {activeTrip.videoPoster && (
                          <img
                            src={activeTrip.videoPoster}
                            alt={`${activeTrip.title} video poster`}
                            loading="lazy"
                            className="h-full w-full object-cover opacity-85 transition group-hover:scale-105"
                          />
                        )}
                        <span className="ink-pill absolute flex h-14 w-14 items-center justify-center rounded-full bg-[#ffd93b] text-[#0e0e2c]">
                          <Play className="h-6 w-6 fill-current" />
                        </span>
                      </button>
                    ) : (
                      <video
                        src={activeTrip.videoUrl}
                        poster={activeTrip.videoPoster}
                        controls
                        className="aspect-video w-full rounded-xl"
                      />
                    )}
                  </div>
                )}

                {activeTrip.photos.length === 0 ? (
                  <EmptyState
                    title="No photos in this trip yet"
                    description="No photos added yet. Add them in /src/data/trips.ts."
                    hint="/src/data/trips.ts"
                  />
                ) : (
                  <div className="columns-1 gap-4 sm:columns-2 lg:columns-3 space-y-4">
                    {activeTrip.photos.map((photo, idx) => (
                      <motion.button
                        key={photo.id}
                        type="button"
                        onClick={() => setLightboxIndex(idx)}
                        whileHover={{ y: -3 }}
                        className="wood-frame content-auto mb-4 block w-full break-inside-avoid overflow-hidden rounded-2xl p-2.5 text-left"
                      >
                        <ProgressiveImage
                          src={photo.thumbnail}
                          alt={photo.caption || activeTrip.title}
                          width={photo.width || 600}
                          height={photo.height || 450}
                          className="w-full rounded-xl border-2 border-[#0e0e2c]"
                        />
                        {photo.caption && (
                          <p className="mt-2 px-1 font-hand text-xl font-bold text-[#0e0e2c]">
                            {photo.caption}
                          </p>
                        )}
                      </motion.button>
                    ))}
                  </div>
                )}
              </section>
            )}
          </>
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
