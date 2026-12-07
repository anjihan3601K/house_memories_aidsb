import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { BookOpen, Eye, Maximize2, Minimize2, Sparkles } from 'lucide-react';
import { ProgressiveImage } from '@/components/common/ProgressiveImage';
import { MobileMovePad } from '@/components/common/MobileMovePad';
import { MEMBERS } from '@/data/members';
import { GROUP_PHOTOS } from '@/data/groupPhotos';
import {
  MemoryBookReaderModal,
  type BookMemoryPage,
  type MemoryBookData,
} from './MemoryBookReaderModal';
import { useReducedMotion } from '@/hooks/useReducedMotion';

export interface Room3DPhotoItem {
  id: string;
  src: string;
  title: string;
  caption?: string;
  meta?: string;
}

export type RoomThemeKey =
  | 'trips'
  | 'exams'
  | 'signature-day'
  | 'special-guests'
  | 'heroes'
  | 'terrace';

interface Room3DGalleryProps {
  roomKey: RoomThemeKey;
  roomNumber: string;
  roomTitle: string;
  roomSubtitle: string;
  accentColor: string;
  photos: Room3DPhotoItem[];
  onOpenLightbox?: (id: string) => void;
}

type WallFocus = 'center' | 'left' | 'back' | 'right' | 'bookshelf';

interface FrameTargetInfo {
  id: string;
  kind?: 'frame' | 'book';
  photo: Room3DPhotoItem | null;
  book?: MemoryBookData;
  wallLabel: 'Left Wall' | 'Back Wall' | 'Right Wall' | 'Bookshelf';
  slotNumber: number;
}

interface WallSlotSpec {
  wallLabel: 'Left Wall' | 'Back Wall' | 'Right Wall';
  position: THREE.Vector3;
  rotationY: number;
}

function makeFramedPhotoTexture(
  photo: Room3DPhotoItem | null,
  slotNumber: number,
  accentHex: string,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 384;
  canvas.height = 460;
  const ctx = canvas.getContext('2d')!;

  const draw = (img?: HTMLImageElement) => {
    // Museum cream mat board
    ctx.fillStyle = '#fffdf8';
    ctx.fillRect(0, 0, 384, 460);

    // Subtle inner bevel around mat
    ctx.strokeStyle = '#d8cfb8';
    ctx.lineWidth = 4;
    ctx.strokeRect(10, 10, 364, 440);

    // Photo window box
    const px = 26;
    const py = 26;
    const pw = 332;
    const ph = 326;

    ctx.fillStyle = '#f5efe0';
    ctx.fillRect(px, py, pw, ph);

    if (img) {
      const scale = Math.max(pw / img.width, ph / img.height);
      const dw = img.width * scale;
      const dh = img.height * scale;
      ctx.save();
      ctx.beginPath();
      ctx.rect(px, py, pw, ph);
      ctx.clip();
      ctx.drawImage(img, px + (pw - dw) / 2, py + (ph - dh) / 2, dw, dh);
      ctx.restore();
    } else if (photo) {
      ctx.fillStyle = accentHex;
      ctx.globalAlpha = 0.24;
      ctx.fillRect(px, py, pw, ph);
      ctx.globalAlpha = 1;

      ctx.fillStyle = '#0e0e2c';
      ctx.font = 'bold 28px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(photo.title.slice(0, 16), 192, 188);
    } else {
      ctx.fillStyle = accentHex;
      ctx.globalAlpha = 0.12;
      ctx.fillRect(px, py, pw, ph);
      ctx.globalAlpha = 1;

      ctx.strokeStyle = '#0e0e2c';
      ctx.globalAlpha = 0.22;
      ctx.setLineDash([10, 8]);
      ctx.lineWidth = 3;
      ctx.strokeRect(px + 20, py + 20, pw - 40, ph - 40);
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;

      ctx.fillStyle = '#4b4b63';
      ctx.font = 'bold 20px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`Frame #${String(slotNumber).padStart(2, '0')}`, 192, 178);
      ctx.font = '600 14px "Plus Jakarta Sans", sans-serif';
      ctx.fillText('Add photo below to hang here', 192, 210);
    }

    // Crisp frame window outline
    ctx.strokeStyle = '#0e0e2c';
    ctx.lineWidth = 4;
    ctx.strokeRect(px, py, pw, ph);

    // Engraved brass/ink nameplate underneath photo
    ctx.fillStyle = accentHex;
    ctx.fillRect(92, 368, 200, 10);
    ctx.strokeStyle = '#0e0e2c';
    ctx.lineWidth = 2;
    ctx.strokeRect(92, 368, 200, 10);

    ctx.fillStyle = '#0e0e2c';
    ctx.textAlign = 'center';
    const titleText = photo ? photo.title : `Gallery Frame #${String(slotNumber).padStart(2, '0')}`;
    ctx.font =
      titleText.length > 22
        ? 'bold 19px "Plus Jakarta Sans", sans-serif'
        : 'bold 22px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(titleText.slice(0, 28), 192, 408);

    const subText = photo ? photo.meta || photo.caption || 'Memory Frame' : 'Open gallery slot';
    ctx.fillStyle = '#4b4b63';
    ctx.font = '700 15px monospace';
    ctx.fillText(subText.slice(0, 32), 192, 434);
  };

  draw();
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;

  if (photo?.src) {
    const img = new Image();
    if (!photo.src.startsWith('data:') && !photo.src.startsWith('/')) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => {
      draw(img);
      texture.needsUpdate = true;
    };
    img.src = photo.src;
  }

  return texture;
}

function makeRoomHeaderPlaque(
  roomNumber: string,
  title: string,
  subtitle: string,
  accentHex: string,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 140;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#fff8ec';
  ctx.fillRect(0, 0, 512, 140);
  ctx.strokeStyle = '#0e0e2c';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, 502, 130);

  ctx.fillStyle = accentHex;
  ctx.fillRect(18, 18, 96, 104);
  ctx.strokeStyle = '#0e0e2c';
  ctx.lineWidth = 4;
  ctx.strokeRect(18, 18, 96, 104);

  ctx.fillStyle = '#0e0e2c';
  ctx.font = 'bold 34px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(roomNumber, 66, 82);

  ctx.textAlign = 'left';
  ctx.font = 'bold 30px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(title.slice(0, 22), 134, 64);

  ctx.fillStyle = '#4b4b63';
  ctx.font = '700 20px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(subtitle.slice(0, 30), 134, 102);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeRoomTileTexture(isNight: boolean, accentHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const tile = 128;
  const lightTone = isNight ? '#352c52' : '#f3ead9';
  const warmTone = isNight ? '#2a2244' : '#e6d7be';
  const groutColor = isNight ? '#1b152c' : '#baa88c';

  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 4; col++) {
      const x = col * tile;
      const y = row * tile;
      ctx.fillStyle = (row + col) % 2 === 0 ? lightTone : warmTone;
      ctx.fillRect(x, y, tile, tile);

      // Subtle inner tile bevel highlight
      ctx.strokeStyle = isNight ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.5)';
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 4, y + 4, tile - 8, tile - 8);

      // Minute geometric corner diamond inlay
      ctx.save();
      ctx.translate(x + tile / 2, y + tile / 2);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = isNight ? 'rgba(255,217,59,0.12)' : 'rgba(133,82,45,0.07)';
      ctx.fillRect(-7, -7, 14, 14);
      ctx.restore();
    }
  }

  // Subtle corner diamond rosette accent per 2x2 repeat
  ctx.save();
  ctx.translate(256, 256);
  ctx.rotate(Math.PI / 4);
  ctx.fillStyle = accentHex;
  ctx.globalAlpha = isNight ? 0.35 : 0.28;
  ctx.fillRect(-10, -10, 20, 20);
  ctx.restore();
  ctx.globalAlpha = 1;

  // Crisp tile grout grid lines
  ctx.strokeStyle = groutColor;
  ctx.lineWidth = 4;
  for (let i = 0; i <= 4; i++) {
    ctx.beginPath();
    ctx.moveTo(i * tile, 0);
    ctx.lineTo(i * tile, 512);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, i * tile);
    ctx.lineTo(512, i * tile);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(9, 8.5);
  tex.anisotropy = 4;
  return tex;
}

function makeWovenRugTexture(rugColor: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 384;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = rugColor;
  ctx.fillRect(0, 0, 512, 384);

  // Subtle woven textile ribs
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  for (let y = 0; y < 384; y += 8) {
    ctx.fillRect(0, y, 512, 2);
  }

  // Ornate inner trim border
  ctx.strokeStyle = '#fff8ec';
  ctx.globalAlpha = 0.65;
  ctx.lineWidth = 10;
  ctx.strokeRect(22, 22, 468, 340);
  ctx.lineWidth = 4;
  ctx.strokeRect(38, 38, 436, 308);
  ctx.globalAlpha = 1;

  // Center medallion
  ctx.strokeStyle = '#0e0e2c';
  ctx.globalAlpha = 0.22;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.ellipse(256, 192, 92, 54, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeBookCoverTexture(title: string, badge: string, bgHex: string, foilHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 360;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 256, 360);

  // Gold foil embossed border
  ctx.strokeStyle = foilHex;
  ctx.lineWidth = 8;
  ctx.strokeRect(18, 18, 220, 324);
  ctx.lineWidth = 2;
  ctx.strokeRect(28, 28, 200, 304);

  // Badge pill on cover
  ctx.fillStyle = foilHex;
  ctx.fillRect(58, 56, 140, 30);
  ctx.fillStyle = '#0e0e2c';
  ctx.font = 'bold 15px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(badge, 128, 77);

  // Book title
  ctx.fillStyle = '#fffaf0';
  ctx.font = 'bold 26px "Plus Jakarta Sans", sans-serif';
  const words = title.split(' ');
  let line = '';
  let y = 148;
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (test.length > 13) {
      ctx.fillText(line, 128, y);
      line = w;
      y += 32;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, 128, y);

  // Bottom school crest line
  ctx.fillStyle = foilHex;
  ctx.font = 'bold 14px monospace';
  ctx.fillText('SRKR · AIDS-B', 128, 296);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function computeWallSlots(photoCount: number): WallSlotSpec[] {
  const slots: WallSlotSpec[] = [];
  const needTwoRows = photoCount > 12;
  const colsSide = photoCount <= 9 ? 3 : photoCount <= 12 ? 4 : photoCount <= 18 ? 3 : 4;
  const colsBack = photoCount <= 9 ? 3 : photoCount <= 12 ? 4 : photoCount <= 18 ? 3 : 4;

  const yLevels = needTwoRows ? [3.16, 1.32] : [2.18];

  // Order slots: Back center first, then Left center -> outer, Right center -> outer
  for (const y of yLevels) {
    // Back wall (facing +Z, mounted at z = -5.78)
    const backSpan = 9.8;
    for (let c = 0; c < colsBack; c++) {
      const t = (c / (colsBack - 1) - 0.5) * backSpan;
      slots.push({
        wallLabel: 'Back Wall',
        position: new THREE.Vector3(t, y, -5.78),
        rotationY: 0,
      });
    }

    // Left wall (facing +X, mounted at x = -6.28)
    const sideSpan = 9.0;
    for (let c = 0; c < colsSide; c++) {
      const z = -0.3 + (c / (colsSide - 1) - 0.5) * sideSpan;
      slots.push({
        wallLabel: 'Left Wall',
        position: new THREE.Vector3(-6.28, y, z),
        rotationY: Math.PI / 2,
      });
    }

    // Right wall (facing -X, mounted at x = +6.28)
    for (let c = 0; c < colsSide; c++) {
      const z = -0.3 + (c / (colsSide - 1) - 0.5) * sideSpan;
      slots.push({
        wallLabel: 'Right Wall',
        position: new THREE.Vector3(6.28, y, z),
        rotationY: -Math.PI / 2,
      });
    }
  }

  return slots;
}

export function Room3DGallery({
  roomKey,
  roomNumber,
  roomTitle,
  roomSubtitle,
  accentColor,
  photos,
  onOpenLightbox,
}: Room3DGalleryProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const touchVectorRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const reducedMotion = useReducedMotion();

  const [expanded, setExpanded] = useState(true);
  const [wallFocus, setWallFocus] = useState<WallFocus>('center');
  const [inspected, setInspected] = useState<FrameTargetInfo | null>(null);
  const [hoverScreenPos, setHoverScreenPos] = useState<{ x: number; y: number } | null>(null);
  const [openBook, setOpenBook] = useState<MemoryBookData | null>(null);

  const onOpenLightboxRef = useRef(onOpenLightbox);
  onOpenLightboxRef.current = onOpenLightbox;

  // Build 2 curated Memory Books populated with all photos, stories & tags
  const roomBooks = useMemo<MemoryBookData[]>(() => {
    const roomPages: BookMemoryPage[] = photos.map((p, idx) => ({
      id: p.id,
      title: p.title,
      image: p.src,
      caption: p.caption || p.meta || roomSubtitle,
      story:
        p.caption ||
        `Captured inside ${roomTitle} (${roomSubtitle}) — one of our unforgettable AIDS-B moments from 2023–2027.`,
      subtitle: p.meta || `Memory Plate #${idx + 1} · ${roomTitle}`,
      tags: [
        roomKey,
        'SRKR-AIDS-B',
        p.meta?.split('·')[0]?.trim() || roomSubtitle,
        `Plate-${idx + 1}`,
      ].filter(Boolean),
      accent: accentColor,
    }));

    // Ensure Book 1 always has rich pages even if a room starts with only a few custom photos
    if (roomPages.length < 3) {
      GROUP_PHOTOS.slice(0, 4).forEach((g, idx) => {
        roomPages.push({
          id: `${g.id}-room-extra-${idx}`,
          title: g.title,
          image: g.full,
          caption: g.caption,
          story: g.caption || `${g.event} (${g.year}) — treasured class snapshot from our four-year journey together.`,
          subtitle: `${g.event} · ${g.year}`,
          tags: [g.event, g.year, 'Batch-2023-2027', roomKey].filter(Boolean),
          accent: accentColor,
        });
      });
    }

    const batchAlbumPages: BookMemoryPage[] = [
      ...GROUP_PHOTOS.map((g) => ({
        id: g.id,
        title: g.title,
        image: g.full,
        caption: g.caption,
        story:
          g.caption ||
          `${g.event} (${g.year}) — every smile in this frame reminds us why AIDS-B felt like home.`,
        subtitle: `${g.event} · ${g.year}`,
        tags: ['GroupAlbum', g.event, g.year, 'SRKR'].filter(Boolean),
        accent: '#ffd93b',
      })),
      ...MEMBERS.filter((m) => m.photo?.full && !m.photo.full.endsWith('.svg'))
        .slice(0, 14)
        .map((m) => ({
          id: `member-${m.regNo}`,
          title: m.name,
          image: m.photo!.full,
          caption: m.nickname ? `“${m.nickname}”` : m.regNo,
          story:
            m.memory ||
            `${m.name} (${m.regNo}) — proud member of SRKR AI&DS-B (2023–2027).`,
          subtitle: [m.regNo, m.hometown, m.dreamJob].filter(Boolean).join(' · '),
          tags: [
            `Batch-${m.batch}`,
            m.regNo.slice(-2),
            m.hometown || 'SRKR-AIDS-B',
            'Classmate',
          ].filter(Boolean),
          accent: '#3ed48c',
        })),
    ];

    return [
      {
        id: `${roomKey}-chronicle`,
        volumeLabel: 'Book I',
        title: `${roomTitle} Chronicle`,
        subtitle: `Room ${roomNumber} Archive`,
        coverColor: '#283585',
        spineColor: '#1a235e',
        accentHex: accentColor,
        pages: roomPages,
      },
      {
        id: `${roomKey}-batch-album`,
        volumeLabel: 'Book II',
        title: 'AIDS-B Class Almanac',
        subtitle: 'All Photos & Friends',
        coverColor: '#7d2242',
        spineColor: '#56152c',
        accentHex: '#ffd93b',
        pages: batchAlbumPages,
      },
    ];
  }, [accentColor, photos, roomKey, roomNumber, roomSubtitle, roomTitle]);

  const roomBooksRef = useRef(roomBooks);
  roomBooksRef.current = roomBooks;

  const cameraGoalRef = useRef<{
    x: number;
    y: number;
    z: number;
    yaw: number;
    pitch: number;
  } | null>(null);

  const photoSignature = useMemo(
    () => photos.map((p) => `${p.id}:${p.src}:${p.title}`).join('|'),
    [photos],
  );

  const focusWall = (focus: WallFocus) => {
    setWallFocus(focus);
    if (focus === 'center') {
      cameraGoalRef.current = { x: 0, y: 1.78, z: 3.9, yaw: 0, pitch: -0.02 };
    } else if (focus === 'left') {
      cameraGoalRef.current = { x: -1.1, y: 1.85, z: -0.2, yaw: Math.PI / 2, pitch: 0.02 };
    } else if (focus === 'right') {
      cameraGoalRef.current = { x: 1.1, y: 1.85, z: -0.2, yaw: -Math.PI / 2, pitch: 0.02 };
    } else if (focus === 'back') {
      cameraGoalRef.current = { x: 0, y: 1.85, z: -0.8, yaw: 0, pitch: 0.04 };
    } else if (focus === 'bookshelf') {
      cameraGoalRef.current = { x: 2.35, y: 1.65, z: -2.05, yaw: -0.78, pitch: -0.14 };
    }
  };

  useEffect(() => {
    if (!expanded) return;
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 960;
    const height = container.clientHeight || 480;
    const initialAspect = width / Math.max(1, height);

    const scene = new THREE.Scene();
    const isNightTerrace = roomKey === 'terrace';
    scene.background = new THREE.Color(isNightTerrace ? '#191430' : '#f4efe4');
    scene.fog = new THREE.FogExp2(isNightTerrace ? '#191430' : '#f4efe4', 0.02);

    const camera = new THREE.PerspectiveCamera(
      initialAspect < 0.9 ? 72 : 58,
      initialAspect,
      0.1,
      80,
    );
    camera.position.set(0, 1.78, 3.9);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.style.touchAction = 'none';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const texturesToDispose: THREE.Texture[] = [];
    const interactables: THREE.Object3D[] = [];
    const targetInfoMap = new Map<THREE.Object3D, FrameTargetInfo>();

    // Lighting
    const hemi = new THREE.HemisphereLight(
      isNightTerrace ? '#b892ff' : '#fffaf0',
      isNightTerrace ? '#2b1e38' : '#d6c3a5',
      isNightTerrace ? 1.1 : 1.35,
    );
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight('#fff2d6', isNightTerrace ? 0.75 : 1.0);
    keyLight.position.set(4, 7, 5);
    scene.add(keyLight);

    const accentPoint = new THREE.PointLight(accentColor, 1.1, 18);
    accentPoint.position.set(0, 3.6, -1.5);
    scene.add(accentPoint);

    // Materials
    const wallMat = new THREE.MeshStandardMaterial({
      color: isNightTerrace ? '#2a2042' : '#fbf7ee',
      roughness: 0.9,
    });
    const wainscotMat = new THREE.MeshStandardMaterial({
      color: isNightTerrace ? '#352752' : '#e6dcc8',
      roughness: 0.85,
    });
    const floorTex = makeRoomTileTexture(isNightTerrace, accentColor);
    texturesToDispose.push(floorTex);
    const floorMat = new THREE.MeshStandardMaterial({
      map: floorTex,
      roughness: 0.42,
      metalness: 0.06,
    });
    const rugTex = makeWovenRugTexture(roomKey === 'special-guests' ? '#b82542' : accentColor);
    texturesToDispose.push(rugTex);
    const rugMat = new THREE.MeshStandardMaterial({
      map: rugTex,
      roughness: 0.9,
    });
    const woodFrameMat = new THREE.MeshStandardMaterial({ color: '#4c2916', roughness: 0.55 });
    const brassMat = new THREE.MeshStandardMaterial({
      color: '#e5b842',
      metalness: 0.65,
      roughness: 0.3,
    });
    const trimMat = new THREE.MeshStandardMaterial({ color: '#261710', roughness: 0.6 });
    const haloMat = new THREE.MeshBasicMaterial({
      color: '#ffd93b',
      transparent: true,
      opacity: 0.65,
      side: THREE.DoubleSide,
    });

    // Room Shell (13m x 4.5m x 12m) + Patterned Tiled Floor
    const floor = new THREE.Mesh(new THREE.BoxGeometry(13.2, 0.2, 12.2), floorMat);
    floor.position.set(0, -0.1, 0);
    scene.add(floor);

    const rug = new THREE.Mesh(
      new THREE.BoxGeometry(roomKey === 'special-guests' ? 2.4 : 6.2, 0.03, roomKey === 'special-guests' ? 9.2 : 4.6),
      rugMat,
    );
    rug.position.set(0, 0.02, -0.4);
    scene.add(rug);

    // Minute Rug Fringe Edges
    const fringeMat = new THREE.MeshStandardMaterial({ color: '#fff8ec', roughness: 0.95 });
    [-1, 1].forEach((end) => {
      const fW = roomKey === 'special-guests' ? 2.4 : 0.14;
      const fD = roomKey === 'special-guests' ? 0.14 : 4.6;
      const fringe = new THREE.Mesh(new THREE.BoxGeometry(fW, 0.018, fD), fringeMat);
      fringe.position.set(
        roomKey === 'special-guests' ? 0 : end * 3.16,
        0.012,
        roomKey === 'special-guests' ? -0.4 + end * 4.66 : -0.4,
      );
      scene.add(fringe);
    });

    // Walls
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(13.2, 4.5, 0.24), wallMat);
    backWall.position.set(0, 2.25, -6.0);
    scene.add(backWall);

    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.24, 4.5, 12.2), wallMat);
    leftWall.position.set(-6.5, 2.25, 0);
    scene.add(leftWall);

    const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.24, 4.5, 12.2), wallMat);
    rightWall.position.set(6.5, 2.25, 0);
    scene.add(rightWall);

    const frontWall = new THREE.Mesh(new THREE.BoxGeometry(13.2, 4.5, 0.24), wallMat);
    frontWall.position.set(0, 2.25, 6.0);
    scene.add(frontWall);

    // Lower wainscoting + crisp dark-wood chair rails, baseboards & corner pilasters
    const backWainscot = new THREE.Mesh(new THREE.BoxGeometry(12.9, 0.9, 0.08), wainscotMat);
    backWainscot.position.set(0, 0.45, -5.85);
    const backChairRail = new THREE.Mesh(new THREE.BoxGeometry(12.95, 0.07, 0.11), woodFrameMat);
    backChairRail.position.set(0, 0.92, -5.84);
    const backSkirting = new THREE.Mesh(new THREE.BoxGeometry(12.95, 0.12, 0.1), trimMat);
    backSkirting.position.set(0, 0.06, -5.84);
    scene.add(backWainscot, backChairRail, backSkirting);

    const leftWainscot = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.9, 11.9), wainscotMat);
    leftWainscot.position.set(-6.35, 0.45, 0);
    const leftChairRail = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.07, 11.95), woodFrameMat);
    leftChairRail.position.set(-6.34, 0.92, 0);
    const leftSkirting = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.12, 11.95), trimMat);
    leftSkirting.position.set(-6.34, 0.06, 0);
    scene.add(leftWainscot, leftChairRail, leftSkirting);

    const rightWainscot = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.9, 11.9), wainscotMat);
    rightWainscot.position.set(6.35, 0.45, 0);
    const rightChairRail = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.07, 11.95), woodFrameMat);
    rightChairRail.position.set(6.34, 0.92, 0);
    const rightSkirting = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.12, 11.95), trimMat);
    rightSkirting.position.set(6.34, 0.06, 0);
    scene.add(rightWainscot, rightChairRail, rightSkirting);

    // 4 Architectural corner pilasters
    [
      [-6.3, -5.8],
      [6.3, -5.8],
      [-6.3, 5.8],
      [6.3, 5.8],
    ].forEach(([cx, cz]) => {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.24, 4.45, 0.24), wainscotMat);
      col.position.set(cx, 2.22, cz);
      scene.add(col);
    });

    // Minute Cozy Interior Details: 2 Potted Indoor Plants + Standing Floor Lamp + Side Table
    const terracottaMat = new THREE.MeshStandardMaterial({ color: '#b85a3a', roughness: 0.72 });
    const leafMat = new THREE.MeshStandardMaterial({ color: '#2e8b57', roughness: 0.58 });
    const buildIndoorPlant = (px: number, pz: number, scale = 1) => {
      const plant = new THREE.Group();
      plant.position.set(px, 0, pz);
      plant.scale.setScalar(scale);
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.18, 0.42, 12), terracottaMat);
      pot.position.y = 0.21;
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.06, 12), terracottaMat);
      rim.position.y = 0.42;
      const soil = new THREE.Mesh(
        new THREE.CylinderGeometry(0.24, 0.24, 0.03, 12),
        new THREE.MeshStandardMaterial({ color: '#3b281c' }),
      );
      soil.position.y = 0.43;
      plant.add(pot, rim, soil);
      [
        [0, 0.72, 0, 0.22],
        [-0.18, 0.64, 0.12, 0.17],
        [0.18, 0.66, -0.1, 0.17],
        [0.08, 0.85, 0.1, 0.15],
        [-0.1, 0.78, -0.14, 0.15],
      ].forEach(([lx, ly, lz, r]) => {
        const leaf = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), leafMat);
        leaf.position.set(lx, ly, lz);
        plant.add(leaf);
      });
      scene.add(plant);
    };
    buildIndoorPlant(-5.35, -4.95, 1.08);
    buildIndoorPlant(-5.45, 3.65, 0.92);

    // Warm Brass Standing Floor Lamp in Left Corner
    const lampGroup = new THREE.Group();
    lampGroup.position.set(-4.65, 0, -4.65);
    const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.05, 16), brassMat);
    lampBase.position.y = 0.025;
    const lampPole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 1.78, 10), brassMat);
    lampPole.position.y = 0.92;
    const lampShade = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.34, 0.32, 16, 1, true),
      new THREE.MeshStandardMaterial({
        color: '#fff3c4',
        emissive: '#ffd257',
        emissiveIntensity: 0.55,
        side: THREE.DoubleSide,
      }),
    );
    lampShade.position.y = 1.85;
    const lampLight = new THREE.PointLight('#ffda7a', 0.7, 7);
    lampLight.position.set(0, 1.75, 0);
    lampGroup.add(lampBase, lampPole, lampShade, lampLight);
    scene.add(lampGroup);

    // Cozy Round Side Table + Ceramic Coffee Cup beside Floor Lamp
    const sideTableTop = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.05, 18), woodFrameMat);
    sideTableTop.position.set(-3.85, 0.58, -4.65);
    const sideTableLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.08, 0.56, 10), trimMat);
    sideTableLeg.position.set(-3.85, 0.28, -4.65);
    const sideCup = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.1, 10), fringeMat);
    sideCup.position.set(-3.78, 0.65, -4.58);
    const coaster = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.012, 12), brassMat);
    coaster.position.set(-3.78, 0.61, -4.58);
    scene.add(sideTableTop, sideTableLeg, sideCup, coaster);

    // Ceiling / Open night sky on terrace
    if (!isNightTerrace) {
      const ceiling = new THREE.Mesh(new THREE.BoxGeometry(13.2, 0.2, 12.2), wallMat);
      ceiling.position.set(0, 4.5, 0);
      scene.add(ceiling);
    } else {
      // Starry overhead canopy + string lights
      const starGeo = new THREE.SphereGeometry(0.04, 6, 6);
      const starMat = new THREE.MeshBasicMaterial({ color: '#fff3b0' });
      for (let i = 0; i < 36; i++) {
        const star = new THREE.Mesh(starGeo, starMat);
        star.position.set(
          Math.sin(i * 7.1) * 5.6,
          4.45 + (i % 3) * 0.25,
          Math.cos(i * 4.3) * 5.2,
        );
        scene.add(star);
      }
      const bulbMat = new THREE.MeshBasicMaterial({ color: '#ffd93b' });
      for (let s = -4; s <= 4; s += 2) {
        for (let b = -4; b <= 4; b++) {
          const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), bulbMat);
          bulb.position.set(b * 1.15, 3.85 - Math.cos((b / 4) * 1.2) * 0.18, s * 0.9);
          scene.add(bulb);
        }
      }
    }

    // Back wall header plaque above frames
    const plaqueTex = makeRoomHeaderPlaque(roomNumber, roomTitle, roomSubtitle, accentColor);
    texturesToDispose.push(plaqueTex);
    const headerPlaque = new THREE.Mesh(
      new THREE.PlaneGeometry(3.4, 0.92),
      new THREE.MeshBasicMaterial({ map: plaqueTex }),
    );
    headerPlaque.position.set(0, 3.86, -5.85);
    scene.add(headerPlaque);

    // Themed interior furniture props (kept low so walls stay clear)
    if (roomKey === 'exams') {
      const desk = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.72, 0.95), trimMat);
      desk.position.set(0, 0.36, -3.5);
      const lamp = new THREE.Mesh(
        new THREE.ConeGeometry(0.22, 0.25, 12),
        new THREE.MeshStandardMaterial({ color: '#ffd93b', emissive: '#ffd93b', emissiveIntensity: 0.4 }),
      );
      lamp.position.set(-0.6, 1.05, -3.5);
      const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.15, 12), brassMat);
      mug.position.set(0.55, 0.8, -3.45);
      scene.add(desk, lamp, mug);
    } else if (roomKey === 'special-guests') {
      [-1.35, 1.35].forEach((px) => {
        [-3.2, -1.2, 0.8].forEach((pz) => {
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.07, 0.88, 10), brassMat);
          post.position.set(px, 0.44, pz);
          const orb = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 10), brassMat);
          orb.position.set(px, 0.9, pz);
          scene.add(post, orb);
        });
      });
    } else if (roomKey === 'heroes') {
      const podium = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.68, 1.0), trimMat);
      podium.position.set(0, 0.34, -3.5);
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.12, 0.45, 14), brassMat);
      cup.position.set(0, 0.92, -3.5);
      scene.add(podium, cup);
    } else if (roomKey === 'trips') {
      const trunk = new THREE.Mesh(
        new THREE.BoxGeometry(1.5, 0.62, 0.9),
        new THREE.MeshStandardMaterial({ color: '#8b4d27', roughness: 0.65 }),
      );
      trunk.position.set(0, 0.31, -3.5);
      const compassOrb = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.26, 0),
        new THREE.MeshStandardMaterial({ color: accentColor, emissive: accentColor, emissiveIntensity: 0.25 }),
      );
      compassOrb.position.set(0, 0.92, -3.5);
      scene.add(trunk, compassOrb);
    } else if (roomKey === 'signature-day') {
      const board = new THREE.Mesh(
        new THREE.BoxGeometry(1.8, 1.0, 0.08),
        new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.6 }),
      );
      board.position.set(0, 0.92, -3.6);
      board.rotation.x = -0.18;
      const stand = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.45, 0.5), trimMat);
      stand.position.set(0, 0.22, -3.55);
      scene.add(board, stand);
    }

    // ==================== WOODEN BOOKSHELF WITH 2 CLICKABLE MEMORY BOOKS ====================
    const bookshelfGroup = new THREE.Group();
    bookshelfGroup.position.set(4.55, 0, -4.15);
    bookshelfGroup.rotation.y = -0.52;

    const shelfMat = new THREE.MeshStandardMaterial({ color: '#5c341c', roughness: 0.56 });
    const shelfBackMat = new THREE.MeshStandardMaterial({ color: '#3b1f0f', roughness: 0.72 });
    const paperEdgeMat = new THREE.MeshStandardMaterial({ color: '#fff6de', roughness: 0.85 });

    // Bookcase sides, back panel & 4 horizontal shelves
    const sideLeft = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.88, 0.44), shelfMat);
    sideLeft.position.set(-0.76, 0.94, 0);
    const sideRight = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.88, 0.44), shelfMat);
    sideRight.position.set(0.76, 0.94, 0);
    const shelfBack = new THREE.Mesh(new THREE.BoxGeometry(1.56, 1.84, 0.04), shelfBackMat);
    shelfBack.position.set(0, 0.94, -0.2);
    bookshelfGroup.add(sideLeft, sideRight, shelfBack);

    [0.14, 0.62, 1.12, 1.86].forEach((sy) => {
      const plank = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.05, 0.46), shelfMat);
      plank.position.set(0, sy, 0);
      bookshelfGroup.add(plank);
    });

    // Brass "MEMORY SHELF" nameplate on top header + small decorative pot on top
    const shelfPlaque = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.09, 0.04), brassMat);
    shelfPlaque.position.set(0, 1.86, 0.24);
    bookshelfGroup.add(shelfPlaque);

    const miniPot = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.08, 0.16, 10), terracottaMat);
    miniPot.position.set(-0.46, 1.96, 0);
    const miniLeaf = new THREE.Mesh(new THREE.DodecahedronGeometry(0.11, 0), leafMat);
    miniLeaf.position.set(-0.46, 2.09, 0);
    bookshelfGroup.add(miniPot, miniLeaf);

    // Decorative background row of muted books on bottom & top tiers
    ['#4f6bff', '#3ed48c', '#ff8a3d', '#ffd93b', '#8fb8ff', '#ff86b8'].forEach((cHex, i) => {
      const bgBook = new THREE.Mesh(
        new THREE.BoxGeometry(0.075, 0.34 + (i % 2) * 0.05, 0.25),
        new THREE.MeshStandardMaterial({ color: cHex, roughness: 0.6 }),
      );
      bgBook.position.set(-0.52 + i * 0.09, 0.34, -0.02);
      bookshelfGroup.add(bgBook);
    });

    // 2 Prominent Interactive Leather Memory Books on the Reading Tier (y = 1.15)
    interface BookAnimState {
      pivot: THREE.Group;
      basePos: THREE.Vector3;
      baseRot: THREE.Euler;
      coverPivot: THREE.Group;
      hoverProgress: number;
      pickProgress: number;
    }
    const bookAnims: BookAnimState[] = [];
    let pickingBookIdx: number | null = null;
    let pickingElapsed = 0;

    const currentBooks = roomBooksRef.current;
    [
      { x: -0.3, z: 0.06, ry: 0.08, book: currentBooks[0] },
      { x: 0.3, z: 0.06, ry: -0.08, book: currentBooks[1] },
    ].forEach((spec, bIdx) => {
      const bookPivot = new THREE.Group();
      const basePos = new THREE.Vector3(spec.x, 1.38, spec.z);
      const baseRot = new THREE.Euler(-0.18, spec.ry, 0);
      bookPivot.position.copy(basePos);
      bookPivot.rotation.copy(baseRot);

      const bData = spec.book;
      const coverTex = makeBookCoverTexture(bData.title, bData.volumeLabel.toUpperCase(), bData.coverColor, bData.accentHex);
      texturesToDispose.push(coverTex);

      const spineMat = new THREE.MeshStandardMaterial({ color: bData.spineColor, roughness: 0.45 });
      const backCover = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.48, 0.025), spineMat);
      backCover.position.set(0, 0, -0.045);

      const pagesBlock = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.45, 0.065), paperEdgeMat);
      pagesBlock.position.set(0.008, 0, 0);

      const spineStrip = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.48, 0.115), spineMat);
      spineStrip.position.set(-0.19, 0, 0);

      // Hinged front cover group (swings open during pick-up animation!)
      const coverPivot = new THREE.Group();
      coverPivot.position.set(-0.18, 0, 0.045);
      const frontCover = new THREE.Mesh(
        new THREE.BoxGeometry(0.38, 0.48, 0.025),
        [
          spineMat,
          spineMat,
          spineMat,
          spineMat,
          new THREE.MeshBasicMaterial({ map: coverTex }),
          spineMat,
        ],
      );
      frontCover.position.set(0.18, 0, 0);
      coverPivot.add(frontCover);

      // Hover glow halo behind book
      const bookHalo = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.6), haloMat);
      bookHalo.position.set(0, 0, -0.065);
      bookHalo.visible = false;
      bookHalo.name = 'highlightHalo';

      bookPivot.add(bookHalo, backCover, pagesBlock, spineStrip, coverPivot);
      bookshelfGroup.add(bookPivot);

      interactables.push(bookPivot);
      targetInfoMap.set(bookPivot, {
        id: bData.id,
        kind: 'book',
        photo: null,
        book: bData,
        wallLabel: 'Bookshelf',
        slotNumber: bIdx + 1,
      });

      bookAnims.push({
        pivot: bookPivot,
        basePos,
        baseRot,
        coverPivot,
        hoverProgress: 0,
        pickProgress: 0,
      });
    });

    // Warm miniature reading light shining onto the 2 memory books
    const shelfSpotLight = new THREE.PointLight('#ffd97d', 0.95, 4.5);
    shelfSpotLight.position.set(0, 1.72, 0.35);
    bookshelfGroup.add(shelfSpotLight);

    scene.add(bookshelfGroup);

    // ==================== BUILD HANGING WALL PHOTO FRAMES & WIRED FAIRY LIGHTS ====================
    const slots = computeWallSlots(photos.length);
    const isDense = slots.length > 12;
    const frameScale = isDense ? 1.04 : 1.34;

    const backCardGeo = new THREE.BoxGeometry(1.32, 1.56, 0.04);
    const photoPlaneGeo = new THREE.PlaneGeometry(1.24, 1.48);
    const haloGeo = new THREE.PlaneGeometry(1.52, 1.76);
    const topBotBarGeo = new THREE.BoxGeometry(1.44, 0.08, 0.075);
    const sideBarGeo = new THREE.BoxGeometry(0.08, 1.64, 0.075);

    // Clear glowing LED clothespin clip materials & geometries (matching photo-clip string lights)
    const clipBodyGeo = new THREE.BoxGeometry(0.11, 0.24, 0.09);
    const clipBodyMat = new THREE.MeshStandardMaterial({
      color: '#fff6d6',
      emissive: '#ffb830',
      emissiveIntensity: 0.45,
      transparent: true,
      opacity: 0.85,
      roughness: 0.2,
    });
    const clipBulbGeo = new THREE.SphereGeometry(0.065, 10, 10);
    const clipBulbMat = new THREE.MeshBasicMaterial({ color: '#fff8c8' });
    const clipGlowGeo = new THREE.SphereGeometry(0.15, 12, 12);
    const clipGlowMat = new THREE.MeshBasicMaterial({
      color: '#ffca3a',
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    });

    const copperWireMat = new THREE.MeshStandardMaterial({
      color: '#d49a45',
      metalness: 0.72,
      roughness: 0.28,
      emissive: '#5a3608',
      emissiveIntensity: 0.25,
    });

    // Helper: string a draped catenary copper fairy wire between points with glowing LEDs
    const addFairyWireString = (anchors: THREE.Vector3[], sagAmount: number, bulbsPerSpan: number) => {
      for (let s = 0; s < anchors.length - 1; s++) {
        const a = anchors[s];
        const b = anchors[s + 1];
        const segPts: THREE.Vector3[] = [];
        const samples = 10;
        for (let k = 0; k <= samples; k++) {
          const t = k / samples;
          const pt = new THREE.Vector3().lerpVectors(a, b, t);
          pt.y -= Math.sin(t * Math.PI) * sagAmount;
          segPts.push(pt);
        }
        const curve = new THREE.CatmullRomCurve3(segPts);
        const wireTube = new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.014, 6, false), copperWireMat);
        scene.add(wireTube);

        for (let bIdx = 1; bIdx <= bulbsPerSpan; bIdx++) {
          const t = bIdx / (bulbsPerSpan + 1);
          const pos = curve.getPoint(t);
          const bulb = new THREE.Mesh(clipBulbGeo, clipBulbMat);
          bulb.scale.setScalar(0.75);
          bulb.position.copy(pos);
          bulb.position.y -= 0.03;
          const halo = new THREE.Mesh(clipGlowGeo, clipGlowMat);
          halo.scale.setScalar(0.8);
          halo.position.copy(bulb.position);
          scene.add(bulb, halo);
        }
      }
    };

    // Group frame clip attachment points by wall + row to run continuous catenary fairy wires
    const wireAnchorsByRow = new Map<string, THREE.Vector3[]>();

    slots.forEach((slot, idx) => {
      const photo = photos[idx] ?? null;
      const tex = makeFramedPhotoTexture(photo, idx + 1, accentColor);
      texturesToDispose.push(tex);

      const frameGroup = new THREE.Group();
      frameGroup.position.copy(slot.position);
      frameGroup.rotation.y = slot.rotationY;
      frameGroup.scale.setScalar(frameScale);

      // Highlight halo behind wooden frame
      const halo = new THREE.Mesh(haloGeo, haloMat);
      halo.position.z = -0.025;
      halo.visible = false;
      halo.name = 'highlightHalo';
      frameGroup.add(halo);

      // Frame backing + rendered canvas photo
      const backing = new THREE.Mesh(backCardGeo, trimMat);
      backing.position.z = 0;
      frameGroup.add(backing);

      const photoMesh = new THREE.Mesh(
        photoPlaneGeo,
        new THREE.MeshBasicMaterial({ map: tex }),
      );
      photoMesh.position.z = 0.024;
      frameGroup.add(photoMesh);

      // 4 molded wooden border bars
      const topRail = new THREE.Mesh(topBotBarGeo, woodFrameMat);
      topRail.position.set(0, 0.78, 0.035);
      const botRail = new THREE.Mesh(topBotBarGeo, woodFrameMat);
      botRail.position.set(0, -0.78, 0.035);
      const leftRail = new THREE.Mesh(sideBarGeo, woodFrameMat);
      leftRail.position.set(-0.68, 0, 0.035);
      const rightRail = new THREE.Mesh(sideBarGeo, woodFrameMat);
      rightRail.position.set(0.68, 0, 0.035);
      frameGroup.add(topRail, botRail, leftRail, rightRail);

      // Glowing clear LED clothespin clip gripping top center of the frame
      const clipBody = new THREE.Mesh(clipBodyGeo, clipBodyMat);
      clipBody.position.set(0, 0.87, 0.055);
      const clipBulb = new THREE.Mesh(clipBulbGeo, clipBulbMat);
      clipBulb.position.set(0, 0.96, 0.085);
      const clipGlow = new THREE.Mesh(clipGlowGeo, clipGlowMat);
      clipGlow.position.set(0, 0.96, 0.085);
      frameGroup.add(clipBody, clipBulb, clipGlow);

      scene.add(frameGroup);
      interactables.push(frameGroup);
      targetInfoMap.set(frameGroup, {
        id: photo?.id || `slot-${idx + 1}`,
        kind: 'frame',
        photo,
        wallLabel: slot.wallLabel,
        slotNumber: idx + 1,
      });

      // Record world-space top clip position for draped catenary wire
      const rowKey = `${slot.wallLabel}:${slot.position.y.toFixed(2)}`;
      const localAnchor = new THREE.Vector3(0, 1.0 * frameScale, 0.07 * frameScale);
      localAnchor.applyAxisAngle(new THREE.Vector3(0, 1, 0), slot.rotationY).add(slot.position);
      const list = wireAnchorsByRow.get(rowKey) ?? [];
      list.push(localAnchor);
      wireAnchorsByRow.set(rowKey, list);
    });

    // Draw continuous draped catenary fairy wires along each wall row of frames
    wireAnchorsByRow.forEach((pts, rowKey) => {
      const sorted = [...pts].sort((a, b) =>
        rowKey.startsWith('Back') ? a.x - b.x : a.z - b.z,
      );
      if (sorted.length < 2) return;
      const first = sorted[0];
      const last = sorted[sorted.length - 1];
      if (rowKey.startsWith('Back')) {
        sorted.unshift(new THREE.Vector3(-6.15, first.y + 0.34, first.z));
        sorted.push(new THREE.Vector3(6.15, last.y + 0.34, last.z));
      } else {
        const wallX = first.x;
        sorted.unshift(new THREE.Vector3(wallX, first.y + 0.34, -5.7));
        sorted.push(new THREE.Vector3(wallX, last.y + 0.34, 5.2));
      }
      addFairyWireString(sorted, 0.16, 2);
    });

    // Warm overhead fairy-light glow fill for walls
    const warmBackLight = new THREE.PointLight('#ffd275', 0.9, 14);
    warmBackLight.position.set(0, 3.4, -3.8);
    scene.add(warmBackLight);

    // ==================== CONTROLS & HOVER RAYCASTING ====================
    let yaw = 0;
    let pitch = -0.02;
    let isDraggingLook = false;
    let pointerDownPos = { x: 0, y: 0 };
    let lastPointerPos = { x: 0, y: 0 };
    let movedDuringDrag = false;
    const keys = new Set<string>();

    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    let hoveredFrame: THREE.Object3D | null = null;

    const setHighlight = (obj: THREE.Object3D | null, active: boolean) => {
      if (!obj) return;
      const info = targetInfoMap.get(obj);
      if (info?.kind === 'book') {
        obj.scale.setScalar(active ? 1.09 : 1);
      } else {
        obj.scale.setScalar(active ? frameScale * 1.1 : frameScale);
      }
      const halo = obj.getObjectByName('highlightHalo');
      if (halo) halo.visible = active;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      keys.add(e.key.toLowerCase());
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keys.delete(e.key.toLowerCase());
    };

    const onPointerDown = (e: PointerEvent) => {
      isDraggingLook = true;
      movedDuringDrag = false;
      pointerDownPos = { x: e.clientX, y: e.clientY };
      lastPointerPos = { x: e.clientX, y: e.clientY };
    };

    const onPointerMove = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      const localX = e.clientX - rect.left;
      const localY = e.clientY - rect.top;
      pointerNdc.x = (localX / rect.width) * 2 - 1;
      pointerNdc.y = -(localY / rect.height) * 2 + 1;

      if (isDraggingLook) {
        const totalDx = e.clientX - pointerDownPos.x;
        const totalDy = e.clientY - pointerDownPos.y;
        const stepX = e.clientX - lastPointerPos.x;
        const stepY = e.clientY - lastPointerPos.y;
        lastPointerPos = { x: e.clientX, y: e.clientY };
        if (Math.abs(totalDx) > 4 || Math.abs(totalDy) > 4) movedDuringDrag = true;
        yaw += stepX * 0.0048;
        pitch = Math.max(-0.55, Math.min(0.68, pitch - stepY * 0.004));
        cameraGoalRef.current = null;
      }

      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(interactables, true);
      let hitTarget: THREE.Object3D | null = null;
      for (const h of hits) {
        let obj: THREE.Object3D | null = h.object;
        while (obj && !targetInfoMap.has(obj)) obj = obj.parent;
        if (obj) {
          hitTarget = obj;
          break;
        }
      }

      if (hoveredFrame && hoveredFrame !== hitTarget) {
        setHighlight(hoveredFrame, false);
      }

      if (hitTarget) {
        if (hoveredFrame !== hitTarget) {
          setHighlight(hitTarget, true);
          const info = targetInfoMap.get(hitTarget) ?? null;
          setInspected(info);
        }
        setHoverScreenPos({ x: localX, y: localY });
      } else if (hoveredFrame) {
        hoveredFrame = null;
        setInspected(null);
        setHoverScreenPos(null);
      }
      hoveredFrame = hitTarget;
    };

    const onPointerLeave = () => {
      if (hoveredFrame) setHighlight(hoveredFrame, false);
      hoveredFrame = null;
      setInspected(null);
      setHoverScreenPos(null);
    };

    const onPointerUp = (e: PointerEvent) => {
      const wasClick =
        !movedDuringDrag && Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y) < 8;
      isDraggingLook = false;
      if (!wasClick) return;

      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(interactables, true);
      if (hits.length === 0) {
        // Follow-touch walk: tap anywhere on the tiled floor or rug to glide smoothly there
        const floorHits = raycaster.intersectObjects([floor, rug], false);
        if (floorHits.length > 0) {
          const pt = floorHits[0].point;
          cameraGoalRef.current = {
            x: Math.max(-5.0, Math.min(5.0, pt.x)),
            y: camera.position.y,
            z: Math.max(-4.4, Math.min(4.7, pt.z)),
            yaw,
            pitch,
          };
        }
        return;
      }

      let obj: THREE.Object3D | null = hits[0].object;
      while (obj && !targetInfoMap.has(obj)) obj = obj.parent;
      if (!obj) return;
      const info = targetInfoMap.get(obj);
      if (!info) return;

      if (info.kind === 'book' && info.book) {
        const pickedIdx = bookAnims.findIndex((b) => b.pivot === obj);
        if (pickedIdx >= 0 && pickingBookIdx === null) {
          if (reducedMotion) {
            setOpenBook(info.book);
          } else {
            pickingBookIdx = pickedIdx;
            pickingElapsed = 0;
          }
        }
        return;
      }

      if (info.photo && onOpenLightboxRef.current) {
        onOpenLightboxRef.current(info.photo.id);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerleave', onPointerLeave);
    window.addEventListener('pointerup', onPointerUp);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 960;
      const h = container.clientHeight || 480;
      const nextAspect = w / Math.max(1, h);
      camera.fov = nextAspect < 0.9 ? 72 : 58;
      camera.aspect = nextAspect;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onResize);
    const resizeObserver =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onResize) : null;
    resizeObserver?.observe(container);

    let rafId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      rafId = window.requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);

      const moveSpeed = 3.8 * dt;
      const joy = touchVectorRef.current;
      const forwardX = -Math.sin(yaw);
      const forwardZ = -Math.cos(yaw);
      const rightX = Math.cos(yaw);
      const rightZ = -Math.sin(yaw);

      if (keys.has('w') || keys.has('arrowup')) {
        camera.position.x += forwardX * moveSpeed;
        camera.position.z += forwardZ * moveSpeed;
        cameraGoalRef.current = null;
      }
      if (keys.has('s') || keys.has('arrowdown')) {
        camera.position.x -= forwardX * moveSpeed;
        camera.position.z -= forwardZ * moveSpeed;
        cameraGoalRef.current = null;
      }
      if (keys.has('a') || keys.has('arrowleft')) {
        camera.position.x -= rightX * moveSpeed;
        camera.position.z -= rightZ * moveSpeed;
        cameraGoalRef.current = null;
      }
      if (keys.has('d') || keys.has('arrowright')) {
        camera.position.x += rightX * moveSpeed;
        camera.position.z += rightZ * moveSpeed;
        cameraGoalRef.current = null;
      }
      if (Math.abs(joy.x) > 0.08 || Math.abs(joy.y) > 0.08) {
        camera.position.x += (forwardX * joy.y + rightX * joy.x) * moveSpeed;
        camera.position.z += (forwardZ * joy.y + rightZ * joy.x) * moveSpeed;
        cameraGoalRef.current = null;
      }

      const goal = cameraGoalRef.current;
      if (goal) {
        const lerpRate = reducedMotion ? 1 : 0.1;
        camera.position.x = THREE.MathUtils.lerp(camera.position.x, goal.x, lerpRate);
        camera.position.y = THREE.MathUtils.lerp(camera.position.y, goal.y, lerpRate);
        camera.position.z = THREE.MathUtils.lerp(camera.position.z, goal.z, lerpRate);
        yaw = THREE.MathUtils.lerp(yaw, goal.yaw, lerpRate);
        pitch = THREE.MathUtils.lerp(pitch, goal.pitch, lerpRate);
        if (Math.hypot(camera.position.x - goal.x, camera.position.z - goal.z) < 0.05) {
          cameraGoalRef.current = null;
        }
      }

      camera.position.x = Math.max(-5.1, Math.min(5.1, camera.position.x));
      camera.position.z = Math.max(-4.5, Math.min(4.8, camera.position.z));

      const euler = new THREE.Euler(pitch, yaw, 0, 'YXZ');
      camera.quaternion.setFromEuler(euler);

      // Animate book shelf hover pull-out & pick-up opening motion
      bookAnims.forEach((b, idx) => {
        const isHovered = hoveredFrame === b.pivot;
        const targetHover = isHovered && pickingBookIdx === null ? 1 : 0;
        b.hoverProgress += (targetHover - b.hoverProgress) * 0.16;

        if (pickingBookIdx === idx) {
          pickingElapsed += dt;
          const t = Math.min(1, pickingElapsed / 0.42);
          const ease = 1 - Math.pow(1 - t, 3);
          b.pivot.position.set(
            b.basePos.x * (1 - ease * 0.65),
            b.basePos.y + ease * 0.34,
            b.basePos.z + ease * 0.56,
          );
          b.pivot.rotation.set(
            THREE.MathUtils.lerp(b.baseRot.x, -0.58, ease),
            THREE.MathUtils.lerp(b.baseRot.y, 0, ease),
            0,
          );
          b.coverPivot.rotation.y = -ease * 1.45;
          b.pivot.scale.setScalar(1 + ease * 0.28);

          if (t >= 1) {
            const bookToOpen = roomBooksRef.current[idx];
            pickingBookIdx = null;
            pickingElapsed = 0;
            // Reset shelf book cleanly right as reader opens
            b.pivot.position.copy(b.basePos);
            b.pivot.rotation.copy(b.baseRot);
            b.coverPivot.rotation.y = 0;
            b.pivot.scale.setScalar(1);
            if (bookToOpen) setOpenBook(bookToOpen);
          }
        } else {
          b.pivot.position.set(
            b.basePos.x,
            b.basePos.y + b.hoverProgress * 0.04,
            b.basePos.z + b.hoverProgress * 0.1,
          );
          b.pivot.rotation.set(b.baseRot.x - b.hoverProgress * 0.08, b.baseRot.y, 0);
          b.coverPivot.rotation.y = -b.hoverProgress * 0.18;
        }
      });

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerleave', onPointerLeave);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onResize);
      resizeObserver?.disconnect();

      texturesToDispose.forEach((t) => t.dispose());
      scene.traverse((obj) => {
        const m = obj as THREE.Mesh;
        if (m.geometry) m.geometry.dispose();
        if (Array.isArray(m.material)) {
          m.material.forEach((mat) => mat.dispose());
        } else if (m.material) {
          m.material.dispose();
        }
      });
      renderer.dispose();
    };
  }, [expanded, roomKey, roomNumber, roomTitle, roomSubtitle, accentColor, photoSignature, reducedMotion]);

  return (
    <section
      aria-label={`3D Gallery of ${roomTitle}`}
      className="ink-card overflow-hidden rounded-3xl bg-[#fff8ec]"
    >
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#0e0e2c] bg-white px-4 py-3 sm:px-5">
        <div className="flex items-center gap-2.5">
          <span
            className="flex h-8 w-8 items-center justify-center rounded-xl border-2 border-[#0e0e2c] text-[#0e0e2c]"
            style={{ backgroundColor: accentColor }}
          >
            <Eye className="h-4 w-4" />
          </span>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-display text-sm font-extrabold text-[#0e0e2c] sm:text-base">
                3D Room Gallery · Hanging Wall Frames
              </span>
              <span className="rounded-full border border-[#0e0e2c] bg-[#fff3b0] px-2 py-0.5 font-mono text-[10px] font-extrabold text-[#0e0e2c]">
                {photos.length} {photos.length === 1 ? 'Photo' : 'Photos'} Hung
              </span>
            </div>
            <p className="text-[11px] font-semibold text-[#4b4b63]">
              Drag to look around · WASD to walk · Hover any hanging frame for details · Click to zoom
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {expanded && (
            <>
              {(
                [
                  { id: 'center', label: 'Center' },
                  { id: 'left', label: 'Left Wall' },
                  { id: 'back', label: 'Back Wall' },
                  { id: 'right', label: 'Right Wall' },
                  { id: 'bookshelf', label: 'Bookshelf' },
                ] as const
              ).map((btn) => (
                <button
                  key={btn.id}
                  type="button"
                  onClick={() => focusWall(btn.id)}
                  className={`ink-pill rounded-full px-3 py-1 text-[11px] font-extrabold text-[#0e0e2c] ${
                    wallFocus === btn.id ? 'bg-[#ffd93b]' : 'bg-[#fff8ec]'
                  }`}
                >
                  {btn.label}
                </button>
              ))}
            </>
          )}

          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className="ink-pill inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 text-[11px] font-extrabold text-[#0e0e2c]"
          >
            {expanded ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
            {expanded ? 'Hide 3D Room' : 'Open 3D Room'}
          </button>
        </div>
      </div>

      {/* 3D Canvas Viewport */}
      {expanded && (
          <div
            className="relative h-[min(60dvh,420px)] w-full touch-none select-none sm:h-[500px] max-sm:landscape:h-[78dvh]"
            style={{
              cursor:
                inspected?.kind === 'book' || inspected?.photo ? 'pointer' : 'grab',
            }}
          >
            <div ref={mountRef} className="h-full w-full touch-none" />

            <MobileMovePad
              touchVectorRef={touchVectorRef}
              className="absolute bottom-3 left-3 z-20"
            />

            {/* Quick Pick-Book Shelf Pill on Top-Left of Canvas */}
            <div className="absolute left-3 top-3 z-20 flex flex-wrap items-center gap-1.5">
              {roomBooks.map((bk) => (
                <button
                  key={bk.id}
                  type="button"
                  onClick={() => setOpenBook(bk)}
                  className="ink-pill inline-flex items-center gap-1.5 rounded-full bg-[#fff8ec]/95 px-3 py-1 text-[11px] font-extrabold text-[#0e0e2c]"
                >
                  <BookOpen className="h-3.5 w-3.5" style={{ color: bk.coverColor }} />
                  <span>{bk.volumeLabel}</span>
                </button>
              ))}
            </div>

            {/* Live Cursor Hover Details Popup */}
            {inspected && hoverScreenPos && (
              <div
                className="ink-card pointer-events-none absolute z-30 w-60 rounded-2xl bg-white/95 p-3 backdrop-blur-md transition-transform duration-75 sm:w-64"
                style={{
                  left: Math.min(
                    Math.max(12, hoverScreenPos.x + 12),
                    Math.max(12, (mountRef.current?.clientWidth || 360) - 256),
                  ),
                  top: Math.max(12, hoverScreenPos.y - 16),
                }}
              >
                {inspected.kind === 'book' && inspected.book ? (
                  <div>
                    <span className="inline-block rounded-full border border-[#0e0e2c] bg-[#ffd93b] px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wider text-[#0e0e2c]">
                      {inspected.book.volumeLabel} · Memory Shelf
                    </span>
                    <div className="mt-1 font-display text-sm font-extrabold text-[#0e0e2c]">
                      {inspected.book.title}
                    </div>
                    <p className="mt-0.5 text-[11px] font-medium text-[#4b4b63]">
                      {inspected.book.pages.length} memory spreads inside (Photo + Info &amp; Tags)
                    </p>
                    <div className="mt-1.5 inline-flex items-center gap-1 text-[10px] font-extrabold text-[#15803d]">
                      <BookOpen className="h-3 w-3" />
                      Click book to pick up &amp; read
                    </div>
                  </div>
                ) : inspected.photo ? (
                <div className="flex items-start gap-2.5">
                  <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl border-2 border-[#0e0e2c] bg-[#fff8ec]">
                    <ProgressiveImage
                      src={inspected.photo.src}
                      alt={inspected.photo.title}
                      width={80}
                      height={80}
                      fallbackName={inspected.photo.title}
                      className="h-full w-full"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <span className="inline-block rounded-full border border-[#0e0e2c] bg-[#ffd93b] px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wider text-[#0e0e2c]">
                      {inspected.wallLabel} · #{inspected.slotNumber}
                    </span>
                    <div className="mt-1 truncate font-display text-sm font-extrabold text-[#0e0e2c]">
                      {inspected.photo.title}
                    </div>
                    {inspected.photo.meta && (
                      <div className="truncate font-mono text-[10px] font-bold text-[#4b4b63]">
                        {inspected.photo.meta}
                      </div>
                    )}
                    {inspected.photo.caption && (
                      <p className="mt-1 line-clamp-2 text-[11px] font-medium text-[#0e0e2c]/90">
                        {inspected.photo.caption}
                      </p>
                    )}
                    <div className="mt-1 inline-flex items-center gap-1 text-[10px] font-extrabold text-[#15803d]">
                      <Sparkles className="h-3 w-3" />
                      Click frame to view full photo
                    </div>
                  </div>
                </div>
              ) : (
                <div>
                  <span className="inline-block rounded-full border border-[#0e0e2c] bg-[#fff3b0] px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wider text-[#0e0e2c]">
                    {inspected.wallLabel} · Frame #{inspected.slotNumber}
                  </span>
                  <div className="mt-1 font-display text-sm font-extrabold text-[#0e0e2c]">
                    Empty Hanging Frame
                  </div>
                  <p className="mt-0.5 text-[11px] font-medium text-[#4b4b63]">
                    Add a photo in the uploader below to hang it inside this wooden wall frame.
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Open Hardcover Memory Book Modal (Left: Photo, Right: Notes & Tags) */}
      <MemoryBookReaderModal
        book={openBook}
        onClose={() => setOpenBook(null)}
        onZoomImage={(id) => onOpenLightboxRef.current?.(id)}
      />
    </section>
  );
}
