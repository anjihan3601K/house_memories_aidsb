import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Briefcase,
  Heart,
  Instagram,
  Linkedin,
  MapPin,
  MessageSquarePlus,
  Send,
} from 'lucide-react';
import { MEMBERS } from '@/data/members';
import { ProgressiveImage } from '@/components/common/ProgressiveImage';
import { EmptyState } from '@/components/common/EmptyState';
import { addFriendNote, getFriendNotes } from '@/lib/storage';
import { useAudio } from '@/hooks/useAudio';
import { useMascot } from '@/hooks/useMascot';
import type { FriendNote } from '@/types';

export default function MemberPage() {
  const { regNo = '' } = useParams();
  const decodedRegNo = decodeURIComponent(regNo).trim().toUpperCase();
  const { setRoomAudio } = useAudio();
  const { celebrate } = useMascot();

  const member = useMemo(
    () => MEMBERS.find((m) => m.regNo.toUpperCase() === decodedRegNo),
    [decodedRegNo],
  );

  const { prevMember, nextMember } = useMemo(() => {
    if (!member) return { prevMember: null, nextMember: null };
    const idx = MEMBERS.findIndex((m) => m.regNo.toUpperCase() === decodedRegNo);
    if (idx === -1) return { prevMember: null, nextMember: null };
    return {
      prevMember: idx > 0 ? MEMBERS[idx - 1] : null,
      nextMember: idx < MEMBERS.length - 1 ? MEMBERS[idx + 1] : null,
    };
  }, [member, decodedRegNo]);

  const [notes, setNotes] = useState<FriendNote[]>([]);
  const [authorName, setAuthorName] = useState('');
  const [noteText, setNoteText] = useState('');

  useEffect(() => {
    setRoomAudio('hall');
    if (decodedRegNo) {
      setNotes(getFriendNotes(decodedRegNo));
    }
  }, [decodedRegNo, setRoomAudio]);

  useEffect(() => {
    if (member) {
      celebrate(`Say hi to ${member.name.split(' ')[0]}!`);
    }
  }, [member, celebrate]);

  const handleSubmitNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!member || !authorName.trim() || !noteText.trim()) return;
    const updated = addFriendNote(member.regNo, {
      id: `note-${Date.now()}`,
      from: authorName.trim(),
      message: noteText.trim(),
      createdAt: new Date().toISOString(),
    });
    setNotes(updated);
    setAuthorName('');
    setNoteText('');
    celebrate('Note pinned!');
  };

  if (!member) {
    return (
      <main className="hall-wall min-h-[calc(100vh-57px)] px-4 py-16">
        <EmptyState
          title="Friend not found"
          description={`No classmate with registration number "${decodedRegNo}" is currently in /src/data/members.ts.`}
          action={
            <Link
              to="/hall/people"
              className="ink-pill rounded-full bg-[#ffd93b] px-5 py-2 text-xs font-extrabold text-[#0e0e2c]"
            >
              Back to People Wall
            </Link>
          }
        />
      </main>
    );
  }

  return (
    <main className="hall-wall min-h-[calc(100vh-57px)] pb-16">
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/hall/people"
            className="ink-pill inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-xs font-extrabold text-[#0e0e2c]"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to People Wall
          </Link>

          <div className="flex items-center gap-2">
            {prevMember && (
              <Link
                to={`/member/${encodeURIComponent(prevMember.regNo)}`}
                className="ink-pill inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-2 text-xs font-extrabold text-[#0e0e2c]"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span className="max-w-[110px] truncate">{prevMember.name}</span>
              </Link>
            )}
            {nextMember && (
              <Link
                to={`/member/${encodeURIComponent(nextMember.regNo)}`}
                className="ink-pill inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-2 text-xs font-extrabold text-[#0e0e2c]"
              >
                <span className="max-w-[110px] truncate">{nextMember.name}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            )}
          </div>
        </div>

        <motion.section
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="ink-card grid grid-cols-1 gap-8 rounded-3xl bg-white p-6 md:grid-cols-12 md:p-8"
        >
          <div className="md:col-span-5">
            <div className="wood-frame rounded-2xl p-3 bg-[#fff8ec]">
              <div className="aspect-[4/5] w-full overflow-hidden rounded-xl border-2 border-[#0e0e2c] bg-white">
                <ProgressiveImage
                  src={member.photo?.full || member.photo?.thumbnail}
                  alt={member.name}
                  width={800}
                  height={1000}
                  priority
                  fallbackName={member.name}
                  fallbackSeed={member.regNo}
                  className="h-full w-full text-5xl"
                />
              </div>
            </div>
          </div>

          <div className="flex flex-col justify-between space-y-6 md:col-span-7">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full border-2 border-[#0e0e2c] bg-[#dce8ff] px-3 py-1 font-mono text-xs font-extrabold text-[#0e0e2c]">
                  {member.regNo}
                </span>
              </div>

              <h1 className="mt-4 font-display text-3xl font-extrabold text-[#0e0e2c] sm:text-4xl">
                {member.name}
              </h1>

              {member.nickname && (
                <p className="mt-1 font-hand text-2xl font-bold text-[#4b4b63]">
                  Also known as “{member.nickname}”
                </p>
              )}

              <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {member.hometown && (
                  <div className="rounded-2xl border-2 border-[#0e0e2c] bg-[#fff8ec] p-3.5">
                    <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#4b4b63]">
                      <MapPin className="h-3.5 w-3.5 text-[#ff8a3d]" />
                      Hometown
                    </div>
                    <div className="mt-1 text-sm font-bold text-[#0e0e2c]">
                      {member.hometown}
                    </div>
                  </div>
                )}

                {member.dreamJob && (
                  <div className="rounded-2xl border-2 border-[#0e0e2c] bg-[#fff8ec] p-3.5">
                    <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#4b4b63]">
                      <Briefcase className="h-3.5 w-3.5 text-[#3ed48c]" />
                      Dream Role / Company
                    </div>
                    <div className="mt-1 text-sm font-bold text-[#0e0e2c]">
                      {member.dreamJob}
                    </div>
                  </div>
                )}
              </div>

              {member.memory && (
                <div className="mt-4 rounded-2xl border-2 border-[#0e0e2c] bg-[#fff3b0] p-4">
                  <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#0e0e2c]">
                    <Heart className="h-3.5 w-3.5 text-[#ff86b8]" />
                    Favourite Class Memory
                  </div>
                  <p className="mt-2 font-hand text-2xl font-bold leading-relaxed text-[#0e0e2c]">
                    “{member.memory}”
                  </p>
                </div>
              )}

              {(member.instagram || member.linkedin) && (
                <div className="mt-5 flex flex-wrap gap-3">
                  {member.instagram && (
                    <a
                      href={member.instagram}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="ink-pill inline-flex items-center gap-2 rounded-full bg-[#ffd3e6] px-4 py-2 text-xs font-extrabold text-[#0e0e2c]"
                    >
                      <Instagram className="h-4 w-4" />
                      Instagram
                    </a>
                  )}
                  {member.linkedin && (
                    <a
                      href={member.linkedin}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="ink-pill inline-flex items-center gap-2 rounded-full bg-[#dce8ff] px-4 py-2 text-xs font-extrabold text-[#0e0e2c]"
                    >
                      <Linkedin className="h-4 w-4" />
                      LinkedIn
                    </a>
                  )}
                </div>
              )}
            </div>
          </div>
        </motion.section>

        <section className="ink-card rounded-3xl bg-white p-6">
          <div className="flex items-center gap-2">
            <MessageSquarePlus className="h-5 w-5 text-[#0e0e2c]" />
            <h2 className="font-display text-xl font-extrabold text-[#0e0e2c]">
              Messages from Friends
            </h2>
          </div>
          <p className="mt-1 text-xs font-semibold text-[#4b4b63]">
            Leave a memory note for {member.name} (saved locally in this browser).
          </p>

          <form onSubmit={handleSubmitNote} className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-12">
            <input
              type="text"
              required
              value={authorName}
              onChange={(e) => setAuthorName(e.target.value)}
              placeholder="Your name"
              className="rounded-xl border-2 border-[#0e0e2c] bg-[#fff8ec] px-3.5 py-2.5 text-sm font-medium text-[#0e0e2c] focus:bg-white focus:outline-none sm:col-span-3"
            />
            <input
              type="text"
              required
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
              placeholder={`Write something memorable for ${member.name.split(' ')[0]}...`}
              className="rounded-xl border-2 border-[#0e0e2c] bg-[#fff8ec] px-3.5 py-2.5 text-sm font-medium text-[#0e0e2c] focus:bg-white focus:outline-none sm:col-span-7"
            />
            <button
              type="submit"
              className="ink-pill inline-flex items-center justify-center gap-2 rounded-xl bg-[#3ed48c] px-4 py-2.5 text-xs font-extrabold text-[#0e0e2c] sm:col-span-2"
            >
              <Send className="h-3.5 w-3.5" />
              Post
            </button>
          </form>

          {notes.length > 0 && (
            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {notes.map((note) => (
                <div
                  key={note.id}
                  className="rounded-2xl border-2 border-[#0e0e2c] bg-[#fff3b0] p-4 shadow-[0_3px_0_0_#0e0e2c]"
                >
                  <p className="font-hand text-xl font-bold text-[#0e0e2c]">“{note.message}”</p>
                  <div className="mt-2 text-xs font-extrabold text-[#4b4b63]">
                    — {note.from}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
