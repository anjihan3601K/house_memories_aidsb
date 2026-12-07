import type { HouseConfig } from '@/types';

export const HOUSE_CONFIG: HouseConfig = {
  houseName: 'SRKR 2027 AIDS - B',
  subtitle: 'Batch of 2027 · 72 friends · 4 years',
  batchYear: 2027,
  expectedStudents: 72,
  welcomeMessage: 'Welcome home. Look around.',
  // Set an ISO 8601 date string (e.g. '2027-04-30T17:00:00+05:30') to activate the Terrace farewell countdown.
  farewellDateISO: undefined,
  farewellLabel: 'Graduation & Farewell',
  audio: {
    mainTheme: '/audio/theme.mp3',
    rooms: {
      hall: '/audio/rooms/hall.mp3',
      floor: '/audio/rooms/floor.mp3',
      trips: '/audio/rooms/trips.mp3',
      exams: '/audio/rooms/exams.mp3',
      'signature-day': '/audio/rooms/signature-day.mp3',
      'special-guests': '/audio/rooms/special-guests.mp3',
      heroes: '/audio/rooms/heroes.mp3',
      terrace: '/audio/rooms/terrace.mp3',
    },
    sfx: {
      doorOpen: '/audio/sfx/door-open.mp3',
      footsteps: '/audio/sfx/footsteps.mp3',
      doorCreak: '/audio/sfx/door-creak.mp3',
      cameraMove: '/audio/sfx/camera-move.mp3',
    },
  },
};
