import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Link, useLocation } from 'react-router-dom';
import { Home, MapPin, X } from 'lucide-react';
import { FIRST_FLOOR_ROOMS } from '@/data/rooms';
import { usePrefetch } from '@/hooks/usePrefetch';

interface HouseMapModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface FloorNode {
  label: string;
  route: string;
  match: (path: string) => boolean;
  subtitle: string;
  color: string;
}

const GROUND_FLOOR_NODES: FloorNode[] = [
  {
    label: 'Outside House',
    route: '/',
    subtitle: '3D Villa & Entrance',
    match: (p) => p === '/',
    color: '#ffd93b',
  },
  {
    label: 'People Wall',
    route: '/hall/people',
    subtitle: 'All framed classmate portraits',
    match: (p) => p.startsWith('/hall/people') || p.startsWith('/member/'),
    color: '#3ed48c',
  },
  {
    label: 'Welcome Hall',
    route: '/hall',
    subtitle: '2 CRs & split staircase',
    match: (p) => p === '/hall',
    color: '#8fb8ff',
  },
  {
    label: 'Memory Store',
    route: '/store',
    subtitle: 'All friends & other photos',
    match: (p) => p === '/store',
    color: '#ff8a3d',
  },
  {
    label: 'Photo Wall',
    route: '/hall/photos',
    subtitle: 'Right wall (36 photos)',
    match: (p) => p.startsWith('/hall/photos'),
    color: '#ff86b8',
  },
];

export function HouseMapModal({ isOpen, onClose }: HouseMapModalProps) {
  const { pathname } = useLocation();
  const { prefetchRoute } = usePrefetch();

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="Interactive House Map"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0e0e2c]/65 p-4 backdrop-blur-sm"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration: 0.25 }}
            onClick={(e) => e.stopPropagation()}
            className="ink-card-cream w-full max-w-3xl overflow-hidden rounded-3xl"
          >
            <div className="flex items-center justify-between border-b-[2.5px] border-[#0e0e2c] bg-[#ffd93b] px-6 py-4">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl border-2 border-[#0e0e2c] bg-white text-[#0e0e2c]">
                  <Home className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="font-display text-lg font-extrabold text-[#0e0e2c]">
                    House Floor Plan
                  </h2>
                  <p className="text-xs font-semibold text-[#0e0e2c]/80">
                    SRKR 2027 AIDS - B · Jump directly to any wing or room
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close house map"
                className="ink-pill flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#0e0e2c]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="max-h-[75vh] overflow-y-auto p-5 sm:p-6 space-y-6">
              <section>
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="text-xs font-extrabold uppercase tracking-widest text-[#0e0e2c]">
                    First Floor &amp; Cinema
                  </h3>
                  <Link
                    to="/floor"
                    onClick={onClose}
                    onMouseEnter={() => prefetchRoute('/floor')}
                    className={`ink-pill rounded-full px-3.5 py-1 text-xs font-extrabold text-[#0e0e2c] ${
                      pathname === '/floor' ? 'bg-[#ffd93b]' : 'bg-[#8fb8ff]'
                    }`}
                  >
                    Hostel Corridor
                  </Link>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {FIRST_FLOOR_ROOMS.map((room) => {
                    const active = pathname === room.route;
                    return (
                      <Link
                        key={room.slug}
                        to={room.route}
                        onClick={onClose}
                        onMouseEnter={() => prefetchRoute(room.route)}
                        className={`ink-card group relative rounded-2xl p-4 transition hover:-translate-y-0.5 ${
                          active ? 'bg-[#fff3b0]' : 'bg-white hover:bg-[#fff8ec]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className="h-3.5 w-3.5 rounded-full border-2 border-[#0e0e2c]"
                            style={{ backgroundColor: room.accent }}
                          />
                          {active && (
                            <span className="inline-flex items-center gap-1 rounded-full border-2 border-[#0e0e2c] bg-[#3ed48c] px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#0e0e2c]">
                              <MapPin className="h-3 w-3" /> Here
                            </span>
                          )}
                        </div>
                        <div className="mt-2 font-display text-base font-extrabold text-[#0e0e2c]">
                          {room.title}
                        </div>
                        <div className="text-xs font-medium text-[#4b4b63]">{room.subtitle}</div>
                      </Link>
                    );
                  })}
                </div>
              </section>

              <div className="flex items-center justify-center">
                <Link
                  to="/floor"
                  onClick={onClose}
                  className="ink-pill inline-flex items-center gap-2 rounded-full bg-[#ffd93b] px-4 py-1.5 text-xs font-extrabold text-[#0e0e2c]"
                >
                  ↕ Split Staircase (Hall ↔ First Floor)
                </Link>
              </div>

              <section>
                <h3 className="mb-3 text-xs font-extrabold uppercase tracking-widest text-[#0e0e2c]">
                  Ground Floor & Garden
                </h3>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {GROUND_FLOOR_NODES.map((node) => {
                    const active = node.match(pathname);
                    return (
                      <Link
                        key={node.route}
                        to={node.route}
                        onClick={onClose}
                        onMouseEnter={() => prefetchRoute(node.route)}
                        className={`ink-card flex items-center justify-between rounded-2xl p-4 transition hover:-translate-y-0.5 ${
                          active ? 'bg-[#fff3b0]' : 'bg-white hover:bg-[#fff8ec]'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <span
                            className="h-3.5 w-3.5 shrink-0 rounded-full border-2 border-[#0e0e2c]"
                            style={{ backgroundColor: node.color }}
                          />
                          <div>
                            <div className="font-display text-base font-extrabold text-[#0e0e2c]">
                              {node.label}
                            </div>
                            <div className="text-xs font-medium text-[#4b4b63]">{node.subtitle}</div>
                          </div>
                        </div>
                        {active && (
                          <span className="inline-flex items-center gap-1 rounded-full border-2 border-[#0e0e2c] bg-[#3ed48c] px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-[#0e0e2c]">
                            <MapPin className="h-3 w-3" /> Here
                          </span>
                        )}
                      </Link>
                    );
                  })}
                </div>
              </section>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
