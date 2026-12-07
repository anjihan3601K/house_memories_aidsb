import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Users } from 'lucide-react';
import type { BatchWithMembers } from '@/data/batches';
import { ProgressiveImage } from '@/components/common/ProgressiveImage';
import { useReducedMotion } from '@/hooks/useReducedMotion';

interface BatchPlaquesRowProps {
  batches: BatchWithMembers[];
}

export function BatchPlaquesRow({ batches }: BatchPlaquesRowProps) {
  const reducedMotion = useReducedMotion();

  return (
    <section id="batches" aria-labelledby="batches-heading" className="scroll-mt-20">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 id="batches-heading" className="font-display text-xl font-extrabold text-[#0e0e2c] sm:text-2xl">
            Seven Batch Plaques
          </h2>
          <p className="text-xs font-semibold text-[#4b4b63]">
            Click any hanging nameplate to step inside that batch&apos;s wing
          </p>
        </div>
        <span className="font-hand text-2xl font-bold text-[#0e0e2c]">Batches A – G</span>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-7">
        {batches.map((batch, idx) => (
          <motion.div
            key={batch.id}
            initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: idx * 0.04 }}
            whileHover={reducedMotion ? undefined : { y: -5, rotate: idx % 2 === 0 ? -1.4 : 1.4 }}
            className="flex flex-col items-center"
          >
            <div className="flex w-16 justify-between px-2" aria-hidden="true">
              <span className="h-3 w-[2px] bg-[#0e0e2c]" />
              <span className="h-3 w-[2px] bg-[#0e0e2c]" />
            </div>

            <Link
              to={`/hall/people/batch/${batch.id}`}
              className={`ink-card group block w-full rounded-2xl bg-white p-3 text-center transition hover:bg-[#fff3b0] ${
                reducedMotion ? '' : 'anim-plaque-sway'
              }`}
              style={{ animationDelay: `${idx * 0.35}s` }}
            >
              <div className="flex items-center justify-between text-[11px] font-extrabold uppercase tracking-wider text-[#0e0e2c]">
                <span
                  className="inline-block h-3 w-3 rounded-full border-2 border-[#0e0e2c]"
                  style={{ backgroundColor: batch.accentColor }}
                />
                <span className="inline-flex items-center gap-1">
                  <Users className="h-3 w-3" />
                  {batch.memberCount}
                </span>
              </div>

              <div className="mt-1.5 font-display text-base font-extrabold text-[#0e0e2c]">
                {batch.name}
              </div>

              <div className="mt-2.5 flex items-center justify-center -space-x-2">
                {[0, 1, 2].map((slot) => {
                  const member = batch.collageMembers[slot];
                  if (!member) {
                    return (
                      <div
                        key={slot}
                        className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-[#0e0e2c] bg-[#fff8ec] text-[10px] font-extrabold text-[#4b4b63]"
                      >
                        {batch.id}
                      </div>
                    );
                  }
                  return (
                    <div
                      key={member.regNo}
                      className="h-9 w-9 overflow-hidden rounded-full border-2 border-[#0e0e2c] bg-[#fff8ec]"
                    >
                      <ProgressiveImage
                        src={member.photo?.thumbnail}
                        alt={member.name}
                        width={72}
                        height={72}
                        fallbackName={member.name}
                        fallbackSeed={member.regNo}
                        className="h-full w-full text-[11px]"
                      />
                    </div>
                  );
                })}
              </div>

              <div className="mt-2 text-[11px] font-bold text-[#4b4b63]">
                {batch.memberCount} {batch.memberCount === 1 ? 'member' : 'members'}
              </div>
            </Link>
          </motion.div>
        ))}
      </div>
    </section>
  );
}
