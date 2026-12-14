import { lazy, Suspense, useEffect } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { AudioProvider } from '@/hooks/useAudio';
import { MascotProvider } from '@/hooks/useMascot';
import { useLenis } from '@/hooks/useLenis';
import { TopNavBar } from '@/components/navigation/TopNavBar';
import { MusicDock } from '@/components/navigation/MusicDock';
import { RoomAccessGate } from '@/components/navigation/RoomAccessGate';
import { RoomSongPickerModal } from '@/components/navigation/RoomSongPickerModal';
import { MascotGuide } from '@/components/mascot/MascotGuide';
import { ScrollProgress } from '@/components/common/ScrollProgress';
import { CustomCursor } from '@/components/common/CustomCursor';
import { PageLoader } from '@/components/common/PageLoader';

const HomePage = lazy(() => import('@/pages/HomePage'));
const HallWingLayout = lazy(() => import('@/scenes/HallScene/HallWingLayout'));
const StorePage = lazy(() => import('@/pages/StorePage'));
const MemberPage = lazy(() => import('@/pages/MemberPage'));
const FloorPage = lazy(() => import('@/pages/FloorPage'));
const TripsRoom = lazy(() => import('@/rooms/Trips/TripsRoom'));
const ExamsRoom = lazy(() => import('@/rooms/Exams/ExamsRoom'));
const SignatureDayRoom = lazy(() => import('@/rooms/SignatureDay/SignatureDayRoom'));
const SpecialGuestsRoom = lazy(() => import('@/rooms/SpecialGuests/SpecialGuestsRoom'));
const HeroesRoom = lazy(() => import('@/rooms/Heroes/HeroesRoom'));
const TerraceRoom = lazy(() => import('@/rooms/Terrace/TerraceRoom'));
const NotFoundPage = lazy(() => import('@/pages/NotFoundPage'));

const HALL_WING_PATHS = new Set(['/hall', '/hall/people', '/hall/photos']);

function AppShell() {
  const location = useLocation();
  const isOutside = location.pathname === '/';

  useLenis({ disabled: isOutside });

  useEffect(() => {
    if (location.hash) {
      const target = document.getElementById(location.hash.slice(1));
      if (target) {
        target.scrollIntoView({ behavior: 'smooth' });
        return;
      }
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [location.pathname, location.hash]);

  const animationKey = HALL_WING_PATHS.has(location.pathname)
    ? 'hall-3d-wings'
    : location.pathname;

  return (
    <div className="min-h-screen bg-[#F5F4F0] text-[#0e0e2c]">
      <CustomCursor />
      {!isOutside && <ScrollProgress />}
      <TopNavBar />

      <AnimatePresence mode="wait">
        <motion.div
          key={animationKey}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.35 }}
        >
          <Suspense fallback={<PageLoader />}>
            <Routes location={location}>
              <Route path="/" element={<HomePage />} />
              <Route path="/hall" element={<HallWingLayout />} />
              <Route path="/hall/people" element={<HallWingLayout />} />
              <Route path="/hall/photos" element={<HallWingLayout />} />
              <Route path="/store" element={<StorePage />} />
              <Route path="/member/:regNo" element={<MemberPage />} />
              <Route path="/floor" element={<FloorPage />} />
              <Route path="/room/trips" element={<TripsRoom />} />
              <Route path="/room/exams" element={<ExamsRoom />} />
              <Route path="/room/signature-day" element={<SignatureDayRoom />} />
              <Route path="/room/special-guests" element={<SpecialGuestsRoom />} />
              <Route path="/room/heroes" element={<HeroesRoom />} />
              <Route path="/room/cinema" element={<TerraceRoom />} />
              <Route path="/room/terrace" element={<TerraceRoom />} />
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </Suspense>
        </motion.div>
      </AnimatePresence>

      <MascotGuide />
      <RoomAccessGate />
      <RoomSongPickerModal />
      <MusicDock />
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AudioProvider>
        <MascotProvider>
          <AppShell />
        </MascotProvider>
      </AudioProvider>
    </BrowserRouter>
  );
}
