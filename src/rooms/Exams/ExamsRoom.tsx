import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Award, BookOpen, Clock, FlaskConical, Laugh, Moon } from 'lucide-react';
import { EXAM_MEMORIES } from '@/data/exams';
import type { ExamSectionCategory } from '@/types';
import { ProgressiveImage } from '@/components/common/ProgressiveImage';
import { EmptyState } from '@/components/common/EmptyState';
import { Lightbox, type LightboxItem } from '@/components/lightbox/Lightbox';
import { ScrapbookSticker } from '@/components/common/ScrapbookStickers';
import { AddPhotoBox } from '@/components/common/AddPhotoBox';
import { Room3DGallery } from '@/components/room-3d/Room3DGallery';
import { getStoredRoomPhotos, type StoredRoomPhoto } from '@/lib/storage';
import { useAudio } from '@/hooks/useAudio';

const SECTIONS: {
  id: ExamSectionCategory;
  title: string;
  subtitle: string;
  icon: typeof Laugh;
}[] = [
  { id: 'funny', title: 'Funny Exam Moments', subtitle: 'Question paper plot twists & hall glances', icon: Laugh },
  { id: 'last-night', title: 'Last-Night Study Photos', subtitle: '2 AM PDFs, black coffee & unit-5 miracles', icon: Moon },
  { id: 'lab-viva', title: 'Lab & Viva Stories', subtitle: 'External examiner questions we will never forget', icon: FlaskConical },
  { id: 'toppers', title: 'Toppers Hall of Fame', subtitle: 'Our academic pacesetters', icon: Award },
];

export default function ExamsRoom() {
  const { setRoomAudio } = useAudio();
  const [activeCategory, setActiveCategory] = useState<'ALL' | ExamSectionCategory>('ALL');
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [addedPhotos, setAddedPhotos] = useState<StoredRoomPhoto[]>(() =>
    getStoredRoomPhotos('exams'),
  );

  useEffect(() => {
    setRoomAudio('exams');
  }, [setRoomAudio]);

  const filtered = useMemo(() => {
    if (activeCategory === 'ALL') return EXAM_MEMORIES;
    return EXAM_MEMORIES.filter((item) => item.category === activeCategory);
  }, [activeCategory]);

  const photosOnly = useMemo(() => filtered.filter((m) => Boolean(m.photo?.full)), [filtered]);

  const lightboxItems: LightboxItem[] = useMemo(
    () => [
      ...photosOnly.map((m) => ({
        id: m.id,
        src: m.photo!.full,
        title: m.title,
        caption: m.story,
        meta: [m.subject, m.semester].filter(Boolean).join(' · '),
      })),
      ...addedPhotos.map((p) => ({
        id: p.id,
        src: p.src,
        title: p.title,
        caption: p.caption,
        meta: p.category || 'Exams',
      })),
    ],
    [photosOnly, addedPhotos],
  );

  return (
    <main className="hall-wall min-h-[calc(100vh-57px)] pb-16">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="ink-card flex h-12 w-12 items-center justify-center rounded-2xl bg-[#ffd93b] text-[#0e0e2c]">
              <BookOpen className="h-6 w-6" />
            </span>
            <div>
              <span className="text-xs font-extrabold uppercase tracking-[0.2em] text-[#4b4b63]">
                Room 102 · Study Room
              </span>
              <h1 className="font-display text-3xl font-extrabold text-[#0e0e2c]">
                Exams & Late Nights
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

        <div className="ink-card rounded-3xl bg-[#fff3b0] p-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <ScrapbookSticker kind="coffee" className="h-12 w-12 shrink-0" />
              <div>
                <p className="font-hand text-2xl font-bold text-[#0e0e2c]">
                  “Syllabus completed at 3:14 AM, exam at 9:00 AM.”
                </p>
                <p className="text-xs font-semibold text-[#4b4b63]">
                  Browse funny moments, last-night study snapshots, lab/viva tales, and toppers
                </p>
              </div>
            </div>

            <div className="inline-flex items-center gap-2 rounded-full border-2 border-[#0e0e2c] bg-white px-3.5 py-1.5 font-mono text-xs font-extrabold text-[#0e0e2c]">
              <Clock className="h-4 w-4" />
              02:30 AM Study Glow
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter exam memories">
          <button
            type="button"
            role="tab"
            aria-selected={activeCategory === 'ALL'}
            onClick={() => setActiveCategory('ALL')}
            className={`ink-pill rounded-full px-4 py-1.5 text-xs font-extrabold text-[#0e0e2c] ${
              activeCategory === 'ALL' ? 'bg-[#ffd93b]' : 'bg-white'
            }`}
          >
            All Sections ({EXAM_MEMORIES.length})
          </button>
          {SECTIONS.map((sec) => {
            const Icon = sec.icon;
            const active = activeCategory === sec.id;
            const count = EXAM_MEMORIES.filter((m) => m.category === sec.id).length;
            return (
              <button
                key={sec.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveCategory(sec.id)}
                className={`ink-pill inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-extrabold text-[#0e0e2c] ${
                  active ? 'bg-[#3ed48c]' : 'bg-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {sec.title} ({count})
              </button>
            );
          })}
        </div>

        <Room3DGallery
          roomKey="exams"
          roomNumber="102"
          roomTitle="Exams & Late Nights"
          roomSubtitle="Study Room"
          accentColor="#ffd93b"
          photos={lightboxItems.map((item) => ({
            id: item.id,
            src: item.src,
            title: item.title || 'Exam Memory',
            caption: item.caption,
            meta: item.meta,
          }))}
          onOpenLightbox={(id) => {
            const idx = lightboxItems.findIndex((x) => x.id === id);
            if (idx >= 0) setLightboxIndex(idx);
          }}
        />

        <AddPhotoBox
          roomKey="exams"
          roomLabel="Exams"
          accentColor="#ffd93b"
          categories={SECTIONS.map((s) => ({ value: s.title, label: s.title }))}
          uploadedPhotos={addedPhotos}
          onPhotosChange={setAddedPhotos}
          onOpenLightbox={(id) => {
            const idx = lightboxItems.findIndex((x) => x.id === id);
            if (idx >= 0) setLightboxIndex(idx);
          }}
        />

        {EXAM_MEMORIES.length === 0 && addedPhotos.length === 0 ? (
          <EmptyState
            icon={<BookOpen className="h-6 w-6" />}
            title="No exam memories added yet"
            description="Add funny exam stories, last-night study photos, lab/viva moments, and Toppers Hall of Fame entries in /src/data/exams.ts."
            hint="/src/data/exams.ts"
          />
        ) : EXAM_MEMORIES.length === 0 ? null : (
          <div className="space-y-10">
            {SECTIONS.filter((s) => activeCategory === 'ALL' || activeCategory === s.id).map((sec) => {
              const items = filtered.filter((m) => m.category === sec.id);
              const Icon = sec.icon;
              return (
                <section key={sec.id} className="space-y-4">
                  <div className="flex items-center gap-2.5 border-b-2 border-[#0e0e2c]/15 pb-2">
                    <Icon className="h-5 w-5 text-[#0e0e2c]" />
                    <div>
                      <h2 className="font-display text-xl font-extrabold text-[#0e0e2c]">{sec.title}</h2>
                      <p className="text-xs font-semibold text-[#4b4b63]">{sec.subtitle}</p>
                    </div>
                  </div>

                  {items.length === 0 ? (
                    <p className="rounded-2xl border-2 border-dashed border-[#0e0e2c]/25 bg-white/70 p-4 text-xs font-semibold text-[#4b4b63]">
                      No entries in {sec.title} yet. Add them in /src/data/exams.ts.
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                      {items.map((item) => {
                        const lbIdx = photosOnly.findIndex((p) => p.id === item.id);
                        return (
                          <article key={item.id} className="ink-card rounded-2xl bg-white p-4 space-y-3">
                            {item.photo?.thumbnail && (
                              <button
                                type="button"
                                onClick={() => lbIdx >= 0 && setLightboxIndex(lbIdx)}
                                className="block w-full overflow-hidden rounded-xl border-2 border-[#0e0e2c]"
                              >
                                <ProgressiveImage
                                  src={item.photo.thumbnail}
                                  alt={item.title}
                                  width={500}
                                  height={350}
                                  className="aspect-[16/10] w-full"
                                />
                              </button>
                            )}
                            <div>
                              {(item.subject || item.semester || item.scoreOrRank) && (
                                <div className="mb-1 flex flex-wrap gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-[#4b4b63]">
                                  {item.subject && <span>{item.subject}</span>}
                                  {item.semester && <span>· {item.semester}</span>}
                                  {item.scoreOrRank && <span>· {item.scoreOrRank}</span>}
                                </div>
                              )}
                              <h3 className="font-display text-lg font-extrabold text-[#0e0e2c]">{item.title}</h3>
                              {item.memberName && (
                                <p className="text-xs font-extrabold text-[#0e0e2c]">
                                  {item.memberName} {item.regNo ? `(${item.regNo})` : ''}
                                </p>
                              )}
                              {item.story && (
                                <p className="mt-1.5 text-sm leading-relaxed text-[#4b4b63]">{item.story}</p>
                              )}
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  )}
                </section>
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
