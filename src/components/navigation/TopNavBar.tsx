import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ChevronDown,
  Map,
  Menu,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { useAudio } from '@/hooks/useAudio';
import { useMascot } from '@/hooks/useMascot';
import { usePrefetch } from '@/hooks/usePrefetch';
import { HouseMapModal } from '@/components/house-map/HouseMapModal';

const QUICK_MENU_ITEMS = [
  { label: 'Outside', route: '/' },
  { label: 'Hall', route: '/hall' },
  { label: 'Memory Store', route: '/store' },
  { label: 'People Wall', route: '/hall/people' },
  { label: 'Photo Wall', route: '/hall/photos' },
  { label: 'First Floor', route: '/floor' },
  { label: 'Trips', route: '/room/trips' },
  { label: 'Exams', route: '/room/exams' },
  { label: 'Signature Day', route: '/room/signature-day' },
  { label: 'Special Guests', route: '/room/special-guests' },
  { label: 'Heroes', route: '/room/heroes' },
  { label: 'Cinema', route: '/room/cinema' },
] as const;

function getBreadcrumbLabel(pathname: string): string {
  if (pathname === '/') return 'Outside';
  if (pathname === '/hall') return 'Welcome Hall';
  if (pathname === '/store') return 'Memory Store';
  if (pathname === '/hall/people') return 'People Wall';
  if (pathname.startsWith('/member/')) {
    const regNo = pathname.split('/').pop()?.toUpperCase() || '';
    return `Member / ${regNo}`;
  }
  if (pathname === '/hall/photos') return 'Photo Wall';
  if (pathname === '/floor') return 'First Floor';
  if (pathname === '/room/trips') return 'First Floor / Trips';
  if (pathname === '/room/exams') return 'First Floor / Exams';
  if (pathname === '/room/signature-day') return 'First Floor / Signature Day';
  if (pathname === '/room/special-guests') return 'First Floor / Special Guests';
  if (pathname === '/room/heroes') return 'First Floor / Heroes';
  if (pathname === '/room/cinema' || pathname === '/room/terrace') return 'First Floor / Cinema';
  return 'Inside the House';
}

export function TopNavBar() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { isMuted, volume, toggleMute, changeVolume } = useAudio();
  const { enabled: mascotEnabled, toggleEnabled: toggleMascot } = useMascot();
  const { prefetchRoute } = usePrefetch();

  const [quickMenuOpen, setQuickMenuOpen] = useState(false);
  const [mapOpen, setMapOpen] = useState(false);
  const [volumeOpen, setVolumeOpen] = useState(false);
  const menuContainerRef = useRef<HTMLDivElement>(null);

  const breadcrumb = useMemo(() => getBreadcrumbLabel(pathname), [pathname]);

  useEffect(() => {
    setQuickMenuOpen(false);
    setVolumeOpen(false);
  }, [pathname]);

  useEffect(() => {
    const onPointerDown = (e: MouseEvent) => {
      if (menuContainerRef.current && !menuContainerRef.current.contains(e.target as Node)) {
        setQuickMenuOpen(false);
        setVolumeOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setQuickMenuOpen(false);
        setVolumeOpen(false);
      }
    };
    window.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  if (pathname === '/') return null;

  return (
    <>
      <header
        ref={menuContainerRef}
        className="sticky top-0 z-40 border-b-[2.5px] border-[#0e0e2c] bg-[#fff8ec]/95 backdrop-blur-md"
      >
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 py-2.5 sm:px-5">
          {/* Left: Back + Logo + Breadcrumb */}
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => navigate(-1)}
              aria-label="Go back"
              className="ink-pill flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-[#0e0e2c]"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>

            <Link
              to="/hall"
              onMouseEnter={() => prefetchRoute('/hall')}
              className="flex items-center gap-2.5 rounded-full px-1.5 py-0.5 transition hover:bg-[#ffd93b]/25"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-2 border-[#0e0e2c] bg-[#ffd93b] text-[#0e0e2c] shadow-[0_2px_0_0_#0e0e2c]">
                <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
                  <path
                    d="M3 11L12 3l9 8v9h-6v-6H9v6H3v-9z"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.3"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>
              <div className="hidden sm:block text-left leading-tight">
                <div className="font-display text-sm font-extrabold text-[#0e0e2c]">
                  Wall of Memories
                </div>
                <div className="text-[11px] font-bold text-[#4b4b63]">{breadcrumb}</div>
              </div>
            </Link>

            <span className="truncate rounded-full border-2 border-[#0e0e2c] bg-[#dce8ff] px-2.5 py-0.5 text-[11px] font-bold text-[#0e0e2c] sm:hidden">
              {breadcrumb}
            </span>
          </div>

          {/* Right tactile controls */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            {/* House Map */}
            <button
              type="button"
              onClick={() => {
                setQuickMenuOpen(false);
                setMapOpen(true);
              }}
              aria-label="Open house map"
              className="ink-pill inline-flex h-9 items-center gap-1.5 rounded-full bg-[#8fb8ff] px-3 text-xs font-extrabold text-[#0e0e2c]"
            >
              <Map className="h-4 w-4" />
              <span className="hidden md:inline">House Map</span>
            </button>

            {/* Mascot toggle */}
            <button
              type="button"
              onClick={toggleMascot}
              aria-pressed={mascotEnabled}
              aria-label={mascotEnabled ? 'Hide mascot guide' : 'Show mascot guide'}
              title={mascotEnabled ? 'Mascot On' : 'Mascot Off'}
              className={`ink-pill inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-xs font-extrabold text-[#0e0e2c] ${
                mascotEnabled ? 'bg-[#3ed48c]' : 'bg-white opacity-70'
              }`}
            >
              <Sparkles className="h-4 w-4" />
              <span className="hidden md:inline">Mascot</span>
            </button>

            {/* Music controls */}
            <div className="relative flex items-center">
              <button
                type="button"
                onClick={toggleMute}
                aria-label={isMuted ? 'Unmute music' : 'Mute music'}
                className="flex h-9 w-9 items-center justify-center rounded-l-full border-[2.5px] border-r-0 border-[#0e0e2c] bg-[#ff86b8] text-[#0e0e2c] shadow-[0_4px_0_0_#0e0e2c]"
              >
                {isMuted || volume === 0 ? (
                  <VolumeX className="h-4 w-4" />
                ) : (
                  <Volume2 className="h-4 w-4" />
                )}
              </button>
              <button
                type="button"
                onClick={() => setVolumeOpen((v) => !v)}
                aria-label="Adjust volume"
                aria-expanded={volumeOpen}
                className="flex h-9 w-6 items-center justify-center rounded-r-full border-[2.5px] border-[#0e0e2c] bg-[#ffd3e6] text-[#0e0e2c] shadow-[0_4px_0_0_#0e0e2c]"
              >
                <ChevronDown className="h-3.5 w-3.5" />
              </button>

              <AnimatePresence>
                {volumeOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 6 }}
                    className="ink-card absolute right-0 top-12 z-50 w-48 rounded-2xl p-3"
                  >
                    <div className="mb-1.5 flex items-center justify-between text-xs font-bold text-[#0e0e2c]">
                      <span>Music Volume</span>
                      <span className="font-mono">
                        {isMuted ? 'Muted' : `${Math.round(volume * 100)}%`}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={isMuted ? 0 : volume}
                      onChange={(e) => changeVolume(Number(e.target.value))}
                      aria-label="Music volume slider"
                      className="w-full accent-[#ff86b8]"
                    />
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Quick Menu */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setVolumeOpen(false);
                  setQuickMenuOpen((v) => !v);
                }}
                aria-expanded={quickMenuOpen}
                aria-label="Quick navigation menu"
                className="ink-pill inline-flex h-9 items-center gap-1.5 rounded-full bg-[#ffd93b] px-3.5 text-xs font-extrabold text-[#0e0e2c]"
              >
                {quickMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
                <span className="hidden sm:inline">#memories</span>
              </button>

              <AnimatePresence>
                {quickMenuOpen && (
                  <motion.nav
                    aria-label="Quick house locations"
                    initial={{ opacity: 0, y: 8, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.97 }}
                    transition={{ duration: 0.18 }}
                    className="ink-card absolute right-0 top-12 z-50 w-60 rounded-2xl p-2"
                  >
                    <div className="px-3 py-1.5 text-[11px] font-extrabold uppercase tracking-widest text-[#4b4b63]">
                      All House Locations
                    </div>
                    <ul className="max-h-[70vh] overflow-y-auto space-y-0.5">
                      {QUICK_MENU_ITEMS.map((item, index) => {
                        const cleanRoute = item.route.split('#')[0];
                        const isActive = pathname === cleanRoute;
                        return (
                          <li key={item.label}>
                            <Link
                              to={item.route}
                              onClick={() => setQuickMenuOpen(false)}
                              onMouseEnter={() => prefetchRoute(cleanRoute)}
                              className={`flex items-center justify-between rounded-xl px-3 py-2 text-sm font-bold transition ${
                                isActive
                                  ? 'border-2 border-[#0e0e2c] bg-[#ffd93b] text-[#0e0e2c]'
                                  : 'text-[#0e0e2c] hover:bg-[#fff3b0]'
                              }`}
                            >
                              <span>
                                <span className="mr-2 font-mono text-xs text-[#4b4b63]">
                                  {String(index + 1).padStart(2, '0')}
                                </span>
                                {item.label}
                              </span>
                            </Link>
                          </li>
                        );
                      })}
                    </ul>
                  </motion.nav>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </header>

      <HouseMapModal isOpen={mapOpen} onClose={() => setMapOpen(false)} />
    </>
  );
}
