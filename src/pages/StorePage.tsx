import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, Sparkles } from 'lucide-react';
import { MemoryStoreSection } from '@/scenes/StoreScene/MemoryStoreSection';
import { MemoryStoreWorld } from '@/scenes/StoreScene/MemoryStoreWorld';

export default function StorePage() {
  const [mode, setMode] = useState<'world' | 'shelf'>('world');

  if (mode === 'world') {
    return (
      <motion.main
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.35 }}
        className="wom-dot-bg min-h-[calc(100vh-58px)]"
      >
        <MemoryStoreWorld onSwitchToShelf={() => setMode('shelf')} />
      </motion.main>
    );
  }

  return (
    <motion.main
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.35 }}
      className="wom-dot-bg min-h-[calc(100vh-58px)]"
    >
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 pt-5 pb-2 sm:px-6">
        <span className="inline-block rounded-full border-2 border-[#0e0e2c] bg-[#ff8a3d] px-3 py-0.5 text-xs font-extrabold uppercase tracking-[0.16em] text-[#0e0e2c]">
          Ground Floor · Memory Store Room · SRKR AIDS-B
        </span>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setMode('world')}
            className="ink-pill inline-flex items-center gap-1.5 rounded-full bg-[#3ed48c] px-4 py-2 text-xs font-extrabold text-[#0e0e2c]"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Back to Infinite Wall
          </button>
          <Link
            to="/hall"
            className="ink-pill inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-xs font-extrabold text-[#0e0e2c]"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Welcome Hall
          </Link>
        </div>
      </div>

      <MemoryStoreSection defaultTab="friends" />
    </motion.main>
  );
}
