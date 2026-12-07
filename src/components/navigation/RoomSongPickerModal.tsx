import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Disc3, Music, Play, VolumeX, X } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { useAudio } from '@/hooks/useAudio';

function getRoomTitle(pathname: string): string {
  if (pathname === '/store') return 'Memory Store';
  if (pathname === '/hall') return 'Welcome Hall';
  if (pathname === '/hall/people') return 'People Wall';
  if (pathname === '/hall/photos') return 'Photo Wall';
  if (pathname === '/floor') return 'First Floor';
  if (pathname === '/room/trips') return 'Trips Room';
  if (pathname === '/room/exams') return 'Exams Room';
  if (pathname === '/room/signature-day') return 'Signature Day Room';
  if (pathname === '/room/special-guests') return 'Special Guests Room';
  if (pathname === '/room/heroes') return 'Heroes Room';
  if (pathname === '/room/terrace') return 'The Terrace';
  return 'Memory Room';
}

/**
 * Prompts visitors to choose a soundtrack song upon entering inside a room.
 */
export function RoomSongPickerModal() {
  const { pathname } = useLocation();
  const {
    songs,
    currentSongIndex,
    isPlaying,
    hasSelectedSong,
    songPromptDismissed,
    isRoomLocked,
    selectSong,
    dismissSongPrompt,
  } = useAudio();

  const [visible, setVisible] = useState(false);

  const isInsideHouse = pathname !== '/';

  useEffect(() => {
    if (!isInsideHouse || isRoomLocked || hasSelectedSong || songPromptDismissed) {
      setVisible(false);
      return;
    }

    // Wait briefly after unlocking / entering room so transition feels smooth
    const delayMs = pathname === '/store' ? 500 : 380;
    const timer = window.setTimeout(() => {
      setVisible(true);
    }, delayMs);

    return () => window.clearTimeout(timer);
  }, [hasSelectedSong, isInsideHouse, isRoomLocked, pathname, songPromptDismissed]);

  if (!visible || !isInsideHouse) return null;

  const roomTitle = getRoomTitle(pathname);

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center bg-[#0e0e2c]/55 p-4 backdrop-blur-sm"
      >
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="room-song-picker-title"
          initial={{ opacity: 0, scale: 0.92, y: 18 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.92, y: 18 }}
          transition={{ duration: 0.25 }}
          className="relative w-full max-w-md overflow-hidden rounded-[28px] border-[2.5px] border-[#0e0e2c] bg-white shadow-[0_8px_0_0_#0e0e2c,0_24px_50px_rgba(14,14,44,0.3)]"
        >
          {/* Bubblegum Pink Header */}
          <div className="wom-dot-bg relative border-b-[2.5px] border-[#0e0e2c] bg-[#ff86b8] px-5 pb-4 pt-5" style={{ backgroundColor: '#ff86b8' }}>
            <button
              type="button"
              onClick={dismissSongPrompt}
              aria-label="Close song picker"
              className="ink-pill absolute right-4 top-4 grid h-9 w-9 place-items-center rounded-full bg-white text-[#0e0e2c]"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="flex items-center gap-3.5 pr-10">
              <div className="anim-spin grid h-12 w-12 shrink-0 place-items-center rounded-full border-[2.5px] border-[#0e0e2c] bg-[#ffd93b] shadow-[0_3px_0_0_#0e0e2c]">
                <Disc3 className="h-6 w-6 text-[#0e0e2c]" />
              </div>
              <div>
                <span className="inline-block rounded-full border-2 border-[#0e0e2c] bg-white px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#0e0e2c]">
                  Welcome to {roomTitle}
                </span>
                <h2
                  id="room-song-picker-title"
                  className="mt-1 font-display text-xl font-extrabold text-[#0e0e2c]"
                >
                  Pick a song to play
                </h2>
              </div>
            </div>
          </div>

          {/* Song Cards */}
          <div className="space-y-3 bg-[#fff8ec] p-5">
            <p className="text-xs font-bold text-[#4b4b63]">
              Choose our SRKR AIDS-B room soundtrack while exploring the memories:
            </p>

            <div className="space-y-2.5">
              {songs.map((song, idx) => {
                const isSelected = isPlaying && idx === currentSongIndex;
                return (
                  <button
                    key={song.id}
                    type="button"
                    onClick={() => selectSong(idx)}
                    className={`ink-pill flex w-full items-center gap-3.5 rounded-2xl px-4 py-3 text-left transition ${
                      isSelected ? 'bg-[#cff5e2]' : 'bg-white hover:bg-[#fff3b0]'
                    }`}
                  >
                    <span
                      className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl border-2 border-[#0e0e2c] ${
                        idx === 0 ? 'bg-[#ffd93b]' : 'bg-[#3ed48c]'
                      } text-[#0e0e2c]`}
                    >
                      <Play className="h-5 w-5 fill-current" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-display text-base font-extrabold text-[#0e0e2c]">
                        {song.title}
                      </div>
                      <div className="flex items-center gap-2 text-xs font-bold text-[#4b4b63]">
                        <span>{song.artist}</span>
                        <span>·</span>
                        <span className="rounded-full border border-[#0e0e2c]/30 bg-[#f1f3f9] px-2 py-0.5 text-[10px] font-extrabold text-[#0e0e2c]">
                          {song.mood}
                        </span>
                      </div>
                    </div>
                    <Music className="h-4 w-4 shrink-0 text-[#4b4b63]" />
                  </button>
                );
              })}
            </div>

            <div className="pt-1 text-center">
              <button
                type="button"
                onClick={dismissSongPrompt}
                className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold text-[#4b4b63] underline decoration-[#0e0e2c]/30 underline-offset-4 hover:text-[#0e0e2c]"
              >
                <VolumeX className="h-3.5 w-3.5" />
                Continue without music (you can pick anytime in bottom-right)
              </button>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
