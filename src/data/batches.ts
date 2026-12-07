import type { BatchConfig, BatchId, Member } from '@/types';
import { MEMBERS } from './members';

export const BATCH_ORDER: BatchId[] = ['A', 'B', 'C', 'D', 'E', 'F', 'G'];

export const BATCH_CONFIGS: BatchConfig[] = [
  {
    id: 'A',
    name: 'Batch A',
    subtitle: 'First Hearth',
    accentColor: '#ffd23f',
  },
  {
    id: 'B',
    name: 'Batch B',
    subtitle: 'Lantern Wing',
    accentColor: '#f08a4b',
  },
  {
    id: 'C',
    name: 'Batch C',
    subtitle: 'Cedar Corner',
    accentColor: '#6ec4a7',
  },
  {
    id: 'D',
    name: 'Batch D',
    subtitle: 'Amber Loft',
    accentColor: '#76b5e8',
  },
  {
    id: 'E',
    name: 'Batch E',
    subtitle: 'Pine Study',
    accentColor: '#e5989b',
  },
  {
    id: 'F',
    name: 'Batch F',
    subtitle: 'Terrace Steps',
    accentColor: '#c8b6ff',
  },
  {
    id: 'G',
    name: 'Batch G',
    subtitle: 'Sky Alcove',
    accentColor: '#f4a261',
  },
];

export interface BatchWithMembers extends BatchConfig {
  members: Member[];
  memberCount: number;
  collageMembers: Member[];
}

export function getBatchById(batchId: string): BatchConfig | undefined {
  const normalized = batchId.trim().toUpperCase() as BatchId;
  return BATCH_CONFIGS.find((b) => b.id === normalized);
}

export function getMembersByBatch(batchId: BatchId, memberList: Member[] = MEMBERS): Member[] {
  return memberList.filter((m) => m.batch === batchId);
}

export function getBatchesWithMembers(memberList: Member[] = MEMBERS): BatchWithMembers[] {
  return BATCH_CONFIGS.map((batch) => {
    const batchMembers = memberList.filter((m) => m.batch === batch.id);
    const withPhotos = batchMembers.filter((m) => Boolean(m.photo?.thumbnail));
    const collageMembers = (withPhotos.length >= 3 ? withPhotos : batchMembers).slice(0, 3);
    return {
      ...batch,
      members: batchMembers,
      memberCount: batchMembers.length,
      collageMembers,
    };
  });
}

export function getAdjacentBatches(batchId: BatchId): {
  prev: BatchConfig | null;
  next: BatchConfig | null;
} {
  const idx = BATCH_CONFIGS.findIndex((b) => b.id === batchId);
  if (idx === -1) return { prev: null, next: null };
  return {
    prev: idx > 0 ? BATCH_CONFIGS[idx - 1] : null,
    next: idx < BATCH_CONFIGS.length - 1 ? BATCH_CONFIGS[idx + 1] : null,
  };
}
