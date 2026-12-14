import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, CalendarClock, Film, Send } from 'lucide-react';
import { HOUSE_CONFIG } from '@/data/house';
import { INITIAL_GUESTBOOK_ENTRIES } from '@/data/guestbook';
import type { GuestbookEntry } from '@/types';
import { addStoredGuestbookEntry, getStoredGuestbook } from '@/lib/storage';
import { ScrapbookSticker } from '@/components/common/ScrapbookStickers';
import { Room3DGallery } from '@/components/room-3d/Room3DGallery';
import { useAudio } from '@/hooks/useAudio';
import { useMascot } from '@/hooks/useMascot';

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
    celebrate('Sticky note posted in Cinema!');
  };

  return (
    <main className="relative min-h-[calc(100vh-57px)] overflow-hidden bg-gradient-to-b from-[#170f21] via-[#3b192d] to-[#fff8ec] pb-16">
      <Room3DGallery
        roomKey="terrace"
        roomNumber="106"
        roomTitle="Cinema"
        roomSubtitle="AIDS-B Theatre"
        accentColor="#b892ff"
        photos={[]}
      />

      {/* Theatre marquee lights header */}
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
              <Film className="h-6 w-6" />
            </span>
            <div>
              <span className="text-xs font-extrabold uppercase tracking-[0.2em] text-[#ffd93b]">
                Room 106 · AIDS-B Cinema Theatre
              </span>
              <h1 className="font-display text-3xl font-extrabold text-white">
                Cinema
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

        <section className="ink-card rounded-3xl bg-white p-6">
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

        <section className="ink-card rounded-3xl bg-white p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-2xl font-extrabold text-[#0e0e2c]">
                Cinema Guestbook
              </h2>
              <p className="text-xs font-semibold text-[#4b4b63]">
                Pin a sticky note after watching the AIDS-B screening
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
              The cinema wall is waiting for its first sticky note. Be the first to write one above!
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
    </main>
  );
}
