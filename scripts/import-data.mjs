#!/usr/bin/env node
/**
 * Real Data Import Pipeline for Wall of Memories (SRKR 2027 AIDS - B)
 *
 * Usage:
 *   pnpm run import-data -- --members ./uploads/members.xlsx --photos ./uploads/photos [--crs ./uploads/crs.json] [--cr-photos ./uploads/cr-photos]
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import * as XLSX from 'xlsx';
import sharp from 'sharp';

const VALID_BATCHES = ['A', 'B', 'C', 'D', 'E', 'F', 'G'];
const REG_NO_REGEX = /^[0-9]{2}[A-Z0-9]{8}$/i;
const SUPPORTED_IMAGE_EXTS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.avif', '.tiff']);

function parseArgs(argv) {
  const args = {};
  for (let i = 2; i < argv.length; i += 1) {
    const token = argv[i];
    if (token.startsWith('--')) {
      const key = token.slice(2);
      const next = argv[i + 1];
      if (!next || next.startsWith('--')) {
        args[key] = 'true';
      } else {
        args[key] = next;
        i += 1;
      }
    }
  }
  return args;
}

function cleanString(val) {
  if (val === undefined || val === null) return '';
  return String(val).trim();
}

function normalizeColumnKey(key) {
  return String(key)
    .trim()
    .toLowerCase()
    .replace(/[\s_-]+/g, '');
}

function extractColumn(row, candidates) {
  for (const [rawKey, value] of Object.entries(row)) {
    const norm = normalizeColumnKey(rawKey);
    if (candidates.includes(norm)) {
      return cleanString(value);
    }
  }
  return '';
}

async function ensureDir(dir) {
  await fs.mkdir(dir, { recursive: true });
}

async function listFilesSafe(dir) {
  if (!dir) return [];
  try {
    const entries = await fs.readdir(dir, { withFileTypes: true });
    return entries.filter((e) => e.isFile()).map((e) => path.join(dir, e.name));
  } catch {
    return [];
  }
}

async function processMemberPhoto(srcPath, regNo, outThumbDir, outFullDir) {
  const thumbFile = path.join(outThumbDir, `${regNo}.webp`);
  const fullFile = path.join(outFullDir, `${regNo}.webp`);

  // Thumbnail (~400px width, 4:5 portrait crop preserving top/face attention)
  await sharp(srcPath)
    .rotate()
    .resize(400, 500, {
      fit: 'cover',
      position: 'attention',
      withoutEnlargement: false,
    })
    .webp({ quality: 82 })
    .toFile(thumbFile);

  // Full resolution (~1200px max dimension, preserving aspect ratio)
  await sharp(srcPath)
    .rotate()
    .resize(1200, 1200, {
      fit: 'inside',
      withoutEnlargement: true,
    })
    .webp({ quality: 86 })
    .toFile(fullFile);

  return {
    thumbnail: `/photos/members/thumbnails/${regNo}.webp`,
    full: `/photos/members/full/${regNo}.webp`,
  };
}

async function main() {
  const args = parseArgs(process.argv);
  const membersFile = args.members;
  const photosDir = args.photos;
  const crsFile = args.crs;
  const crPhotosDir = args['cr-photos'];

  if (!membersFile) {
    console.error('Error: --members <path-to-csv-or-xlsx> is required.');
    console.error(
      'Example: pnpm run import-data -- --members ./uploads/students.xlsx --photos ./uploads/student-photos',
    );
    process.exit(1);
  }

  const workbook = XLSX.readFile(path.resolve(membersFile));
  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) {
    console.error('Error: Spreadsheet contains no sheets.');
    process.exit(1);
  }

  const rows = XLSX.utils.sheet_to_json(workbook.Sheets[firstSheetName], { defval: '' });
  if (rows.length === 0) {
    console.error('Error: Spreadsheet contains no student rows.');
    process.exit(1);
  }

  // Verify batch column exists before proceeding (Rule 13.3: never infer batch)
  const firstRowKeys = Object.keys(rows[0]).map(normalizeColumnKey);
  const hasBatchColumn = firstRowKeys.some((k) => ['batch', 'batchid', 'team'].includes(k));
  if (!hasBatchColumn) {
    console.error(
      'STOP: The uploaded spreadsheet does not contain a "batch" column. Please confirm batch assignments before importing.',
    );
    process.exit(2);
  }

  const outThumbDir = path.resolve('public/photos/members/thumbnails');
  const outFullDir = path.resolve('public/photos/members/full');
  await ensureDir(outThumbDir);
  await ensureDir(outFullDir);

  // Index uploaded photo files by uppercase registration number stem
  const photoMap = new Map();
  const unsupportedFiles = [];
  const photoFiles = await listFilesSafe(photosDir ? path.resolve(photosDir) : '');

  for (const filePath of photoFiles) {
    const ext = path.extname(filePath).toLowerCase();
    const stem = path.basename(filePath, path.extname(filePath)).trim().toUpperCase();
    if (!SUPPORTED_IMAGE_EXTS.has(ext)) {
      unsupportedFiles.push(path.basename(filePath));
      continue;
    }
    photoMap.set(stem, filePath);
  }

  const batchCounts = { A: 0, B: 0, C: 0, D: 0, E: 0, F: 0, G: 0 };
  const missingPhotos = [];
  const duplicateRegNos = [];
  const invalidRegNos = [];
  const unassignedBatches = [];
  const seenRegNos = new Set();
  const importedMembers = [];

  for (const row of rows) {
    const rawRegNo = extractColumn(row, ['regno', 'registrationnumber', 'rollno', 'id']);
    const regNo = rawRegNo.toUpperCase();
    const name = extractColumn(row, ['name', 'fullname', 'studentname']);
    const rawBatch = extractColumn(row, ['batch', 'batchid', 'team']).toUpperCase();
    const batch = rawBatch.replace(/^BATCH\s*/i, '').trim();
    const nickname = extractColumn(row, ['nickname', 'nick']);
    const hometown = extractColumn(row, ['hometown', 'city', 'place']);
    const dreamJob = extractColumn(row, ['dreamjob', 'dreamcompany', 'goal', 'career']);
    const memory = extractColumn(row, ['memory', 'favouritememory', 'favoritememory']);
    const instagram = extractColumn(row, ['instagram', 'insta', 'instagramurl']);
    const linkedin = extractColumn(row, ['linkedin', 'linkedinurl']);

    if (!regNo || !REG_NO_REGEX.test(regNo)) {
      invalidRegNos.push(rawRegNo || name || '(empty)');
    }

    if (regNo) {
      if (seenRegNos.has(regNo)) {
        duplicateRegNos.push(regNo);
        continue;
      }
      seenRegNos.add(regNo);
    }

    if (!VALID_BATCHES.includes(batch)) {
      unassignedBatches.push(regNo || name || '(unknown)');
      continue;
    }

    let photo;
    const matchedPhotoPath = photoMap.get(regNo);
    if (matchedPhotoPath) {
      try {
        photo = await processMemberPhoto(matchedPhotoPath, regNo, outThumbDir, outFullDir);
      } catch (err) {
        unsupportedFiles.push(`${path.basename(matchedPhotoPath)} (${err.message})`);
      }
    } else {
      missingPhotos.push(regNo || name || '(unknown)');
    }

    batchCounts[batch] += 1;

    const memberRecord = {
      regNo,
      name,
      batch,
      ...(nickname ? { nickname } : {}),
      ...(hometown ? { hometown } : {}),
      ...(dreamJob ? { dreamJob } : {}),
      ...(memory ? { memory } : {}),
      ...(instagram ? { instagram } : {}),
      ...(linkedin ? { linkedin } : {}),
      ...(photo ? { photo } : {}),
    };
    importedMembers.push(memberRecord);
  }

  // Write src/data/members.ts
  const membersOutput = `import type { Member } from '@/types';\n\nexport const MEMBERS: Member[] = ${JSON.stringify(importedMembers, null, 2)};\n`;
  await fs.writeFile(path.resolve('src/data/members.ts'), membersOutput, 'utf8');

  // Optional CR processing
  const missingCrInfo = [];
  if (crsFile) {
    const rawCrs = JSON.parse(await fs.readFile(path.resolve(crsFile), 'utf8'));
    const outCrDir = path.resolve('public/photos/crs');
    await ensureDir(outCrDir);
    const crPhotoFiles = await listFilesSafe(crPhotosDir ? path.resolve(crPhotosDir) : '');
    const crPhotoMap = new Map(
      crPhotoFiles.map((fp) => [path.basename(fp, path.extname(fp)).toUpperCase(), fp]),
    );

    const processedCrs = [];
    for (const cr of rawCrs) {
      const crReg = cleanString(cr.regNo).toUpperCase();
      let photoPath;
      const src = crPhotoMap.get(crReg) || crPhotoMap.get(cleanString(cr.id).toUpperCase());
      if (src) {
        const destName = `${crReg || cr.id}.webp`;
        await sharp(src)
          .rotate()
          .resize(800, 1000, { fit: 'cover', position: 'attention' })
          .webp({ quality: 85 })
          .toFile(path.join(outCrDir, destName));
        photoPath = `/photos/crs/${destName}`;
      } else {
        missingCrInfo.push(`${cr.name || cr.id}: missing photo`);
      }

      if (!cr.name || !cr.role || !cr.quote) {
        missingCrInfo.push(`${cr.name || cr.id}: missing required fields`);
      }

      processedCrs.push({
        id: cr.id || crReg || `cr-${processedCrs.length + 1}`,
        name: cleanString(cr.name),
        role: cleanString(cr.role),
        ...(crReg ? { regNo: crReg } : {}),
        quote: cleanString(cr.quote),
        ...(photoPath ? { photo: photoPath } : {}),
      });
    }

    const crsOutput = `import type { ClassRepresentative } from '@/types';\n\nexport const CLASS_REPRESENTATIVES: ClassRepresentative[] = ${JSON.stringify(processedCrs, null, 2)};\n`;
    await fs.writeFile(path.resolve('src/data/crs.ts'), crsOutput, 'utf8');
  } else {
    missingCrInfo.push('No --crs file provided yet.');
  }

  // Print 9-point Import Report
  console.log('\n=== WALL OF MEMORIES — IMPORT REPORT ===');
  console.log(`1. Total students imported: ${importedMembers.length}`);
  console.log('2. Expected total: 72');
  console.log('3. Students per batch:', batchCounts);
  console.log(
    `4. Missing student photographs (${missingPhotos.length}):`,
    missingPhotos.length ? missingPhotos.join(', ') : 'None',
  );
  console.log(
    `5. Duplicate registration numbers (${duplicateRegNos.length}):`,
    duplicateRegNos.length ? duplicateRegNos.join(', ') : 'None',
  );
  console.log(
    `6. Invalid registration numbers (${invalidRegNos.length}):`,
    invalidRegNos.length ? invalidRegNos.join(', ') : 'None',
  );
  console.log(
    `7. Students without batch assignments (${unassignedBatches.length}):`,
    unassignedBatches.length ? unassignedBatches.join(', ') : 'None',
  );
  console.log(
    `8. Missing CR photographs or information (${missingCrInfo.length}):`,
    missingCrInfo.length ? missingCrInfo.join('; ') : 'None',
  );
  console.log(
    `9. Unreadable or unsupported files (${unsupportedFiles.length}):`,
    unsupportedFiles.length ? unsupportedFiles.join(', ') : 'None',
  );
  console.log('========================================\n');
}

main().catch((err) => {
  console.error('Import failed:', err);
  process.exit(1);
});
