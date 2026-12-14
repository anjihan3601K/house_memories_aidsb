import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import * as THREE from 'three';
import {
  Archive,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  BookOpen,
  DoorOpen,
  Eye,
  Map as MapIcon,
  X,
} from 'lucide-react';
import { MEMBERS } from '@/data/members';
import { GROUP_PHOTOS } from '@/data/groupPhotos';
import { SIGNATURE_DAY_ENTRIES } from '@/data/signatureDay';
import { CLASS_REPRESENTATIVES } from '@/data/crs';
import { FIRST_FLOOR_ROOMS } from '@/data/rooms';

const HALL_GROUP_PHOTOS = GROUP_PHOTOS.filter((g) => g.event !== 'Signature Day');
const HALL_BATCH_PHOTOS = SIGNATURE_DAY_ENTRIES.filter((s) => s.id.startsWith('sig-day-series-'));
import { ProgressiveImage } from '@/components/common/ProgressiveImage';
import { Lightbox, type LightboxItem } from '@/components/lightbox/Lightbox';
import { MobileMovePad } from '@/components/common/MobileMovePad';
import {
  MemoryBookReaderModal,
  type MemoryBookData,
} from '@/components/room-3d/MemoryBookReaderModal';
import {
  buildAllMemberBookPages,
  buildBrassChandelier,
  buildInteractiveBookshelf,
  buildRealisticLoungeSet,
} from '@/components/room-3d/architecturalInterior';
import { normalizeMemorySrc } from '@/components/room-3d/SharedGroupMemoriesSection';
import {
  buildBotanicalPlant,
  createHardwoodTextures,
  createPlasterTextures,
  createPorcelainTileTextures,
} from '@/lib/pbrTextures';
import { useAudio } from '@/hooks/useAudio';
import { useMascot } from '@/hooks/useMascot';
import { usePrefetch } from '@/hooks/usePrefetch';
import { useReducedMotion } from '@/hooks/useReducedMotion';

export type HallWallView = 'left' | 'center' | 'right' | 'floor';

interface House3DWorldProps {
  activeWall: HallWallView;
}

interface InteractiveTargetInfo {
  id: string;
  kind: 'member' | 'group' | 'slot' | 'cr' | 'stairs' | 'store' | 'room' | 'book';
  title: string;
  subtitle?: string;
  badge?: string;
  detailLine?: string;
  memoryText?: string;
  thumbnail?: string;
  route?: string;
  lightboxSrc?: string;
  zone?: string;
  book?: MemoryBookData;
}

const PIN_HEX = ['#ffd93b', '#3ed48c', '#ff86b8', '#8fb8ff', '#ff8a3d'];

function makePolaroidTexture(
  label: string,
  sublabel: string,
  accentHex: string,
  photoUrl?: string,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 300;
  const ctx = canvas.getContext('2d')!;

  const drawFrame = (img?: HTMLImageElement) => {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, 256, 300);

    ctx.strokeStyle = '#0e0e2c';
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, 248, 292);

    ctx.fillStyle = '#fff8ec';
    ctx.fillRect(20, 22, 216, 206);

    if (img) {
      const scale = Math.max(216 / img.width, 206 / img.height);
      const dw = img.width * scale;
      const dh = img.height * scale;
      ctx.save();
      ctx.beginPath();
      ctx.rect(20, 22, 216, 206);
      ctx.clip();
      ctx.drawImage(img, 20 + (216 - dw) / 2, 22 + (206 - dh) / 2, dw, dh);
      ctx.restore();
    } else {
      ctx.fillStyle = accentHex;
      ctx.globalAlpha = 0.28;
      ctx.fillRect(20, 22, 216, 206);
      ctx.globalAlpha = 1;

      ctx.fillStyle = '#0e0e2c';
      ctx.font = 'bold 34px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(label.slice(0, 9), 128, 128);
    }

    ctx.strokeStyle = '#0e0e2c';
    ctx.lineWidth = 4;
    ctx.strokeRect(20, 22, 216, 206);

    ctx.fillStyle = accentHex;
    ctx.fillRect(88, 0, 80, 18);
    ctx.strokeStyle = '#0e0e2c';
    ctx.lineWidth = 3;
    ctx.strokeRect(88, 0, 80, 18);

    ctx.fillStyle = '#0e0e2c';
    ctx.font = label.length > 20 ? 'bold 15px "Plus Jakarta Sans", sans-serif' : 'bold 19px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(label.slice(0, 26), 128, 258);

    ctx.fillStyle = '#4b4b63';
    ctx.font = '700 15px monospace';
    ctx.fillText(sublabel.slice(0, 20), 128, 283);
  };

  drawFrame();
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;

  if (photoUrl) {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      drawFrame(img);
      texture.needsUpdate = true;
    };
    img.src = photoUrl;
  }

  return texture;
}

function makePlaqueTexture(title: string, subtitle: string, bgColor: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 140;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, 512, 140);
  ctx.strokeStyle = '#0e0e2c';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, 502, 130);

  ctx.fillStyle = '#0e0e2c';
  ctx.font = '800 42px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(title, 256, 68);

  ctx.font = '700 26px monospace';
  ctx.fillText(subtitle, 256, 108);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeWelcomeMatTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 384;
  const ctx = canvas.getContext('2d')!;

  // Woven coir mat base
  ctx.fillStyle = '#e5b97e';
  ctx.fillRect(0, 0, 768, 384);

  // Subtle woven stripes
  ctx.fillStyle = 'rgba(14, 14, 44, 0.06)';
  for (let y = 12; y < 384; y += 16) {
    ctx.fillRect(0, y, 768, 4);
  }

  // Bold ink mat border + sun inner trim
  ctx.strokeStyle = '#0e0e2c';
  ctx.lineWidth = 16;
  ctx.strokeRect(14, 14, 740, 356);
  ctx.strokeStyle = '#ffd93b';
  ctx.lineWidth = 6;
  ctx.strokeRect(32, 32, 704, 320);

  ctx.fillStyle = '#0e0e2c';
  ctx.textAlign = 'center';
  ctx.font = '800 54px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('WELCOME GUYS!', 384, 154);

  ctx.font = '700 48px "Caveat", cursive, sans-serif';
  ctx.fillText('have a look around you', 384, 232);

  ctx.fillStyle = '#3ed48c';
  ctx.fillRect(244, 272, 280, 44);
  ctx.strokeStyle = '#0e0e2c';
  ctx.lineWidth = 5;
  ctx.strokeRect(244, 272, 280, 44);
  ctx.fillStyle = '#0e0e2c';
  ctx.font = '800 22px monospace';
  ctx.fillText('SRKR 2027 AIDS - B', 384, 302);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function House3DWorld({ activeWall }: House3DWorldProps) {
  const navigate = useNavigate();
  const reducedMotion = useReducedMotion();
  const { setRoomAudio, playSfx } = useAudio();
  const { guide } = useMascot();
  const { prefetchRoute } = usePrefetch();

  const isFloorMode = activeWall === 'floor';

  const mountRef = useRef<HTMLDivElement>(null);
  const touchVectorRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const [inspected, setInspected] = useState<InteractiveTargetInfo | null>(null);
  const [hoverScreenPos, setHoverScreenPos] = useState<{ x: number; y: number } | null>(null);
  const [playerMini, setPlayerMini] = useState({ x: 0, z: 3.5, yaw: 0, floor: 0 });
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [openBook, setOpenBook] = useState<MemoryBookData | null>(null);
  const [showMinimap, setShowMinimap] = useState(true);
  const isModalOpenRef = useRef(false);
  isModalOpenRef.current = Boolean(openBook || lightboxIndex !== null);
  const [showDoorWelcome, setShowDoorWelcome] = useState(activeWall === 'center');

  const hallBooks = useMemo<[MemoryBookData, MemoryBookData]>(() => {
    const seenBookSrcs = new Set<string>();
    const groupPages = HALL_GROUP_PHOTOS.filter((g) => {
      const k = normalizeMemorySrc(g.full || g.thumbnail);
      if (k && seenBookSrcs.has(k)) return false;
      if (k) seenBookSrcs.add(k);
      return true;
    }).map((g, idx) => ({
      id: g.id,
      title: g.title,
      chapter: 'Group Photos',
      image: g.full,
      caption: g.caption,
      story:
        g.caption ||
        `${g.event} (${g.year}) — treasured snapshot from our SRKR AIDS-B memories.`,
      subtitle: `${g.event} · ${g.year}`,
      tags: ['GroupPhotos', g.event, g.year, `Plate-${idx + 1}`].filter(Boolean),
      accent: '#ffd93b',
    }));

    const batchPages = HALL_BATCH_PHOTOS.map((b, idx) => ({
      id: b.id,
      title: b.name,
      chapter: 'Batches',
      image: b.photo?.full || b.photo?.thumbnail,
      caption: b.note || 'AIDS-B Batch Series Memory',
      story:
        b.note ||
        `${b.name} — Signature Day 2K23–27 batch squad memory from SRKR AIDS-B.`,
      subtitle: `Batch Series · Plate #${idx + 1}`,
      tags: ['Batches', 'Series', 'SignatureDay', 'SRKR-AIDS-B'],
      accent: '#3ed48c',
    }));

    const combinedBook1Pages = [...groupPages, ...batchPages];
    const memberPages = buildAllMemberBookPages();

    return [
      {
        id: 'hall-group-book',
        volumeLabel: 'Book I',
        title: 'House Memory Chronicle',
        subtitle: 'Group Photos & Batches',
        coverColor: '#253370',
        spineColor: '#19224d',
        accentHex: '#d4af37',
        chapters: [
          { id: 'groups', label: 'Group Photos', startIndex: 0, count: groupPages.length },
          {
            id: 'batches',
            label: 'Batches',
            startIndex: groupPages.length,
            count: batchPages.length,
          },
        ],
        pages: combinedBook1Pages.length > 0 ? combinedBook1Pages : memberPages.slice(0, 6),
      },
      {
        id: 'hall-class-book',
        volumeLabel: 'Book II',
        title: 'AIDS-B Class Portraits',
        subtitle: 'Friends & Stories',
        coverColor: '#6d2336',
        spineColor: '#4a1523',
        accentHex: '#e5c158',
        pages: memberPages,
      },
    ];
  }, []);
  const hallBooksRef = useRef(hallBooks);
  hallBooksRef.current = hallBooks;

  // Show the animated welcome banner only right when entering through the main door
  useEffect(() => {
    if (activeWall !== 'center') {
      setShowDoorWelcome(false);
      return;
    }
    setShowDoorWelcome(true);
    const timer = window.setTimeout(() => setShowDoorWelcome(false), 3200);
    return () => window.clearTimeout(timer);
  }, [activeWall]);

  const isFloorModeRef = useRef<boolean>(isFloorMode);
  const cameraGoalRef = useRef<{
    pos: THREE.Vector3;
    yaw: number;
    pitch: number;
    active: boolean;
    onArrive?: () => void;
  } | null>(null);

  useEffect(() => {
    isFloorModeRef.current = isFloorMode;
  }, [isFloorMode]);

  useEffect(() => {
    setRoomAudio(isFloorMode ? 'floor' : 'hall');
  }, [isFloorMode, setRoomAudio]);

  const lightboxItems: LightboxItem[] = useMemo(
    () => [
      ...HALL_GROUP_PHOTOS.map((p) => ({
        id: p.id,
        src: p.full,
        title: p.title,
        caption: p.caption,
        meta: [p.event, p.year].filter(Boolean).join(' · '),
      })),
      ...HALL_BATCH_PHOTOS.filter((b) => Boolean(b.photo?.full)).map((b) => ({
        id: b.id,
        src: b.photo!.full,
        title: b.name,
        caption: b.note,
        meta: 'Batches · Signature Day 2K23–27',
      })),
    ],
    [],
  );

  useEffect(() => {
    if (activeWall === 'left') {
      cameraGoalRef.current = {
        pos: new THREE.Vector3(-1.2, 1.75, 0.2),
        yaw: Math.PI / 2,
        pitch: 0.04,
        active: true,
      };
    } else if (activeWall === 'right') {
      cameraGoalRef.current = {
        pos: new THREE.Vector3(1.2, 1.75, 0.2),
        yaw: -Math.PI / 2,
        pitch: 0.04,
        active: true,
      };
    } else if (activeWall === 'floor') {
      cameraGoalRef.current = {
        pos: new THREE.Vector3(0, 5.35, -9.2),
        yaw: 0,
        pitch: -0.02,
        active: true,
      };
    } else {
      // Enter through the main door looking down at the Welcome Mat, then glide up smoothly into the room
      cameraGoalRef.current = {
        pos: new THREE.Vector3(0, 1.75, 4.3),
        yaw: 0,
        pitch: 0.03,
        active: true,
      };
    }
  }, [activeWall]);

  const triggerClimbStairs = () => {
    playSfx('footsteps');
    cameraGoalRef.current = {
      pos: new THREE.Vector3(0, 5.35, -9.2),
      yaw: 0,
      pitch: 0.05,
      active: true,
      onArrive: () => {
        if (!isFloorModeRef.current) navigate('/floor');
      },
    };
  };

  const triggerEnterStore = () => {
    playSfx('footsteps');
    window.setTimeout(() => playSfx('doorOpen'), 250);
    cameraGoalRef.current = {
      pos: new THREE.Vector3(0, 1.7, -8.8),
      yaw: 0,
      pitch: 0,
      active: true,
      onArrive: () => navigate('/store'),
    };
  };

  const triggerOpenRoom = (route: string) => {
    playSfx('doorCreak');
    navigate(route);
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || 560;
    const initialAspect = width / Math.max(1, height);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xfff8ec);

    const walkCamera = new THREE.PerspectiveCamera(
      initialAspect < 0.9 ? 74 : 62,
      initialAspect,
      0.1,
      120,
    );
    if (activeWall === 'left') {
      walkCamera.position.set(-1.2, 1.75, 0.2);
    } else if (activeWall === 'right') {
      walkCamera.position.set(1.2, 1.75, 0.2);
    } else if (activeWall === 'floor') {
      walkCamera.position.set(0, 5.35, -9.2);
    } else {
      // Spawn cleanly inside the entrance looking straight into the Grand Hall
      walkCamera.position.set(0, 1.72, 4.4);
    }

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    renderer.domElement.style.touchAction = 'none';
    container.appendChild(renderer.domElement);

    scene.add(new THREE.AmbientLight(0xfff6e5, 0.98));
    const dirLight = new THREE.DirectionalLight(0xffe6b8, 1.05);
    dirLight.position.set(6, 14, 8);
    dirLight.castShadow = true;
    scene.add(dirLight);

    const hallLamp = new THREE.PointLight(0xffd93b, 1.6, 20);
    hallLamp.position.set(0, 3.3, 0);
    scene.add(hallLamp);

    const corridorLamp = new THREE.PointLight(0xffe6bc, 1.65, 22);
    corridorLamp.position.set(0, 6.4, -14.0);
    scene.add(corridorLamp);

    const texturesToDispose: THREE.Texture[] = [];
    const floatingFrames: { mesh: THREE.Object3D; baseY: number; phase: number }[] = [];

    // Photorealistic Architectural PBR Materials (veined porcelain tiles, stucco walls, walnut wood)
    const wallTex = createPlasterTextures(6, 2, '#f2ede3');
    const hallTileTex = createPorcelainTileTextures(10, 10, false);
    const corrTileTex = createPorcelainTileTextures(4, 12, false);
    const woodTex = createHardwoodTextures(2, 2, '#5a361e', '#381e0f');
    texturesToDispose.push(
      wallTex.map,
      wallTex.bumpMap,
      hallTileTex.map,
      hallTileTex.bumpMap,
      hallTileTex.roughnessMap,
      corrTileTex.map,
      corrTileTex.bumpMap,
      corrTileTex.roughnessMap,
      woodTex.map,
      woodTex.bumpMap,
    );

    const wallCreamMat = new THREE.MeshStandardMaterial({
      map: wallTex.map,
      bumpMap: wallTex.bumpMap,
      bumpScale: 0.014,
      roughness: 0.78,
    });
    const floorTileMat = new THREE.MeshStandardMaterial({
      map: hallTileTex.map,
      bumpMap: hallTileTex.bumpMap,
      bumpScale: 0.022,
      roughnessMap: hallTileTex.roughnessMap,
      roughness: 0.35,
      metalness: 0.08,
    });
    const corrTileMat = new THREE.MeshStandardMaterial({
      map: corrTileTex.map,
      bumpMap: corrTileTex.bumpMap,
      bumpScale: 0.022,
      roughnessMap: corrTileTex.roughnessMap,
      roughness: 0.35,
      metalness: 0.08,
    });
    const floorWoodMat = new THREE.MeshStandardMaterial({
      map: woodTex.map,
      bumpMap: woodTex.bumpMap,
      bumpScale: 0.015,
      roughness: 0.48,
    });
    const rugMat = new THREE.MeshStandardMaterial({ color: 0x7c6d5c, roughness: 0.94 });
    const walnutMat = floorWoodMat;
    const brassMat = new THREE.MeshStandardMaterial({
      color: 0xd4af37,
      metalness: 0.8,
      roughness: 0.28,
    });
    const inkMat = new THREE.MeshStandardMaterial({ color: 0x1e202b, roughness: 0.4, metalness: 0.5 });
    const trimCreamMat = new THREE.MeshStandardMaterial({ color: 0xe3dac9, roughness: 0.65 });
    const cordMat = new THREE.MeshBasicMaterial({ color: 0x2b241d });
    const haloMat = new THREE.MeshBasicMaterial({ color: 0xffd93b, side: THREE.DoubleSide });

    const ceilingGroup = new THREE.Group();
    scene.add(ceilingGroup);

    const interactables: THREE.Object3D[] = [];
    const targetInfoMap = new Map<THREE.Object3D, InteractiveTargetInfo>();

    // ==================== GROUND FLOOR HALL (REALISTIC MARBLE TILED FLOOR & ARCHITECTURE) ====================
    const hallFloor = new THREE.Mesh(new THREE.BoxGeometry(15.2, 0.2, 15.2), floorTileMat);
    hallFloor.position.set(0, -0.1, 0);
    hallFloor.receiveShadow = true;
    scene.add(hallFloor);

    // Compact woven runner rug in center leaving wide marble tiles visible all around
    const hallRug = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.024, 3.6), rugMat);
    hallRug.position.set(0, 0.015, -0.4);
    hallRug.receiveShadow = true;
    scene.add(hallRug);

    // Architectural baseboard skirting & chair-rail molding + corner pilasters
    [
      { w: 15.0, h: 0.14, d: 0.1, x: 0, y: 0.07, z: 7.36 },
      { w: 0.1, h: 0.14, d: 15.0, x: -7.36, y: 0.07, z: 0 },
      { w: 0.1, h: 0.14, d: 15.0, x: 7.36, y: 0.07, z: 0 },
    ].forEach((b) => {
      const sk = new THREE.Mesh(new THREE.BoxGeometry(b.w, b.h, b.d), trimCreamMat);
      sk.position.set(b.x, b.y, b.z);
      scene.add(sk);
    });

    // Overhead warm brass chandelier casting cozy golden hall light
    const hallChandelier = buildBrassChandelier(brassMat);
    hallChandelier.position.set(0, 4.3, -0.2);
    ceilingGroup.add(hallChandelier);

    // Tufted Lounge Sofa + Glass Coffee Table on Left Lounge Nook
    const hallLounge = buildRealisticLoungeSet('#2c3e55', brassMat, inkMat);
    hallLounge.position.set(-4.65, 0, -0.4);
    hallLounge.rotation.y = Math.PI / 2;
    scene.add(hallLounge);

    // Prominent Walnut & Brass Memory Bookshelf on Right Hall Nook (clearly visible on entry!)
    const { group: hallBookshelf, bookAnims: hallBookAnims } = buildInteractiveBookshelf(
      hallBooksRef.current,
      texturesToDispose,
      haloMat,
      brassMat,
    );
    hallBookshelf.position.set(4.55, 0, -1.65);
    hallBookshelf.rotation.y = -0.72;
    scene.add(hallBookshelf);

    const allShelfBookAnims: {
      pivot: THREE.Group;
      coverPivot: THREE.Group;
      basePos: THREE.Vector3;
      baseRot: THREE.Euler;
      bookSlot: number;
    }[] = [];

    hallBookAnims.forEach((b, idx) => {
      allShelfBookAnims.push({ ...b, bookSlot: idx });
      const bk = hallBooksRef.current[idx];
      interactables.push(b.pivot);
      targetInfoMap.set(b.pivot, {
        id: bk.id,
        kind: 'book',
        title: `${bk.volumeLabel} · ${bk.title}`,
        subtitle: `${bk.pages.length} memory spreads`,
        badge: 'Memory Book',
        detailLine: 'Click book to pick up & flip pages (Photo + Notes & Tags)',
        zone: 'Hall Shelf',
        book: bk,
      });
    });

    // Realistic Botanical Potted Indoor Palms around Hall corners & entrance
    [
      [-5.95, 0, -4.8, 1.25],
      [5.95, 0, -4.8, 1.25],
      [-5.65, 0, 5.1, 1.1],
      [5.65, 0, 5.1, 1.1],
    ].forEach(([px, py, pz, s]) => {
      const plant = buildBotanicalPlant(s);
      plant.position.set(px, py, pz);
      scene.add(plant);
    });

    // 3D Floor Welcome Mat right inside the main entrance
    const matTex = makeWelcomeMatTexture();
    texturesToDispose.push(matTex);
    const welcomeMatMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(3.2, 1.6),
      new THREE.MeshBasicMaterial({ map: matTex }),
    );
    welcomeMatMesh.rotation.x = -Math.PI / 2;
    welcomeMatMesh.position.set(0, 0.04, 2.35);
    scene.add(welcomeMatMesh);

    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.25, 4.4, 15.2), wallCreamMat);
    leftWall.position.set(-7.5, 2.2, 0);
    scene.add(leftWall);

    const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.25, 4.4, 15.2), wallCreamMat);
    rightWall.position.set(7.5, 2.2, 0);
    scene.add(rightWall);

    const frontWall = new THREE.Mesh(new THREE.BoxGeometry(15.2, 4.4, 0.25), wallCreamMat);
    frontWall.position.set(0, 2.2, 7.5);
    scene.add(frontWall);

    const hallCeiling = new THREE.Mesh(new THREE.BoxGeometry(15.2, 0.2, 15.2), wallCreamMat);
    hallCeiling.position.set(0, 4.4, 0);
    ceilingGroup.add(hallCeiling);

    // ==================== MEMORIES SCATTERED ALL OVER THE ROOM + WIRED FAIRY LIGHTS ====================
    const polaroidGeo = new THREE.PlaneGeometry(1.18, 1.38);
    const haloGeo = new THREE.PlaneGeometry(1.36, 1.56);

    const copperWireMat = new THREE.MeshStandardMaterial({
      color: 0xd49a45,
      metalness: 0.72,
      roughness: 0.28,
      emissive: 0x5a3608,
      emissiveIntensity: 0.25,
    });
    const hallClipMat = new THREE.MeshStandardMaterial({
      color: 0xfff6d6,
      emissive: 0xffb830,
      emissiveIntensity: 0.48,
      transparent: true,
      opacity: 0.88,
      roughness: 0.2,
    });
    const hallClipGeo = new THREE.BoxGeometry(0.11, 0.23, 0.08);
    const hallBulbGeo = new THREE.SphereGeometry(0.058, 8, 8);
    const hallBulbMat = new THREE.MeshBasicMaterial({ color: 0xfff8c8 });
    const hallGlowGeo = new THREE.SphereGeometry(0.135, 10, 10);
    const hallGlowMat = new THREE.MeshBasicMaterial({
      color: 0xffca3a,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    });

    const addHallFairyString = (anchors: THREE.Vector3[], sagAmount = 0.16, bulbsPerSpan = 2) => {
      for (let s = 0; s < anchors.length - 1; s++) {
        const a = anchors[s];
        const b = anchors[s + 1];
        const segPts: THREE.Vector3[] = [];
        const samples = 8;
        for (let k = 0; k <= samples; k++) {
          const t = k / samples;
          const pt = new THREE.Vector3().lerpVectors(a, b, t);
          pt.y -= Math.sin(t * Math.PI) * sagAmount;
          segPts.push(pt);
        }
        const curve = new THREE.CatmullRomCurve3(segPts);
        const wireTube = new THREE.Mesh(
          new THREE.TubeGeometry(curve, 12, 0.013, 6, false),
          copperWireMat,
        );
        scene.add(wireTube);

        for (let bIdx = 1; bIdx <= bulbsPerSpan; bIdx++) {
          const t = bIdx / (bulbsPerSpan + 1);
          const pos = curve.getPoint(t);
          const bulb = new THREE.Mesh(hallBulbGeo, hallBulbMat);
          bulb.scale.setScalar(0.76);
          bulb.position.copy(pos);
          bulb.position.y -= 0.025;
          const glow = new THREE.Mesh(hallGlowGeo, hallGlowMat);
          glow.scale.setScalar(0.8);
          glow.position.copy(bulb.position);
          scene.add(bulb, glow);
        }
      }
    };

    const wallWireRows = new Map<string, THREE.Vector3[]>();

    const buildMemoryCardAt = (
      slotIndex: number,
      zone: 'Left Wall' | 'Right Wall' | 'Back Wall' | 'Overhead Canopy',
      wireRowKey: string | null,
      pos: THREE.Vector3,
      rot: THREE.Euler,
      hangingFromTop = false,
    ) => {
      const member = MEMBERS[slotIndex];
      const groupPhoto = !member
        ? HALL_GROUP_PHOTOS[(slotIndex - MEMBERS.length) % Math.max(1, HALL_GROUP_PHOTOS.length)]
        : undefined;
      const useGroup = Boolean(!member && HALL_GROUP_PHOTOS.length > 0);

      const accent = PIN_HEX[slotIndex % PIN_HEX.length];
      const label =
        member?.name ||
        (useGroup ? groupPhoto?.title : undefined) ||
        `Memory #${String(slotIndex + 1).padStart(2, '0')}`;
      const sub =
        member?.regNo ||
        (useGroup && groupPhoto ? `${groupPhoto.event} · ${groupPhoto.year}` : zone);
      const photoUrl = member?.photo?.thumbnail || (useGroup ? groupPhoto?.thumbnail : undefined);

      const tex = makePolaroidTexture(label, sub, accent, photoUrl);
      texturesToDispose.push(tex);

      const holder = new THREE.Group();
      holder.position.copy(pos);
      holder.rotation.copy(rot);

      // Highlight halo behind frame (visible on cursor hover!)
      const halo = new THREE.Mesh(haloGeo, haloMat);
      halo.position.z = -0.02;
      halo.visible = false;
      halo.name = 'highlightHalo';
      holder.add(halo);

      const mesh = new THREE.Mesh(
        polaroidGeo,
        new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide }),
      );
      holder.add(mesh);

      // Glowing LED clothespin clip gripping top center of every Polaroid frame
      const clipBody = new THREE.Mesh(hallClipGeo, hallClipMat);
      clipBody.position.set(0, 0.72, 0.035);
      const clipBulb = new THREE.Mesh(hallBulbGeo, hallBulbMat);
      clipBulb.position.set(0, 0.80, 0.065);
      const clipGlow = new THREE.Mesh(hallGlowGeo, hallGlowMat);
      clipGlow.position.set(0, 0.80, 0.065);
      holder.add(clipBody, clipBulb, clipGlow);

      if (hangingFromTop) {
        const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.85, 6), cordMat);
        cord.position.y = 1.05;
        holder.add(cord);
        floatingFrames.push({ mesh: holder, baseY: pos.y, phase: slotIndex * 0.65 });
      }

      scene.add(holder);
      interactables.push(holder);

      if (wireRowKey) {
        const clipWorld = new THREE.Vector3(0, 0.83, 0.06).applyEuler(rot).add(pos);
        const list = wallWireRows.get(wireRowKey) ?? [];
        list.push(clipWorld);
        wallWireRows.set(wireRowKey, list);
      }

      const info: InteractiveTargetInfo = member
        ? {
            id: member.regNo,
            kind: 'member',
            title: member.name,
            subtitle: member.regNo,
            badge: member.regNo,
            detailLine: [member.nickname ? `“${member.nickname}”` : '', member.hometown, member.dreamJob]
              .filter(Boolean)
              .join(' · '),
            memoryText: member.memory,
            thumbnail: member.photo?.thumbnail,
            route: `/member/${encodeURIComponent(member.regNo)}`,
            zone,
          }
        : useGroup && groupPhoto
          ? {
              id: groupPhoto.id,
              kind: 'group',
              title: groupPhoto.title,
              subtitle: `${groupPhoto.event} · ${groupPhoto.year}`,
              badge: groupPhoto.year,
              detailLine: groupPhoto.caption,
              thumbnail: groupPhoto.thumbnail,
              lightboxSrc: groupPhoto.full,
              zone,
            }
          : {
              id: `slot-${slotIndex + 1}`,
              kind: 'slot',
              title: `Memory #${String(slotIndex + 1).padStart(2, '0')}`,
              subtitle: zone,
              badge: 'Ready for memory',
              detailLine: 'Upload student photos or group memories in /src/data/',
              zone,
            };

      targetInfoMap.set(holder, info);
    };

    // 1. Left Wall Memories (24 framed portraits across 8 cols x 3 rows)
    for (let i = 0; i < 24; i++) {
      const col = i % 8;
      const row = Math.floor(i / 8);
      const z = -5.7 + col * 1.66 + (row % 2 === 0 ? 0.14 : -0.14);
      const y = 3.52 - row * 1.24 + Math.sin(i * 1.9) * 0.05;
      const x = -7.3 + (i % 3) * 0.03;
      buildMemoryCardAt(
        i,
        'Left Wall',
        `left-${row}`,
        new THREE.Vector3(x, y, z),
        new THREE.Euler(0, Math.PI / 2, ((i % 5) - 2) * 0.03),
      );
    }

    // 2. Right Wall Memories (24 framed portraits across 8 cols x 3 rows)
    for (let i = 0; i < 24; i++) {
      const col = i % 8;
      const row = Math.floor(i / 8);
      const z = -5.7 + col * 1.66 + (row % 2 === 0 ? -0.14 : 0.14);
      const y = 3.52 - row * 1.24 + Math.cos(i * 1.7) * 0.05;
      const x = 7.3 - (i % 3) * 0.03;
      buildMemoryCardAt(
        24 + i,
        'Right Wall',
        `right-${row}`,
        new THREE.Vector3(x, y, z),
        new THREE.Euler(0, -Math.PI / 2, ((i % 5) - 2) * 0.03),
      );
    }

    // 3. Back / Entrance Wall Memories (24 framed memories behind you on z = +7.3)
    for (let i = 0; i < 24; i++) {
      const side = i < 12 ? -1 : 1;
      const idxInSide = i % 12;
      const col = idxInSide % 4;
      const row = Math.floor(idxInSide / 4);
      const x = side * (1.82 + col * 1.46);
      const y = 3.52 - row * 1.24 + (col % 2 === 0 ? 0.06 : -0.06);
      buildMemoryCardAt(
        48 + i,
        'Back Wall',
        `back-${side > 0 ? 'pos' : 'neg'}-${row}`,
        new THREE.Vector3(x, y, 7.32),
        new THREE.Euler(0, Math.PI, ((i % 5) - 2) * 0.03),
      );
    }

    // Reusable crisp archival landscape texture builder for Group Photos (ceiling & centerpiece)
    const makeGroupFrameTexture = (gPhoto?: (typeof GROUP_PHOTOS)[number]): THREE.CanvasTexture => {
      const c = document.createElement('canvas');
      c.width = 768;
      c.height = 512;
      const ctx = c.getContext('2d')!;
      const draw = (img?: HTMLImageElement) => {
        ctx.fillStyle = '#fffdf8';
        ctx.fillRect(0, 0, 768, 512);
        ctx.strokeStyle = '#0e0e2c';
        ctx.lineWidth = 6;
        ctx.strokeRect(10, 10, 748, 492);
        if (img) {
          const pw = 716;
          const ph = 404;
          const s = Math.max(pw / img.width, ph / img.height);
          const dw = img.width * s;
          const dh = img.height * s;
          ctx.save();
          ctx.beginPath();
          ctx.rect(26, 24, pw, ph);
          ctx.clip();
          ctx.drawImage(img, 26 + (pw - dw) / 2, 24 + (ph - dh) / 2, dw, dh);
          ctx.restore();
        } else {
          ctx.fillStyle = '#fff3b0';
          ctx.fillRect(26, 24, 716, 404);
        }
        ctx.fillStyle = '#0e0e2c';
        ctx.font = 'bold 26px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(gPhoto?.title || 'SRKR 2027 AIDS-B Group Photo', 384, 464);
        ctx.fillStyle = '#4b4b63';
        ctx.font = 'bold 16px monospace';
        ctx.fillText(
          gPhoto ? `${gPhoto.event} · ${gPhoto.year}` : 'All Classmates Together',
          384,
          490,
        );
      };
      draw();
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 4;
      texturesToDispose.push(tex);
      const src = gPhoto?.full || gPhoto?.thumbnail;
      if (src) {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => {
          draw(img);
          tex.needsUpdate = true;
        };
        img.src = src;
      }
      return tex;
    };

    // Multi-Beam Walnut Ceiling Gallery Beams + All Group Photos Suspended Cleanly Overhead
    const beamXs = [-3.95, -1.75, 1.75, 3.95];
    beamXs.forEach((bx) => {
      const beam = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 11.4), walnutMat);
      beam.position.set(bx, 4.26, 0);
      ceilingGroup.add(beam);
    });
    const rearBeam = new THREE.Mesh(new THREE.BoxGeometry(8.04, 0.08, 0.14), walnutMat);
    rearBeam.position.set(0, 4.26, 4.8);
    ceilingGroup.add(rearBeam);

    const ceilGroupGeo = new THREE.PlaneGeometry(1.18, 0.82);
    const ceilWoodGeo = new THREE.BoxGeometry(1.26, 0.9, 0.045);
    const ceilHaloGeo = new THREE.PlaneGeometry(1.4, 1.04);
    const ceilRodGeo = new THREE.CylinderGeometry(0.012, 0.012, 0.44, 8);

    const perBeamCount = Math.max(1, Math.ceil(HALL_GROUP_PHOTOS.length / beamXs.length));
    const ceilWireLeft: THREE.Vector3[] = [new THREE.Vector3(-3.95, 4.18, -5.2)];
    const ceilWireRight: THREE.Vector3[] = [new THREE.Vector3(3.95, 4.18, -5.2)];

    HALL_GROUP_PHOTOS.forEach((gPhoto, idx) => {
      const tex = makeGroupFrameTexture(gPhoto);
      const beamIdx = idx % beamXs.length;
      const slotOnBeam = Math.floor(idx / beamXs.length);
      const px = beamXs[beamIdx];
      const pz =
        perBeamCount === 1
          ? 0
          : -4.2 + (slotOnBeam / Math.max(1, perBeamCount - 1)) * 8.4;
      const ry = px < 0 ? 0.36 : -0.36;

      const holder = new THREE.Group();
      holder.position.set(px, 3.52, pz);
      holder.rotation.set(0.24, ry, 0);

      const halo = new THREE.Mesh(ceilHaloGeo, haloMat);
      halo.position.z = -0.032;
      halo.visible = false;
      halo.name = 'highlightHalo';

      const woodBack = new THREE.Mesh(ceilWoodGeo, walnutMat);
      const faceMat = new THREE.MeshBasicMaterial({ map: tex });
      const frontPhoto = new THREE.Mesh(ceilGroupGeo, faceMat);
      frontPhoto.position.z = 0.026;
      const backPhoto = new THREE.Mesh(ceilGroupGeo, faceMat);
      backPhoto.position.z = -0.026;
      backPhoto.rotation.y = Math.PI;

      // Twin slim brass suspension rods anchoring cleanly straight up toward ceiling beam
      [-0.44, 0.44].forEach((rx) => {
        const rod = new THREE.Mesh(ceilRodGeo, brassMat);
        rod.position.set(rx, 0.68, 0);
        holder.add(rod);
      });

      const clipBody = new THREE.Mesh(hallClipGeo, hallClipMat);
      clipBody.position.set(0, 0.52, 0.03);
      const clipBulb = new THREE.Mesh(hallBulbGeo, hallBulbMat);
      clipBulb.position.set(0, 0.59, 0.055);
      const clipGlow = new THREE.Mesh(hallGlowGeo, hallGlowMat);
      clipGlow.position.set(0, 0.59, 0.055);

      holder.add(halo, woodBack, frontPhoto, backPhoto, clipBody, clipBulb, clipGlow);
      ceilingGroup.add(holder);
      interactables.push(holder);
      targetInfoMap.set(holder, {
        id: gPhoto.id,
        kind: 'group',
        title: gPhoto.title,
        subtitle: `${gPhoto.event} · ${gPhoto.year}`,
        badge: 'Ceiling Group Photo',
        detailLine: gPhoto.caption || 'Click to view full group photo!',
        thumbnail: gPhoto.thumbnail,
        lightboxSrc: gPhoto.full,
        zone: 'Ceiling Gallery',
      });

      if (beamIdx === 0) ceilWireLeft.push(new THREE.Vector3(px, 4.1, pz));
      else if (beamIdx === beamXs.length - 1) ceilWireRight.push(new THREE.Vector3(px, 4.1, pz));
    });

    ceilWireLeft.push(new THREE.Vector3(-3.95, 4.18, 5.2));
    ceilWireRight.push(new THREE.Vector3(3.95, 4.18, 5.2));
    addHallFairyString(ceilWireLeft, 0.14, 2);
    addHallFairyString(ceilWireRight, 0.14, 2);

    // String draped catenary copper wires across wall rows
    wallWireRows.forEach((pts, key) => {
      const sorted = [...pts].sort((a, b) =>
        key.startsWith('back') ? a.x - b.x : a.z - b.z,
      );
      if (key.startsWith('left') || key.startsWith('right')) {
        const wallX = sorted[0]?.x ?? 0;
        const firstY = sorted[0]?.y ?? 2.5;
        const lastY = sorted[sorted.length - 1]?.y ?? 2.5;
        sorted.unshift(new THREE.Vector3(wallX, firstY + 0.25, -7.1));
        sorted.push(new THREE.Vector3(wallX, lastY + 0.25, 7.1));
      }
      addHallFairyString(sorted, 0.14, 2);
    });

    // ==================== CENTRE BACK WALL: SPLIT STAIRCASE + GROUP PHOTO BETWEEN 2 CRs + STORE ====================
    const leftCab = new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.9, 1.4), walnutMat);
    leftCab.position.set(-3.45, 1.45, -6.8);
    scene.add(leftCab);

    const rightCab = new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.9, 1.4), walnutMat);
    rightCab.position.set(3.45, 1.45, -6.8);
    scene.add(rightCab);

    // Architectural upper arch header wall behind CRs & featured center Group Photo
    const centerArchPanel = new THREE.Mesh(new THREE.BoxGeometry(6.2, 2.25, 0.16), wallCreamMat);
    centerArchPanel.position.set(0, 3.28, -6.14);
    scene.add(centerArchPanel);

    // Two Enlarged CR Portrait Frames flanking the centerpiece Group Photo & Store doorway
    [-2.35, 2.35].forEach((cx, idx) => {
      const cr = CLASS_REPRESENTATIVES[idx];
      const tex = makePolaroidTexture(
        cr?.name || `CR ${idx + 1}`,
        cr?.role || 'Class Rep',
        idx === 0 ? '#ffd93b' : '#3ed48c',
        cr?.photo,
      );
      texturesToDispose.push(tex);

      const holder = new THREE.Group();
      holder.position.set(cx, 1.72, -6.04);
      const halo = new THREE.Mesh(new THREE.PlaneGeometry(1.56, 1.84), haloMat);
      halo.position.z = -0.02;
      halo.visible = false;
      halo.name = 'highlightHalo';
      holder.add(halo);

      const frame = new THREE.Mesh(new THREE.PlaneGeometry(1.38, 1.66), new THREE.MeshBasicMaterial({ map: tex }));
      holder.add(frame);

      const clipBody = new THREE.Mesh(hallClipGeo, hallClipMat);
      clipBody.position.set(0, 0.86, 0.035);
      const clipBulb = new THREE.Mesh(hallBulbGeo, hallBulbMat);
      clipBulb.position.set(0, 0.95, 0.065);
      const clipGlow = new THREE.Mesh(hallGlowGeo, hallGlowMat);
      clipGlow.position.set(0, 0.95, 0.065);
      holder.add(clipBody, clipBulb, clipGlow);

      scene.add(holder);
      interactables.push(holder);
      targetInfoMap.set(holder, {
        id: cr?.id || `cr-${idx + 1}`,
        kind: 'cr',
        title: cr?.name || `Class Representative ${idx + 1}`,
        subtitle: cr?.regNo || 'SRKR 2027 · AIDS-B',
        badge: cr?.role || 'Class Representative',
        memoryText: cr?.quote || 'Welcome home. Look around.',
        thumbnail: cr?.photo,
        zone: 'Welcome Hall',
      });
    });

    // Featured Wide Class Group Photo centered directly between CR 1 and CR 2!
    const heroGroupPhoto = HALL_GROUP_PHOTOS[0];
    const heroGroupTex = makeGroupFrameTexture(heroGroupPhoto);

    const groupFrameHolder = new THREE.Group();
    groupFrameHolder.position.set(0, 3.24, -6.02);
    const groupHalo = new THREE.Mesh(new THREE.PlaneGeometry(2.48, 1.66), haloMat);
    groupHalo.position.z = -0.02;
    groupHalo.visible = false;
    groupHalo.name = 'highlightHalo';
    const groupWoodBack = new THREE.Mesh(new THREE.BoxGeometry(2.34, 1.54, 0.06), walnutMat);
    const groupPhotoPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(2.2, 1.42),
      new THREE.MeshBasicMaterial({ map: heroGroupTex }),
    );
    groupPhotoPlane.position.z = 0.036;
    const gClipBody = new THREE.Mesh(hallClipGeo, hallClipMat);
    gClipBody.position.set(0, 0.82, 0.045);
    const gClipBulb = new THREE.Mesh(hallBulbGeo, hallBulbMat);
    gClipBulb.position.set(0, 0.91, 0.075);
    const gClipGlow = new THREE.Mesh(hallGlowGeo, hallGlowMat);
    gClipGlow.position.set(0, 0.91, 0.075);
    groupFrameHolder.add(groupHalo, groupWoodBack, groupPhotoPlane, gClipBody, gClipBulb, gClipGlow);
    scene.add(groupFrameHolder);
    interactables.push(groupFrameHolder);
    targetInfoMap.set(groupFrameHolder, {
      id: heroGroupPhoto?.id || 'hall-featured-group',
      kind: 'group',
      title: heroGroupPhoto?.title || 'SRKR AIDS-B Group Photo',
      subtitle: heroGroupPhoto ? `${heroGroupPhoto.event} · ${heroGroupPhoto.year}` : '2023–2027',
      badge: 'Group Photo',
      detailLine: heroGroupPhoto?.caption || 'Click to view our class group photo full screen!',
      thumbnail: heroGroupPhoto?.thumbnail,
      lightboxSrc: heroGroupPhoto?.full,
      zone: 'Centerpiece between CRs',
    });

    // Draped warm fairy-light arch cleanly spanning above CRs and center Group Photo
    addHallFairyString(
      [
        new THREE.Vector3(-4.2, 3.92, -6.0),
        new THREE.Vector3(-2.35, 3.35, -6.0),
        new THREE.Vector3(0, 4.18, -5.98),
        new THREE.Vector3(2.35, 3.35, -6.0),
        new THREE.Vector3(4.2, 3.92, -6.0),
      ],
      0.14,
      3,
    );

    const storeSignTex = makePlaqueTexture('MEMORY STORE →', 'Friends & Photos', '#ffd93b');
    texturesToDispose.push(storeSignTex);
    const storeSign = new THREE.Mesh(
      new THREE.PlaneGeometry(1.78, 0.44),
      new THREE.MeshBasicMaterial({ map: storeSignTex }),
    );
    storeSign.position.set(0, 2.16, -6.02);
    scene.add(storeSign);
    interactables.push(storeSign);
    targetInfoMap.set(storeSign, {
      id: 'store-door',
      kind: 'store',
      title: 'Ground Floor Memory Store',
      subtitle: 'All Friends · Group & Other Photos',
      badge: 'Enter Room',
      detailLine: 'Click to step into the Memory Store room!',
      route: '/store',
    });

    const storePassageFloor = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.2, 4.4), floorTileMat);
    storePassageFloor.position.set(0, -0.1, -8.2);
    storePassageFloor.receiveShadow = true;
    scene.add(storePassageFloor);

    // Seal the Ground Floor Back Wall behind Split Staircase (leaving Upper Balcony/Corridor x=-2.9..2.9, y>=3.6 open!)
    const hallBackWallOuterL = new THREE.Mesh(new THREE.BoxGeometry(4.7, 4.5, 0.28), wallCreamMat);
    hallBackWallOuterL.position.set(-5.25, 2.25, -7.65);
    const hallBackWallOuterR = new THREE.Mesh(new THREE.BoxGeometry(4.7, 4.5, 0.28), wallCreamMat);
    hallBackWallOuterR.position.set(5.25, 2.25, -7.65);
    const hallBackWallMidL = new THREE.Mesh(new THREE.BoxGeometry(1.5, 3.48, 0.28), wallCreamMat);
    hallBackWallMidL.position.set(-2.15, 1.74, -7.65);
    const hallBackWallMidR = new THREE.Mesh(new THREE.BoxGeometry(1.5, 3.48, 0.28), wallCreamMat);
    hallBackWallMidR.position.set(2.15, 1.74, -7.65);
    const hallBackWallLintel = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.86, 0.28), wallCreamMat);
    hallBackWallLintel.position.set(0, 3.05, -7.65);

    const storeAlcoveLeft = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.9, 4.4), wallCreamMat);
    storeAlcoveLeft.position.set(-1.45, 1.45, -8.2);
    const storeAlcoveRight = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.9, 4.4), wallCreamMat);
    storeAlcoveRight.position.set(1.45, 1.45, -8.2);
    const storeAlcoveCeiling = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.2, 4.4), wallCreamMat);
    storeAlcoveCeiling.position.set(0, 2.95, -8.2);

    // Enclosed Store Entrance Double Door Backdrop at end of vestibule (clickable!)
    const storeEndWall = new THREE.Mesh(new THREE.BoxGeometry(3.1, 3.0, 0.25), wallCreamMat);
    storeEndWall.position.set(0, 1.5, -10.35);
    const storeDoorFrame = new THREE.Mesh(new THREE.BoxGeometry(2.0, 2.45, 0.14), walnutMat);
    storeDoorFrame.position.set(0, 1.22, -10.18);
    const storeDoorGlass = new THREE.Mesh(
      new THREE.PlaneGeometry(1.66, 2.15),
      new THREE.MeshStandardMaterial({
        color: '#2d241c',
        emissive: '#ffd275',
        emissiveIntensity: 0.45,
        roughness: 0.22,
      }),
    );
    storeDoorGlass.position.set(0, 1.24, -10.09);
    const storeVestibuleLight = new THREE.PointLight('#ffe09e', 1.2, 8);
    storeVestibuleLight.position.set(0, 2.55, -8.5);
    scene.add(
      hallBackWallOuterL,
      hallBackWallOuterR,
      hallBackWallMidL,
      hallBackWallMidR,
      hallBackWallLintel,
      storeAlcoveLeft,
      storeAlcoveRight,
      storeAlcoveCeiling,
      storeEndWall,
      storeDoorFrame,
      storeDoorGlass,
      storeVestibuleLight,
    );
    interactables.push(storeDoorGlass);
    targetInfoMap.set(storeDoorGlass, {
      id: 'store-door-inner',
      kind: 'store',
      title: 'Ground Floor Memory Store',
      subtitle: 'All Friends · Group & Other Photos',
      badge: 'Enter Room',
      detailLine: 'Click to step into the Memory Store room!',
      route: '/store',
    });

    const storePlantL = buildBotanicalPlant(0.95);
    storePlantL.position.set(-1.05, 0, -7.25);
    const storePlantR = buildBotanicalPlant(0.95);
    storePlantR.position.set(1.05, 0, -7.25);
    scene.add(storePlantL, storePlantR);

    const stairStepGeo = new THREE.BoxGeometry(0.6, 0.36, 1.3);
    const buildFlight = (isLeft: boolean) => {
      const flight = new THREE.Group();
      for (let s = 0; s < 10; s++) {
        const stepMesh = new THREE.Mesh(stairStepGeo, walnutMat);
        const x = isLeft ? -6.4 + s * 0.5 : 6.4 - s * 0.5;
        const y = 0.18 + s * 0.36;
        stepMesh.position.set(x, y, -6.5);
        flight.add(stepMesh);

        // Grounded vertical wooden banister post every other step (no floating black rod!)
        if (s % 2 === 0 || s === 9) {
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.62, 0.06), walnutMat);
          post.position.set(x, y + 0.48, -5.92);
          flight.add(post);
        }
      }
      // Seated handrail aligned flush atop the banister posts
      const startX = isLeft ? -6.4 : 6.4;
      const endX = isLeft ? -1.9 : 1.9;
      const startY = 0.18 + 0.78;
      const endY = 0.18 + 9 * 0.36 + 0.78;
      const railCurve = new THREE.LineCurve3(
        new THREE.Vector3(startX, startY, -5.92),
        new THREE.Vector3(endX, endY, -5.92),
      );
      const rail = new THREE.Mesh(
        new THREE.TubeGeometry(railCurve, 8, 0.042, 8, false),
        walnutMat,
      );
      flight.add(rail);

      scene.add(flight);
      interactables.push(flight);
      targetInfoMap.set(flight, {
        id: isLeft ? 'stairs-left' : 'stairs-right',
        kind: 'stairs',
        title: 'Split Staircase to First Floor',
        subtitle: 'Hostel Corridor (Rooms 101–106)',
        badge: 'Climb Upstairs',
        detailLine: 'Click to climb smoothly up to the First Floor hostel corridor',
        route: '/floor',
      });
    };
    buildFlight(true);
    buildFlight(false);

    const balconyFloor = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.25, 2.4), floorWoodMat);
    balconyFloor.position.set(0, 3.55, -7.2);
    scene.add(balconyFloor);

    const balconyRail = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.08, 0.08), inkMat);
    balconyRail.position.set(0, 4.45, -6.05);
    scene.add(balconyRail);

    // ==================== FIRST FLOOR REALISTIC HOSTEL CORRIDOR ====================
    const corridorGroup = new THREE.Group();
    corridorGroup.position.set(0, 3.6, 0);
    scene.add(corridorGroup);

    const corrFloor = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.2, 18.2), corrTileMat);
    corrFloor.position.set(0, -0.1, -16.65);
    corrFloor.receiveShadow = true;
    corridorGroup.add(corrFloor);

    // Woven runner carpet centered down the corridor leaving marble porcelain tile edges visible
    const corrRug = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.024, 16.4), rugMat);
    corrRug.position.set(0, 0.014, -16.5);
    corrRug.receiveShadow = true;
    corridorGroup.add(corrRug);

    const corrCeiling = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.2, 18.4), wallCreamMat);
    corrCeiling.position.set(0, 3.8, -16.55);
    ceilingGroup.add(corrCeiling);

    const corrLeftWall = new THREE.Mesh(new THREE.BoxGeometry(0.25, 3.8, 18.4), wallCreamMat);
    corrLeftWall.position.set(-2.9, 1.9, -16.55);
    corridorGroup.add(corrLeftWall);

    const corrRightWall = new THREE.Mesh(new THREE.BoxGeometry(0.25, 3.8, 18.4), wallCreamMat);
    corrRightWall.position.set(2.9, 1.9, -16.55);
    corridorGroup.add(corrRightWall);

    const corrEndWall = new THREE.Mesh(new THREE.BoxGeometry(5.8, 3.8, 0.25), wallCreamMat);
    corrEndWall.position.set(0, 1.9, -25.6);
    corridorGroup.add(corrEndWall);

    // Baseboard skirting, chair-rail trim & walnut pilasters between corridor bays
    [
      { w: 0.08, h: 0.14, d: 18.0, x: -2.76, y: 0.07, z: -16.6, mat: trimCreamMat },
      { w: 0.08, h: 0.14, d: 18.0, x: 2.76, y: 0.07, z: -16.6, mat: trimCreamMat },
      { w: 5.5, h: 0.14, d: 0.08, x: 0, y: 0.07, z: -25.44, mat: trimCreamMat },
      { w: 0.05, h: 0.06, d: 18.0, x: -2.75, y: 1.05, z: -16.6, mat: walnutMat },
      { w: 0.05, h: 0.06, d: 18.0, x: 2.75, y: 1.05, z: -16.6, mat: walnutMat },
    ].forEach((m) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(m.w, m.h, m.d), m.mat);
      mesh.position.set(m.x, m.y, m.z);
      corridorGroup.add(mesh);
    });

    [-9.0, -14.0, -19.0, -24.0].forEach((pz) => {
      [-2.74, 2.74].forEach((px) => {
        const pilaster = new THREE.Mesh(new THREE.BoxGeometry(0.08, 3.7, 0.16), walnutMat);
        pilaster.position.set(px, 1.85, pz);
        corridorGroup.add(pilaster);
      });
    });

    // Overhead warm brass chandeliers & secondary corridor lamp along First Floor ceiling
    [-12.6, -20.5].forEach((cz) => {
      const ch = buildBrassChandelier(brassMat);
      ch.position.set(0, 7.3, cz);
      ceilingGroup.add(ch);
    });
    const corridorEndLamp = new THREE.PointLight(0xffdfb0, 1.45, 16);
    corridorEndLamp.position.set(0, 6.4, -22.5);
    scene.add(corridorEndLamp);

    // Interactive First Floor Bookshelf & Botanical Palms at end of Hostel Corridor
    const { group: floorBookshelf, bookAnims: floorBookAnims } = buildInteractiveBookshelf(
      hallBooksRef.current,
      texturesToDispose,
      haloMat,
      brassMat,
    );
    floorBookshelf.position.set(0, 0, -24.85);
    floorBookshelf.rotation.y = 0;
    corridorGroup.add(floorBookshelf);

    floorBookAnims.forEach((b, idx) => {
      allShelfBookAnims.push({ ...b, bookSlot: idx });
      const bk = hallBooksRef.current[idx];
      interactables.push(b.pivot);
      targetInfoMap.set(b.pivot, {
        id: `floor-${bk.id}`,
        kind: 'book',
        title: `${bk.volumeLabel} · ${bk.title}`,
        subtitle: `${bk.pages.length} memory spreads`,
        badge: 'Memory Book',
        detailLine: 'Tap or click book to pick up & read memories',
        zone: 'First Floor Shelf',
        book: bk,
      });
    });

    [-2.05, 2.05].forEach((px) => {
      const palm = buildBotanicalPlant(1.0);
      palm.position.set(px, 0, -24.85);
      corridorGroup.add(palm);
    });

    let hallPickingBookIdx: number | null = null;
    let hallPickingElapsed = 0;

    const doorConfigs = FIRST_FLOOR_ROOMS.map((room, idx) => {
      const isLeft = idx < 3;
      const depthIdx = idx % 3;
      return {
        room,
        roomNumber: `10${idx + 1}`,
        isLeft,
        zPos: -11.5 - depthIdx * 5.0,
      };
    });

    const animatedDoors: { pivot: THREE.Group; zPos: number; isLeft: boolean }[] = [];
    const darkTimberMat = new THREE.MeshStandardMaterial({ color: 0x3b2112, roughness: 0.46 });

    doorConfigs.forEach(({ room, roomNumber, isLeft, zPos }) => {
      const doorX = isLeft ? -2.74 : 2.74;
      const inwardSign = isLeft ? 1 : -1;

      // Architectural walnut architrave / door casing embedded cleanly into wall
      const casingTop = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 1.54), walnutMat);
      casingTop.position.set(doorX, 2.42, zPos);
      const casingL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.46, 0.1), walnutMat);
      casingL.position.set(doorX, 1.23, zPos - 0.72);
      const casingR = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.46, 0.1), walnutMat);
      casingR.position.set(doorX, 1.23, zPos + 0.72);
      corridorGroup.add(casingTop, casingL, casingR);

      // Framed room number nameplate above lintel
      const plateTex = makePlaqueTexture(`${roomNumber} · ${room.title}`, room.subtitle, room.accent);
      texturesToDispose.push(plateTex);
      const plaqueFrame = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.52, 1.78), walnutMat);
      plaqueFrame.position.set(doorX, 2.86, zPos);
      const plateMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(1.66, 0.44),
        new THREE.MeshBasicMaterial({ map: plateTex }),
      );
      plateMesh.position.set(doorX + inwardSign * 0.036, 2.86, zPos);
      plateMesh.rotation.y = isLeft ? Math.PI / 2 : -Math.PI / 2;
      corridorGroup.add(plaqueFrame, plateMesh);

      const pivot = new THREE.Group();
      pivot.position.set(doorX, 0, zPos - 0.65);

      const doorMesh = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.34, 1.3), walnutMat);
      doorMesh.position.set(0, 1.17, 0.65);

      // Recessed architectural inset panels & frosted warm transom light
      const lowerPanel = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.78, 0.88), darkTimberMat);
      lowerPanel.position.set(0, 0.56, 0.65);
      const upperFrame = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.86, 0.88), darkTimberMat);
      upperFrame.position.set(0, 1.62, 0.65);
      const glassInsert = new THREE.Mesh(
        new THREE.BoxGeometry(0.108, 0.68, 0.7),
        new THREE.MeshStandardMaterial({
          color: '#fdf6e4',
          emissive: room.accent,
          emissiveIntensity: 0.16,
          roughness: 0.25,
          metalness: 0.08,
        }),
      );
      glassInsert.position.set(0, 1.62, 0.65);

      // Brushed brass door handle & escutcheon plate
      const handlePlate = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.2, 0.05), brassMat);
      handlePlate.position.set(0, 1.04, 1.16);
      const handleLever = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.035, 0.12), brassMat);
      handleLever.position.set(inwardSign * 0.03, 1.07, 1.12);

      pivot.add(doorMesh, lowerPanel, upperFrame, glassInsert, handlePlate, handleLever);
      corridorGroup.add(pivot);
      animatedDoors.push({ pivot, zPos, isLeft });

      interactables.push(doorMesh, plateMesh);
      const info: InteractiveTargetInfo = {
        id: room.slug,
        kind: 'room',
        title: `Room ${roomNumber} · ${room.title}`,
        subtitle: room.subtitle,
        badge: 'Click to enter room',
        detailLine: room.description,
        route: room.route,
      };
      targetInfoMap.set(doorMesh, info);
      targetInfoMap.set(plateMesh, info);
    });

    // ==================== CONTROLS & HOVER RAYCASTING ====================
    let yaw = activeWall === 'left' ? Math.PI / 2 : activeWall === 'right' ? -Math.PI / 2 : 0;
    let pitch = activeWall === 'center' ? -0.34 : 0;
    let isDraggingLook = false;
    let pointerDownPos = { x: 0, y: 0 };
    let pointerDownType = 'mouse';
    let lastPointerPos = { x: 0, y: 0 };
    let movedDuringDrag = false;
    const keys = new Set<string>();

    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    let hoveredMesh: THREE.Object3D | null = null;

    const getActiveCamera = () => walkCamera;

    const setHighlight = (obj: THREE.Object3D | null, active: boolean) => {
      if (!obj) return;
      obj.scale.setScalar(active ? 1.18 : 1);
      const halo = obj.getObjectByName('highlightHalo');
      if (halo) halo.visible = active;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (isModalOpenRef.current) return;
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
          yaw += stepX * 0.0046;
          pitch = Math.max(-0.6, Math.min(0.85, pitch - stepY * 0.0038));
          cameraGoalRef.current = null;
        }
      }

      raycaster.setFromCamera(pointerNdc, getActiveCamera());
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

      if (hoveredMesh && hoveredMesh !== hitTarget) {
        setHighlight(hoveredMesh, false);
      }

      if (hitTarget) {
        if (hoveredMesh !== hitTarget) {
          setHighlight(hitTarget, true);
          const info = targetInfoMap.get(hitTarget) ?? null;
          setInspected(info);
        }
        setHoverScreenPos({ x: localX, y: localY });
      } else if (hoveredMesh) {
        hoveredMesh = null;
        setInspected(null);
        setHoverScreenPos(null);
      }
      hoveredMesh = hitTarget;
    };

    const onPointerLeave = () => {
      if (hoveredMesh) setHighlight(hoveredMesh, false);
      hoveredMesh = null;
      setInspected(null);
      setHoverScreenPos(null);
    };

    const onPointerUp = (e: PointerEvent) => {
      const tapSlop = (e.pointerType || pointerDownType) === 'touch' ? 16 : 8;
      const wasClick = !movedDuringDrag && Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y) < tapSlop;
      isDraggingLook = false;
      if (!wasClick) return;

      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, getActiveCamera());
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

      if (!hitTarget) {
        // Follow-touch walk: tap anywhere on floor/rug/corridor to glide smoothly toward that spot
        const floorHits = raycaster.intersectObjects(
          [hallFloor, hallRug, corrFloor, corrRug, balconyFloor],
          false,
        );
        if (floorHits.length > 0) {
          const targetPt = floorHits[0].point;
          const isUpperFloor = walkCamera.position.y > 3.5;
          const clampedX = isUpperFloor
            ? Math.max(-2.1, Math.min(2.1, targetPt.x))
            : Math.max(-6.0, Math.min(6.0, targetPt.x));
          const clampedZ = isUpperFloor
            ? Math.max(-23.5, Math.min(-6.8, targetPt.z))
            : Math.max(-7.2, Math.min(5.9, targetPt.z));
          cameraGoalRef.current = {
            pos: new THREE.Vector3(clampedX, walkCamera.position.y, clampedZ),
            yaw,
            pitch,
            active: true,
          };
        }
        return;
      }
      const info = targetInfoMap.get(hitTarget);
      if (!info) return;

      setInspected(info);

      if (info.kind === 'book' && info.book) {
        const pickedIdx = allShelfBookAnims.findIndex((b) => b.pivot === hitTarget);
        if (pickedIdx >= 0 && hallPickingBookIdx === null) {
          if (reducedMotion) {
            setOpenBook(info.book);
          } else {
            hallPickingBookIdx = pickedIdx;
            hallPickingElapsed = 0;
          }
        }
      } else if (info.kind === 'stairs') {
        triggerClimbStairs();
      } else if (info.kind === 'store') {
        triggerEnterStore();
      } else if (info.kind === 'room' && info.route) {
        triggerOpenRoom(info.route);
      } else if (info.kind === 'member' && info.route) {
        navigate(info.route);
      } else if (info.kind === 'group' && info.lightboxSrc) {
        const idx = lightboxItems.findIndex((item) => item.src === info.lightboxSrc);
        if (idx >= 0) setLightboxIndex(idx);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerleave', onPointerLeave);
    window.addEventListener('pointerup', onPointerUp);

    let animId = 0;
    const clock = new THREE.Clock();
    let miniThrottle = 0;

    const animate = () => {
      animId = window.requestAnimationFrame(animate);
      if (document.hidden) return;

      const dt = Math.min(0.05, clock.getDelta());
      const elapsed = clock.elapsedTime;

      if (isModalOpenRef.current) {
        keys.clear();
      }

      ceilingGroup.visible = true;

      // Subtle floating motion for overhead hanging memory frames
      if (!reducedMotion) {
        for (const f of floatingFrames) {
          f.mesh.position.y = f.baseY + Math.sin(elapsed * 1.4 + f.phase) * 0.04;
        }
      }

      if (cameraGoalRef.current?.active) {
        const g = cameraGoalRef.current;
        walkCamera.position.lerp(g.pos, reducedMotion ? 1 : 0.085);
        let diffYaw = g.yaw - yaw;
        while (diffYaw > Math.PI) diffYaw -= Math.PI * 2;
        while (diffYaw < -Math.PI) diffYaw += Math.PI * 2;
        yaw += diffYaw * (reducedMotion ? 1 : 0.1);
        pitch += (g.pitch - pitch) * (reducedMotion ? 1 : 0.1);

        if (walkCamera.position.distanceTo(g.pos) < 0.12 && Math.abs(diffYaw) < 0.05) {
          g.active = false;
          g.onArrive?.();
        }
      } else {
          const speed = (keys.has('shift') ? 6.2 : 3.6) * dt;
          const joy = touchVectorRef.current;
          const forward = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw));
          const right = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
          const move = new THREE.Vector3();

          if (keys.has('w') || keys.has('arrowup')) move.add(forward);
          if (keys.has('s') || keys.has('arrowdown')) move.sub(forward);
          if (keys.has('d') || keys.has('arrowright')) move.add(right);
          if (keys.has('a') || keys.has('arrowleft')) move.sub(right);
          if (Math.abs(joy.x) > 0.08 || Math.abs(joy.y) > 0.08) {
            cameraGoalRef.current = null;
            move.addScaledVector(forward, joy.y);
            move.addScaledVector(right, joy.x);
          }

        if (move.lengthSq() > 0) {
          move.normalize().multiplyScalar(speed);
          walkCamera.position.add(move);

          if (walkCamera.position.y > 3.5) {
            walkCamera.position.x = Math.max(-2.1, Math.min(2.1, walkCamera.position.x));
            walkCamera.position.z = Math.max(-23.5, Math.min(-6.8, walkCamera.position.z));
          } else {
            walkCamera.position.x = Math.max(-6.2, Math.min(6.2, walkCamera.position.x));
            walkCamera.position.z = Math.max(-7.6, Math.min(6.2, walkCamera.position.z));
          }
        }
      }

      walkCamera.rotation.order = 'YXZ';
      walkCamera.rotation.y = yaw;
      walkCamera.rotation.x = pitch;

      animatedDoors.forEach((d) => {
        const onFirstFloor = walkCamera.position.y > 3.5;
        const dist = onFirstFloor
          ? Math.hypot(walkCamera.position.x - (d.isLeft ? -2.2 : 2.2), walkCamera.position.z - d.zPos)
          : 99;
        const targetRot = dist < 2.8 ? (d.isLeft ? -1.35 : 1.35) : 0;
        d.pivot.rotation.y += (targetRot - d.pivot.rotation.y) * 0.1;
      });

      // Animate Hall & First Floor shelf book pick-up motion
      allShelfBookAnims.forEach((b, idx) => {
        if (hallPickingBookIdx === idx) {
          hallPickingElapsed += dt;
          const t = Math.min(1, hallPickingElapsed / 0.42);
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
            const bookToOpen = hallBooksRef.current[b.bookSlot];
            hallPickingBookIdx = null;
            hallPickingElapsed = 0;
            b.pivot.position.copy(b.basePos);
            b.pivot.rotation.copy(b.baseRot);
            b.coverPivot.rotation.y = 0;
            b.pivot.scale.setScalar(1);
            if (bookToOpen) setOpenBook(bookToOpen);
          }
        }
      });

      miniThrottle += dt;
      if (miniThrottle > 0.1) {
        miniThrottle = 0;
        setPlayerMini({
          x: walkCamera.position.x,
          z: walkCamera.position.z,
          yaw,
          floor: walkCamera.position.y > 3.5 ? 1 : 0,
        });
      }

      renderer.render(scene, getActiveCamera());
    };

    animate();

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || 560;
      const nextAspect = w / Math.max(1, h);
      walkCamera.fov = nextAspect < 0.9 ? 74 : 62;
      walkCamera.aspect = nextAspect;
      walkCamera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onResize);
    const resizeObserver =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onResize) : null;
    resizeObserver?.observe(container);

    return () => {
      window.cancelAnimationFrame(animId);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onResize);
      resizeObserver?.disconnect();
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerleave', onPointerLeave);
      window.removeEventListener('pointerup', onPointerUp);
      texturesToDispose.forEach((t) => t.dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [activeWall, lightboxItems, navigate, playSfx, reducedMotion]);

  const handleTurn = (wall: HallWallView) => {
    playSfx('cameraMove');
    if (wall === 'left') {
      guide('Memories surround you on the left, right, top, and back!');
      navigate('/hall/people');
    } else if (wall === 'right') {
      guide('Place your cursor over any memory to open its details!');
      navigate('/hall/photos');
    } else if (wall === 'floor') {
      triggerClimbStairs();
    } else {
      navigate('/hall');
    }
  };

  const isFullViewportMode = activeWall === 'center' || activeWall === 'floor';

  return (
    <section
      aria-label="Interactive Three.js 3D House"
      className={`relative flex w-full flex-col bg-[#fff8ec] ${
        isFullViewportMode
          ? 'h-[calc(100dvh-58px)] overflow-hidden'
          : 'border-b-[3px] border-[#0e0e2c]'
      }`}
    >
      {/* Top Bar: Clean Room List + Navigation on First Floor, or Walk + Wall Nav in Hall */}
      {isFloorMode ? (
        <div className="flex w-full shrink-0 items-center justify-between gap-2 border-b-2 border-[#0e0e2c]/15 px-3 py-2 sm:px-5">
          <div className="flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto pb-0.5 sm:flex-wrap sm:overflow-visible sm:pb-0">
            <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border-2 border-[#0e0e2c] bg-[#ffd93b] px-2.5 py-1 text-[11px] font-extrabold text-[#0e0e2c] sm:px-3 sm:text-xs">
              <DoorOpen className="h-3.5 w-3.5" />
              First Floor
            </span>
            {FIRST_FLOOR_ROOMS.map((room, idx) => (
              <button
                key={room.slug}
                type="button"
                onClick={() => triggerOpenRoom(room.route)}
                onMouseEnter={() => prefetchRoute(room.route)}
                className="ink-pill touch-manipulation shrink-0 rounded-full px-2.5 py-1 text-[11px] font-extrabold text-[#0e0e2c] sm:px-3 sm:text-xs"
                style={{ backgroundColor: room.accent }}
              >
                10{idx + 1} · {room.title}
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                playSfx('cameraMove');
                cameraGoalRef.current = {
                  pos: new THREE.Vector3(0, 5.35, -22.2),
                  yaw: 0,
                  pitch: -0.06,
                  active: true,
                };
              }}
              className="ink-pill touch-manipulation shrink-0 rounded-full bg-[#ffd93b] px-2.5 py-1 text-[11px] font-extrabold text-[#0e0e2c] sm:px-3 sm:text-xs"
            >
              Bookshelf
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              playSfx('footsteps');
              navigate('/hall');
            }}
            onMouseEnter={() => prefetchRoute('/hall')}
            className="ink-pill touch-manipulation inline-flex shrink-0 items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[11px] font-extrabold text-[#0e0e2c] sm:gap-1.5 sm:px-4 sm:py-1.5 sm:text-xs"
          >
            <ArrowDown className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Go Downstairs to</span> Hall
          </button>
        </div>
      ) : (
        <div className="flex w-full shrink-0 flex-wrap items-center justify-between gap-1.5 border-b-2 border-[#0e0e2c]/15 px-3 py-2 sm:px-5">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#0e0e2c] bg-[#3ed48c] px-3.5 py-1 text-xs font-extrabold text-[#0e0e2c]">
              <Eye className="h-3.5 w-3.5" />
              Walk
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => handleTurn('left')}
              onMouseEnter={() => prefetchRoute('/hall/people')}
              className={`ink-pill inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-extrabold text-[#0e0e2c] ${
                activeWall === 'left' ? 'bg-[#3ed48c]' : 'bg-white'
              }`}
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Left
            </button>
            <button
              type="button"
              onClick={() => handleTurn('center')}
              className={`ink-pill rounded-full px-3 py-1 text-xs font-extrabold text-[#0e0e2c] ${
                activeWall === 'center' ? 'bg-[#ffd93b]' : 'bg-white'
              }`}
            >
              Hall (2 CRs)
            </button>
            <button
              type="button"
              onClick={() => handleTurn('right')}
              onMouseEnter={() => prefetchRoute('/hall/photos')}
              className={`ink-pill inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-extrabold text-[#0e0e2c] ${
                activeWall === 'right' ? 'bg-[#ff86b8]' : 'bg-white'
              }`}
            >
              Right <ArrowRight className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={triggerClimbStairs}
              onMouseEnter={() => prefetchRoute('/floor')}
              className="ink-pill inline-flex items-center gap-1 rounded-full bg-[#8fb8ff] px-3 py-1 text-xs font-extrabold text-[#0e0e2c]"
            >
              <ArrowUp className="h-3.5 w-3.5" /> Climb Stairs
            </button>
            <button
              type="button"
              onClick={() => {
                playSfx('cameraMove');
                cameraGoalRef.current = {
                  pos: new THREE.Vector3(2.2, 1.65, 0.35),
                  yaw: -0.78,
                  pitch: -0.1,
                  active: true,
                };
              }}
              className="ink-pill inline-flex items-center gap-1 rounded-full bg-[#ffd93b] px-3 py-1 text-xs font-extrabold text-[#0e0e2c]"
            >
              Bookshelf
            </button>
            <button
              type="button"
              onClick={triggerEnterStore}
              onMouseEnter={() => prefetchRoute('/store')}
              className="ink-pill inline-flex items-center gap-1 rounded-full bg-[#ff8a3d] px-3 py-1 text-xs font-extrabold text-[#0e0e2c]"
            >
              <Archive className="h-3.5 w-3.5" /> Store
            </button>
          </div>
        </div>
      )}

      {/* Three.js WebGL 3D Viewport — full-bleed responsive sizing on desktop & mobile */}
      <div
        className={`relative w-full ${
          isFullViewportMode ? 'flex-1 min-h-0' : 'px-3 pb-4 pt-2 sm:px-5'
        }`}
      >
        <div
          className={`relative w-full overflow-hidden ${
            isFullViewportMode
              ? 'h-full'
              : 'ink-card h-[min(62dvh,540px)] min-h-[340px] rounded-2xl'
          }`}
        >
          <div ref={mountRef} className="h-full w-full touch-none select-none cursor-grab active:cursor-grabbing" />

          {/* Subtle follow-touch thumbstick rendered on touch/mobile screens only */}
          <MobileMovePad
            touchVectorRef={touchVectorRef}
            className="absolute bottom-20 left-3 z-20 sm:bottom-16"
          />

          {/* Quick-Open Shelf Memory Books Bar (effortless one-tap access on mobile & desktop in Hall & First Floor) */}
          <div className="absolute left-3 top-3 z-20 flex flex-wrap items-center gap-1.5">
            {hallBooks.map((bk) => (
              <button
                key={bk.id}
                type="button"
                onClick={() => setOpenBook(bk)}
                className="ink-pill touch-manipulation inline-flex items-center gap-1.5 rounded-full bg-[#fff8ec]/95 px-2.5 py-1 text-[11px] font-extrabold text-[#0e0e2c]"
              >
                <BookOpen className="h-3.5 w-3.5" style={{ color: bk.coverColor }} />
                <span>{bk.volumeLabel}</span>
              </button>
            ))}
          </div>

          {/* Brief Door-Open Entry Animation Banner (fades out automatically after 3.2s) */}
          {showDoorWelcome && (
            <div className="pointer-events-none absolute inset-x-4 top-5 z-20 flex justify-center animate-bounce">
              <div className="ink-card rounded-2xl bg-[#ffd93b] px-5 py-2.5 text-center shadow-xl">
                <p className="font-display text-sm font-extrabold text-[#0e0e2c] sm:text-base">
                  Welcome guys, have a look around you!
                </p>
              </div>
            </div>
          )}

          {/* Corner Live Minimap (dismissible via cross mark) */}
          {showMinimap ? (
            <div
              aria-label="Live 3D Minimap"
              className="ink-card pointer-events-auto absolute right-3 top-3 z-20 hidden w-36 rounded-2xl bg-[#fff8ec]/95 p-2.5 sm:block"
            >
              <div className="mb-1 flex items-center justify-between gap-1 text-[10px] font-extrabold uppercase text-[#0e0e2c]">
                <span>Minimap</span>
                <div className="flex items-center gap-1">
                  <span className="rounded bg-[#ffd93b] px-1">
                    {playerMini.floor === 1 ? '1F' : 'GF'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowMinimap(false)}
                    aria-label="Remove minimap"
                    title="Hide minimap"
                    className="inline-flex h-4 w-4 items-center justify-center rounded-full border border-[#0e0e2c] bg-white text-[#0e0e2c] transition-colors hover:bg-[#ff86b8]"
                  >
                    <X className="h-2.5 w-2.5" strokeWidth={3} />
                  </button>
                </div>
              </div>
              <svg
                viewBox="-9 -26 18 35"
                className="pointer-events-none h-28 w-full rounded border border-[#0e0e2c]/30 bg-white"
              >
                <rect x="-7.5" y="-7.5" width="15" height="15" fill="#fff8ec" stroke="#0e0e2c" strokeWidth="0.6" />
                <rect x="-2.9" y="-25.5" width="5.8" height="18" fill="#dce8ff" stroke="#0e0e2c" strokeWidth="0.6" />
                <circle cx={playerMini.x} cy={playerMini.z} r="0.9" fill="#3ed48c" stroke="#0e0e2c" strokeWidth="0.4" />
              </svg>
              <div className="pointer-events-none mt-1 text-[9px] font-bold text-[#4b4b63]">
                WASD / Drag to look around
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setShowMinimap(true)}
              aria-label="Show minimap"
              title="Show minimap"
              className="ink-pill absolute right-3 top-3 z-20 hidden items-center gap-1 rounded-full bg-[#fff8ec]/90 px-2.5 py-1 text-[10px] font-extrabold text-[#0e0e2c] sm:inline-flex"
            >
              <MapIcon className="h-3 w-3" />
              <span>Map</span>
            </button>
          )}

          {/* Cursor-Anchored Floating Detail Popup (Opens immediately on hover over any memory!) */}
          {inspected && hoverScreenPos && (
            <div
              className="ink-card pointer-events-none absolute z-30 w-64 rounded-2xl bg-white/98 p-3 shadow-xl transition-transform duration-75"
              style={{
                left: `clamp(12px, ${hoverScreenPos.x + 18}px, calc(100% - 270px))`,
                top: `clamp(12px, ${hoverScreenPos.y - 20}px, calc(100% - 170px))`,
              }}
            >
              <div className="flex items-start gap-2.5">
                <div className="h-12 w-12 shrink-0 overflow-hidden rounded-xl border-2 border-[#0e0e2c] bg-[#fff3b0]">
                  <ProgressiveImage
                    src={inspected.thumbnail}
                    alt={inspected.title}
                    width={96}
                    height={96}
                    fallbackName={inspected.title}
                    fallbackSeed={inspected.id}
                    className="h-full w-full text-xs"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1">
                    {inspected.badge && (
                      <span className="rounded-full border border-[#0e0e2c] bg-[#ffd93b] px-1.5 py-0.5 text-[9px] font-extrabold text-[#0e0e2c]">
                        {inspected.badge}
                      </span>
                    )}
                    {inspected.zone && (
                      <span className="rounded-full border border-[#0e0e2c] bg-[#cff5e2] px-1.5 py-0.5 text-[9px] font-extrabold text-[#0e0e2c]">
                        {inspected.zone}
                      </span>
                    )}
                  </div>
                  <div className="mt-1 truncate font-display text-sm font-extrabold text-[#0e0e2c]">
                    {inspected.title}
                  </div>
                  {inspected.subtitle && (
                    <div className="truncate font-mono text-[10px] font-bold text-[#4b4b63]">
                      {inspected.subtitle}
                    </div>
                  )}
                </div>
              </div>
              {inspected.memoryText ? (
                <p className="mt-2 line-clamp-2 rounded-lg bg-[#fff8ec] px-2 py-1 font-hand text-base font-bold text-[#0e0e2c]">
                  “{inspected.memoryText}”
                </p>
              ) : inspected.detailLine ? (
                <p className="mt-1.5 line-clamp-2 text-[11px] font-medium text-[#4b4b63]">
                  {inspected.detailLine}
                </p>
              ) : null}
              {inspected.route && (
                <div className="mt-1.5 text-[10px] font-extrabold uppercase tracking-wider text-[#3ed48c]">
                  Click frame to open →
                </div>
              )}
            </div>
          )}

          {/* Persistent Bottom Guide / Active Selection Strip */}
          <div className="pointer-events-none absolute inset-x-3 bottom-3 flex justify-center">
            <div className="ink-card pointer-events-auto flex w-full max-w-2xl items-center justify-between gap-3 rounded-2xl bg-white/95 px-4 py-2 backdrop-blur-sm">
              {inspected ? (
                <>
                  <div className="min-w-0">
                    <span className="font-display text-sm font-extrabold text-[#0e0e2c]">
                      {inspected.title}
                    </span>
                    {inspected.subtitle && (
                      <span className="ml-2 font-mono text-xs font-bold text-[#4b4b63]">
                        {inspected.subtitle}
                      </span>
                    )}
                  </div>
                  {inspected.route && (
                    <Link
                      to={inspected.route}
                      className="ink-pill shrink-0 rounded-full bg-[#3ed48c] px-3.5 py-1 text-xs font-extrabold text-[#0e0e2c]"
                    >
                      Open →
                    </Link>
                  )}
                </>
              ) : (
                <div className="flex w-full flex-wrap items-center justify-between gap-2 text-xs font-bold text-[#4b4b63]">
                  <span>
                    {isFloorMode
                      ? 'Walk down the hostel corridor (WASD) or pick a room above to enter'
                      : 'Memories are all around you (Left, Right, Top & Back) — hover any memory to open details'}
                  </span>
                  <span className="rounded-full border border-[#0e0e2c] bg-[#cff5e2] px-2.5 py-0.5 text-[10px] font-extrabold text-[#0e0e2c]">
                    {isFloorMode ? 'Rooms 101–106' : '72 Memories'}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <Lightbox
        items={lightboxItems}
        currentIndex={lightboxIndex}
        onClose={() => setLightboxIndex(null)}
        onChangeIndex={(next) => setLightboxIndex(next)}
      />

      <MemoryBookReaderModal
        book={openBook}
        onClose={() => setOpenBook(null)}
        onZoomImage={(id) => {
          const idx = lightboxItems.findIndex((x) => x.id === id);
          if (idx >= 0) setLightboxIndex(idx);
        }}
      />
    </section>
  );
}
