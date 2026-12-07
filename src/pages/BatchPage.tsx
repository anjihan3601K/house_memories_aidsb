import { useEffect, useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Users } from 'lucide-react';
import { getAdjacentBatches, getBatchById, getMembersByBatch } from '@/data/batches';
import { MEMBERS } from '@/data/members';
import { MemberCard } from '@/components/portraits/MemberCard';
import { EmptyState } from '@/components/common/EmptyState';
import { ProgressiveImage } from '@/components/common/ProgressiveImage';
import { useAudio } from '@/hooks/useAudio';

export default function BatchPage() {
  const { batchId = '' } = useParams();
  const { setRoomAudio } = useAudio();

  useEffect(() => {
    setRoomAudio('hall');
  }, [setRoomAudio]);

  const batch = useMemo(() => getBatchById(batchId), [batchId]);
  const members = useMemo(
    () => (batch ? getMembersByBatch(batch.id, MEMBERS) : []),
    [batch],
  );
  const adjacent = useMemo(
    () => (batch ? getAdjacentBatches(batch.id) : { prev: null, next: null }),
    [batch],
  );

  if (!batch) {
    return (
      <main className="hall-wall min-h-[calc(100vh-57px)] px-4 py-16">
        <EmptyState
          title="Batch not found"
          description="That wooden nameplate doesn't match Batches A through G."
          action={
            <Link
              to="/hall/people"
              className="ink-pill rounded-full bg-[#ffd93b] px-5 py-2 text-xs font-extrabold text-[#0e0e2c]"
            >
              Back to all batches
            </Link>
          }
        />
      </main>
    );
  }

  return (
    <main className="hall-wall min-h-[calc(100vh-57px)] pb-16">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/hall/people"
            className="ink-pill inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-xs font-extrabold text-[#0e0e2c]"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to all batches
          </Link>

          <div className="flex items-center gap-2">
            {adjacent.prev && (
              <Link
                to={`/hall/people/batch/${adjacent.prev.id}`}
                className="ink-pill inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-2 text-xs font-extrabold text-[#0e0e2c]"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                {adjacent.prev.name}
              </Link>
            )}
            {adjacent.next && (
              <Link
                to={`/hall/people/batch/${adjacent.next.id}`}
                className="ink-pill inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-2 text-xs font-extrabold text-[#0e0e2c]"
              >
                {adjacent.next.name}
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            )}
          </div>
        </div>

        <motion.div
          initial={{ opacity: 0, y: -14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="ink-card mx-auto max-w-2xl rounded-3xl bg-white p-6 text-center"
        >
          <span
            className="inline-block h-4 w-4 rounded-full border-2 border-[#0e0e2c]"
            style={{ backgroundColor: batch.accentColor }}
          />
          <h1 className="mt-2 font-display text-3xl font-extrabold text-[#0e0e2c] sm:text-4xl">
            {batch.name}
          </h1>
          {batch.subtitle && (
            <p className="mt-1 font-hand text-2xl font-bold text-[#4b4b63]">{batch.subtitle}</p>
          )}
          <div className="mt-3 inline-flex items-center gap-2 rounded-full border-2 border-[#0e0e2c] bg-[#ffd93b] px-4 py-1 text-xs font-extrabold text-[#0e0e2c]">
            <Users className="h-3.5 w-3.5" />
            <span>
              {members.length} {members.length === 1 ? 'student' : 'students'}
            </span>
          </div>
        </motion.div>

        {batch.groupPhoto && (
          <div className="wood-frame mx-auto max-w-3xl overflow-hidden rounded-2xl p-3">
            <ProgressiveImage
              src={batch.groupPhoto}
              alt={`${batch.name} group photograph`}
              width={1200}
              height={700}
              className="aspect-[16/9] w-full rounded-xl border-2 border-[#0e0e2c]"
            />
          </div>
        )}

        {members.length === 0 ? (
          <EmptyState
            icon={<Users className="h-6 w-6" />}
            title={`No members in ${batch.name} yet`}
            description="Students assigned to this batch in your uploaded spreadsheet will appear here."
            hint="/src/data/members.ts"
          />
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {members.map((member, idx) => (
              <MemberCard key={member.regNo} member={member} index={idx} />
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
