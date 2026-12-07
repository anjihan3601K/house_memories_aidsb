import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, CalendarClock, Send, Shuffle, Sparkles, Stars, X } from 'lucide-react';
import { HOUSE_CONFIG } from '@/data/house';
import { INITIAL_GUESTBOOK_ENTRIES } from '@/data/guestbook';
import { MEMBERS } from '@/data/members';
import { GROUP_PHOTOS } from '@/data/groupPhotos';
import { TRIPS } from '@/data/trips';
import { EXAM_MEMORIES } from '@/data/exams';
import { HEROES } from '@/data/heroes';
import { SPECIAL_GUESTS } from '@/data/guests';
import type { GuestbookEntry } from '@/types';
import { addStoredGuestbookEntry, getStoredGuestbook, getStoredRoomPhotos, type StoredRoomPhoto } from '@/lib/storage';
import { ProgressiveImage } from '@/components/common/ProgressiveImage';
import { EmptyState } from '@/components/common/EmptyState';
import { ScrapbookSticker } from '@/components/common/ScrapbookStickers';
import { AddPhotoBox } from '@/components/common/AddPhotoBox';
import { Room3DGallery } from '@/components/room-3d/Room3DGallery';
import { Lightbox, type LightboxItem } from '@/components/lightbox/Lightbox';
import { useAudio } from '@/hooks/useAudio';
import { useMascot } from '@/hooks/useMascot';

interface RandomMemoryItem {
  kind: string;
  title: string;
  subtitle?: string;
  body?: string;
  photo?: string;
  link?: string;
}

const NOTE_COLORS: {
  id: GuestbookEntry['color'];
  bg: string;
}[] = [
  { id: 'yellow', bg: 'bg-[#ffd93b]' },
  { id: 'orange', bg: 'bg-[#ff8a3d]' },
  { id: 'mint', bg: 'bg-[#3ed48c]' },
  { id: 'cream', bg: 'bg-[#fff8ec]' },
  { id: 'sky', bg: 'bg-[#8fb8ff]' },
];

function computeRemaining(targetIso?: string) {
  if (!targetIso) return null;
  const target = new Date(targetIso).getTime();
  if (Number.isNaN(target)) return null;
  const diff = Math.max(0, target - Date.now());
  return {
    days: Math.floor(diff / (1000 * 60 * 60 * 24)),
    hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
    minutes: Math.floor((diff / (1000 * 60)) % 60),
    seconds: Math.floor((diff / 1000) % 60),
    isPast: diff === 0,
  };
}

export default function TerraceRoom() {
  const { setRoomAudio } = useAudio();
  const { celebrate } = useMascot();

  const [entries, setEntries] = useState<GuestbookEntry[]>(() => [
    ...getStoredGuestbook(),
    ...INITIAL_GUESTBOOK_ENTRIES,
  ]);
  const [author, setAuthor] = useState('');
  const [message, setMessage] = useState('');
  const [noteColor, setNoteColor] = useState<GuestbookEntry['color']>('yellow');

  const [countdown, setCountdown] = useState(() =>
    computeRemaining(HOUSE_CONFIG.farewellDateISO),
  );
  const [randomMemory, setRandomMemory] = useState<RandomMemoryItem | null>(null);
  const [noMemoryAlert, setNoMemoryAlert] = useState(false);
  const [addedPhotos, setAddedPhotos] = useState<StoredRoomPhoto[]>(() =>
    getStoredRoomPhotos('terrace'),
  );
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const terraceLightboxItems: LightboxItem[] = useMemo(
    () =>
      addedPhotos.map((p) => ({
        id: p.id,
        src: p.src,
        title: p.title,
        caption: p.caption,
        meta: 'The Terrace',
      })),
    [addedPhotos],
  );

  useEffect(() => {
    setRoomAudio('terrace');
  }, [setRoomAudio]);

  useEffect(() => {
    if (!HOUSE_CONFIG.farewellDateISO) return;
    const timer = window.setInterval(() => {
      setCountdown(computeRemaining(HOUSE_CONFIG.farewellDateISO));
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const memoryPool = useMemo<RandomMemoryItem[]>(() => {
    const pool: RandomMemoryItem[] = [];
    for (const m of MEMBERS) {
      if (m.memory) {
        pool.push({
          kind: 'Classmate Memory',
          title: m.name,
          subtitle: m.regNo,
          body: m.memory,
          photo: m.photo?.thumbnail,
          link: `/member/${encodeURIComponent(m.regNo)}`,
        });
      }
    }
    for (const gp of GROUP_PHOTOS) {
      pool.push({
        kind: 'Group Photo',
        title: gp.title,
        subtitle: `${gp.event} · ${gp.year}`,
        body: gp.caption,
        photo: gp.full || gp.thumbnail,
        link: '/hall/photos',
      });
    }
    for (const trip of TRIPS) {
      pool.push({
        kind: 'Class Trip',
        title: trip.title,
        subtitle: `${trip.destination} · ${trip.dateLabel}`,
        body: trip.description,
        photo: trip.coverPhoto,
        link: '/room/trips',
      });
    }
    for (const ex of EXAM_MEMORIES) {
      pool.push({
        kind: 'Exam Story',
        title: ex.title,
        subtitle: [ex.subject, ex.semester].filter(Boolean).join(' · '),
        body: ex.story,
        photo: ex.photo?.thumbnail,
        link: '/room/exams',
      });
    }
    for (const h of HEROES) {
      pool.push({
        kind: 'Class Hero',
        title: h.name,
        subtitle: h.achievementTitle,
        body: h.story,
        photo: h.photo,
        link: '/room/heroes',
      });
    }
    for (const g of SPECIAL_GUESTS) {
      pool.push({
        kind: 'Special Guest',
        title: g.name,
        subtitle: g.designation,
        body: g.description,
        photo: g.photo,
        link: '/room/special-guests',
      });
    }
    return pool;
  }, []);

  const handleSurpriseMe = () => {
    if (memoryPool.length === 0) {
      setNoMemoryAlert(true);
      setRandomMemory(null);
      return;
    }
    setNoMemoryAlert(false);
    const chosen = memoryPool[Math.floor(Math.random() * memoryPool.length)];
    setRandomMemory(chosen);
  };

  const handlePostGuestbook = (e: React.FormEvent) => {
    e.preventDefault();
    if (!author.trim() || !message.trim()) return;
    const newEntry: GuestbookEntry = {
      id: `gb-${Date.now()}`,
      author: author.trim(),
      message: message.trim(),
      color: noteColor,
      createdAt: new Date().toISOString(),
    };
    const stored = addStoredGuestbookEntry(newEntry);
    setEntries([...stored, ...INITIAL_GUESTBOOK_ENTRIES]);
    setAuthor('');
    setMessage('');
    celebrate('Sticky note posted on the terrace!');
  };

  return (
    <main className="relative min-h-[calc(100vh-57px)] overflow-hidden bg-gradient-to-b from-[#1e1638] via-[#4a2b4d] to-[#fff8ec] pb-16">
      {/* Night sky string lights header */}
      <div aria-hidden="true" className="pointer-events-none relative overflow-hidden">
        <svg viewBox="0 0 1200 100" className="h-20 w-full" preserveAspectRatio="none">
          <path d="M0 18 Q300 68 600 22 T1200 24" fill="none" stroke="#0e0e2c" strokeWidth="3" />
          {[90, 210, 330, 450, 570, 700, 830, 960, 1090].map((x, idx) => (
            <circle
              key={x}
              cx={x}
              cy={idx % 2 === 0 ? 36 : 46}
              r="6"
              fill={idx % 2 === 0 ? '#ffd93b' : '#ff86b8'}
              className="anim-lamp"
            />
          ))}
        </svg>
      </div>

      <div className="relative z-10 mx-auto max-w-7xl px-4 py-4 sm:px-6 space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="ink-card flex h-12 w-12 items-center justify-center rounded-2xl bg-[#b892ff] text-[#0e0e2c]">
              <Stars className="h-6 w-6" />
            </span>
            <div>
              <span className="text-xs font-extrabold uppercase tracking-[0.2em] text-[#ffd93b]">
                Room 106 · Open-Air Night Terrace
              </span>
              <h1 className="font-display text-3xl font-extrabold text-white">
                The Terrace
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

        <Room3DGallery
          roomKey="terrace"
          roomNumber="106"
          roomTitle="The Terrace"
          roomSubtitle="Open-Air Night Sky"
          accentColor="#b892ff"
          photos={terraceLightboxItems.map((item) => ({
            id: item.id,
            src: item.src,
            title: item.title || 'Terrace Memory',
            caption: item.caption,
            meta: item.meta,
          }))}
          onOpenLightbox={(id) => {
            const idx = terraceLightboxItems.findIndex((x) => x.id === id);
            if (idx >= 0) setLightboxIndex(idx);
          }}
        />

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <section className="ink-card rounded-3xl bg-white p-6 lg:col-span-7">
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-widest text-[#4b4b63]">
              <CalendarClock className="h-4 w-4 text-[#0e0e2c]" />
              {HOUSE_CONFIG.farewellLabel || 'Farewell Countdown'}
            </div>

            {countdown ? (
              <div className="mt-4 grid grid-cols-4 gap-3 text-center">
                {[
                  { label: 'Days', value: countdown.days },
                  { label: 'Hours', value: countdown.hours },
                  { label: 'Minutes', value: countdown.minutes },
                  { label: 'Seconds', value: countdown.seconds },
                ].map((unit) => (
                  <div
                    key={unit.label}
                    className="rounded-2xl border-2 border-[#0e0e2c] bg-[#fff3b0] p-3"
                  >
                    <div className="font-display text-2xl font-extrabold text-[#0e0e2c] sm:text-4xl">
                      {String(unit.value).padStart(2, '0')}
                    </div>
                    <div className="mt-1 text-[11px] font-bold uppercase tracking-wider text-[#4b4b63]">
                      {unit.label}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="mt-4 rounded-2xl border-2 border-dashed border-[#0e0e2c]/40 bg-[#fff8ec] p-4">
                <p className="font-hand text-2xl font-bold text-[#0e0e2c]">
                  Graduation date not set yet
                </p>
                <p className="mt-1 text-xs font-medium text-[#4b4b63]">
                  Set <code className="rounded bg-[#ffd93b] px-1 font-bold">farewellDateISO</code> in{' '}
                  <code className="rounded bg-[#ffd93b] px-1 font-bold">/src/data/house.ts</code> to activate the live
                  countdown.
                </p>
              </div>
            )}
          </section>

          <section className="ink-card flex flex-col justify-between rounded-3xl bg-[#fff3b0] p-6 lg:col-span-5">
            <div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-widest text-[#0e0e2c]">
                  <Sparkles className="h-4 w-4" />
                  Random Memory
                </div>
                <ScrapbookSticker kind="headphones" className="h-8 w-8" />
              </div>
              <h2 className="mt-2 font-display text-xl font-extrabold text-[#0e0e2c]">
                Revisit a moment from our 4 years
              </h2>
              <p className="mt-1 text-xs font-semibold text-[#4b4b63]">
                Pulls a genuine memory from your uploaded classmates, trips, exams, photos, and heroes.
              </p>
            </div>

            <button
              type="button"
              onClick={handleSurpriseMe}
              className="ink-pill mt-5 inline-flex items-center justify-center gap-2 rounded-full bg-[#3ed48c] px-6 py-3 text-sm font-extrabold text-[#0e0e2c]"
            >
              <Shuffle className="h-4 w-4" />
              Surprise me
            </button>
          </section>
        </div>

        {noMemoryAlert && (
          <EmptyState
            title="No memories available yet"
            description="No memories available yet. Upload your class memories to get started."
            hint="/src/data/"
          />
        )}

        {randomMemory && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="ink-card relative rounded-3xl bg-white p-5"
          >
            <button
              type="button"
              onClick={() => setRandomMemory(null)}
              aria-label="Close random memory"
              className="ink-pill absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full bg-[#fff8ec] text-[#0e0e2c]"
            >
              <X className="h-4 w-4" />
            </button>
            <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
              {randomMemory.photo && (
                <div className="h-40 w-full shrink-0 overflow-hidden rounded-2xl border-2 border-[#0e0e2c] sm:w-52">
                  <ProgressiveImage
                    src={randomMemory.photo}
                    alt={randomMemory.title}
                    width={400}
                    height={300}
                    className="h-full w-full"
                  />
                </div>
              )}
              <div className="space-y-2 pr-8">
                <span className="inline-block rounded-full border-2 border-[#0e0e2c] bg-[#ffd93b] px-3 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-[#0e0e2c]">
                  {randomMemory.kind}
                </span>
                <h3 className="font-display text-2xl font-extrabold text-[#0e0e2c]">
                  {randomMemory.title}
                </h3>
                {randomMemory.subtitle && (
                  <p className="text-xs font-bold text-[#4b4b63]">{randomMemory.subtitle}</p>
                )}
                {randomMemory.body && (
                  <p className="font-hand text-2xl font-bold text-[#0e0e2c]">“{randomMemory.body}”</p>
                )}
                {randomMemory.link && (
                  <Link
                    to={randomMemory.link}
                    className="inline-block pt-1 text-xs font-extrabold text-[#0e0e2c] underline underline-offset-4"
                  >
                    Open full memory →
                  </Link>
                )}
              </div>
            </div>
          </motion.div>
        )}

        <div className="ink-card rounded-3xl bg-white/95 p-5">
          <AddPhotoBox
            roomKey="terrace"
            roomLabel="The Terrace"
            accentColor="#b892ff"
            uploadedPhotos={addedPhotos}
            onPhotosChange={setAddedPhotos}
            onOpenLightbox={(id) => {
              const idx = terraceLightboxItems.findIndex((x) => x.id === id);
              if (idx >= 0) setLightboxIndex(idx);
            }}
          />
        </div>

        <section className="ink-card rounded-3xl bg-white p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-2xl font-extrabold text-[#0e0e2c]">
                Terrace Guestbook
              </h2>
              <p className="text-xs font-semibold text-[#4b4b63]">
                Pin a sticky note before we step out into the world
              </p>
            </div>
            <ScrapbookSticker kind="friends-forever" />
          </div>

          <form onSubmit={handlePostGuestbook} className="grid grid-cols-1 gap-3 md:grid-cols-12">
            <input
              type="text"
              required
              value={author}
              onChange={(e) => setAuthor(e.target.value)}
              placeholder="Your name"
              className="rounded-xl border-2 border-[#0e0e2c] bg-[#fff8ec] px-3.5 py-2.5 text-sm font-medium text-[#0e0e2c] focus:bg-white focus:outline-none md:col-span-4"
            />
            <input
              type="text"
              required
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Write your farewell note..."
              className="rounded-xl border-2 border-[#0e0e2c] bg-[#fff8ec] px-3.5 py-2.5 text-sm font-medium text-[#0e0e2c] focus:bg-white focus:outline-none md:col-span-6"
            />
            <button
              type="submit"
              className="ink-pill inline-flex items-center justify-center gap-2 rounded-xl bg-[#ff86b8] px-4 py-2.5 text-xs font-extrabold text-[#0e0e2c] md:col-span-2"
            >
              <Send className="h-3.5 w-3.5" />
              Pin Note
            </button>

            <div className="flex items-center gap-2 md:col-span-12">
              <span className="text-xs font-bold text-[#4b4b63]">Note colour:</span>
              {NOTE_COLORS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setNoteColor(c.id)}
                  aria-label={`Select ${c.id} sticky note`}
                  className={`h-6 w-6 rounded-full border-2 border-[#0e0e2c] ${c.bg} ${
                    noteColor === c.id ? 'scale-110 ring-2 ring-[#0e0e2c]' : 'opacity-80'
                  }`}
                />
              ))}
            </div>
          </form>

          {entries.length === 0 ? (
            <p className="rounded-2xl border-2 border-dashed border-[#0e0e2c]/25 bg-[#fff8ec] p-6 text-center text-sm font-semibold text-[#4b4b63]">
              The terrace wall is waiting for its first sticky note. Be the first to write one above!
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {entries.map((entry, idx) => {
                const style = NOTE_COLORS.find((c) => c.id === entry.color) ?? NOTE_COLORS[0];
                const tilt = idx % 2 === 0 ? '-rotate-1' : 'rotate-1';
                return (
                  <motion.article
                    key={entry.id}
                    initial={{ opacity: 0, scale: 0.94 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className={`ink-card ${style.bg} ${tilt} rounded-2xl p-4 text-[#0e0e2c]`}
                  >
                    <p className="font-hand text-2xl font-bold leading-snug">“{entry.message}”</p>
                    <div className="mt-4 flex items-center justify-between text-xs font-extrabold">
                      <span>— {entry.author}</span>
                      {entry.batch && <span>{entry.batch}</span>}
                    </div>
                  </motion.article>
                );
              })}
            </div>
          )}
        </section>
      </div>

      <Lightbox
        items={terraceLightboxItems}
        currentIndex={lightboxIndex}
        onClose={() => setLightboxIndex(null)}
        onChangeIndex={(next) => setLightboxIndex(next)}
      />
    </main>
  );
}
