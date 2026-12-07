import { motion } from 'framer-motion';

const LOADER_LETTERS = [
  { ch: 'S', bg: '#ffd93b', rot: -4 },
  { ch: 'R', bg: '#3ed48c', rot: 3 },
  { ch: 'K', bg: '#ff86b8', rot: -2 },
  { ch: 'R', bg: '#8fb8ff', rot: 4 },
];

export function PageLoader({ label = 'Unfolding memories...' }: { label?: string }) {
  return (
    <div className="wom-dot-bg flex min-h-[75vh] flex-col items-center justify-center px-6 text-center">
      <div className="mb-4 flex items-center gap-1.5">
        {LOADER_LETTERS.map((item, idx) => (
          <motion.span
            key={`${item.ch}-${idx}`}
            animate={{ y: [0, -8, 0] }}
            transition={{
              duration: 1.1,
              repeat: Infinity,
              delay: idx * 0.12,
              ease: 'easeInOut',
            }}
            style={{ backgroundColor: item.bg, rotate: `${item.rot}deg` }}
            className="grid h-11 w-11 place-items-center rounded-xl border-[2.5px] border-[#0e0e2c] font-display text-xl font-extrabold text-[#0e0e2c] shadow-[0_4px_0_0_#0e0e2c]"
          >
            {item.ch}
          </motion.span>
        ))}
        <span className="mx-1 h-2.5 w-5 rounded-full border-2 border-[#0e0e2c] bg-[#4f6bff]" />
        <span className="rounded-xl border-[2.5px] border-[#0e0e2c] bg-white px-3 py-2 font-display text-sm font-extrabold text-[#0e0e2c] shadow-[0_4px_0_0_#0e0e2c]">
          AIDS-B
        </span>
      </div>

      <p className="font-hand text-3xl font-bold text-[#0e0e2c]">{label}</p>
      <p className="mt-1.5 rounded-full border-2 border-[#0e0e2c] bg-[#fff3b0] px-3.5 py-0.5 text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#0e0e2c]">
        SRKR · 2023 - 2027
      </p>
    </div>
  );
}
