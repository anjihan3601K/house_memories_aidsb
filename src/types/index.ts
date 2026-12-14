export type BatchId = 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G';

export interface PhotoAsset {
  thumbnail: string;
  full: string;
  width?: number;
  height?: number;
  caption?: string;
}

export interface Member {
  regNo: string;
  name: string;
  batch: BatchId;
  nickname?: string;
  hometown?: string;
  dreamJob?: string;
  memory?: string;
  instagram?: string;
  linkedin?: string;
  photo?: {
    thumbnail: string;
    full: string;
  };
}

export interface BatchConfig {
  id: BatchId;
  name: string;
  subtitle?: string;
  tagline?: string;
  accentColor: string;
  groupPhoto?: string;
}

export interface ClassRepresentative {
  id: string;
  name: string;
  role: string;
  regNo?: string;
  quote: string;
  photo?: string;
}

export interface GroupPhoto {
  id: string;
  title: string;
  caption?: string;
  event: string;
  year: string;
  thumbnail: string;
  full: string;
  width?: number;
  height?: number;
}

export interface TripPhoto {
  id: string;
  thumbnail: string;
  full: string;
  caption?: string;
  width?: number;
  height?: number;
}

export interface Trip {
  id: string;
  title: string;
  destination: string;
  dateLabel: string;
  year?: string;
  description?: string;
  coverPhoto: string;
  stampLabel?: string;
  photos: TripPhoto[];
  videoUrl?: string;
  videoPoster?: string;
}

export type ExamSectionCategory = 'funny' | 'last-night' | 'lab-viva' | 'toppers';

export interface ExamMemory {
  id: string;
  category: ExamSectionCategory;
  title: string;
  story?: string;
  subject?: string;
  semester?: string;
  photo?: {
    thumbnail: string;
    full: string;
  };
  memberName?: string;
  regNo?: string;
  scoreOrRank?: string;
}

export interface SignatureEntry {
  id: string;
  name: string;
  regNo?: string;
  note?: string;
  signatureDataUrl?: string;
  photo?: {
    thumbnail: string;
    full: string;
  };
  kind: 'photo' | 'shirt' | 'note' | 'drawn';
  createdAt?: string;
}

export interface SpecialGuest {
  id: string;
  name: string;
  designation: string;
  visitEvent?: string;
  dateLabel?: string;
  description: string;
  photo?: string;
}

export type HeroCategory =
  | 'academic-toppers'
  | 'helpers'
  | 'sports-champions'
  | 'cultural-champions'
  | 'hackathon-winners'
  | 'project-winners';

export interface HeroEntry {
  id: string;
  name: string;
  regNo?: string;
  category: HeroCategory;
  achievementTitle: string;
  story: string;
  photo?: string;
}

export interface GuestbookEntry {
  id: string;
  author: string;
  batch?: string;
  message: string;
  color: 'yellow' | 'orange' | 'mint' | 'cream' | 'sky';
  createdAt: string;
}

export interface FriendNote {
  id: string;
  from: string;
  message: string;
  createdAt: string;
}

export interface HouseConfig {
  houseName: string;
  subtitle: string;
  batchYear: number;
  expectedStudents: number;
  welcomeMessage: string;
  farewellDateISO?: string;
  farewellLabel?: string;
  audio: {
    mainTheme: string;
    rooms: Record<string, string>;
    sfx: {
      doorOpen: string;
      footsteps: string;
      doorCreak: string;
      cameraMove: string;
    };
  };
}

export type RoomSlug =
  | 'trips'
  | 'exams'
  | 'signature-day'
  | 'special-guests'
  | 'heroes'
  | 'terrace';

export interface RoomDefinition {
  slug: RoomSlug;
  title: string;
  subtitle: string;
  accent: string;
  glow: string;
  route: `/room/${RoomSlug}` | '/room/cinema';
  description: string;
}

export type MascotState = 'idle' | 'guiding' | 'celebrating' | 'sleeping';
