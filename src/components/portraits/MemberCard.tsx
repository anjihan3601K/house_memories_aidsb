import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import type { Member } from '@/types';
import { ProgressiveImage } from '@/components/common/ProgressiveImage';
import { useReducedMotion } from '@/hooks/useReducedMotion';

interface MemberCardProps {
  member: Member;
  index: number;
}

export const MemberCard = React.memo(function MemberCard({ member, index }: MemberCardProps) {
  const reducedMotion = useReducedMotion();
  const slightTilt = index % 2 === 0 ? -0.9 : 0.9;

  return (
    <motion.div
      layout={!reducedMotion}
      initial={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.95 }}
      animate={
        reducedMotion
          ? { opacity: 1 }
          : { opacity: 1, scale: 1, rotate: slightTilt }
      }
      exit={{ opacity: 0, scale: 0.92 }}
      whileHover={reducedMotion ? undefined : { y: -6, rotate: 0, scale: 1.03 }}
      whileFocus={reducedMotion ? undefined : { y: -6, rotate: 0, scale: 1.03 }}
      transition={{ duration: 0.25 }}
      className="content-auto"
    >
      <Link
        to={`/member/${encodeURIComponent(member.regNo)}`}
        className="wood-frame group block rounded-2xl p-2.5 transition hover:bg-[#fff3b0] focus-visible:ring-2 focus-visible:ring-[#0e0e2c]"
      >
        <div className="relative aspect-[4/5] w-full overflow-hidden rounded-xl border-2 border-[#0e0e2c] bg-[#fff8ec]">
          <ProgressiveImage
            src={member.photo?.thumbnail}
            alt={`${member.name} (${member.regNo})`}
            width={400}
            height={500}
            fallbackName={member.name}
            fallbackSeed={member.regNo}
            className="h-full w-full"
          />

          <div className="pointer-events-none absolute inset-x-1.5 bottom-1.5 rounded-xl border-2 border-[#0e0e2c] bg-white/95 p-2 text-left opacity-0 shadow-md transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100">
            <div className="font-mono text-[10px] font-extrabold text-[#0e0e2c]">
              {member.regNo}
            </div>
            {(member.hometown || member.dreamJob) && (
              <div className="mt-0.5 truncate text-[10px] font-semibold text-[#4b4b63]">
                {[member.hometown, member.dreamJob].filter(Boolean).join(' · ')}
              </div>
            )}
            <div className="mt-0.5 text-[9px] font-extrabold uppercase tracking-wider text-[#3ed48c]">
              Open profile →
            </div>
          </div>
        </div>

        <div className="mt-2.5 px-1 text-center">
          <h3 className="truncate font-display text-sm font-extrabold text-[#0e0e2c]">
            {member.name}
          </h3>
          {member.nickname && (
            <p className="truncate font-hand text-base font-bold text-[#4b4b63]">
              “{member.nickname}”
            </p>
          )}
        </div>
      </Link>
    </motion.div>
  );
});
