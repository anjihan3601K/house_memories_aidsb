import * as THREE from 'three';
import { createHardwoodTextures } from '@/lib/pbrTextures';
import { MEMBERS } from '@/data/members';
import type { BookMemoryPage, MemoryBookData } from './MemoryBookReaderModal';

/**
 * Builds book spread entries for every single classmate (all 71 members, including
 * roll numbers whose photo portraits are still awaiting upload).
 */
export function buildAllMemberBookPages(): BookMemoryPage[] {
  return MEMBERS.map((m) => {
    const rawPhoto = m.photo?.full || m.photo?.thumbnail;
    const isMissing = !rawPhoto || rawPhoto.endsWith('.svg');
    return {
      id: `member-${m.regNo}`,
      title: m.name,
      image: isMissing ? undefined : rawPhoto,
      isMissingPhoto: isMissing,
      regNo: m.regNo,
      caption: m.nickname ? `“${m.nickname}”` : `${m.name} (${m.regNo})`,
      story:
        m.memory ||
        (isMissing
          ? `${m.name} (${m.regNo}) — proud member of SRKR AI&DS-B (2023–2027). Photo will be added soon!`
          : `${m.name} (${m.regNo}) — proud classmate of SRKR AI&DS-B (2023–2027).`),
      subtitle: [m.regNo, m.hometown, m.dreamJob].filter(Boolean).join(' · '),
      tags: [
        `Batch-${m.batch}`,
        m.regNo.slice(-2),
        isMissing ? 'Photo-Pending' : 'Portrait',
        'SRKR-AIDS-B',
      ].filter(Boolean),
      accent: isMissing ? '#ffd93b' : '#3ed48c',
    };
  });
}

export interface BookAnimState {
  pivot: THREE.Group;
  basePos: THREE.Vector3;
  baseRot: THREE.Euler;
  coverPivot: THREE.Group;
}

export function makeBookCoverCanvasTexture(
  title: string,
  badge: string,
  bgHex: string,
  foilHex: string,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 360;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 256, 360);

  // Textured leather grain
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  for (let i = 0; i < 350; i++) {
    ctx.fillRect((i * 73) % 256, (i * 41) % 360, 2, 2);
  }

  ctx.strokeStyle = foilHex;
  ctx.lineWidth = 7;
  ctx.strokeRect(18, 18, 220, 324);
  ctx.lineWidth = 2;
  ctx.strokeRect(28, 28, 200, 304);

  ctx.fillStyle = foilHex;
  ctx.fillRect(56, 54, 144, 30);
  ctx.fillStyle = '#0e0e2c';
  ctx.font = 'bold 15px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(badge, 128, 75);

  ctx.fillStyle = '#fffaf0';
  ctx.font = 'bold 24px "Plus Jakarta Sans", sans-serif';
  const words = title.split(' ');
  let line = '';
  let y = 148;
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (test.length > 13) {
      ctx.fillText(line, 128, y);
      line = w;
      y += 30;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, 128, y);

  ctx.fillStyle = foilHex;
  ctx.font = 'bold 14px monospace';
  ctx.fillText('SRKR · AIDS-B', 128, 296);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Builds an architectural walnut & brass bookshelf with 2 realistic animated interactive books.
 */
export function buildInteractiveBookshelf(
  books: [MemoryBookData, MemoryBookData],
  texturesToDispose: THREE.Texture[],
  haloMat: THREE.Material,
  brassMat: THREE.Material,
): {
  group: THREE.Group;
  bookAnims: BookAnimState[];
} {
  const group = new THREE.Group();

  const woodTex = createHardwoodTextures(2, 2, '#5a361e', '#381e0f');
  texturesToDispose.push(woodTex.map, woodTex.bumpMap);

  const shelfMat = new THREE.MeshStandardMaterial({
    map: woodTex.map,
    bumpMap: woodTex.bumpMap,
    bumpScale: 0.015,
    roughness: 0.48,
  });
  const backMat = new THREE.MeshStandardMaterial({ color: '#311a0c', roughness: 0.65 });
  const paperMat = new THREE.MeshStandardMaterial({ color: '#f7efd8', roughness: 0.86 });

  // Vertical sides, crown molding cornice, plinth & back panel
  const sideL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.98, 0.46), shelfMat);
  sideL.position.set(-0.78, 0.99, 0);
  sideL.castShadow = true;
  sideL.receiveShadow = true;

  const sideR = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.98, 0.46), shelfMat);
  sideR.position.set(0.78, 0.99, 0);
  sideR.castShadow = true;
  sideR.receiveShadow = true;

  const backPanel = new THREE.Mesh(new THREE.BoxGeometry(1.56, 1.94, 0.04), backMat);
  backPanel.position.set(0, 0.99, -0.21);
  backPanel.receiveShadow = true;

  const cornice = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.09, 0.54), shelfMat);
  cornice.position.set(0, 2.0, 0.02);
  cornice.castShadow = true;

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.14, 0.5), shelfMat);
  plinth.position.set(0, 0.07, 0.01);
  plinth.receiveShadow = true;

  group.add(sideL, sideR, backPanel, cornice, plinth);

  [0.16, 0.64, 1.14, 1.92].forEach((sy) => {
    const plank = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.048, 0.45), shelfMat);
    plank.position.set(0, sy, 0);
    plank.castShadow = true;
    plank.receiveShadow = true;
    group.add(plank);
  });

  // Brass label plate + miniature reading sconce on top
  const labelPlate = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.08, 0.04), brassMat);
  labelPlate.position.set(0, 1.96, 0.28);
  group.add(labelPlate);

  // Subtle decorative stacked reference volumes on lower shelf
  ['#3c4b64', '#5c3329', '#2b4f3e', '#6b5328', '#443554'].forEach((c, idx) => {
    const refBook = new THREE.Mesh(
      new THREE.BoxGeometry(0.072, 0.34 + (idx % 2) * 0.04, 0.25),
      new THREE.MeshStandardMaterial({ color: c, roughness: 0.62 }),
    );
    refBook.position.set(-0.5 + idx * 0.085, 0.36, -0.02);
    refBook.castShadow = true;
    group.add(refBook);
  });

  // Porcelain vase & brass globe accent beside decorative books
  const vaseMat = new THREE.MeshStandardMaterial({ color: '#e6dfd1', roughness: 0.32 });
  const vase = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.22, 16), vaseMat);
  vase.position.set(0.42, 0.3, 0);
  vase.castShadow = true;
  group.add(vase);

  // 2 Prominent Clickable Memory Volumes on waist-height display shelf (y = 1.16)
  const bookAnims: BookAnimState[] = [];
  const specs = [
    { x: -0.32, z: 0.06, ry: 0.14, book: books[0] },
    { x: 0.32, z: 0.06, ry: -0.14, book: books[1] },
  ];

  specs.forEach((spec) => {
    const bookPivot = new THREE.Group();
    const basePos = new THREE.Vector3(spec.x, 1.42, spec.z);
    const baseRot = new THREE.Euler(-0.18, spec.ry, 0);
    bookPivot.position.copy(basePos);
    bookPivot.rotation.copy(baseRot);

    // Brass miniature book display cradle on the shelf
    const stand = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.02, 0.16), brassMat);
    stand.position.set(spec.x, 1.17, spec.z + 0.02);
    group.add(stand);

    const bData = spec.book;
    const coverTex = makeBookCoverCanvasTexture(
      bData.title,
      bData.volumeLabel.toUpperCase(),
      bData.coverColor,
      bData.accentHex,
    );
    texturesToDispose.push(coverTex);

    const spineMat = new THREE.MeshStandardMaterial({
      color: bData.spineColor,
      roughness: 0.42,
      metalness: 0.08,
    });
    const backCover = new THREE.Mesh(new THREE.BoxGeometry(0.39, 0.49, 0.026), spineMat);
    backCover.position.set(0, 0, -0.048);
    backCover.castShadow = true;

    const pagesBlock = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.46, 0.068), paperMat);
    pagesBlock.position.set(0.008, 0, 0);

    const spineStrip = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.49, 0.12), spineMat);
    spineStrip.position.set(-0.195, 0, 0);
    spineStrip.castShadow = true;

    const coverPivot = new THREE.Group();
    coverPivot.position.set(-0.185, 0, 0.048);
    const frontCover = new THREE.Mesh(new THREE.BoxGeometry(0.39, 0.49, 0.026), [
      spineMat,
      spineMat,
      spineMat,
      spineMat,
      new THREE.MeshStandardMaterial({ map: coverTex, roughness: 0.4 }),
      spineMat,
    ]);
    frontCover.position.set(0.185, 0, 0);
    frontCover.castShadow = true;
    coverPivot.add(frontCover);

    const halo = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.62), haloMat);
    halo.position.set(0, 0, -0.07);
    halo.visible = false;
    halo.name = 'highlightHalo';

    bookPivot.add(halo, backCover, pagesBlock, spineStrip, coverPivot);
    group.add(bookPivot);

    bookAnims.push({ pivot: bookPivot, basePos, baseRot, coverPivot });
  });

  // Warm library spotlight illuminating the 2 books
  const shelfLight = new THREE.PointLight('#ffdca3', 1.15, 5.5);
  shelfLight.position.set(0, 1.78, 0.48);
  group.add(shelfLight);

  return { group, bookAnims };
}

/**
 * Builds a realistic upholstered velvet sofa + glass-and-brass coffee table with porcelain cups.
 */
export function buildRealisticLoungeSet(
  sofaHex: string,
  brassMat: THREE.Material,
  darkWoodMat: THREE.Material,
): THREE.Group {
  const lounge = new THREE.Group();
  const fabricMat = new THREE.MeshStandardMaterial({ color: sofaHex, roughness: 0.82 });

  // Sofa frame & legs
  const base = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.24, 0.86), fabricMat);
  base.position.set(0, 0.28, 0);
  base.castShadow = true;
  base.receiveShadow = true;

  const backRest = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.62, 0.22), fabricMat);
  backRest.position.set(0, 0.68, -0.32);
  backRest.castShadow = true;

  [-0.92, 0.92].forEach((ax) => {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.42, 0.86), fabricMat);
    arm.position.set(ax, 0.48, 0);
    arm.castShadow = true;
    lounge.add(arm);
  });

  [-0.55, 0.55].forEach((cx) => {
    const cushion = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.14, 0.62), fabricMat);
    cushion.position.set(cx * 0.85, 0.44, 0.06);
    cushion.castShadow = true;
    lounge.add(cushion);
  });

  [
    [-0.92, -0.34],
    [0.92, -0.34],
    [-0.92, 0.34],
    [0.92, 0.34],
  ].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.02, 0.18, 8), darkWoodMat);
    leg.position.set(lx, 0.09, lz);
    lounge.add(leg);
  });

  // Low glass & brass coffee table in front of sofa
  const tableFrame = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.04, 0.68), brassMat);
  tableFrame.position.set(0, 0.42, 1.05);
  const glassTop = new THREE.Mesh(
    new THREE.BoxGeometry(1.18, 0.025, 0.62),
    new THREE.MeshPhysicalMaterial({
      color: '#e8f1f5',
      transparent: true,
      opacity: 0.42,
      roughness: 0.08,
      metalness: 0.1,
    }),
  );
  glassTop.position.set(0, 0.445, 1.05);

  [
    [-0.56, 0.76],
    [0.56, 0.76],
    [-0.56, 1.34],
    [0.56, 1.34],
  ].forEach(([tx, tz]) => {
    const tLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.42, 8), brassMat);
    tLeg.position.set(tx, 0.21, tz);
    lounge.add(tLeg);
  });

  // Closed coffee-table photo book + ceramic mug on table
  const tableBook = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.04, 0.24),
    new THREE.MeshStandardMaterial({ color: '#8f293c', roughness: 0.55 }),
  );
  tableBook.position.set(-0.2, 0.475, 1.05);
  tableBook.rotation.y = 0.22;

  const cup = new THREE.Mesh(
    new THREE.CylinderGeometry(0.048, 0.038, 0.09, 12),
    new THREE.MeshStandardMaterial({ color: '#f5f2eb', roughness: 0.3 }),
  );
  cup.position.set(0.26, 0.5, 1.02);

  lounge.add(base, backRest, tableFrame, glassTop, tableBook, cup);
  return lounge;
}

/**
 * Builds a realistic overhead brass chandelier with warm frosted-glass globes.
 */
export function buildBrassChandelier(brassMat: THREE.Material): THREE.Group {
  const chand = new THREE.Group();
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.55, 10), brassMat);
  rod.position.y = -0.27;
  const canopy = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.08, 0.07, 16), brassMat);
  canopy.position.y = -0.03;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.022, 10, 28), brassMat);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = -0.55;

  const globeMat = new THREE.MeshStandardMaterial({
    color: '#fff7de',
    emissive: '#ffd573',
    emissiveIntensity: 0.75,
    roughness: 0.25,
  });

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.095, 14, 12), globeMat);
    globe.position.set(Math.cos(a) * 0.46, -0.46, Math.sin(a) * 0.46);
    chand.add(globe);
  }

  chand.add(rod, canopy, ring);
  return chand;
}
