import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Search, Users, X } from 'lucide-react';
import { MEMBERS } from '@/data/members';
import { MemberCard } from '@/components/portraits/MemberCard';
import { EmptyState } from '@/components/common/EmptyState';
import { useAudio } from '@/hooks/useAudio';

interface PeoplePageProps {
  embedded?: boolean;
}

export default function PeoplePage({ embedded = false }: PeoplePageProps) {
  const { setRoomAudio, playSfx } = useAudio();
  const [searchQuery, setSearchQuery] = useState('');
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setRoomAudio('hall');
  }, [setRoomAudio]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inInput = target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA');

      if (e.key === '/' && !inInput) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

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

  return (
    <main className={`hall-wall ${embedded ? 'pt-6' : 'min-h-[calc(100vh-57px)] pt-8'} pb-16`}>
      <div className="mx-auto max-w-7xl px-4 sm:px-6 space-y-10">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="inline-block rounded-full border-2 border-[#0e0e2c] bg-[#3ed48c] px-3 py-0.5 text-xs font-extrabold uppercase tracking-[0.16em] text-[#0e0e2c]">
              Left Wall · Family Wing
            </span>
            <h1 className="mt-2 font-display text-3xl font-extrabold text-[#0e0e2c] sm:text-4xl">
              {MEMBERS.length} friends
            </h1>
            <p className="mt-1 text-sm font-semibold text-[#4b4b63]">
              {MEMBERS.length > 0
                ? `${MEMBERS.length} imported classmate portraits`
                : 'Ready to display all imported classmates'}
            </p>
          </div>

          <Link
            to="/hall"
            onClick={() => playSfx('cameraMove')}
            className="ink-pill inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-xs font-extrabold text-[#0e0e2c]"
          >
            <span>Back to Hall Centre</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <section aria-labelledby="family-wall-heading" className="space-y-6">
          <div className="ink-card flex flex-col gap-4 rounded-3xl bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 id="family-wall-heading" className="font-display text-xl font-extrabold text-[#0e0e2c]">
                Complete Family Wall
              </h2>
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
                placeholder="Search name, regNo, nickname ( / )"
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
              title="Frames ready for your class"
              description="No student records have been imported yet. Upload your class CSV/Excel spreadsheet and registration-numbered photos to populate the wall."
              hint="pnpm run import-data -- --members ./students.xlsx --photos ./photos"
            />
          ) : filteredMembers.length === 0 ? (
            <EmptyState
              icon={<Search className="h-6 w-6" />}
              title="No students found"
              description="No students found. Try another name or registration number."
              action={
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                  }}
                  className="ink-pill rounded-full bg-[#ffd93b] px-5 py-2 text-xs font-extrabold text-[#0e0e2c]"
                >
                  Reset search
                </button>
              }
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
        </section>
      </div>
    </main>
  );
}
