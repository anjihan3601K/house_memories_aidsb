import type { BatchId, Member } from '@/types';

export const VALID_BATCHES: BatchId[] = ['A', 'B', 'C', 'D', 'E', 'F', 'G'];

// SRKR registration numbers follow patterns like 23B91A5401 or 24B95A5401 (10 alphanumeric chars)
export const REG_NO_REGEX = /^[0-9]{2}[A-Z0-9]{8}$/i;

export interface ValidationReport {
  totalImported: number;
  expectedTotal: number;
  batchCounts: Record<BatchId, number>;
  missingPhotos: string[];
  duplicateRegNos: string[];
  invalidRegNos: string[];
  unassignedBatches: string[];
  isValid: boolean;
}

export function isValidBatchId(value: string): value is BatchId {
  return VALID_BATCHES.includes(value.trim().toUpperCase() as BatchId);
}

export function normalizeRegNo(regNo: string): string {
  return regNo.trim().toUpperCase();
}

export function isValidRegNo(regNo: string): boolean {
  return REG_NO_REGEX.test(normalizeRegNo(regNo));
}

export function validateMembersDataset(
  members: Member[],
  expectedTotal = 72,
): ValidationReport {
  const seen = new Set<string>();
  const duplicateRegNos: string[] = [];
  const invalidRegNos: string[] = [];
  const unassignedBatches: string[] = [];
  const missingPhotos: string[] = [];

  const batchCounts: Record<BatchId, number> = {
    A: 0,
    B: 0,
    C: 0,
    D: 0,
    E: 0,
    F: 0,
    G: 0,
  };

  for (const member of members) {
    const normalized = normalizeRegNo(member.regNo || '');

    if (!normalized || !isValidRegNo(normalized)) {
      invalidRegNos.push(member.regNo || '(empty)');
    }

    if (normalized) {
      if (seen.has(normalized)) {
        duplicateRegNos.push(normalized);
      } else {
        seen.add(normalized);
      }
    }

    if (isValidBatchId(member.batch)) {
      batchCounts[member.batch] += 1;
    } else {
      unassignedBatches.push(normalized || member.name || '(unknown)');
    }

    if (!member.photo?.thumbnail || !member.photo?.full) {
      missingPhotos.push(normalized || member.name || '(unknown)');
    }
  }

  const batchSum = Object.values(batchCounts).reduce((sum, count) => sum + count, 0);

  return {
    totalImported: members.length,
    expectedTotal,
    batchCounts,
    missingPhotos,
    duplicateRegNos,
    invalidRegNos,
    unassignedBatches,
    isValid:
      duplicateRegNos.length === 0 &&
      invalidRegNos.length === 0 &&
      unassignedBatches.length === 0 &&
      batchSum === members.length,
  };
}
