import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import { Link } from 'react-router-dom';
import * as THREE from 'three';
import {
  ArrowLeft,
  BookOpen,
  Eye,
  Film,
  Maximize2,
  Minimize2,
  Power,
  RotateCcw,
  Sparkles,
  Tv,
  Upload,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { ProgressiveImage } from '@/components/common/ProgressiveImage';
import { MobileMovePad } from '@/components/common/MobileMovePad';
import { GROUP_PHOTOS } from '@/data/groupPhotos';
import { SIGNATURE_DAY_FOOD_ENTRIES } from '@/data/signatureDay';
import {
  MemoryBookReaderModal,
  type BookChapterTab,
  type BookMemoryPage,
  type MemoryBookData,
} from './MemoryBookReaderModal';
import {
  buildAllMemberBookPages,
  buildBrassChandelier,
  buildInteractiveBookshelf,
  buildRealisticLoungeSet,
} from './architecturalInterior';
import {
  buildBotanicalPlant,
  createHardwoodTextures,
  createPlasterTextures,
  createPorcelainTileTextures,
} from '@/lib/pbrTextures';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { normalizeMemorySrc } from './SharedGroupMemoriesSection';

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
  layout?: 'full' | 'card';
  onOpenLightbox?: (id: string) => void;
}

type WallFocus = 'center' | 'left' | 'back' | 'right' | 'bookshelf';

interface FrameTargetInfo {
  id: string;
  kind?: 'frame' | 'book' | 'tv' | 'projector' | 'screen';
  photo: Room3DPhotoItem | null;
  book?: MemoryBookData;
  wallLabel:
    | 'Left Wall'
    | 'Back Wall'
    | 'Right Wall'
    | 'Front Wall'
    | 'Bookshelf'
    | 'Main Stage'
    | 'Ceiling Gallery'
    | 'Projection Booth'
    | 'Cinema Screen';
  slotNumber: number;
}

interface WallSlotSpec {
  wallLabel: 'Left Wall' | 'Back Wall' | 'Right Wall' | 'Front Wall';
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

function makeSignatureCenterSignTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;

  const draw = (shirtImg?: HTMLImageElement) => {
    // Matte pearl-ivory center backdrop with soft warm upward glow
    ctx.fillStyle = '#fbf7ee';
    ctx.fillRect(0, 0, 640, 1024);

    const glow = ctx.createRadialGradient(320, 960, 20, 320, 880, 560);
    glow.addColorStop(0, 'rgba(255, 226, 152, 0.42)');
    glow.addColorStop(1, 'rgba(255, 226, 152, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 260, 640, 764);

    // Scalloped espresso-taupe & metallic-gold outer wave trim matching venue arch
    ctx.strokeStyle = '#78624a';
    ctx.lineWidth = 14;
    ctx.beginPath();
    for (let y = 32; y <= 992; y += 8) {
      const x = 34 + Math.sin((y / 992) * Math.PI * 12) * 14;
      if (y === 32) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    ctx.beginPath();
    for (let y = 32; y <= 992; y += 8) {
      const x = 606 - Math.sin((y / 992) * Math.PI * 12) * 14;
      if (y === 32) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    ctx.strokeStyle = '#c8a24b';
    ctx.lineWidth = 5;
    ctx.strokeRect(54, 42, 532, 940);

    // Crisp 2K23 - 27 + AIDS_B Typography cleanly above T-Shirt showcase
    ctx.fillStyle = '#241e19';
    ctx.textAlign = 'center';
    ctx.font = 'italic bold 64px Georgia, serif';
    ctx.fillText('Signature Day', 320, 168);

    ctx.font = 'bold 48px Georgia, serif';
    ctx.fillText('2K23 – 27', 320, 232);

    ctx.fillStyle = '#785a22';
    ctx.font = 'bold 40px "Plus Jakarta Sans", monospace';
    ctx.fillText('AIDS-B', 320, 294);

    ctx.strokeStyle = '#c8a24b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(190, 320);
    ctx.lineTo(450, 320);
    ctx.stroke();

    // Framed Batch Collage T-Shirt Showcase below AIDS-B
    const sx = 112;
    const sy = 346;
    const sw = 416;
    const sh = 590;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(sx, sy, sw, sh);

    if (shirtImg) {
      const scale = Math.max(sw / shirtImg.width, sh / shirtImg.height);
      const dw = shirtImg.width * scale;
      const dh = shirtImg.height * scale;
      ctx.save();
      ctx.beginPath();
      ctx.rect(sx, sy, sw, sh);
      ctx.clip();
      ctx.drawImage(shirtImg, sx + (sw - dw) / 2, sy + (sh - dh) / 2, dw, dh);
      ctx.restore();
    } else {
      ctx.fillStyle = '#f3ece0';
      ctx.fillRect(sx, sy, sw, sh);
    }

    ctx.strokeStyle = '#c8a24b';
    ctx.lineWidth = 6;
    ctx.strokeRect(sx, sy, sw, sh);
    ctx.strokeStyle = '#78624a';
    ctx.lineWidth = 2;
    ctx.strokeRect(sx - 6, sy - 6, sw + 12, sh + 12);
  };

  draw();
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;

  const img = new Image();
  img.onload = () => {
    draw(img);
    tex.needsUpdate = true;
  };
  img.src = '/photos/signature-day/thumbnails/sig-day-17.jpg';
  return tex;
}

function makeCakeTopperPlaqueTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = '#d4af37';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(128, 128, 114, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#241e19';
  ctx.textAlign = 'center';
  ctx.save();
  ctx.translate(128, 128);
  ctx.rotate(-0.18);
  ctx.font = 'italic bold 30px Georgia, serif';
  ctx.fillText('Class', 0, -28);
  ctx.font = 'bold 24px Georgia, serif';
  ctx.fillText('OF', 0, 4);
  ctx.font = 'italic bold 30px Georgia, serif';
  ctx.fillText('AI&DS - B', 0, 42);
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeFullOfMemoriesHeaderTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 384;
  canvas.height = 192;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#191b20';
  ctx.fillRect(0, 0, 384, 192);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.font = 'italic bold 48px Georgia, serif';
  ctx.fillText('Full Of', 192, 82);
  ctx.font = 'italic bold 56px Georgia, serif';
  ctx.fillText('Memories', 192, 150);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function computeWallSlots(
  photoCount: number,
  wallMode: 'default' | 'signature-day' | 'cinema' = 'default',
): WallSlotSpec[] {
  const slots: WallSlotSpec[] = [];

  if (wallMode === 'cinema') {
    // Cinema Theatre: zero photo frames inside theatre walls
    return slots;
  }

  if (wallMode === 'signature-day') {
    // Signature Day Room: Back wall hosts the 2K23-27 Stage; place all frames cleanly
    // in unobstructed bays across Left, Right, and Front walls (18 spacious wall frames; batch series hang on ceiling)
    const yLevels = [3.18, 1.72];
    const sideZs = [-0.6, 1.85, 4.3];
    const frontXs = [-3.6, 0, 3.6];

    for (const y of yLevels) {
      for (const z of sideZs) {
        slots.push({
          wallLabel: 'Left Wall',
          position: new THREE.Vector3(-6.28, y, z),
          rotationY: Math.PI / 2,
        });
      }
      for (const z of sideZs) {
        slots.push({
          wallLabel: 'Right Wall',
          position: new THREE.Vector3(6.28, y, z),
          rotationY: -Math.PI / 2,
        });
      }
      for (const x of frontXs) {
        slots.push({
          wallLabel: 'Front Wall',
          position: new THREE.Vector3(x, y, 5.78),
          rotationY: Math.PI,
        });
      }
    }
    return slots;
  }

  const needTwoRows = photoCount > 12;
  const colsSide = photoCount <= 9 ? 3 : photoCount <= 12 ? 4 : photoCount <= 18 ? 3 : 4;
  const colsBack = photoCount <= 9 ? 3 : photoCount <= 12 ? 4 : photoCount <= 18 ? 3 : 4;

  const yLevels = needTwoRows ? [3.16, 1.32] : [2.18];

  // Order slots: Back center first, then Left, Right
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
  layout = 'full',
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
  const isBookOpenRef = useRef(false);
  isBookOpenRef.current = Boolean(openBook);

  const [isMobileView, setIsMobileView] = useState(() => {
    if (typeof window === 'undefined') return false;
    const coarse = window.matchMedia?.('(pointer: coarse)').matches;
    return window.innerWidth < 768 || Boolean(coarse && window.innerWidth < 1024);
  });
  const isMobileCinema = isMobileView && roomKey === 'terrace';

  useEffect(() => {
    const updateMobileFlag = () => {
      const coarse = window.matchMedia?.('(pointer: coarse)').matches;
      setIsMobileView(window.innerWidth < 768 || Boolean(coarse && window.innerWidth < 1024));
    };
    window.addEventListener('resize', updateMobileFlag);
    window.addEventListener('orientationchange', updateMobileFlag);
    return () => {
      window.removeEventListener('resize', updateMobileFlag);
      window.removeEventListener('orientationchange', updateMobileFlag);
    };
  }, []);

  const [tvOn, setTvOn] = useState(() => roomKey !== 'terrace');
  const [tvMuted, setTvMuted] = useState(true);
  const [mobileBootReady, setMobileBootReady] = useState(false);
  const [mobileEnded, setMobileEnded] = useState(false);
  const [customVideoUrl, setCustomVideoUrl] = useState<string | null>(null);
  const [customVideoName, setCustomVideoName] = useState<string | null>(
    roomKey === 'signature-day'
      ? 'Signature Day 2K23–27 Video'
      : roomKey === 'terrace'
        ? 'AIDS-B Memories Screening'
        : null,
  );
  const tvOnRef = useRef(tvOn);
  tvOnRef.current = tvOn;
  const tvVideoRef = useRef<HTMLVideoElement | null>(null);
  const tvObjectUrlRef = useRef<string | null>(null);
  const customVideoNameRef = useRef<string | null>(customVideoName);
  customVideoNameRef.current = customVideoName;

  const activeVideoSrc =
    customVideoUrl ??
    (roomKey === 'terrace'
      ? '/videos/aids-b-regd-order.mp4'
      : roomKey === 'signature-day'
        ? '/videos/signature-day.mp4'
        : undefined);

  useEffect(() => {
    setTvOn(roomKey !== 'terrace');
    setMobileBootReady(false);
    setMobileEnded(false);
    setCustomVideoUrl(null);
    if (roomKey === 'signature-day') {
      setCustomVideoName('Signature Day 2K23–27 Video');
    } else if (roomKey === 'terrace') {
      setCustomVideoName('AIDS-B Memories Screening');
    } else {
      setCustomVideoName(null);
    }
  }, [roomKey]);

  useEffect(() => {
    if (!isMobileCinema || !tvOn) {
      setMobileBootReady(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setMobileBootReady(true);
    }, 1150);
    return () => window.clearTimeout(timer);
  }, [isMobileCinema, tvOn]);

  useEffect(() => {
    const video = tvVideoRef.current;
    if (!video || !activeVideoSrc) return;
    video.muted = tvMuted;
    if (tvOn) {
      video.play().catch(() => {
        video.muted = true;
        setTvMuted(true);
        video.play().catch(() => {});
      });
    } else {
      video.pause();
    }
  }, [activeVideoSrc, tvOn, tvMuted]);

  const toggleTvPower = (preferSoundOnTurnOn = true) => {
    const next = !tvOn;
    setMobileEnded(false);
    setMobileBootReady(false);
    const vid = tvVideoRef.current;
    if (vid) {
      if (next) {
        if (preferSoundOnTurnOn) {
          vid.muted = false;
          setTvMuted(false);
        }
        try {
          vid.currentTime = 0;
        } catch {
          // ignore if metadata still loading
        }
        vid.play().catch(() => {
          vid.muted = true;
          setTvMuted(true);
          vid.play().catch(() => {});
        });
      } else {
        vid.pause();
      }
    }
    setTvOn(next);
  };

  const handleReplayMobileCinema = () => {
    setMobileEnded(false);
    const vid = tvVideoRef.current;
    if (vid) {
      try {
        vid.currentTime = 0;
      } catch {
        // ignore
      }
      vid.play().catch(() => {});
    }
  };

  useEffect(() => {
    return () => {
      if (tvObjectUrlRef.current) {
        URL.revokeObjectURL(tvObjectUrlRef.current);
        tvObjectUrlRef.current = null;
      }
    };
  }, []);

  const handleUploadTvVideo = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (tvObjectUrlRef.current) {
      URL.revokeObjectURL(tvObjectUrlRef.current);
    }
    const nextUrl = URL.createObjectURL(file);
    tvObjectUrlRef.current = nextUrl;
    setCustomVideoUrl(nextUrl);
    setCustomVideoName(file.name);
    setTvMuted(false);
    setTvOn(true);
    window.setTimeout(() => {
      const vid = tvVideoRef.current;
      if (vid) {
        vid.muted = false;
        vid.play().catch(() => {
          vid.muted = true;
          setTvMuted(true);
          vid.play().catch(() => {});
        });
      }
    }, 30);
    e.target.value = '';
  };

  const onOpenLightboxRef = useRef(onOpenLightbox);
  onOpenLightboxRef.current = onOpenLightbox;

  // Include class Group Photos on walls & books across rooms EXCEPT Special Guests & Trips
  const effectivePhotos = useMemo<Room3DPhotoItem[]>(() => {
    const seenIds = new Set<string>();
    const seenSrcs = new Set<string>();
    const deduped: Room3DPhotoItem[] = [];

    const pushUnique = (item: Room3DPhotoItem) => {
      const srcKey = normalizeMemorySrc(item.src);
      if (seenIds.has(item.id) || (srcKey && seenSrcs.has(srcKey))) return;
      seenIds.add(item.id);
      if (srcKey) seenSrcs.add(srcKey);
      deduped.push(item);
    };

    photos.forEach(pushUnique);

    if (
      roomKey === 'special-guests' ||
      roomKey === 'trips' ||
      roomKey === 'signature-day' ||
      roomKey === 'terrace'
    ) {
      return deduped;
    }

    for (const g of GROUP_PHOTOS) {
      pushUnique({
        id: g.id,
        src: g.thumbnail || g.full,
        title: g.title,
        caption: g.caption,
        meta: [g.event, g.year].filter(Boolean).join(' · '),
      });
    }
    return deduped;
  }, [photos, roomKey]);

  // Build 2 curated Memory Books populated with unique photos, stories & tags
  const roomBooks = useMemo<MemoryBookData[]>(() => {
    const roomPages: BookMemoryPage[] = effectivePhotos.map((p, idx) => {
      const isMissing = p.src.endsWith('.svg');
      return {
        id: p.id,
        title: p.title,
        chapter: roomKey === 'signature-day' ? 'Stage & Series' : undefined,
        image: isMissing ? undefined : p.src,
        isMissingPhoto: isMissing,
        regNo: roomKey === 'special-guests' && p.id.startsWith('23B') ? p.id : undefined,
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
      };
    });

    let bookChapters: BookChapterTab[] | undefined;
    if (roomKey === 'signature-day' && SIGNATURE_DAY_FOOD_ENTRIES.length > 0) {
      const mainCount = roomPages.length;
      const foodPages: BookMemoryPage[] = SIGNATURE_DAY_FOOD_ENTRIES.map((f, idx) => ({
        id: f.id,
        title: f.name,
        chapter: 'Food',
        image: f.photo?.thumbnail || f.photo?.full,
        isMissingPhoto: false,
        caption: f.note || 'Signature Day Feast',
        story:
          f.note ||
          'Sharing biryani, snacks, ice cream and endless laughter together on Signature Day.',
        subtitle: `Food Chapter · Plate #${idx + 1}`,
        tags: ['Food', 'SignatureDay', 'Feast', 'SRKR-AIDS-B', `Plate-${mainCount + idx + 1}`],
        accent: '#f59e0b',
      }));
      roomPages.push(...foodPages);
      bookChapters = [
        { id: 'stage-series', label: 'Stage & Series', startIndex: 0, count: mainCount },
        { id: 'food', label: 'Food', startIndex: mainCount, count: foodPages.length },
      ];
    }

    if (roomPages.length === 0) {
      roomPages.push({
        id: `${roomKey}-awaiting`,
        title: `${roomTitle} · Frames Ready`,
        caption: 'Empty gallery frames awaiting trip photographs',
        story:
          'All hanging frames on the room walls are empty and ready — add your trip photographs below whenever you are ready!',
        subtitle: `Room ${roomNumber} · ${roomSubtitle}`,
        tags: [roomKey, 'Frames-Ready', 'SRKR-AIDS-B'],
        accent: accentColor,
      });
    }

    const roomPageSrcs = new Set(
      roomPages.map((p) => normalizeMemorySrc(p.image)).filter(Boolean),
    );
    const specialGuestIds = new Set(photos.map((p) => p.id.toUpperCase()));

    const dedupedGroupPages: BookMemoryPage[] = [];
    const seenGroupSrcs = new Set<string>();
    for (const g of GROUP_PHOTOS) {
      const srcKey = normalizeMemorySrc(g.full || g.thumbnail);
      if (seenGroupSrcs.has(srcKey)) continue;
      // Avoid repeating Book I Signature Day images inside Book II
      if (roomKey === 'signature-day' && roomPageSrcs.has(srcKey)) continue;
      seenGroupSrcs.add(srcKey);
      dedupedGroupPages.push({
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
      });
    }

    const batchAlbumPages: BookMemoryPage[] =
      roomKey === 'special-guests'
        ? buildAllMemberBookPages().filter(
            (m) => m.regNo && specialGuestIds.has(m.regNo.toUpperCase()),
          )
        : [...dedupedGroupPages, ...buildAllMemberBookPages()];

    return [
      {
        id: `${roomKey}-chronicle`,
        volumeLabel: 'Book I',
        title: `${roomTitle} Chronicle`,
        subtitle: `Room ${roomNumber} Archive`,
        coverColor: '#283585',
        spineColor: '#1a235e',
        accentHex: accentColor,
        chapters: bookChapters,
        pages: roomPages,
      },
      {
        id: `${roomKey}-batch-album`,
        volumeLabel: 'Book II',
        title:
          roomKey === 'special-guests'
            ? 'Special Guests Portraits'
            : 'AIDS-B Class Almanac',
        subtitle:
          roomKey === 'special-guests'
            ? '23B91A5473 – 23B91A5489'
            : 'Group Photos & All Friends',
        coverColor: '#7d2242',
        spineColor: '#56152c',
        accentHex: '#ffd93b',
        pages: batchAlbumPages,
      },
    ];
  }, [accentColor, effectivePhotos, photos, roomKey, roomNumber, roomSubtitle, roomTitle]);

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
    () => effectivePhotos.map((p) => `${p.id}:${p.src}:${p.title}`).join('|'),
    [effectivePhotos],
  );

  const focusWall = (focus: WallFocus) => {
    setWallFocus(focus);
    if (focus === 'center') {
      cameraGoalRef.current = {
        x: 0,
        y: 1.78,
        z: roomKey === 'terrace' ? 4.45 : 3.9,
        yaw: 0,
        pitch: -0.02,
      };
    } else if (focus === 'left') {
      cameraGoalRef.current = { x: -1.1, y: 1.85, z: -0.2, yaw: Math.PI / 2, pitch: 0.02 };
    } else if (focus === 'right') {
      cameraGoalRef.current = { x: 1.1, y: 1.85, z: -0.2, yaw: -Math.PI / 2, pitch: 0.02 };
    } else if (focus === 'back') {
      cameraGoalRef.current = {
        x: 0,
        y: 1.85,
        z: roomKey === 'terrace' ? -0.35 : -0.8,
        yaw: 0,
        pitch: 0.04,
      };
    } else if (focus === 'bookshelf') {
      cameraGoalRef.current =
        roomKey === 'signature-day'
          ? { x: 2.35, y: 1.62, z: -0.95, yaw: -0.82, pitch: -0.1 }
          : roomKey === 'terrace'
            ? { x: 3.1, y: 1.62, z: 1.9, yaw: -0.78, pitch: -0.12 }
            : { x: 1.55, y: 1.62, z: -0.65, yaw: -0.62, pitch: -0.12 };
    }
  };

  useEffect(() => {
    if (!expanded || isMobileCinema) return;
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || 560;
    const initialAspect = width / Math.max(1, height);

    const scene = new THREE.Scene();
    const isCinemaVenue = roomKey === 'terrace';
    const isSignatureVenue = roomKey === 'signature-day';
    scene.background = new THREE.Color(
      isCinemaVenue ? '#100d17' : isSignatureVenue ? '#f7f5f0' : '#f4efe4',
    );
    scene.fog = new THREE.FogExp2(
      isCinemaVenue ? '#100d17' : isSignatureVenue ? '#f7f5f0' : '#f4efe4',
      isCinemaVenue ? 0.022 : 0.018,
    );

    const camera = new THREE.PerspectiveCamera(
      initialAspect < 0.9 ? 74 : 60,
      initialAspect,
      0.1,
      80,
    );
    camera.position.set(0, 1.78, isCinemaVenue ? 4.45 : 3.9);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.style.touchAction = 'none';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const texturesToDispose: THREE.Texture[] = [];
    const interactables: THREE.Object3D[] = [];
    const targetInfoMap = new Map<THREE.Object3D, FrameTargetInfo>();

    // Realistic Architectural Lighting
    const hemi = new THREE.HemisphereLight(
      isCinemaVenue ? '#ffe4bd' : '#fffaf0',
      isCinemaVenue ? '#1d1219' : '#b8a78c',
      isCinemaVenue ? 0.62 : 1.12,
    );
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight('#fff2d6', isCinemaVenue ? 0.48 : 1.18);
    keyLight.position.set(4, 7.5, 4.5);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    scene.add(keyLight);

    const accentPoint = new THREE.PointLight(
      isCinemaVenue ? '#ffca7a' : '#ffebc2',
      isCinemaVenue ? 1.15 : 1.25,
      18,
    );
    accentPoint.position.set(0, 3.6, isCinemaVenue ? 0.4 : -1.2);
    scene.add(accentPoint);

    // Photorealistic PBR Materials (veined porcelain tiles, plaster walls, walnut trim)
    const wallPbr = createPlasterTextures(
      5,
      2,
      isCinemaVenue ? '#1b1624' : isSignatureVenue ? '#f8f6f2' : '#f1ebe0',
    );
    const tilePbr = createPorcelainTileTextures(
      9,
      8.5,
      isCinemaVenue ? 'slate' : isSignatureVenue ? 'marbleWhite' : 'cream',
    );
    const woodPbr = createHardwoodTextures(2, 2, '#5a361e', '#381e0f');
    texturesToDispose.push(
      wallPbr.map,
      wallPbr.bumpMap,
      tilePbr.map,
      tilePbr.bumpMap,
      tilePbr.roughnessMap,
      woodPbr.map,
      woodPbr.bumpMap,
    );

    const wallMat = new THREE.MeshStandardMaterial({
      map: wallPbr.map,
      bumpMap: wallPbr.bumpMap,
      bumpScale: 0.014,
      roughness: 0.82,
    });
    const wainscotMat = new THREE.MeshStandardMaterial({
      color: isCinemaVenue ? '#301420' : isSignatureVenue ? '#f4f1ea' : '#e3dac8',
      roughness: 0.72,
    });
    const floorMat = new THREE.MeshStandardMaterial({
      map: tilePbr.map,
      bumpMap: tilePbr.bumpMap,
      bumpScale: 0.025,
      roughnessMap: tilePbr.roughnessMap,
      roughness: 0.34,
      metalness: 0.08,
    });
    const rugTex = makeWovenRugTexture(
      isCinemaVenue ? '#6e1024' : roomKey === 'special-guests' ? '#8f1f36' : '#736556',
    );
    texturesToDispose.push(rugTex);
    const rugMat = new THREE.MeshStandardMaterial({
      map: rugTex,
      roughness: 0.92,
    });
    const woodFrameMat = new THREE.MeshStandardMaterial({
      map: woodPbr.map,
      bumpMap: woodPbr.bumpMap,
      bumpScale: 0.014,
      roughness: 0.48,
    });
    const brassMat = new THREE.MeshStandardMaterial({
      color: '#d4af37',
      metalness: 0.8,
      roughness: 0.26,
    });
    const trimMat = new THREE.MeshStandardMaterial({ color: '#2b1d14', roughness: 0.55 });
    const haloMat = new THREE.MeshBasicMaterial({
      color: '#ffd93b',
      transparent: true,
      opacity: 0.65,
      side: THREE.DoubleSide,
    });

    // Room Shell (13m x 4.5m x 12m) + Gleaming Porcelain Tile Floor
    const floor = new THREE.Mesh(new THREE.BoxGeometry(13.2, 0.2, 12.2), floorMat);
    floor.position.set(0, -0.1, 0);
    floor.receiveShadow = true;
    scene.add(floor);

    // Compact woven center rug (or crimson cinema aisle runner leaving side tiles clear)
    const isLongRunner = roomKey === 'special-guests' || isCinemaVenue;
    const rug = new THREE.Mesh(
      new THREE.BoxGeometry(isCinemaVenue ? 1.55 : isLongRunner ? 2.1 : 4.1, 0.024, isLongRunner ? 8.2 : 2.9),
      rugMat,
    );
    rug.position.set(0, 0.016, isCinemaVenue ? -0.1 : 0.2);
    rug.receiveShadow = true;
    scene.add(rug);

    const fringeMat = new THREE.MeshStandardMaterial({ color: '#f7f0e2', roughness: 0.95 });
    [-1, 1].forEach((end) => {
      const fW = isCinemaVenue ? 1.55 : isLongRunner ? 2.1 : 0.12;
      const fD = isLongRunner ? 0.12 : 2.9;
      const fringe = new THREE.Mesh(new THREE.BoxGeometry(fW, 0.016, fD), fringeMat);
      fringe.position.set(
        isLongRunner ? 0 : end * 2.11,
        0.012,
        isLongRunner ? (isCinemaVenue ? -0.1 : 0.2) + end * 4.16 : 0.2,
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

    // Realistic Botanical Indoor Plants + Velvet Reading Lounge + Brass Chandelier
    if (!isCinemaVenue) {
      const plant1 = buildBotanicalPlant(1.12);
      plant1.position.set(isSignatureVenue ? -5.55 : -5.35, 0, -4.95);
      const plant2 = buildBotanicalPlant(0.95);
      plant2.position.set(isSignatureVenue ? 5.55 : -5.45, 0, isSignatureVenue ? -4.95 : 3.65);
      scene.add(plant1, plant2);

      const loungeSet = buildRealisticLoungeSet('#3b4254', brassMat, trimMat);
      loungeSet.position.set(isSignatureVenue ? -4.85 : -3.35, 0, isSignatureVenue ? -2.85 : -2.55);
      loungeSet.rotation.y = isSignatureVenue ? 0.85 : 0.58;
      scene.add(loungeSet);
    }

    const ceilingFans: THREE.Group[] = [];

    if (!isCinemaVenue && !isSignatureVenue) {
      const chandelier = buildBrassChandelier(brassMat);
      chandelier.position.set(0, 4.4, -0.4);
      scene.add(chandelier);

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
      const lampLight = new THREE.PointLight('#ffda7a', 0.75, 7.5);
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
    }

    // Ceiling / Open night sky on terrace / Slatted dark teak ceiling on Signature Day
    if (isSignatureVenue) {
      const ceilBackMat = new THREE.MeshStandardMaterial({ color: '#24150c', roughness: 0.85 });
      const ceilBacking = new THREE.Mesh(new THREE.BoxGeometry(13.2, 0.14, 12.2), ceilBackMat);
      ceilBacking.position.set(0, 4.55, 0);
      scene.add(ceilBacking);

      // Slatted walnut/teak linear timber baffles overhead matching Signature Day venue
      const slatGeo = new THREE.BoxGeometry(13.0, 0.08, 0.11);
      for (let z = -5.7; z <= 5.7; z += 0.24) {
        const slat = new THREE.Mesh(slatGeo, woodFrameMat);
        slat.position.set(0, 4.44, z);
        scene.add(slat);
      }

      // Recessed warm-white ceiling LED spotlights + 3 sleek white 3-blade ceiling fans
      const spotMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
      const spotGeo = new THREE.CylinderGeometry(0.14, 0.14, 0.03, 14);
      [-3.8, 0, 3.8].forEach((sx) => {
        [-3.6, 0.8, 4.2].forEach((sz) => {
          const spot = new THREE.Mesh(spotGeo, spotMat);
          spot.position.set(sx, 4.4, sz);
          scene.add(spot);
        });
      });

      const fanMat = new THREE.MeshStandardMaterial({ color: '#f5f5f7', roughness: 0.3, metalness: 0.15 });
      [-3.4, 0, 3.4].forEach((fx) => {
        const fan = new THREE.Group();
        fan.position.set(fx, 4.18, -0.8);
        const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.34, 8), fanMat);
        rod.position.y = 0.17;
        const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.08, 16), fanMat);
        const bladeGeo = new THREE.BoxGeometry(0.82, 0.015, 0.14);
        for (let b = 0; b < 3; b++) {
          const angle = (b * Math.PI * 2) / 3;
          const blade = new THREE.Mesh(bladeGeo, fanMat);
          blade.position.set(Math.cos(angle) * 0.48, 0, Math.sin(angle) * 0.48);
          blade.rotation.y = -angle;
          fan.add(blade);
        }
        fan.add(rod, hub);
        scene.add(fan);
        ceilingFans.push(fan);
      });

      const hallFillLight = new THREE.PointLight('#fffaf0', 1.15, 16);
      hallFillLight.position.set(0, 4.1, -3.5);
      scene.add(hallFillLight);
    } else if (!isCinemaVenue) {
      const ceiling = new THREE.Mesh(new THREE.BoxGeometry(13.2, 0.2, 12.2), wallMat);
      ceiling.position.set(0, 4.5, 0);
      scene.add(ceiling);
    } else {
      // Enclosed acoustic dark theatre ceiling + recessed architectural coves for Cinema Theatre
      const theaterCeil = new THREE.Mesh(
        new THREE.BoxGeometry(13.2, 0.2, 12.2),
        new THREE.MeshStandardMaterial({ color: '#0d0b14', roughness: 0.9 }),
      );
      theaterCeil.position.set(0, 4.5, 0);
      scene.add(theaterCeil);

      const beamMat = new THREE.MeshStandardMaterial({ color: '#1b1424', roughness: 0.78 });
      [-3.2, 0, 3.2].forEach((bz) => {
        const beam = new THREE.Mesh(new THREE.BoxGeometry(12.8, 0.14, 0.28), beamMat);
        beam.position.set(0, 4.35, bz);
        scene.add(beam);
      });

      // Tiny recessed warm pinwheel starlight LEDs along acoustic ceiling coffers
      const starLedGeo = new THREE.SphereGeometry(0.032, 6, 6);
      const starLedMat = new THREE.MeshBasicMaterial({ color: '#ffe4a0' });
      for (let sx = -4.8; sx <= 4.8; sx += 2.4) {
        for (let sz = -4.2; sz <= 4.2; sz += 2.1) {
          const led = new THREE.Mesh(starLedGeo, starLedMat);
          led.position.set(sx, 4.39, sz);
          scene.add(led);
        }
      }
    }

    // Back wall header plaque above frames (skipped when Signature Day stage or Cinema Screen owns the back wall)
    if (!isSignatureVenue && !isCinemaVenue) {
      const plaqueTex = makeRoomHeaderPlaque(roomNumber, roomTitle, roomSubtitle, accentColor);
      texturesToDispose.push(plaqueTex);
      const headerPlaque = new THREE.Mesh(
        new THREE.PlaneGeometry(3.4, 0.92),
        new THREE.MeshBasicMaterial({ map: plaqueTex }),
      );
      headerPlaque.position.set(0, 3.86, -5.85);
      scene.add(headerPlaque);
    }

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
      // Emerald green carpeted stage dais with brushed aluminum trim & toe kick
      const stageDais = new THREE.Mesh(
        new THREE.BoxGeometry(8.6, 0.16, 2.3),
        new THREE.MeshStandardMaterial({ color: '#1b6438', roughness: 0.94 }),
      );
      stageDais.position.set(0, 0.08, -4.65);
      stageDais.receiveShadow = true;
      const stageTrim = new THREE.Mesh(
        new THREE.BoxGeometry(8.64, 0.04, 0.05),
        new THREE.MeshStandardMaterial({ color: '#d0d5dd', metalness: 0.65, roughness: 0.28 }),
      );
      stageTrim.position.set(0, 0.15, -3.5);
      scene.add(stageDais, stageTrim);

      // 3 physical LED stage floodlights washing upward with warm spotlights
      const floodMat = new THREE.MeshStandardMaterial({ color: '#e5e7eb', metalness: 0.55, roughness: 0.32 });
      const floodLensMat = new THREE.MeshBasicMaterial({ color: '#fff8dc' });
      [-1.75, 0, 1.75].forEach((ux) => {
        const floodBody = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.07, 0.2), floodMat);
        floodBody.position.set(ux, 0.19, -5.08);
        floodBody.rotation.x = -0.4;
        const floodLens = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.12), floodLensMat);
        floodLens.position.set(ux, 0.225, -5.12);
        floodLens.rotation.x = -Math.PI / 2 + 0.4;
        const washLight = new THREE.PointLight('#ffe5aa', 1.15, 6.2);
        washLight.position.set(ux, 0.52, -5.18);
        scene.add(floodBody, floodLens, washLight);
      });

      // Helper: create extruded 3D rounded arch panel geometry
      const makeArchGeo = (w: number, h: number, depth: number) => {
        const half = w / 2;
        const bodyH = Math.max(0.2, h - half);
        const shape = new THREE.Shape();
        shape.moveTo(-half, 0);
        shape.lineTo(-half, bodyH);
        shape.absarc(0, bodyH, half, Math.PI, 0, true);
        shape.lineTo(half, 0);
        shape.closePath();
        return new THREE.ExtrudeGeometry(shape, {
          depth,
          bevelEnabled: true,
          bevelThickness: 0.015,
          bevelSize: 0.015,
          bevelSegments: 2,
          curveSegments: 24,
        });
      };

      // Layer 1: Rear matte cream stage backdrop board + dark teak window on right wall wing
      const rearWingMat = new THREE.MeshStandardMaterial({ color: '#f7f5f0', roughness: 0.78 });
      const rearBackBoard = new THREE.Mesh(new THREE.BoxGeometry(5.85, 3.22, 0.06), rearWingMat);
      rearBackBoard.position.set(0, 1.76, -5.82);
      scene.add(rearBackBoard);

      // Dark teak framed window beside stage (matching Photo #1 right side)
      const winOuter = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.48, 0.09), woodFrameMat);
      winOuter.position.set(3.65, 2.28, -5.84);
      const winGlass = new THREE.Mesh(
        new THREE.PlaneGeometry(0.95, 1.28),
        new THREE.MeshStandardMaterial({ color: '#f9f4e8', emissive: '#fff4d9', emissiveIntensity: 0.25, roughness: 0.2 }),
      );
      winGlass.position.set(3.65, 2.28, -5.78);
      scene.add(winOuter, winGlass);

      // Layer 2: 3D Blush-Pink Fluted Arch Board on Left (real sculpted 3D fluted ribs!)
      const blushMat = new THREE.MeshStandardMaterial({ color: '#f3e1dd', roughness: 0.72 });
      const blushRibMat = new THREE.MeshStandardMaterial({ color: '#e9d2cc', roughness: 0.68 });
      const leftArchMesh = new THREE.Mesh(makeArchGeo(1.74, 3.12, 0.07), blushMat);
      leftArchMesh.position.set(-1.85, 0.16, -5.75);
      leftArchMesh.castShadow = true;
      leftArchMesh.receiveShadow = true;
      scene.add(leftArchMesh);

      const ribGeo = new THREE.CylinderGeometry(0.032, 0.032, 2.25, 10);
      for (let rx = -0.68; rx <= 0.68; rx += 0.17) {
        const rib = new THREE.Mesh(ribGeo, blushRibMat);
        rib.position.set(-1.85 + rx, 1.29, -5.66);
        rib.castShadow = true;
        scene.add(rib);
      }

      // Layer 2B: 3D White Arch Wing on Right
      const rightArchMesh = new THREE.Mesh(makeArchGeo(1.74, 3.06, 0.07), rearWingMat);
      rightArchMesh.position.set(1.85, 0.16, -5.75);
      rightArchMesh.castShadow = true;
      rightArchMesh.receiveShadow = true;
      scene.add(rightArchMesh);

      // Layer 3: Protruding Center Sign Arch Board (Signature Day / 2K23 - 27 / AIDS_B)
      const centerFrameMat = new THREE.MeshStandardMaterial({ color: '#c49e47', metalness: 0.45, roughness: 0.35 });
      const centerBacking = new THREE.Mesh(new THREE.BoxGeometry(2.04, 3.24, 0.09), centerFrameMat);
      centerBacking.position.set(0, 1.78, -5.66);
      centerBacking.castShadow = true;

      const centerSignTex = makeSignatureCenterSignTexture();
      texturesToDispose.push(centerSignTex);
      const centerFace = new THREE.Mesh(
        new THREE.PlaneGeometry(1.9, 3.1),
        new THREE.MeshStandardMaterial({ map: centerSignTex, roughness: 0.6, metalness: 0.05 }),
      );
      centerFace.position.set(0, 1.78, -5.605);
      centerFace.receiveShadow = true;
      scene.add(centerBacking, centerFace);

      // Dense Volumetric 3D Balloon Arch Garland (pearl ivory, champagne peach, metallic mirror gold)
      const balloonMats = [
        new THREE.MeshStandardMaterial({ color: '#fcf8ef', roughness: 0.22, metalness: 0.05 }),
        new THREE.MeshStandardMaterial({ color: '#f1d4be', roughness: 0.26, metalness: 0.08 }),
        new THREE.MeshStandardMaterial({ color: '#d7b040', roughness: 0.14, metalness: 0.84 }),
        new THREE.MeshStandardMaterial({ color: '#f7eadc', roughness: 0.24, metalness: 0.04 }),
      ];
      const balloonGeo = new THREE.SphereGeometry(0.18, 16, 16);

      // Deterministic pseudo-random helper so organic clusters look natural & lush with zero gaps
      let bSeed = 913;
      const bRand = () => {
        bSeed = (bSeed * 16807) % 2147483647;
        return (bSeed - 1) / 2147483646;
      };

      const steps = 46;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        // Steep arch rising up left pillar, arching across top, descending lushly right
        const cx = Math.sin((t - 0.5) * Math.PI * 0.98) * 2.55;
        const cy = 0.35 + Math.pow(Math.sin(t * Math.PI), 0.72) * 3.05;
        const clusterCount = t < 0.18 || t > 0.82 ? 3 : 4;
        for (let k = 0; k < clusterCount; k++) {
          const b = new THREE.Mesh(balloonGeo, balloonMats[(i + k) % balloonMats.length]);
          const ox = (bRand() - 0.5) * 0.44;
          const oy = (bRand() - 0.5) * 0.42;
          const oz = (bRand() - 0.5) * 0.34;
          const rad = 0.52 + bRand() * 0.72;
          b.position.set(cx + ox, cy + oy, -5.42 + oz);
          b.scale.setScalar(rad);
          b.castShadow = true;
          b.receiveShadow = true;
          scene.add(b);
        }
      }

      // Flanking dense 4-cluster freestanding stage-corner balloon pillars (clear of all side-wall frames)
      [-4.25, 4.25].forEach((px, sideIdx) => {
        for (let row = 0; row < 8; row++) {
          for (let q = 0; q < 3; q++) {
            const ang = (q * Math.PI * 2) / 3 + row * 0.55;
            const colBall = new THREE.Mesh(
              balloonGeo,
              balloonMats[(row + q + sideIdx) % balloonMats.length],
            );
            colBall.position.set(
              px + Math.cos(ang) * 0.15,
              0.22 + row * 0.24,
              -3.95 + Math.sin(ang) * 0.15,
            );
            colBall.scale.setScalar(row === 7 && q === 0 ? 1.15 : 0.72 + bRand() * 0.3);
            colBall.castShadow = true;
            scene.add(colBall);
          }
        }
      });

      // Architectural Marquee Sign above Balloon Arch: "Bondada vididhi illu"
      const marqueeCanvas = document.createElement('canvas');
      marqueeCanvas.width = 1024;
      marqueeCanvas.height = 128;
      const mCtx = marqueeCanvas.getContext('2d')!;
      mCtx.fillStyle = '#24160d';
      mCtx.fillRect(0, 0, 1024, 128);
      mCtx.strokeStyle = '#d7b040';
      mCtx.lineWidth = 6;
      mCtx.strokeRect(10, 10, 1004, 108);
      mCtx.strokeStyle = 'rgba(255,248,230,0.45)';
      mCtx.lineWidth = 2;
      mCtx.strokeRect(20, 20, 984, 88);
      mCtx.fillStyle = '#fff5d6';
      mCtx.font = 'bold 54px Georgia, "Playfair Display", serif';
      mCtx.textAlign = 'center';
      mCtx.textBaseline = 'middle';
      mCtx.fillText('Bondada vididhi illu', 512, 66);
      const marqueeTex = new THREE.CanvasTexture(marqueeCanvas);
      marqueeTex.colorSpace = THREE.SRGBColorSpace;
      texturesToDispose.push(marqueeTex);

      const marqueeGroup = new THREE.Group();
      marqueeGroup.position.set(0, 4.02, -5.36);
      const marqueeBack = new THREE.Mesh(
        new THREE.BoxGeometry(3.72, 0.44, 0.075),
        new THREE.MeshStandardMaterial({ color: '#3b2415', roughness: 0.45 }),
      );
      const marqueeTrim = new THREE.Mesh(
        new THREE.BoxGeometry(3.76, 0.48, 0.05),
        brassMat,
      );
      marqueeTrim.position.z = -0.01;
      const marqueeFace = new THREE.Mesh(
        new THREE.PlaneGeometry(3.56, 0.36),
        new THREE.MeshBasicMaterial({ map: marqueeTex }),
      );
      marqueeFace.position.z = 0.04;
      [-1.35, 1.35].forEach((rx) => {
        const hanger = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.42, 8), brassMat);
        hanger.position.set(rx, 0.34, 0);
        marqueeGroup.add(hanger);
      });
      const marqueeLight = new THREE.PointLight('#ffe8ad', 0.65, 4.2);
      marqueeLight.position.set(0, -0.22, 0.45);
      marqueeGroup.add(marqueeBack, marqueeTrim, marqueeFace, marqueeLight);
      scene.add(marqueeGroup);

      // 3D Celebration Cake on Dark Walnut Pedestal Table near the Stage Podium
      const cakePodiumGroup = new THREE.Group();
      cakePodiumGroup.position.set(-1.65, 0, -2.95);

      const podBase = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.08, 0.92), trimMat);
      podBase.position.y = 0.04;
      const podColumn = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.66, 0.76), woodFrameMat);
      podColumn.position.y = 0.41;
      const podTop = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.06, 0.96), trimMat);
      podTop.position.y = 0.77;
      const podTrim = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.025, 0.98), brassMat);
      podTrim.position.y = 0.74;

      // White round cake board
      const cakeBoard = new THREE.Mesh(
        new THREE.CylinderGeometry(0.36, 0.37, 0.024, 32),
        new THREE.MeshStandardMaterial({ color: '#f9fafb', roughness: 0.3 }),
      );
      cakeBoard.position.y = 0.812;

      // Marbled charcoal-grey lower band + pure white cake body + gold-leaf seam ring
      const cakeLower = new THREE.Mesh(
        new THREE.CylinderGeometry(0.272, 0.276, 0.09, 32),
        new THREE.MeshStandardMaterial({ color: '#4c515c', roughness: 0.45 }),
      );
      cakeLower.position.y = 0.868;
      const cakeUpper = new THREE.Mesh(
        new THREE.CylinderGeometry(0.27, 0.272, 0.16, 32),
        new THREE.MeshStandardMaterial({ color: '#fcfcfa', roughness: 0.32 }),
      );
      cakeUpper.position.y = 0.985;
      const cakeGoldLeaf = new THREE.Mesh(
        new THREE.CylinderGeometry(0.276, 0.276, 0.026, 32),
        new THREE.MeshStandardMaterial({ color: '#d7b040', metalness: 0.85, roughness: 0.18 }),
      );
      cakeGoldLeaf.position.y = 0.915;

      // 3D Black Graduation Mortarboard Cap + Gold Tassel
      const capGroup = new THREE.Group();
      capGroup.position.set(-0.08, 1.095, -0.05);
      capGroup.rotation.y = 0.35;
      const capMat = new THREE.MeshStandardMaterial({ color: '#1b1d22', roughness: 0.55 });
      const capSkull = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, 0.055, 16), capMat);
      const capBoard = new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.012, 0.145), capMat);
      capBoard.position.y = 0.032;
      const tasselArm = new THREE.Mesh(
        new THREE.BoxGeometry(0.075, 0.01, 0.012),
        new THREE.MeshStandardMaterial({ color: '#d7b040', roughness: 0.35 }),
      );
      tasselArm.position.set(0.036, 0.04, 0);
      const tasselDrop = new THREE.Mesh(
        new THREE.CylinderGeometry(0.01, 0.014, 0.055, 8),
        new THREE.MeshStandardMaterial({ color: '#d7b040', roughness: 0.35 }),
      );
      tasselDrop.position.set(0.072, 0.012, 0.012);
      capGroup.add(capSkull, capBoard, tasselArm, tasselDrop);

      // 3D Rolled Ivory Diploma Scroll tied with Gold Fondant Ribbon
      const scrollGroup = new THREE.Group();
      scrollGroup.position.set(0.02, 1.092, 0.05);
      scrollGroup.rotation.set(0, -0.42, Math.PI / 2);
      const scrollCyl = new THREE.Mesh(
        new THREE.CylinderGeometry(0.026, 0.026, 0.16, 16),
        new THREE.MeshStandardMaterial({ color: '#fdfbf7', roughness: 0.4 }),
      );
      const scrollBand = new THREE.Mesh(
        new THREE.CylinderGeometry(0.029, 0.029, 0.024, 16),
        new THREE.MeshStandardMaterial({ color: '#d7b040', roughness: 0.32 }),
      );
      scrollGroup.add(scrollCyl, scrollBand);

      // Scalloped White Plaque ("Class OF AI&DS - B") on Cake Top
      const plaqueTex = makeCakeTopperPlaqueTexture();
      texturesToDispose.push(plaqueTex);
      const cakePlaque = new THREE.Mesh(
        new THREE.CylinderGeometry(0.095, 0.095, 0.01, 24),
        new THREE.MeshStandardMaterial({ map: plaqueTex, roughness: 0.4 }),
      );
      cakePlaque.position.set(0.11, 1.072, -0.02);

      const cakeSpot = new THREE.PointLight('#fff0c8', 0.9, 4.5);
      cakeSpot.position.set(0, 1.85, 0.2);

      cakePodiumGroup.add(
        podBase,
        podColumn,
        podTop,
        podTrim,
        cakeBoard,
        cakeLower,
        cakeUpper,
        cakeGoldLeaf,
        capGroup,
        scrollGroup,
        cakePlaque,
        cakeSpot,
      );
      scene.add(cakePodiumGroup);

      interactables.push(cakePodiumGroup);
      targetInfoMap.set(cakePodiumGroup, {
        id: 'sig-day-18',
        kind: 'frame',
        photo: {
          id: 'sig-day-18',
          src: '/photos/signature-day/thumbnails/sig-day-18.jpg',
          title: 'Class of AI&DS-B Celebration Cake',
          caption: 'Marble white & charcoal cake with graduation cap, scroll & gold leaf',
          meta: 'Signature Day · Cake Ceremony',
        },
        wallLabel: 'Back Wall',
        slotNumber: 18,
      });

      // 3D Rounded Black "Full Of Memories" Arch Board with physical tilted Polaroid Cards
      const fullArchMesh = new THREE.Mesh(
        makeArchGeo(1.18, 2.02, 0.06),
        new THREE.MeshStandardMaterial({ color: '#1b1d22', roughness: 0.72 }),
      );
      const memHeaderTex = makeFullOfMemoriesHeaderTexture();
      texturesToDispose.push(memHeaderTex);
      const memHeader = new THREE.Mesh(
        new THREE.PlaneGeometry(0.88, 0.44),
        new THREE.MeshBasicMaterial({ map: memHeaderTex }),
      );
      memHeader.position.set(0, 1.56, 0.08);

      const memGroup = new THREE.Group();
      memGroup.position.set(3.55, 0.16, -4.65);
      memGroup.rotation.y = -0.35;
      memGroup.add(fullArchMesh, memHeader);

      const miniMat = new THREE.MeshStandardMaterial({ color: '#f8f5ef', roughness: 0.65 });
      const miniPicMat = new THREE.MeshStandardMaterial({ color: '#6b7280', roughness: 0.5 });
      const miniCardGeo = new THREE.BoxGeometry(0.14, 0.17, 0.012);
      const miniPicGeo = new THREE.PlaneGeometry(0.11, 0.11);
      for (let m = 0; m < 10; m++) {
        const col = m % 3;
        const row = Math.floor(m / 3);
        const card = new THREE.Group();
        const meshCard = new THREE.Mesh(miniCardGeo, miniMat);
        const meshPic = new THREE.Mesh(miniPicGeo, miniPicMat);
        meshPic.position.set(0, 0.015, 0.008);
        card.add(meshCard, meshPic);
        card.position.set(-0.32 + col * 0.31 + (row % 2) * 0.05, 1.2 - row * 0.25, 0.085);
        card.rotation.z = ((m % 5) - 2) * 0.11;
        memGroup.add(card);
      }
      scene.add(memGroup);
    }

    // ==================== SIGNATURE DAY SMART TV SCREEN WITH ON/OFF SWITCH ====================
    let updateTvDisplay: ((elapsedSec: number) => void) | null = null;
    if (isSignatureVenue) {
      const tvGroup = new THREE.Group();
      tvGroup.position.set(-3.55, 0.16, -4.65);
      tvGroup.rotation.y = 0.35;

      const consoleMetalMat = new THREE.MeshStandardMaterial({
        color: '#20242c',
        metalness: 0.55,
        roughness: 0.36,
      });
      const tvWoodShelfMat = new THREE.MeshStandardMaterial({
        color: '#3c2516',
        roughness: 0.52,
      });

      // Weighted stand base + brushed chrome twin pillars + shelf + soundbar
      const tvBase = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.045, 0.42), consoleMetalMat);
      tvBase.position.set(0, 0.022, 0);
      const pillarGeo = new THREE.CylinderGeometry(0.03, 0.034, 0.92, 16);
      [-0.24, 0.24].forEach((px) => {
        const pillar = new THREE.Mesh(pillarGeo, consoleMetalMat);
        pillar.position.set(px, 0.48, -0.02);
        tvGroup.add(pillar);
      });
      const consoleShelf = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.042, 0.34), tvWoodShelfMat);
      consoleShelf.position.set(0, 0.48, 0.02);
      const soundbar = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.072, 0.095), consoleMetalMat);
      soundbar.position.set(0, 0.54, 0.09);

      // Hover highlight halo behind screen
      const tvHalo = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.16), haloMat);
      tvHalo.position.set(0, 1.42, -0.04);
      tvHalo.visible = false;
      tvHalo.name = 'highlightHalo';

      // Flat-screen bezel + rear ambient warm glow
      const tvCabinet = new THREE.Mesh(new THREE.BoxGeometry(1.74, 1.0, 0.055), consoleMetalMat);
      tvCabinet.position.set(0, 1.42, 0);

      // Live canvas texture (plays uploaded <video> or Signature Day highlight reel when ON)
      const tvCanvas = document.createElement('canvas');
      tvCanvas.width = 512;
      tvCanvas.height = 288;
      const tvCtx = tvCanvas.getContext('2d')!;
      const tvTex = new THREE.CanvasTexture(tvCanvas);
      tvTex.colorSpace = THREE.SRGBColorSpace;
      texturesToDispose.push(tvTex);

      const tvScreenMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(1.64, 0.92),
        new THREE.MeshBasicMaterial({ map: tvTex }),
      );
      tvScreenMesh.position.set(0, 1.42, 0.032);

      // Physical bottom-right ON/OFF rocker switch housing + glowing status LED
      const switchHousing = new THREE.Mesh(
        new THREE.BoxGeometry(0.28, 0.115, 0.046),
        new THREE.MeshStandardMaterial({ color: '#2b313d', metalness: 0.4, roughness: 0.35 }),
      );
      switchHousing.position.set(0.62, 0.85, 0.04);

      const switchBtnMat = new THREE.MeshStandardMaterial({
        color: '#f8fafc',
        roughness: 0.3,
      });
      const switchRocker = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.064, 0.034), switchBtnMat);
      switchRocker.position.set(0.57, 0.85, 0.068);

      const tvLedMat = new THREE.MeshStandardMaterial({
        color: tvOnRef.current ? '#22c55e' : '#ef4444',
        emissive: tvOnRef.current ? '#22c55e' : '#ef4444',
        emissiveIntensity: tvOnRef.current ? 1.85 : 1.15,
        roughness: 0.25,
      });
      const tvLed = new THREE.Mesh(new THREE.SphereGeometry(0.023, 14, 14), tvLedMat);
      tvLed.position.set(0.7, 0.85, 0.068);

      const tvPlaqueCanvas = document.createElement('canvas');
      tvPlaqueCanvas.width = 256;
      tvPlaqueCanvas.height = 64;
      const pCtx = tvPlaqueCanvas.getContext('2d')!;
      pCtx.fillStyle = '#181a20';
      pCtx.fillRect(0, 0, 256, 64);
      pCtx.fillStyle = '#fde68a';
      pCtx.font = 'bold 24px "Plus Jakarta Sans", sans-serif';
      pCtx.textAlign = 'center';
      pCtx.textBaseline = 'middle';
      pCtx.fillText('ON / OFF SWITCH', 128, 32);
      const tvPlaqueTex = new THREE.CanvasTexture(tvPlaqueCanvas);
      tvPlaqueTex.colorSpace = THREE.SRGBColorSpace;
      texturesToDispose.push(tvPlaqueTex);
      const switchLabel = new THREE.Mesh(
        new THREE.PlaneGeometry(0.24, 0.056),
        new THREE.MeshBasicMaterial({ map: tvPlaqueTex }),
      );
      switchLabel.position.set(0.62, 0.77, 0.065);

      const tvGlowLight = new THREE.PointLight('#ffe8bd', tvOnRef.current ? 0.9 : 0, 3.8);
      tvGlowLight.position.set(0, 1.42, 0.55);

      tvGroup.add(
        tvBase,
        consoleShelf,
        soundbar,
        tvHalo,
        tvCabinet,
        tvScreenMesh,
        switchHousing,
        switchRocker,
        tvLed,
        switchLabel,
        tvGlowLight,
      );
      scene.add(tvGroup);

      interactables.push(tvGroup);
      targetInfoMap.set(tvGroup, {
        id: 'signature-day-tv',
        kind: 'tv',
        photo: null,
        wallLabel: 'Main Stage',
        slotNumber: 1,
      });

      // Preload Signature Day photos for the smooth built-in TV video reel
      const tvSlides = effectivePhotos.map((p) => ({
        title: p.title,
        img: null as HTMLImageElement | null,
      }));
      effectivePhotos.forEach((p, i) => {
        const slideImg = new Image();
        slideImg.crossOrigin = 'anonymous';
        slideImg.onload = () => {
          tvSlides[i].img = slideImg;
        };
        slideImg.src = p.src;
      });

      let lastDrawTime = -1;
      let lastRenderedPower: boolean | null = null;

      updateTvDisplay = (elapsedSec: number) => {
        const isPoweredOn = tvOnRef.current;

        if (lastRenderedPower !== isPoweredOn) {
          lastRenderedPower = isPoweredOn;
          tvLedMat.color.set(isPoweredOn ? '#22c55e' : '#ef4444');
          tvLedMat.emissive.set(isPoweredOn ? '#22c55e' : '#ef4444');
          tvLedMat.emissiveIntensity = isPoweredOn ? 1.85 : 1.15;
          switchRocker.rotation.x = isPoweredOn ? -0.18 : 0.18;
          tvGlowLight.intensity = isPoweredOn ? 0.9 : 0;
          lastDrawTime = -1;
        }

        if (!isPoweredOn) {
          if (lastDrawTime < 0) {
            const bgGrad = tvCtx.createLinearGradient(0, 0, 512, 288);
            bgGrad.addColorStop(0, '#090b10');
            bgGrad.addColorStop(0.55, '#131822');
            bgGrad.addColorStop(1, '#080a0e');
            tvCtx.fillStyle = bgGrad;
            tvCtx.fillRect(0, 0, 512, 288);

            // Diagonal soft screen reflection
            tvCtx.fillStyle = 'rgba(255,255,255,0.035)';
            tvCtx.beginPath();
            tvCtx.moveTo(40, 0);
            tvCtx.lineTo(190, 0);
            tvCtx.lineTo(70, 288);
            tvCtx.lineTo(0, 288);
            tvCtx.closePath();
            tvCtx.fill();

            tvCtx.fillStyle = 'rgba(255,255,255,0.16)';
            tvCtx.strokeStyle = 'rgba(239,68,68,0.65)';
            tvCtx.lineWidth = 2;
            tvCtx.beginPath();
            tvCtx.roundRect(148, 108, 216, 72, 16);
            tvCtx.fill();
            tvCtx.stroke();

            tvCtx.fillStyle = '#fca5a5';
            tvCtx.font = 'bold 20px "Plus Jakarta Sans", sans-serif';
            tvCtx.textAlign = 'center';
            tvCtx.fillText('TV POWER OFF', 256, 138);
            tvCtx.fillStyle = '#e2e8f0';
            tvCtx.font = '600 13px "Plus Jakarta Sans", sans-serif';
            tvCtx.fillText('Click switch to turn ON & play', 256, 162);

            tvTex.needsUpdate = true;
            lastDrawTime = elapsedSec;
          }
          return;
        }

        if (lastDrawTime >= 0 && elapsedSec - lastDrawTime < 0.055) {
          return;
        }
        lastDrawTime = elapsedSec;

        const vid = tvVideoRef.current;
        if (vid && vid.readyState >= 2 && vid.videoWidth > 0) {
          tvCtx.fillStyle = '#090b10';
          tvCtx.fillRect(0, 0, 512, 288);
          const isPortrait = vid.videoHeight > vid.videoWidth;
          if (isPortrait) {
            // Subtle dimmed backdrop + full height contain so faces & heads are never cropped
            const bgScale = Math.max(512 / vid.videoWidth, 288 / vid.videoHeight);
            const bw = vid.videoWidth * bgScale;
            const bh = vid.videoHeight * bgScale;
            tvCtx.save();
            tvCtx.globalAlpha = 0.28;
            tvCtx.drawImage(vid, (512 - bw) / 2, (288 - bh) / 2, bw, bh);
            tvCtx.restore();

            const scale = Math.min(512 / vid.videoWidth, 288 / vid.videoHeight);
            const dw = vid.videoWidth * scale;
            const dh = vid.videoHeight * scale;
            tvCtx.drawImage(vid, (512 - dw) / 2, (288 - dh) / 2, dw, dh);
          } else {
            const scale = Math.max(512 / vid.videoWidth, 288 / vid.videoHeight);
            const dw = vid.videoWidth * scale;
            const dh = vid.videoHeight * scale;
            tvCtx.drawImage(vid, (512 - dw) / 2, (288 - dh) / 2, dw, dh);
          }

          tvCtx.fillStyle = 'rgba(14, 14, 44, 0.72)';
          tvCtx.fillRect(14, 244, 292, 30);
          tvCtx.fillStyle = '#22c55e';
          tvCtx.beginPath();
          tvCtx.arc(28, 259, 5, 0, Math.PI * 2);
          tvCtx.fill();
          tvCtx.fillStyle = '#ffffff';
          tvCtx.font = 'bold 12px "Plus Jakarta Sans", sans-serif';
          tvCtx.textAlign = 'left';
          tvCtx.fillText(
            (customVideoNameRef.current || 'Signature Day Video').slice(0, 34),
            40,
            263,
          );
          tvTex.needsUpdate = true;
          return;
        }

        // Animated Signature Day Highlight Reel fallback
        const slideCount = Math.max(1, tvSlides.length);
        const cycleDur = 3.0;
        const slidePos = (elapsedSec / cycleDur) % slideCount;
        const idxA = Math.floor(slidePos) % slideCount;
        const idxB = (idxA + 1) % slideCount;
        const frac = slidePos - Math.floor(slidePos);
        const fade = frac > 0.78 ? (frac - 0.78) / 0.22 : 0;

        tvCtx.fillStyle = '#111827';
        tvCtx.fillRect(0, 0, 512, 288);

        const drawCover = (img: HTMLImageElement | null, alpha: number, zoomBoost: number) => {
          if (!img || alpha <= 0.01) return;
          const zoom = 1 + zoomBoost * 0.06;
          const scale = Math.max(512 / img.width, 288 / img.height) * zoom;
          const dw = img.width * scale;
          const dh = img.height * scale;
          tvCtx.save();
          tvCtx.globalAlpha = alpha;
          tvCtx.drawImage(img, (512 - dw) / 2, (288 - dh) / 2, dw, dh);
          tvCtx.restore();
        };

        drawCover(tvSlides[idxA]?.img ?? null, 1 - fade, frac);
        if (fade > 0) {
          drawCover(tvSlides[idxB]?.img ?? null, fade, 0);
        }

        // Warm subtle broadcast vignette & overlay bar
        const grad = tvCtx.createLinearGradient(0, 196, 0, 288);
        grad.addColorStop(0, 'rgba(10,12,18,0)');
        grad.addColorStop(1, 'rgba(10,12,18,0.88)');
        tvCtx.fillStyle = grad;
        tvCtx.fillRect(0, 196, 512, 92);

        // Live badge
        tvCtx.fillStyle = 'rgba(15, 23, 42, 0.78)';
        tvCtx.fillRect(14, 14, 152, 26);
        tvCtx.fillStyle = '#22c55e';
        tvCtx.beginPath();
        tvCtx.arc(28, 27, 4.5, 0, Math.PI * 2);
        tvCtx.fill();
        tvCtx.fillStyle = '#f8fafc';
        tvCtx.font = 'bold 11px "Plus Jakarta Sans", sans-serif';
        tvCtx.textAlign = 'left';
        tvCtx.fillText('PLAYING · AIDS-B REEL', 39, 31);

        // Bottom caption + timeline progress
        const activeTitle = tvSlides[idxA]?.title || 'Signature Day 2K23–27';
        tvCtx.fillStyle = '#fde68a';
        tvCtx.font = 'bold 15px "Plus Jakarta Sans", sans-serif';
        tvCtx.fillText(activeTitle.slice(0, 42), 18, 255);
        tvCtx.fillStyle = '#cbd5e1';
        tvCtx.font = '600 11px "JetBrains Mono", monospace';
        tvCtx.textAlign = 'right';
        tvCtx.fillText(
          `SIGNATURE DAY · ${String(idxA + 1).padStart(2, '0')}/${String(slideCount).padStart(2, '0')}`,
          494,
          255,
        );

        tvCtx.fillStyle = 'rgba(255,255,255,0.22)';
        tvCtx.fillRect(18, 268, 476, 4);
        tvCtx.fillStyle = '#ffd93b';
        tvCtx.fillRect(18, 268, 476 * frac, 4);

        tvTex.needsUpdate = true;
      };
    }

    // ==================== CINEMA THEATRE (GIANT SCREEN, CURTAINS, SEATS & PROJECTOR) ====================
    let updateCinemaDisplay: ((dtSec: number, elapsedSec: number) => void) | null = null;
    if (isCinemaVenue) {
      // Theatre stage apron in front of Giant Screen + golden footlight strip
      const stageDeck = new THREE.Mesh(
        new THREE.BoxGeometry(9.4, 0.22, 1.85),
        new THREE.MeshStandardMaterial({ color: '#4d0d1b', roughness: 0.88 }),
      );
      stageDeck.position.set(0, 0.11, -5.05);
      stageDeck.receiveShadow = true;
      const footlightBar = new THREE.Mesh(
        new THREE.BoxGeometry(8.6, 0.03, 0.05),
        new THREE.MeshBasicMaterial({ color: '#ffd275' }),
      );
      footlightBar.position.set(0, 0.21, -4.14);
      scene.add(stageDeck, footlightBar);

      // Giant Cinema Screen (back wall z = -5.70)
      const screenGroup = new THREE.Group();
      screenGroup.position.set(0, 2.38, -5.72);

      const screenHalo = new THREE.Mesh(new THREE.PlaneGeometry(7.9, 4.15), haloMat);
      screenHalo.position.z = -0.05;
      screenHalo.visible = false;
      screenHalo.name = 'highlightHalo';

      const screenMasking = new THREE.Mesh(
        new THREE.BoxGeometry(7.55, 3.85, 0.08),
        new THREE.MeshStandardMaterial({ color: '#111218', roughness: 0.55 }),
      );

      const cinemaCanvas = document.createElement('canvas');
      cinemaCanvas.width = 1024;
      cinemaCanvas.height = 512;
      const cCtx = cinemaCanvas.getContext('2d')!;
      const cinemaTex = new THREE.CanvasTexture(cinemaCanvas);
      cinemaTex.colorSpace = THREE.SRGBColorSpace;
      texturesToDispose.push(cinemaTex);

      const screenFace = new THREE.Mesh(
        new THREE.PlaneGeometry(7.04, 3.48),
        new THREE.MeshBasicMaterial({ map: cinemaTex }),
      );
      screenFace.position.z = 0.048;

      screenGroup.add(screenHalo, screenMasking, screenFace);
      scene.add(screenGroup);
      // Cinema Theatre: no hover halo or pointer tooltips inside theatre

      // Crimson velvet proscenium curtains framing Left/Right + Top Valance Marquee
      const velvetMat = new THREE.MeshStandardMaterial({
        color: '#7c1227',
        roughness: 0.86,
        metalness: 0.06,
      });
      const curtainGeo = new THREE.CylinderGeometry(0.18, 0.2, 4.1, 14);
      [-4.15, -3.92, -3.69, 3.69, 3.92, 4.15].forEach((cx) => {
        const pleat = new THREE.Mesh(curtainGeo, velvetMat);
        pleat.position.set(cx, 2.26, -5.52);
        pleat.castShadow = true;
        scene.add(pleat);
      });

      const valanceBox = new THREE.Mesh(new THREE.BoxGeometry(8.65, 0.44, 0.26), velvetMat);
      valanceBox.position.set(0, 4.24, -5.5);
      const marqueeSignCanvas = document.createElement('canvas');
      marqueeSignCanvas.width = 1024;
      marqueeSignCanvas.height = 128;
      const mqCtx = marqueeSignCanvas.getContext('2d')!;
      mqCtx.fillStyle = '#240b14';
      mqCtx.fillRect(0, 0, 1024, 128);
      mqCtx.strokeStyle = '#d4af37';
      mqCtx.lineWidth = 6;
      mqCtx.strokeRect(8, 8, 1008, 112);
      mqCtx.fillStyle = '#fde68a';
      mqCtx.font = 'bold 48px "Plus Jakarta Sans", sans-serif';
      mqCtx.textAlign = 'center';
      mqCtx.textBaseline = 'middle';
      mqCtx.fillText('CINEMA · SRKR AIDS-B THEATRE', 512, 66);
      const mqTex = new THREE.CanvasTexture(marqueeSignCanvas);
      mqTex.colorSpace = THREE.SRGBColorSpace;
      texturesToDispose.push(mqTex);
      const marqueePlate = new THREE.Mesh(
        new THREE.PlaneGeometry(4.4, 0.34),
        new THREE.MeshBasicMaterial({ map: mqTex }),
      );
      marqueePlate.position.set(0, 4.24, -5.36);
      scene.add(valanceBox, marqueePlate);

      // 3 Tiered Velvet Cinema Seat Rows on Left & Right of the Center Aisle (18 Plush Seats)
      const seatVelvetMat = new THREE.MeshStandardMaterial({ color: '#7d162c', roughness: 0.78 });
      const seatFrameMat = new THREE.MeshStandardMaterial({ color: '#1b1d24', roughness: 0.42, metalness: 0.35 });
      const riserMat = new THREE.MeshStandardMaterial({ color: '#241822', roughness: 0.9 });
      const rowZs = [-2.25, -0.55, 1.15];
      const seatXs = [-3.35, -2.4, -1.45, 1.45, 2.4, 3.35];

      rowZs.forEach((rz, rIdx) => {
        const riserH = rIdx * 0.14;
        if (riserH > 0) {
          [-2.4, 2.4].forEach((sideX) => {
            const riser = new THREE.Mesh(new THREE.BoxGeometry(3.35, riserH, 1.55), riserMat);
            riser.position.set(sideX, riserH / 2, rz);
            riser.receiveShadow = true;
            scene.add(riser);
          });
        }
        seatXs.forEach((sx) => {
          const seat = new THREE.Group();
          seat.position.set(sx, riserH, rz);
          const basePost = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.34, 0.24), seatFrameMat);
          basePost.position.y = 0.17;
          const cushion = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.14, 0.56), seatVelvetMat);
          cushion.position.set(0, 0.38, -0.02);
          const backrest = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.68, 0.14), seatVelvetMat);
          backrest.position.set(0, 0.72, 0.24);
          backrest.rotation.x = 0.12;
          const headrest = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.16, 0.16), seatVelvetMat);
          headrest.position.set(0, 1.06, 0.28);
          [-0.33, 0.33].forEach((ax) => {
            const arm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, 0.48), seatFrameMat);
            arm.position.set(ax, 0.54, 0.02);
            seat.add(arm);
          });
          seat.add(basePost, cushion, backrest, headrest);
          scene.add(seat);
        });
      });

      // Warm Amber LED Floor Aisle Guide Markers flanking the center walkway
      const aisleLedMat = new THREE.MeshBasicMaterial({ color: '#ffbd59' });
      for (let az = -3.4; az <= 3.6; az += 1.0) {
        [-0.78, 0.78].forEach((ax) => {
          const stepLed = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.025, 0.16), aisleLedMat);
          stepLed.position.set(ax, 0.02, az);
          scene.add(stepLed);
        });
      }

      // 4 Dimmable Brass Theatre Wall Sconces along Left & Right walls
      const sconceLights: THREE.PointLight[] = [];
      const sconceBulbs: THREE.MeshStandardMaterial[] = [];
      [-2.2, 2.2].forEach((sz) => {
        [-6.32, 6.32].forEach((wx) => {
          const sMat = new THREE.MeshStandardMaterial({
            color: '#ffe3a8',
            emissive: '#ffb84d',
            emissiveIntensity: 0.9,
          });
          sconceBulbs.push(sMat);
          const sconce = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.06, 0.26, 10), sMat);
          sconce.position.set(wx < 0 ? wx + 0.08 : wx - 0.08, 2.75, sz);
          scene.add(sconce);

          const sLight = new THREE.PointLight('#ffca78', 0.9, 9.5);
          sLight.position.set(wx < 0 ? wx + 0.45 : wx - 0.45, 2.75, sz);
          scene.add(sLight);
          sconceLights.push(sLight);
        });
      });

      // ==================== INTERACTIVE 3D CINEMA PROJECTOR PEDESTAL (CENTER AISLE FOREGROUND) ====================
      const projectorGroup = new THREE.Group();
      projectorGroup.position.set(0, 0, 2.15);

      const projHalo = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 1.45), haloMat);
      projHalo.position.set(0, 0.95, 0.34);
      projHalo.visible = false;
      projHalo.name = 'highlightHalo';

      const projBodyMat = new THREE.MeshStandardMaterial({
        color: '#1b1e26',
        metalness: 0.52,
        roughness: 0.34,
      });
      const projChromeMat = new THREE.MeshStandardMaterial({
        color: '#d8dee9',
        metalness: 0.85,
        roughness: 0.2,
      });

      // Waist-high pedestal stand (so viewer sees right over it toward the giant screen!)
      const pedBase = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.06, 0.62), projBodyMat);
      pedBase.position.y = 0.03;
      const pedCol = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.98, 0.36), woodFrameMat);
      pedCol.position.y = 0.55;
      const pedTop = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.045, 0.6), projBodyMat);
      pedTop.position.y = 1.06;

      // Tilted Dual-Reel 4K Cinema Projector Assembly on Pedestal
      const projHead = new THREE.Group();
      projHead.position.set(0, 1.24, 0);
      projHead.rotation.x = 0.14; // Aim gently upward toward Giant Screen at y=2.38

      const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.24, 0.58), projBodyMat);
      const lensBarrel = new THREE.Mesh(
        new THREE.CylinderGeometry(0.085, 0.095, 0.16, 20),
        projChromeMat,
      );
      lensBarrel.rotation.x = Math.PI / 2;
      lensBarrel.position.set(0, 0.02, -0.35);

      const lensGlassMat = new THREE.MeshStandardMaterial({
        color: '#fff6d6',
        emissive: '#ffd269',
        emissiveIntensity: tvOnRef.current ? 2.2 : 0.12,
        roughness: 0.1,
      });
      const lensGlass = new THREE.Mesh(new THREE.CircleGeometry(0.072, 20), lensGlassMat);
      lensGlass.rotation.y = Math.PI;
      lensGlass.position.set(0, 0.02, -0.432);

      // Dual Film Reels mounted on top of the Projector
      const buildFilmReel = (rz: number) => {
        const reel = new THREE.Group();
        reel.position.set(0.16, 0.24, rz);
        const outerDisk = new THREE.Mesh(
          new THREE.CylinderGeometry(0.16, 0.16, 0.03, 24),
          projChromeMat,
        );
        outerDisk.rotation.z = Math.PI / 2;
        const innerSpool = new THREE.Mesh(
          new THREE.CylinderGeometry(0.09, 0.09, 0.045, 16),
          projBodyMat,
        );
        innerSpool.rotation.z = Math.PI / 2;
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.28, 0.025), projBodyMat);
        reel.add(outerDisk, innerSpool, bar);
        return reel;
      };
      const reelFront = buildFilmReel(-0.14);
      const reelBack = buildFilmReel(0.15);

      // Physical Power Switch & Glowing LED indicator facing the user (+Z)
      const projLedMat = new THREE.MeshStandardMaterial({
        color: tvOnRef.current ? '#22c55e' : '#ef4444',
        emissive: tvOnRef.current ? '#22c55e' : '#ef4444',
        emissiveIntensity: 1.85,
      });
      const projLed = new THREE.Mesh(new THREE.SphereGeometry(0.028, 12, 12), projLedMat);
      projLed.position.set(0.11, 0.04, 0.305);

      const projBtnMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.25 });
      const projBtn = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.055, 0.03), projBtnMat);
      projBtn.position.set(-0.04, 0.04, 0.302);

      const projLabelCanvas = document.createElement('canvas');
      projLabelCanvas.width = 256;
      projLabelCanvas.height = 64;
      const plCtx = projLabelCanvas.getContext('2d')!;
      plCtx.fillStyle = '#14171f';
      plCtx.fillRect(0, 0, 256, 64);
      plCtx.strokeStyle = '#d4af37';
      plCtx.lineWidth = 4;
      plCtx.strokeRect(4, 4, 248, 56);
      plCtx.fillStyle = '#fde68a';
      plCtx.font = 'bold 21px "Plus Jakarta Sans", sans-serif';
      plCtx.textAlign = 'center';
      plCtx.textBaseline = 'middle';
      plCtx.fillText('PROJECTOR ON / OFF', 128, 32);
      const projLabelTex = new THREE.CanvasTexture(projLabelCanvas);
      projLabelTex.colorSpace = THREE.SRGBColorSpace;
      texturesToDispose.push(projLabelTex);
      const projLabelPlate = new THREE.Mesh(
        new THREE.PlaneGeometry(0.36, 0.088),
        new THREE.MeshBasicMaterial({ map: projLabelTex }),
      );
      projLabelPlate.position.set(0, -0.06, 0.295);

      // Additive Volumetric Projector Light Cone stretching from lens toward screen!
      const beamLen = 7.45;
      const beamCone = new THREE.Mesh(
        new THREE.ConeGeometry(2.15, beamLen, 28, 1, true),
        new THREE.MeshBasicMaterial({
          color: '#ffe9b8',
          transparent: true,
          opacity: tvOnRef.current ? 0.14 : 0,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      );
      beamCone.rotation.x = -Math.PI / 2;
      beamCone.position.set(0, 0.02, -0.45 - beamLen / 2);
      beamCone.visible = tvOnRef.current;

      const screenBounceLight = new THREE.PointLight('#fff0cf', tvOnRef.current ? 1.55 : 0, 14);
      screenBounceLight.position.set(0, 2.35, -4.6);
      scene.add(screenBounceLight);

      projHead.add(
        chassis,
        lensBarrel,
        lensGlass,
        reelFront,
        reelBack,
        projLed,
        projBtn,
        projLabelPlate,
        beamCone,
      );
      projectorGroup.add(projHalo, pedBase, pedCol, pedTop, projHead);
      scene.add(projectorGroup);

      let lastCinemaDraw = -1;
      let lastCinemaPower: boolean | null = null;
      let bootElapsed = 0;
      let movedNearScreen = false;
      const BOOT_DURATION = 1.15;

      updateCinemaDisplay = (dtSec: number, elapsedSec: number) => {
        const isProjectorOn = tvOnRef.current;

        if (lastCinemaPower !== isProjectorOn) {
          lastCinemaPower = isProjectorOn;
          bootElapsed = 0;
          movedNearScreen = false;
          lastCinemaDraw = -1;
          if (!isProjectorOn) {
            projLedMat.color.set('#ef4444');
            projLedMat.emissive.set('#ef4444');
            lensGlassMat.emissiveIntensity = 0.08;
            beamCone.visible = false;
            (beamCone.material as THREE.MeshBasicMaterial).opacity = 0;
            screenBounceLight.intensity = 0;
            hemi.intensity = 0.72;
            keyLight.intensity = 0.56;
            accentPoint.intensity = 1.2;
            sconceLights.forEach((l) => {
              l.intensity = 0.98;
            });
            sconceBulbs.forEach((m) => {
              m.emissiveIntensity = 0.98;
            });
            cameraGoalRef.current = { x: 0, y: 1.78, z: 4.45, yaw: 0, pitch: -0.02 };
          }
        }

        if (!isProjectorOn) {
          if (lastCinemaDraw < 0) {
            const offGrad = cCtx.createLinearGradient(0, 0, 1024, 512);
            offGrad.addColorStop(0, '#cfd4de');
            offGrad.addColorStop(0.5, '#e2e6ef');
            offGrad.addColorStop(1, '#c7cdd8');
            cCtx.fillStyle = offGrad;
            cCtx.fillRect(0, 0, 1024, 512);

            cCtx.fillStyle = 'rgba(14, 14, 44, 0.76)';
            cCtx.strokeStyle = 'rgba(212, 175, 55, 0.85)';
            cCtx.lineWidth = 4;
            cCtx.beginPath();
            cCtx.roundRect(232, 186, 560, 140, 24);
            cCtx.fill();
            cCtx.stroke();

            cCtx.fillStyle = '#fca5a5';
            cCtx.font = 'bold 34px "Plus Jakarta Sans", sans-serif';
            cCtx.textAlign = 'center';
            cCtx.fillText('PROJECTOR OFF', 512, 242);
            cCtx.fillStyle = '#fde68a';
            cCtx.font = 'bold 21px "Plus Jakarta Sans", sans-serif';
            cCtx.fillText('Press Turn ON Projector above to start screening', 512, 286);

            cinemaTex.needsUpdate = true;
            lastCinemaDraw = elapsedSec;
          }
          return;
        }

        // Smooth Projector Startup Sequence (dims house lights, spins reels, sweeps beam, counts down -> move near screen & video)
        bootElapsed += dtSec;
        if (bootElapsed >= 0.9 && !movedNearScreen) {
          movedNearScreen = true;
          const cw = container?.clientWidth || window.innerWidth;
          const ch = container?.clientHeight || 560;
          const aspectNow = cw / Math.max(1, ch);
          cameraGoalRef.current = {
            x: 0,
            y: 1.78,
            z: aspectNow < 1.1 ? 0.25 : -1.55,
            yaw: 0,
            pitch: 0.08,
          };
        }
        const dimT = Math.min(1, bootElapsed / 0.5);
        const beamT = Math.max(0, Math.min(1, (bootElapsed - 0.12) / 0.55));
        const flicker = bootElapsed < 0.65 ? 0.65 + 0.35 * Math.abs(Math.sin(bootElapsed * 28)) : 1;

        projLedMat.color.set('#22c55e');
        projLedMat.emissive.set('#22c55e');
        lensGlassMat.emissiveIntensity = 0.2 + 2.4 * beamT * flicker;
        beamCone.visible = beamT > 0.02;
        beamCone.scale.set(0.35 + 0.65 * beamT, 1, 0.35 + 0.65 * beamT);
        (beamCone.material as THREE.MeshBasicMaterial).opacity = 0.14 * beamT * flicker;
        screenBounceLight.intensity = 1.65 * beamT;

        hemi.intensity = THREE.MathUtils.lerp(0.72, 0.24, dimT);
        keyLight.intensity = THREE.MathUtils.lerp(0.56, 0.16, dimT);
        accentPoint.intensity = THREE.MathUtils.lerp(1.2, 0.28, dimT);
        sconceLights.forEach((l) => {
          l.intensity = THREE.MathUtils.lerp(0.98, 0.18, dimT);
        });
        sconceBulbs.forEach((m) => {
          m.emissiveIntensity = THREE.MathUtils.lerp(0.98, 0.22, dimT);
        });

        if (!reducedMotion) {
          const reelRamp = Math.min(1, bootElapsed / 0.6);
          reelFront.rotation.x += dtSec * 3.8 * reelRamp;
          reelBack.rotation.x += dtSec * 3.8 * reelRamp;
        }

        if (lastCinemaDraw >= 0 && elapsedSec - lastCinemaDraw < 0.038) {
          return;
        }
        lastCinemaDraw = elapsedSec;

        if (bootElapsed < BOOT_DURATION) {
          const countNum = Math.max(1, Math.ceil((BOOT_DURATION - bootElapsed) / (BOOT_DURATION / 3)));
          cCtx.fillStyle = '#090b12';
          cCtx.fillRect(0, 0, 1024, 512);

          cCtx.strokeStyle = `rgba(253, 230, 138, ${0.4 + 0.45 * flicker})`;
          cCtx.lineWidth = 4;
          cCtx.beginPath();
          cCtx.arc(512, 236, 92, 0, Math.PI * 2);
          cCtx.stroke();
          cCtx.beginPath();
          cCtx.arc(512, 236, 70, 0, Math.PI * 2);
          cCtx.stroke();

          cCtx.fillStyle = '#fde68a';
          cCtx.font = 'bold 74px "Plus Jakarta Sans", sans-serif';
          cCtx.textAlign = 'center';
          cCtx.textBaseline = 'middle';
          cCtx.fillText(String(countNum), 512, 236);

          cCtx.fillStyle = '#ffffff';
          cCtx.font = 'bold 26px "Plus Jakarta Sans", sans-serif';
          cCtx.fillText('TURNING ON PROJECTOR · SRKR AIDS-B', 512, 386);
          cinemaTex.needsUpdate = true;
          return;
        }

        const vid = tvVideoRef.current;
        if (vid) {
          if (vid.paused) {
            vid.play().catch(() => {});
          }
          if (vid.readyState >= 2 && vid.videoWidth > 0) {
            cCtx.fillStyle = '#07080d';
            cCtx.fillRect(0, 0, 1024, 512);
            const isPortrait = vid.videoHeight > vid.videoWidth;
            if (isPortrait) {
              const bgScale = Math.max(1024 / vid.videoWidth, 512 / vid.videoHeight);
              const bw = vid.videoWidth * bgScale;
              const bh = vid.videoHeight * bgScale;
              cCtx.save();
              cCtx.globalAlpha = 0.26;
              cCtx.drawImage(vid, (1024 - bw) / 2, (512 - bh) / 2, bw, bh);
              cCtx.restore();

              const scale = Math.min(1024 / vid.videoWidth, 512 / vid.videoHeight);
              const dw = vid.videoWidth * scale;
              const dh = vid.videoHeight * scale;
              cCtx.drawImage(vid, (1024 - dw) / 2, (512 - dh) / 2, dw, dh);
            } else {
              const scale = Math.max(1024 / vid.videoWidth, 512 / vid.videoHeight);
              const dw = vid.videoWidth * scale;
              const dh = vid.videoHeight * scale;
              cCtx.drawImage(vid, (1024 - dw) / 2, (512 - dh) / 2, dw, dh);
            }

            cinemaTex.needsUpdate = true;
            return;
          }
        }

        // Loading / buffering screen while video initializes
        cCtx.fillStyle = '#090b12';
        cCtx.fillRect(0, 0, 1024, 512);
        cCtx.fillStyle = '#fde68a';
        cCtx.font = 'bold 30px "Plus Jakarta Sans", sans-serif';
        cCtx.textAlign = 'center';
        cCtx.fillText('STARTING AIDS-B VIDEO...', 512, 256);
        cinemaTex.needsUpdate = true;
      };
    }

    // ==================== WOODEN BOOKSHELF IN CLEAR RIGHT-FRONT SIGHTLINE ====================
    const booksTuple: [MemoryBookData, MemoryBookData] = [
      roomBooksRef.current[0],
      roomBooksRef.current[1],
    ];
    let bookAnims: Array<{
      pivot: THREE.Group;
      coverPivot: THREE.Group;
      basePos: THREE.Vector3;
      baseRot: THREE.Euler;
      hoverProgress: number;
    }> = [];
    if (!isCinemaVenue) {
      const { group: bookshelfGroup, bookAnims: rawBookAnims } = buildInteractiveBookshelf(
        booksTuple,
        texturesToDispose,
        haloMat,
        brassMat,
      );
      bookshelfGroup.position.set(isSignatureVenue ? 4.85 : 2.95, 0, isSignatureVenue ? -3.05 : -2.35);
      bookshelfGroup.rotation.y = isSignatureVenue ? -0.78 : -0.45;
      scene.add(bookshelfGroup);

      bookAnims = rawBookAnims.map((b, idx) => {
        const bData = booksTuple[idx];
        interactables.push(b.pivot);
        targetInfoMap.set(b.pivot, {
          id: bData.id,
          kind: 'book',
          photo: null,
          book: bData,
          wallLabel: 'Bookshelf',
          slotNumber: idx + 1,
        });
        return {
          ...b,
          hoverProgress: 0,
        };
      });
    }
    let pickingBookIdx: number | null = null;
    let pickingElapsed = 0;

    // ==================== BUILD HANGING WALL PHOTO FRAMES & WIRED FAIRY LIGHTS ====================
    const slots = computeWallSlots(
      effectivePhotos.length,
      isSignatureVenue ? 'signature-day' : isCinemaVenue ? 'cinema' : 'default',
    );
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

    const ceilingBatchPhotos = isSignatureVenue
      ? effectivePhotos.filter((p) => p.id.startsWith('sig-day-series-'))
      : [];
    const wallPhotos = isSignatureVenue
      ? effectivePhotos.filter((p) => !p.id.startsWith('sig-day-series-'))
      : effectivePhotos;

    slots.forEach((slot, idx) => {
      const photo = wallPhotos[idx] ?? null;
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
      const isXWall = rowKey.startsWith('Back') || rowKey.startsWith('Front');
      const sorted = [...pts].sort((a, b) =>
        isXWall ? a.x - b.x : a.z - b.z,
      );
      if (sorted.length < 2) return;
      const first = sorted[0];
      const last = sorted[sorted.length - 1];
      if (isXWall) {
        sorted.unshift(new THREE.Vector3(-6.15, first.y + 0.34, first.z));
        sorted.push(new THREE.Vector3(6.15, last.y + 0.34, last.z));
      } else {
        const wallX = first.x;
        sorted.unshift(new THREE.Vector3(wallX, first.y + 0.34, -5.7));
        sorted.push(new THREE.Vector3(wallX, last.y + 0.34, 5.2));
      }
      addFairyWireString(sorted, 0.16, 2);
    });

    // Overhead Ceiling Gallery for Signature Day Batch Series Photos (80, B, D, 90, 70, E series)
    if (isSignatureVenue && ceilingBatchPhotos.length > 0) {
      const makeBatchCeilingTexture = (item: Room3DPhotoItem): THREE.CanvasTexture => {
        const c = document.createElement('canvas');
        c.width = 768;
        c.height = 512;
        const ctx = c.getContext('2d')!;
        const draw = (img?: HTMLImageElement) => {
          ctx.fillStyle = '#fffdf8';
          ctx.fillRect(0, 0, 768, 512);
          ctx.strokeStyle = '#d4b876';
          ctx.lineWidth = 4;
          ctx.strokeRect(10, 10, 748, 492);
          const px = 22;
          const py = 20;
          const pw = 724;
          const ph = 408;
          ctx.fillStyle = '#f3ebd8';
          ctx.fillRect(px, py, pw, ph);
          if (img) {
            const s = Math.max(pw / img.width, ph / img.height);
            const dw = img.width * s;
            const dh = img.height * s;
            ctx.save();
            ctx.beginPath();
            ctx.rect(px, py, pw, ph);
            ctx.clip();
            ctx.drawImage(img, px + (pw - dw) / 2, py + (ph - dh) / 2, dw, dh);
            ctx.restore();
          }
          ctx.fillStyle = '#0e0e2c';
          ctx.font = 'bold 26px "Plus Jakarta Sans", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(item.title, 384, 464);
          ctx.fillStyle = '#6b5535';
          ctx.font = 'bold 17px "JetBrains Mono", monospace';
          ctx.fillText(item.caption ? item.caption.slice(0, 56) : 'Signature Day 2K23–27', 384, 490);
        };
        draw();
        const tex = new THREE.CanvasTexture(c);
        tex.colorSpace = THREE.SRGBColorSpace;
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => {
          draw(img);
          tex.needsUpdate = true;
        };
        img.src = item.src;
        texturesToDispose.push(tex);
        return tex;
      };

      const ceilBeamXs = [-1.75, 1.75];
      const ceilZs = [-2.2, 0.35, 2.9];
      const ceilHaloGeo = new THREE.PlaneGeometry(1.44, 1.04);
      const ceilWoodGeo = new THREE.BoxGeometry(1.32, 0.92, 0.048);
      const ceilFaceGeo = new THREE.PlaneGeometry(1.24, 0.84);
      const ceilRodGeo = new THREE.CylinderGeometry(0.012, 0.012, 0.56, 8);

      const leftCeilWire: THREE.Vector3[] = [new THREE.Vector3(-1.75, 4.22, -3.4)];
      const rightCeilWire: THREE.Vector3[] = [new THREE.Vector3(1.75, 4.22, -3.4)];

      ceilingBatchPhotos.forEach((batchItem, bIdx) => {
        const aisleIdx = bIdx % ceilBeamXs.length;
        const rowSlot = Math.floor(bIdx / ceilBeamXs.length);
        const px = ceilBeamXs[aisleIdx];
        const pz = ceilZs[rowSlot % ceilZs.length];
        const ry = px < 0 ? 0.32 : -0.32;

        const batchTex = makeBatchCeilingTexture(batchItem);
        const cHolder = new THREE.Group();
        cHolder.position.set(px, 3.48, pz);
        cHolder.rotation.set(0.24, ry, 0);

        const cHalo = new THREE.Mesh(ceilHaloGeo, haloMat);
        cHalo.position.z = -0.032;
        cHalo.visible = false;
        cHalo.name = 'highlightHalo';

        const cWoodBack = new THREE.Mesh(ceilWoodGeo, woodFrameMat);
        const cFaceMat = new THREE.MeshBasicMaterial({ map: batchTex });
        const cFront = new THREE.Mesh(ceilFaceGeo, cFaceMat);
        cFront.position.z = 0.028;
        const cBack = new THREE.Mesh(ceilFaceGeo, cFaceMat);
        cBack.position.z = -0.028;
        cBack.rotation.y = Math.PI;

        [-0.44, 0.44].forEach((rx) => {
          const rod = new THREE.Mesh(ceilRodGeo, brassMat);
          rod.position.set(rx, 0.72, 0);
          cHolder.add(rod);
        });

        const cClip = new THREE.Mesh(clipBodyGeo, clipBodyMat);
        cClip.position.set(0, 0.52, 0.035);
        const cBulb = new THREE.Mesh(clipBulbGeo, clipBulbMat);
        cBulb.position.set(0, 0.59, 0.06);
        const cGlow = new THREE.Mesh(clipGlowGeo, clipGlowMat);
        cGlow.position.set(0, 0.59, 0.06);

        cHolder.add(cHalo, cWoodBack, cFront, cBack, cClip, cBulb, cGlow);
        scene.add(cHolder);
        interactables.push(cHolder);
        targetInfoMap.set(cHolder, {
          id: batchItem.id,
          kind: 'frame',
          photo: batchItem,
          wallLabel: 'Ceiling Gallery',
          slotNumber: bIdx + 1,
        });

        if (aisleIdx === 0) leftCeilWire.push(new THREE.Vector3(px, 4.05, pz));
        else rightCeilWire.push(new THREE.Vector3(px, 4.05, pz));
      });

      leftCeilWire.push(new THREE.Vector3(-1.75, 4.22, 3.9));
      rightCeilWire.push(new THREE.Vector3(1.75, 4.22, 3.9));
      addFairyWireString(leftCeilWire, 0.14, 2);
      addFairyWireString(rightCeilWire, 0.14, 2);
    }

    // Warm overhead fairy-light glow fill for walls
    const warmBackLight = new THREE.PointLight('#ffd275', 0.9, 14);
    warmBackLight.position.set(0, 3.4, -3.8);
    scene.add(warmBackLight);

    // ==================== CONTROLS & HOVER RAYCASTING ====================
    let yaw = 0;
    let pitch = -0.02;
    let isDraggingLook = false;
    let pointerDownPos = { x: 0, y: 0 };
    let pointerDownType = 'mouse';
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
      } else if (info?.kind === 'tv' || info?.kind === 'projector') {
        obj.scale.setScalar(active ? 1.03 : 1);
      } else if (info?.kind === 'screen') {
        obj.scale.setScalar(active ? 1.01 : 1);
      } else if (info?.wallLabel === 'Ceiling Gallery') {
        obj.scale.setScalar(active ? 1.08 : 1);
      } else {
        obj.scale.setScalar(active ? frameScale * 1.1 : frameScale);
      }
      const halo = obj.getObjectByName('highlightHalo');
      if (halo) halo.visible = active;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (isBookOpenRef.current) return;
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
      pointerDownType = e.pointerType || 'mouse';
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
        const dragSlop = (e.pointerType || pointerDownType) === 'touch' ? 14 : 5;
        if (Math.hypot(totalDx, totalDy) > dragSlop) {
          movedDuringDrag = true;
          yaw += stepX * 0.0048;
          pitch = Math.max(-0.55, Math.min(0.68, pitch - stepY * 0.004));
          cameraGoalRef.current = null;
        }
      }

      if (isCinemaVenue) {
        return;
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
      const tapSlop = (e.pointerType || pointerDownType) === 'touch' ? 16 : 8;
      const wasClick =
        !movedDuringDrag && Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y) < tapSlop;
      isDraggingLook = false;
      if (!wasClick) return;

      if (isCinemaVenue) {
        return;
      }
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

      if (info.kind === 'tv' || info.kind === 'projector' || info.kind === 'screen') {
        toggleTvPower();
        return;
      }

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
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || 560;
      const nextAspect = w / Math.max(1, h);
      camera.fov = nextAspect < 0.9 ? 74 : 60;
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

      if (isBookOpenRef.current) {
        keys.clear();
      }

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
        const lerpRate = reducedMotion ? 1 : isCinemaVenue ? 0.055 : 0.1;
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

      if (ceilingFans.length > 0 && !reducedMotion) {
        for (const fan of ceilingFans) {
          fan.rotation.y += dt * 3.8;
        }
      }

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

      if (updateTvDisplay) {
        updateTvDisplay(clock.elapsedTime);
      }

      if (updateCinemaDisplay) {
        updateCinemaDisplay(dt, clock.elapsedTime);
      }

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
  }, [expanded, isMobileCinema, roomKey, roomNumber, roomTitle, roomSubtitle, accentColor, photoSignature, reducedMotion]);

  return (
    <section
      aria-label={`3D Gallery of ${roomTitle}`}
      className={
        layout === 'card'
          ? 'ink-card overflow-hidden rounded-3xl bg-[#fff8ec]'
          : expanded
            ? 'relative flex h-[calc(100dvh-58px)] w-full flex-col overflow-hidden bg-[#fff8ec]'
            : 'w-full border-b-2 border-[#0e0e2c]/15 bg-[#fff8ec]'
      }
    >
      {/* Top Toolbar */}
      <div
        className={
          layout === 'card'
            ? 'flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#0e0e2c] bg-white px-4 py-3 sm:px-5'
            : 'flex w-full shrink-0 flex-wrap items-center justify-between gap-2 border-b-2 border-[#0e0e2c]/15 bg-[#fff8ec] px-3 py-2 sm:px-5'
        }
      >
        <div className="flex min-w-0 items-center gap-2">
          {layout !== 'card' && (
            <Link
              to="/floor"
              className="ink-pill touch-manipulation inline-flex shrink-0 items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[11px] font-extrabold text-[#0e0e2c]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Floor</span>
            </Link>
          )}
          <span
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl border-2 border-[#0e0e2c] text-[#0e0e2c]"
            style={{ backgroundColor: accentColor }}
          >
            <Eye className="h-3.5 w-3.5" />
          </span>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="truncate font-display text-xs font-extrabold text-[#0e0e2c] sm:text-sm">
                Room {roomNumber} · {roomTitle}
              </span>
              {roomKey !== 'terrace' && (
                <span className="shrink-0 rounded-full border border-[#0e0e2c] bg-[#fff3b0] px-2 py-0.5 font-mono text-[10px] font-extrabold text-[#0e0e2c]">
                  {effectivePhotos.length} {effectivePhotos.length === 1 ? 'Photo' : 'Photos'}
                </span>
              )}
            </div>
            {roomKey !== 'terrace' && (
              <p className="hidden text-[10px] font-semibold text-[#4b4b63] lg:block">
                Drag to look around · WASD or tap floor to walk · Hover any frame for details · Click to zoom
              </p>
            )}
          </div>
        </div>

        <div className="flex max-w-full items-center gap-1.5 overflow-x-auto pb-0.5 sm:flex-wrap sm:overflow-visible sm:pb-0">
          {expanded && roomKey !== 'terrace' && (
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
                  className={`ink-pill touch-manipulation shrink-0 rounded-full px-2.5 py-1 text-[11px] font-extrabold text-[#0e0e2c] sm:px-3 ${
                    wallFocus === btn.id ? 'bg-[#ffd93b]' : 'bg-white'
                  }`}
                >
                  {btn.label}
                </button>
              ))}
            </>
          )}

          {expanded && roomKey === 'terrace' && (
            <>
              <button
                type="button"
                onClick={() => toggleTvPower()}
                className={`ink-pill touch-manipulation inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-extrabold ${
                  tvOn
                    ? 'bg-[#22c55e] text-[#052e16]'
                    : 'bg-[#ffd93b] text-[#0e0e2c]'
                }`}
              >
                <Power className="h-3.5 w-3.5" />
                <span>{tvOn ? 'Turn OFF Projector' : 'Turn ON Projector'}</span>
              </button>
              {tvOn && (
                <button
                  type="button"
                  onClick={() => setTvMuted((prev) => !prev)}
                  className="ink-pill touch-manipulation inline-flex shrink-0 items-center gap-1.5 rounded-full bg-white px-2.5 py-1.5 text-[11px] font-extrabold text-[#0e0e2c]"
                >
                  {tvMuted ? (
                    <VolumeX className="h-3.5 w-3.5 text-[#b91c1c]" />
                  ) : (
                    <Volume2 className="h-3.5 w-3.5 text-[#15803d]" />
                  )}
                  <span>{tvMuted ? 'Unmute' : 'Sound ON'}</span>
                </button>
              )}
            </>
          )}

          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className="ink-pill touch-manipulation inline-flex shrink-0 items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[11px] font-extrabold text-[#0e0e2c] sm:px-3"
          >
            {expanded ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
            <span>
              {expanded ? (isMobileCinema ? 'Hide Screen' : 'Hide 3D') : isMobileCinema ? 'Open Screen' : 'Open 3D'}
            </span>
          </button>
        </div>
      </div>

      {/* Mobile Direct Video Theatre Mode (no WebGL overhead on phones, end-of-video First Floor prompt) */}
      {expanded && isMobileCinema && (
        <div className="relative flex min-h-0 flex-1 w-full flex-col items-center justify-center overflow-hidden bg-gradient-to-b from-[#170912] via-[#0c0a14] to-[#120912] px-3 py-4 max-sm:landscape:h-[80dvh] sm:min-h-[420px]">
          <div className="mb-2 text-center font-mono text-[10px] font-extrabold uppercase tracking-[0.22em] text-[#fde68a]/85">
            Cinema · SRKR AIDS-B Theatre
          </div>

          <div className="relative flex h-full max-h-[68dvh] w-full max-w-2xl flex-1 items-center justify-center overflow-hidden rounded-2xl border-[3px] border-[#d4af37]/75 bg-black shadow-[0_14px_40px_rgba(0,0,0,0.75)]">
            {activeVideoSrc && (
              <video
                ref={tvVideoRef}
                src={activeVideoSrc}
                controls={tvOn && mobileBootReady && !mobileEnded}
                playsInline
                muted={tvMuted}
                preload="auto"
                onEnded={() => setMobileEnded(true)}
                className={`h-full w-full object-contain transition-opacity duration-300 ${
                  tvOn && mobileBootReady && !mobileEnded
                    ? 'opacity-100'
                    : 'pointer-events-none opacity-0'
                }`}
              />
            )}

            {!tvOn && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-gradient-to-b from-[#1a1524] to-[#0c0a12] p-6 text-center">
                <span className="flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-[#d4af37] bg-[#2a1220] text-[#fde68a]">
                  <Film className="h-7 w-7" />
                </span>
                <p className="mt-4 font-display text-xl font-extrabold text-[#fca5a5]">
                  PROJECTOR IS OFF
                </p>
                <p className="mt-1.5 max-w-xs text-xs font-semibold text-[#e2e8f0]">
                  Tap <strong className="text-[#ffd93b]">Turn ON Projector</strong> above to start the AIDS-B cinema screening.
                </p>
              </div>
            )}

            {tvOn && !mobileBootReady && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#090b12] p-6 text-center">
                <div className="flex h-20 w-20 animate-pulse items-center justify-center rounded-full border-4 border-[#fde68a] text-[#fde68a]">
                  <Film className="h-9 w-9 animate-spin" />
                </div>
                <p className="mt-4 font-display text-base font-extrabold tracking-wide text-[#fde68a]">
                  TURNING ON PROJECTOR · SRKR AIDS-B
                </p>
                <p className="mt-1 text-xs font-semibold text-white/75">
                  Starting video screening...
                </p>
              </div>
            )}

            {tvOn && mobileEnded && (
              <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-[#090b12]/95 p-6 text-center backdrop-blur-sm">
                <span className="inline-block rounded-full border border-[#d4af37] bg-[#2a1220] px-3 py-1 font-mono text-[10px] font-extrabold uppercase tracking-widest text-[#fde68a]">
                  Screening Complete
                </span>
                <h3 className="mt-3 font-display text-2xl font-extrabold text-white">
                  SRKR AIDS-B Cinema
                </h3>
                <p className="mt-1 max-w-xs text-xs font-medium text-[#cbd5e1]">
                  Hope you enjoyed our memories on the big screen!
                </p>
                <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                  <Link
                    to="/floor"
                    className="ink-pill touch-manipulation inline-flex items-center gap-2 rounded-full bg-[#3ed48c] px-5 py-2.5 text-xs font-extrabold text-[#0e0e2c]"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    <span>Back to First Floor</span>
                  </Link>
                  <button
                    type="button"
                    onClick={handleReplayMobileCinema}
                    className="ink-pill touch-manipulation inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2.5 text-xs font-extrabold text-[#0e0e2c]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Watch Again</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 3D Canvas Viewport */}
      {expanded && !isMobileCinema && (
          <div
            className={
              layout === 'card'
                ? 'relative h-[calc(100dvh-215px)] min-h-[360px] max-h-[760px] w-full touch-none select-none max-sm:landscape:h-[82dvh]'
                : 'relative min-h-0 flex-1 w-full touch-none select-none'
            }
            style={{
              cursor:
                roomKey !== 'terrace' &&
                (inspected?.kind === 'book' || inspected?.kind === 'tv' || inspected?.photo)
                  ? 'pointer'
                  : 'grab',
            }}
          >
            <div ref={mountRef} className="h-full w-full touch-none" />

            <MobileMovePad
              touchVectorRef={touchVectorRef}
              className="absolute bottom-3 left-3 z-20"
            />

            {/* Quick Pick-Book Shelf Pill on Top-Left of Canvas (hidden in Cinema) */}
            {roomKey !== 'terrace' && (
              <div className="absolute left-3 right-3 top-3 z-20 flex flex-wrap items-center justify-between gap-1.5 pointer-events-none">
                <div className="flex flex-wrap items-center gap-1.5 pointer-events-auto">
                  {roomBooks.map((bk) => (
                    <button
                      key={bk.id}
                      type="button"
                      onClick={() => setOpenBook(bk)}
                      className="ink-pill touch-manipulation inline-flex items-center gap-1.5 rounded-full bg-[#fff8ec]/95 px-3 py-1 text-[11px] font-extrabold text-[#0e0e2c]"
                    >
                      <BookOpen className="h-3.5 w-3.5" style={{ color: bk.coverColor }} />
                      <span>{bk.volumeLabel}</span>
                    </button>
                  ))}
                </div>

                {roomKey === 'signature-day' && (
                  <div className="flex flex-wrap items-center gap-1.5 pointer-events-auto">
                    <button
                      type="button"
                      onClick={() => toggleTvPower()}
                      className={`ink-pill touch-manipulation inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-extrabold ${
                        tvOn
                          ? 'bg-[#22c55e] text-[#052e16]'
                          : 'bg-[#1e293b] text-white'
                      }`}
                    >
                      <Power className="h-3.5 w-3.5" />
                      <span>TV: {tvOn ? 'ON' : 'OFF'}</span>
                    </button>
                    {tvOn && (
                      <button
                        type="button"
                        onClick={() => setTvMuted((prev) => !prev)}
                        className="ink-pill touch-manipulation inline-flex items-center gap-1.5 rounded-full bg-[#fff8ec]/95 px-2.5 py-1 text-[11px] font-extrabold text-[#0e0e2c]"
                      >
                        {tvMuted ? (
                          <VolumeX className="h-3.5 w-3.5 text-[#b91c1c]" />
                        ) : (
                          <Volume2 className="h-3.5 w-3.5 text-[#15803d]" />
                        )}
                        <span>{tvMuted ? 'Unmute' : 'Sound ON'}</span>
                      </button>
                    )}
                    <label className="ink-pill touch-manipulation inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#fff8ec]/95 px-3 py-1 text-[11px] font-extrabold text-[#0e0e2c]">
                      <Upload className="h-3.5 w-3.5 text-[#0f5132]" />
                      <span>{customVideoName ? 'Change Video' : 'Play Video (.mp4)'}</span>
                      <input
                        type="file"
                        accept="video/*"
                        onChange={handleUploadTvVideo}
                        className="sr-only"
                      />
                    </label>
                  </div>
                )}
              </div>
            )}

            {/* Live Cursor Hover Details Popup (disabled inside Cinema Theatre) */}
            {roomKey !== 'terrace' && inspected && hoverScreenPos && (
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
                {inspected.kind === 'tv' ? (
                  <div>
                    <span
                      className={`inline-block rounded-full border border-[#0e0e2c] px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wider ${
                        tvOn ? 'bg-[#86efac] text-[#052e16]' : 'bg-[#fca5a5] text-[#450a0a]'
                      }`}
                    >
                      Stage Smart TV · {tvOn ? 'Power ON' : 'Power OFF'}
                    </span>
                    <div className="mt-1 font-display text-sm font-extrabold text-[#0e0e2c]">
                      Signature Day 2K23–27 TV
                    </div>
                    <p className="mt-0.5 text-[11px] font-medium text-[#4b4b63]">
                      {tvOn
                        ? customVideoName
                          ? `Now playing ${customVideoName}`
                          : 'Playing Signature Day Highlight Reel · Click to turn OFF'
                        : 'TV screen is turned OFF · Click the ON/OFF switch to play'}
                    </p>
                    <div className="mt-1.5 inline-flex items-center gap-1 text-[10px] font-extrabold text-[#15803d]">
                      <Tv className="h-3 w-3" />
                      Click TV or switch to toggle {tvOn ? 'OFF' : 'ON'}
                    </div>
                  </div>
                ) : inspected.kind === 'book' && inspected.book ? (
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

      {/* Live DOM-mounted <video> element for 3D canvas rooms (Signature Day TV & Desktop Cinema) */}
      {activeVideoSrc && !isMobileCinema && (
        <video
          ref={tvVideoRef}
          src={activeVideoSrc}
          loop
          playsInline
          muted={tvMuted}
          preload="auto"
          className="pointer-events-none fixed left-0 top-0 h-px w-px opacity-[0.001]"
        />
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
