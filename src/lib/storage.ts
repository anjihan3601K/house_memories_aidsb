import type { FriendNote, GuestbookEntry, SignatureEntry } from '@/types';

const STORAGE_KEYS = {
  AUDIO_MUTED: 'wom_audio_muted',
  AUDIO_VOLUME: 'wom_audio_volume',
  AUDIO_UNLOCKED: 'wom_audio_unlocked',
  MASCOT_ENABLED: 'wom_mascot_enabled',
  GUESTBOOK: 'wom_guestbook_entries',
  SIGNATURES: 'wom_drawn_signatures',
  FRIEND_NOTES: 'wom_friend_notes',
  ROOM_PHOTOS: 'wom_room_photos',
} as const;

export interface StoredRoomPhoto {
  id: string;
  roomKey: string;
  title: string;
  caption?: string;
  category?: string;
  src: string;
  createdAt: string;
}

function safeGetItem(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeSetItem(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Ignore storage quota or private-mode errors gracefully
  }
}

export function getAudioMuted(): boolean {
  return safeGetItem(STORAGE_KEYS.AUDIO_MUTED) === 'true';
}

export function setAudioMuted(muted: boolean): void {
  safeSetItem(STORAGE_KEYS.AUDIO_MUTED, String(muted));
}

export function getAudioVolume(): number {
  const raw = safeGetItem(STORAGE_KEYS.AUDIO_VOLUME);
  if (!raw) return 0.5;
  const parsed = Number(raw);
  if (Number.isNaN(parsed)) return 0.5;
  return Math.min(1, Math.max(0, parsed));
}

export function setAudioVolume(volume: number): void {
  const clamped = Math.min(1, Math.max(0, volume));
  safeSetItem(STORAGE_KEYS.AUDIO_VOLUME, String(clamped));
}

export function getMascotEnabled(): boolean {
  const raw = safeGetItem(STORAGE_KEYS.MASCOT_ENABLED);
  if (raw === null) return true;
  return raw === 'true';
}

export function setMascotEnabled(enabled: boolean): void {
  safeSetItem(STORAGE_KEYS.MASCOT_ENABLED, String(enabled));
}

export function getStoredGuestbook(): GuestbookEntry[] {
  const raw = safeGetItem(STORAGE_KEYS.GUESTBOOK);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function addStoredGuestbookEntry(entry: GuestbookEntry): GuestbookEntry[] {
  const existing = getStoredGuestbook();
  const next = [entry, ...existing];
  safeSetItem(STORAGE_KEYS.GUESTBOOK, JSON.stringify(next));
  return next;
}

export function getStoredSignatures(): SignatureEntry[] {
  const raw = safeGetItem(STORAGE_KEYS.SIGNATURES);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function addStoredSignature(entry: SignatureEntry): SignatureEntry[] {
  const existing = getStoredSignatures();
  const next = [entry, ...existing];
  safeSetItem(STORAGE_KEYS.SIGNATURES, JSON.stringify(next));
  return next;
}

export function getFriendNotes(regNo: string): FriendNote[] {
  const raw = safeGetItem(STORAGE_KEYS.FRIEND_NOTES);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as Record<string, FriendNote[]>;
    const normalized = regNo.trim().toUpperCase();
    return Array.isArray(parsed?.[normalized]) ? parsed[normalized] : [];
  } catch {
    return [];
  }
}

export function addFriendNote(regNo: string, note: FriendNote): FriendNote[] {
  const normalized = regNo.trim().toUpperCase();
  const raw = safeGetItem(STORAGE_KEYS.FRIEND_NOTES);
  let all: Record<string, FriendNote[]> = {};
  if (raw) {
    try {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        all = parsed;
      }
    } catch {
      all = {};
    }
  }
  const current = Array.isArray(all[normalized]) ? all[normalized] : [];
  const next = [note, ...current];
  all[normalized] = next;
  safeSetItem(STORAGE_KEYS.FRIEND_NOTES, JSON.stringify(all));
  return next;
}

export function getStoredRoomPhotos(roomKey: string): StoredRoomPhoto[] {
  const raw = safeGetItem(STORAGE_KEYS.ROOM_PHOTOS);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as Record<string, StoredRoomPhoto[]>;
    return Array.isArray(parsed?.[roomKey]) ? parsed[roomKey] : [];
  } catch {
    return [];
  }
}

export function addStoredRoomPhoto(roomKey: string, photo: StoredRoomPhoto): StoredRoomPhoto[] {
  const raw = safeGetItem(STORAGE_KEYS.ROOM_PHOTOS);
  let all: Record<string, StoredRoomPhoto[]> = {};
  if (raw) {
    try {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        all = parsed;
      }
    } catch {
      all = {};
    }
  }
  const current = Array.isArray(all[roomKey]) ? all[roomKey] : [];
  const next = [photo, ...current];
  all[roomKey] = next;
  safeSetItem(STORAGE_KEYS.ROOM_PHOTOS, JSON.stringify(all));
  return next;
}

export function removeStoredRoomPhoto(roomKey: string, id: string): StoredRoomPhoto[] {
  const raw = safeGetItem(STORAGE_KEYS.ROOM_PHOTOS);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as Record<string, StoredRoomPhoto[]>;
    const current = Array.isArray(parsed?.[roomKey]) ? parsed[roomKey] : [];
    const next = current.filter((p) => p.id !== id);
    parsed[roomKey] = next;
    safeSetItem(STORAGE_KEYS.ROOM_PHOTOS, JSON.stringify(parsed));
    return next;
  } catch {
    return [];
  }
}
