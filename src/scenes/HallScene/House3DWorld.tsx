import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import {
  Archive,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Compass,
  DoorOpen,
  Eye,
  Layers,
  Map as MapIcon,
} from 'lucide-react';
import { MEMBERS } from '@/data/members';
import { GROUP_PHOTOS } from '@/data/groupPhotos';
import { CLASS_REPRESENTATIVES } from '@/data/crs';
import { FIRST_FLOOR_ROOMS } from '@/data/rooms';
import { ProgressiveImage } from '@/components/common/ProgressiveImage';
import { Lightbox, type LightboxItem } from '@/components/lightbox/Lightbox';
import { useAudio } from '@/hooks/useAudio';
import { useMascot } from '@/hooks/useMascot';
import { usePrefetch } from '@/hooks/usePrefetch';
import { useReducedMotion } from '@/hooks/useReducedMotion';

export type HallWallView = 'left' | 'center' | 'right' | 'floor';
export type ViewMode = 'walk' | 'orbit' | 'plan';

interface House3DWorldProps {
  activeWall: HallWallView;
}

interface InteractiveTargetInfo {
  id: string;
  kind: 'member' | 'group' | 'slot' | 'cr' | 'stairs' | 'store' | 'room';
  title: string;
  subtitle?: string;
  badge?: string;
  detailLine?: string;
  memoryText?: string;
  thumbnail?: string;
  route?: string;
  lightboxSrc?: string;
  zone?: string;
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
  const [viewMode, setViewMode] = useState<ViewMode>('walk');
  const [showCeiling, setShowCeiling] = useState(true);
  const [inspected, setInspected] = useState<InteractiveTargetInfo | null>(null);
  const [hoverScreenPos, setHoverScreenPos] = useState<{ x: number; y: number } | null>(null);
  const [playerMini, setPlayerMini] = useState({ x: 0, z: 3.5, yaw: 0, floor: 0 });
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [showDoorWelcome, setShowDoorWelcome] = useState(activeWall === 'center');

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

  const viewModeRef = useRef<ViewMode>(viewMode);
  const showCeilingRef = useRef<boolean>(showCeiling);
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
    if (isFloorMode) {
      setViewMode('walk');
    }
  }, [isFloorMode]);

  useEffect(() => {
    viewModeRef.current = viewMode;
  }, [viewMode]);

  useEffect(() => {
    showCeilingRef.current = showCeiling;
  }, [showCeiling]);

  useEffect(() => {
    setRoomAudio(isFloorMode ? 'floor' : 'hall');
  }, [isFloorMode, setRoomAudio]);

  const lightboxItems: LightboxItem[] = useMemo(
    () =>
      GROUP_PHOTOS.map((p) => ({
        id: p.id,
        src: p.full,
        title: p.title,
        caption: p.caption,
        meta: [p.event, p.year].filter(Boolean).join(' · '),
      })),
    [],
  );

  useEffect(() => {
    if (viewModeRef.current !== 'walk') return;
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
    setViewMode('walk');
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
    setViewMode('walk');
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

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xfff8ec);

    const walkCamera = new THREE.PerspectiveCamera(64, width / height, 0.1, 120);
    if (activeWall === 'left') {
      walkCamera.position.set(-1.2, 1.75, 0.2);
    } else if (activeWall === 'right') {
      walkCamera.position.set(1.2, 1.75, 0.2);
    } else if (activeWall === 'floor') {
      walkCamera.position.set(0, 5.35, -9.2);
    } else {
      walkCamera.position.set(0, 1.55, 5.6);
    }

    const orbitCamera = new THREE.PerspectiveCamera(48, width / height, 0.1, 160);
    orbitCamera.position.set(14, 15, 16);

    const planSize = 14;
    const aspect = width / height;
    const planCamera = new THREE.OrthographicCamera(
      -planSize * aspect,
      planSize * aspect,
      planSize,
      -planSize,
      0.1,
      80,
    );
    planCamera.position.set(0, 32, -7);
    planCamera.lookAt(0, 0, -7);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    container.appendChild(renderer.domElement);

    const orbitControls = new OrbitControls(orbitCamera, renderer.domElement);
    orbitControls.enableDamping = true;
    orbitControls.target.set(0, 2.2, -6);

    scene.add(new THREE.AmbientLight(0xfff6e5, 0.98));
    const dirLight = new THREE.DirectionalLight(0xffe6b8, 1.05);
    dirLight.position.set(6, 14, 8);
    dirLight.castShadow = true;
    scene.add(dirLight);

    const hallLamp = new THREE.PointLight(0xffd93b, 1.6, 20);
    hallLamp.position.set(0, 3.3, 0);
    scene.add(hallLamp);

    const corridorLamp = new THREE.PointLight(0xffd93b, 1.8, 22);
    corridorLamp.position.set(0, 6.4, -15);
    scene.add(corridorLamp);

    const wallCreamMat = new THREE.MeshStandardMaterial({ color: 0xfff3de, roughness: 0.85 });
    const floorWoodMat = new THREE.MeshStandardMaterial({ color: 0xc8925a, roughness: 0.65 });
    const rugMat = new THREE.MeshStandardMaterial({ color: 0xb7a387, roughness: 0.95 });
    const walnutMat = new THREE.MeshStandardMaterial({ color: 0x6f4324, roughness: 0.58 });
    const inkMat = new THREE.MeshStandardMaterial({ color: 0x0e0e2c, roughness: 0.4 });
    const mintMat = new THREE.MeshStandardMaterial({ color: 0x3ed48c, roughness: 0.6 });
    const cordMat = new THREE.MeshBasicMaterial({ color: 0x0e0e2c });
    const haloMat = new THREE.MeshBasicMaterial({ color: 0xffd93b, side: THREE.DoubleSide });

    const ceilingGroup = new THREE.Group();
    scene.add(ceilingGroup);

    const interactables: THREE.Object3D[] = [];
    const targetInfoMap = new Map<THREE.Object3D, InteractiveTargetInfo>();
    const texturesToDispose: THREE.Texture[] = [];
    const floatingFrames: { mesh: THREE.Object3D; baseY: number; phase: number }[] = [];

    // ==================== GROUND FLOOR HALL ====================
    const hallFloor = new THREE.Mesh(new THREE.BoxGeometry(15.2, 0.2, 15.2), floorWoodMat);
    hallFloor.position.set(0, -0.1, 0);
    hallFloor.receiveShadow = true;
    scene.add(hallFloor);

    const hallRug = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.03, 5.2), rugMat);
    hallRug.position.set(0, 0.02, -0.2);
    scene.add(hallRug);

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
      const groupPhoto = !member ? GROUP_PHOTOS[slotIndex % Math.max(1, GROUP_PHOTOS.length)] : undefined;
      const useGroup = Boolean(!member && GROUP_PHOTOS.length > 0 && slotIndex < GROUP_PHOTOS.length);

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

    // 1. Left Wall Memories (22 enlarged frames across 8 cols x 3 rows with wired fairy lights)
    for (let i = 0; i < 22; i++) {
      const col = i % 8;
      const row = Math.floor(i / 8);
      const z = -5.7 + col * 1.66 + (row % 2 === 0 ? 0.16 : -0.16);
      const y = 3.45 - row * 1.38 + Math.sin(i * 1.9) * 0.07;
      const x = -7.3 + (i % 3) * 0.03;
      buildMemoryCardAt(
        i,
        'Left Wall',
        `left-${row}`,
        new THREE.Vector3(x, y, z),
        new THREE.Euler(0, Math.PI / 2, ((i % 5) - 2) * 0.035),
      );
    }

    // 2. Right Wall Memories (22 enlarged frames across 8 cols x 3 rows with wired fairy lights)
    for (let i = 0; i < 22; i++) {
      const col = i % 8;
      const row = Math.floor(i / 8);
      const z = -5.7 + col * 1.66 + (row % 2 === 0 ? -0.16 : 0.16);
      const y = 3.45 - row * 1.38 + Math.cos(i * 1.7) * 0.07;
      const x = 7.3 - (i % 3) * 0.03;
      buildMemoryCardAt(
        22 + i,
        'Right Wall',
        `right-${row}`,
        new THREE.Vector3(x, y, z),
        new THREE.Euler(0, -Math.PI / 2, ((i % 5) - 2) * 0.035),
      );
    }

    // 3. Back / Entrance Wall Memories (16 enlarged frames behind you on z = +7.3!)
    for (let i = 0; i < 16; i++) {
      const side = i < 8 ? -1 : 1;
      const idxInSide = i % 8;
      const col = idxInSide % 4;
      const row = Math.floor(idxInSide / 4);
      const x = side * (1.82 + col * 1.46);
      const y = 3.22 - row * 1.44 + (col % 2 === 0 ? 0.08 : -0.08);
      buildMemoryCardAt(
        44 + i,
        'Back Wall',
        `back-${side > 0 ? 'pos' : 'neg'}-${row}`,
        new THREE.Vector3(x, y, 7.32),
        new THREE.Euler(0, Math.PI, ((i % 5) - 2) * 0.035),
      );
    }

    // 4. Top / Overhead Hanging Memories (12 enlarged frames suspended on draped fairy wires!)
    for (let i = 0; i < 12; i++) {
      const gx = (i % 4) - 1.5;
      const gz = Math.floor(i / 4) - 1;
      const x = gx * 2.8 + (gz % 2 === 0 ? 0.3 : -0.3);
      const z = gz * 2.8 + 0.3;
      const y = 3.55 + (i % 2) * 0.14;
      const yawToCenter = Math.atan2(-x, -z + 2.5);
      buildMemoryCardAt(
        60 + i,
        'Overhead Canopy',
        `canopy-${Math.floor(i / 4)}`,
        new THREE.Vector3(x, y, z),
        new THREE.Euler(0.45, yawToCenter, ((i % 3) - 1) * 0.05),
        true,
      );
    }

    // String draped catenary copper wires across wall rows & overhead canopy
    wallWireRows.forEach((pts, key) => {
      const sorted = [...pts].sort((a, b) =>
        key.startsWith('back') || key.startsWith('canopy') ? a.x - b.x : a.z - b.z,
      );
      if (key.startsWith('left') || key.startsWith('right')) {
        const wallX = sorted[0]?.x ?? 0;
        const firstY = sorted[0]?.y ?? 2.5;
        const lastY = sorted[sorted.length - 1]?.y ?? 2.5;
        sorted.unshift(new THREE.Vector3(wallX, firstY + 0.25, -7.1));
        sorted.push(new THREE.Vector3(wallX, lastY + 0.25, 7.1));
      } else if (key.startsWith('canopy')) {
        const first = sorted[0];
        const last = sorted[sorted.length - 1];
        if (first && last) {
          sorted.unshift(new THREE.Vector3(-7.3, 4.28, first.z));
          sorted.push(new THREE.Vector3(7.3, 4.28, last.z));
        }
      }
      addHallFairyString(sorted, 0.14, key.startsWith('canopy') ? 3 : 2);
    });

    // ==================== CENTRE BACK WALL: SPLIT STAIRCASE + MEMORY STORE + 2 CRs ====================
    const leftCab = new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.9, 1.4), walnutMat);
    leftCab.position.set(-3.45, 1.45, -6.8);
    scene.add(leftCab);

    const rightCab = new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.9, 1.4), walnutMat);
    rightCab.position.set(3.45, 1.45, -6.8);
    scene.add(rightCab);

    // Two Enlarged CR Portrait Frames flanking Memory Store doorway
    [-2.15, 2.15].forEach((cx, idx) => {
      const cr = CLASS_REPRESENTATIVES[idx];
      const tex = makePolaroidTexture(
        cr?.name || `CR ${idx + 1}`,
        cr?.role || 'Class Rep',
        idx === 0 ? '#ffd93b' : '#3ed48c',
        cr?.photo,
      );
      texturesToDispose.push(tex);

      const holder = new THREE.Group();
      holder.position.set(cx, 1.75, -6.06);
      const halo = new THREE.Mesh(new THREE.PlaneGeometry(1.62, 1.92), haloMat);
      halo.position.z = -0.02;
      halo.visible = false;
      halo.name = 'highlightHalo';
      holder.add(halo);

      const frame = new THREE.Mesh(new THREE.PlaneGeometry(1.44, 1.74), new THREE.MeshBasicMaterial({ map: tex }));
      holder.add(frame);

      const clipBody = new THREE.Mesh(hallClipGeo, hallClipMat);
      clipBody.position.set(0, 0.9, 0.035);
      const clipBulb = new THREE.Mesh(hallBulbGeo, hallBulbMat);
      clipBulb.position.set(0, 0.99, 0.065);
      const clipGlow = new THREE.Mesh(hallGlowGeo, hallGlowMat);
      clipGlow.position.set(0, 0.99, 0.065);
      holder.add(clipBody, clipBulb, clipGlow);

      scene.add(holder);
      interactables.push(holder);
      targetInfoMap.set(holder, {
        id: cr?.id || `cr-${idx + 1}`,
        kind: 'cr',
        title: cr?.name || `Class Representative ${idx + 1}`,
        subtitle: cr?.regNo || 'crs.ts',
        badge: cr?.role || 'Class Representative',
        memoryText: cr?.quote || 'Welcome home. Look around.',
        thumbnail: cr?.photo,
        zone: 'Welcome Hall',
      });
    });

    // Draped warm fairy-light arch above the Memory Store & CR portraits
    addHallFairyString(
      [
        new THREE.Vector3(-4.2, 3.05, -6.02),
        new THREE.Vector3(-2.15, 2.74, -6.0),
        new THREE.Vector3(0, 2.86, -6.02),
        new THREE.Vector3(2.15, 2.74, -6.0),
        new THREE.Vector3(4.2, 3.05, -6.02),
      ],
      0.16,
      3,
    );

    const storeSignTex = makePlaqueTexture('MEMORY STORE →', 'Friends & Photos', '#ffd93b');
    texturesToDispose.push(storeSignTex);
    const storeSign = new THREE.Mesh(
      new THREE.PlaneGeometry(2.1, 0.56),
      new THREE.MeshBasicMaterial({ map: storeSignTex }),
    );
    storeSign.position.set(0, 2.45, -6.08);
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

    const storePassageFloor = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.2, 3.2), floorWoodMat);
    storePassageFloor.position.set(0, -0.1, -8.5);
    scene.add(storePassageFloor);
    const storePlant = new THREE.Mesh(new THREE.DodecahedronGeometry(0.45, 1), mintMat);
    storePlant.position.set(0, 0.8, -8.5);
    scene.add(storePlant);

    const stairStepGeo = new THREE.BoxGeometry(0.6, 0.36, 1.3);
    const buildFlight = (isLeft: boolean) => {
      const flight = new THREE.Group();
      for (let s = 0; s < 10; s++) {
        const stepMesh = new THREE.Mesh(stairStepGeo, walnutMat);
        const x = isLeft ? -6.4 + s * 0.5 : 6.4 - s * 0.5;
        const y = 0.18 + s * 0.36;
        stepMesh.position.set(x, y, -6.5);
        flight.add(stepMesh);
      }
      const rail = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.08, 0.08), inkMat);
      rail.position.set(isLeft ? -4.1 : 4.1, 2.65, -5.85);
      rail.rotation.z = isLeft ? 0.62 : -0.62;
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

    // ==================== FIRST FLOOR HOSTEL CORRIDOR ====================
    const corridorGroup = new THREE.Group();
    corridorGroup.position.set(0, 3.6, 0);
    scene.add(corridorGroup);

    const corrFloor = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.2, 17.5), floorWoodMat);
    corrFloor.position.set(0, -0.1, -17);
    corridorGroup.add(corrFloor);

    const corrCeiling = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.2, 17.5), wallCreamMat);
    corrCeiling.position.set(0, 3.8, -17);
    ceilingGroup.add(corrCeiling);

    const corrLeftWall = new THREE.Mesh(new THREE.BoxGeometry(0.25, 3.8, 17.5), wallCreamMat);
    corrLeftWall.position.set(-2.9, 1.9, -17);
    corridorGroup.add(corrLeftWall);

    const corrRightWall = new THREE.Mesh(new THREE.BoxGeometry(0.25, 3.8, 17.5), wallCreamMat);
    corrRightWall.position.set(2.9, 1.9, -17);
    corridorGroup.add(corrRightWall);

    const corrEndWall = new THREE.Mesh(new THREE.BoxGeometry(5.8, 3.8, 0.25), wallCreamMat);
    corrEndWall.position.set(0, 1.9, -25.6);
    corridorGroup.add(corrEndWall);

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

    doorConfigs.forEach(({ room, roomNumber, isLeft, zPos }) => {
      const doorX = isLeft ? -2.74 : 2.74;

      const plateTex = makePlaqueTexture(`${roomNumber} · ${room.title}`, room.subtitle, room.accent);
      texturesToDispose.push(plateTex);
      const plateMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(1.75, 0.48),
        new THREE.MeshBasicMaterial({ map: plateTex }),
      );
      plateMesh.position.set(doorX, 2.75, zPos);
      plateMesh.rotation.y = isLeft ? Math.PI / 2 : -Math.PI / 2;
      corridorGroup.add(plateMesh);

      const pivot = new THREE.Group();
      pivot.position.set(doorX, 0, zPos - 0.65);
      const doorMesh = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.35, 1.3), walnutMat);
      doorMesh.position.set(0, 1.18, 0.65);
      const doorAccentStrip = new THREE.Mesh(
        new THREE.BoxGeometry(0.12, 0.55, 0.9),
        new THREE.MeshStandardMaterial({ color: room.accent, emissive: room.accent, emissiveIntensity: 0.25 }),
      );
      doorAccentStrip.position.set(0, 1.75, 0.65);
      pivot.add(doorMesh, doorAccentStrip);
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
    let movedDuringDrag = false;
    const keys = new Set<string>();

    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    let hoveredMesh: THREE.Object3D | null = null;

    const getActiveCamera = () => {
      if (!isFloorModeRef.current) {
        if (viewModeRef.current === 'orbit') return orbitCamera;
        if (viewModeRef.current === 'plan') return planCamera;
      }
      return walkCamera;
    };

    const setHighlight = (obj: THREE.Object3D | null, active: boolean) => {
      if (!obj) return;
      obj.scale.setScalar(active ? 1.18 : 1);
      const halo = obj.getObjectByName('highlightHalo');
      if (halo) halo.visible = active;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      const k = e.key.toLowerCase();
      keys.add(k);

      if (isFloorModeRef.current) return;

      if (e.key === 'Tab') {
        e.preventDefault();
        setViewMode((prev) => (prev === 'walk' ? 'orbit' : 'walk'));
      } else if (k === 'o') {
        setViewMode('orbit');
      } else if (k === 'p') {
        setViewMode('plan');
      } else if (k === 't') {
        setShowCeiling((prev) => !prev);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keys.delete(e.key.toLowerCase());
    };

    const onPointerDown = (e: PointerEvent) => {
      isDraggingLook = true;
      movedDuringDrag = false;
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    const onPointerMove = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      const localX = e.clientX - rect.left;
      const localY = e.clientY - rect.top;
      pointerNdc.x = (localX / rect.width) * 2 - 1;
      pointerNdc.y = -(localY / rect.height) * 2 + 1;

      if (isDraggingLook && (isFloorModeRef.current || viewModeRef.current === 'walk')) {
        const dx = e.clientX - pointerDownPos.x;
        const dy = e.clientY - pointerDownPos.y;
        if (Math.abs(dx) > 4 || Math.abs(dy) > 4) movedDuringDrag = true;
        yaw += e.movementX * 0.0042;
        pitch = Math.max(-0.55, Math.min(0.8, pitch - e.movementY * 0.0035));
        cameraGoalRef.current = null;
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
      const wasClick = !movedDuringDrag && Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y) < 8;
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

      if (!hitTarget) return;
      const info = targetInfoMap.get(hitTarget);
      if (!info) return;

      setInspected(info);

      if (info.kind === 'stairs') {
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
      const effectiveMode = isFloorModeRef.current ? 'walk' : viewModeRef.current;

      ceilingGroup.visible = effectiveMode === 'walk' ? true : showCeilingRef.current;
      orbitControls.enabled = effectiveMode === 'orbit';

      // Subtle floating motion for overhead hanging memory frames
      if (!reducedMotion) {
        for (const f of floatingFrames) {
          f.mesh.position.y = f.baseY + Math.sin(elapsed * 1.4 + f.phase) * 0.04;
        }
      }

      if (effectiveMode === 'walk') {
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
          const forward = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw));
          const right = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
          const move = new THREE.Vector3();

          if (keys.has('w') || keys.has('arrowup')) move.add(forward);
          if (keys.has('s') || keys.has('arrowdown')) move.sub(forward);
          if (keys.has('d') || keys.has('arrowright')) move.add(right);
          if (keys.has('a') || keys.has('arrowleft')) move.sub(right);

          if (move.lengthSq() > 0) {
            move.normalize().multiplyScalar(speed);
            walkCamera.position.add(move);

            if (walkCamera.position.y > 3.5) {
              walkCamera.position.x = Math.max(-2.1, Math.min(2.1, walkCamera.position.x));
              walkCamera.position.z = Math.max(-24.5, Math.min(-6.8, walkCamera.position.z));
            } else {
              walkCamera.position.x = Math.max(-6.2, Math.min(6.2, walkCamera.position.x));
              walkCamera.position.z = Math.max(-7.6, Math.min(6.2, walkCamera.position.z));
            }
          }
        }

        walkCamera.rotation.order = 'YXZ';
        walkCamera.rotation.y = yaw;
        walkCamera.rotation.x = pitch;
      } else if (effectiveMode === 'orbit') {
        orbitControls.update();
      }

      animatedDoors.forEach((d) => {
        const onFirstFloor = walkCamera.position.y > 3.5;
        const dist = onFirstFloor
          ? Math.hypot(walkCamera.position.x - (d.isLeft ? -2.2 : 2.2), walkCamera.position.z - d.zPos)
          : 99;
        const targetRot = dist < 2.8 ? (d.isLeft ? -1.35 : 1.35) : 0;
        d.pivot.rotation.y += (targetRot - d.pivot.rotation.y) * 0.1;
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
      walkCamera.aspect = w / h;
      walkCamera.updateProjectionMatrix();
      orbitCamera.aspect = w / h;
      orbitCamera.updateProjectionMatrix();
      const a = w / h;
      planCamera.left = -planSize * a;
      planCamera.right = planSize * a;
      planCamera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    return () => {
      window.cancelAnimationFrame(animId);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerleave', onPointerLeave);
      window.removeEventListener('pointerup', onPointerUp);
      orbitControls.dispose();
      texturesToDispose.forEach((t) => t.dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [activeWall, lightboxItems, navigate, playSfx, reducedMotion]);

  const handleTurn = (wall: HallWallView) => {
    playSfx('cameraMove');
    setViewMode('walk');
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

  return (
    <section aria-label="Interactive Three.js 3D House" className="relative w-full border-b-[3px] border-[#0e0e2c] bg-[#fff8ec]">
      {/* Top Bar: Clean Room List + Navigation on First Floor, or Walk/Orbit/Plan + Wall Nav in Hall */}
      {isFloorMode ? (
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-3 sm:px-6">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#0e0e2c] bg-[#ffd93b] px-3 py-1 text-xs font-extrabold text-[#0e0e2c]">
              <DoorOpen className="h-3.5 w-3.5" />
              First Floor · Hostel Corridor
            </span>
            {FIRST_FLOOR_ROOMS.map((room, idx) => (
              <button
                key={room.slug}
                type="button"
                onClick={() => triggerOpenRoom(room.route)}
                onMouseEnter={() => prefetchRoute(room.route)}
                className="ink-pill rounded-full px-3 py-1 text-xs font-extrabold text-[#0e0e2c]"
                style={{ backgroundColor: room.accent }}
              >
                10{idx + 1} · {room.title}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => {
              playSfx('footsteps');
              navigate('/hall');
            }}
            onMouseEnter={() => prefetchRoute('/hall')}
            className="ink-pill inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-1.5 text-xs font-extrabold text-[#0e0e2c]"
          >
            <ArrowDown className="h-3.5 w-3.5" />
            Go Downstairs to Hall
          </button>
        </div>
      ) : (
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-3 sm:px-6">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#0e0e2c] bg-[#ffd93b] px-3 py-1 text-xs font-extrabold text-[#0e0e2c]">
              <Compass className="h-3.5 w-3.5" />
              3D House ({viewMode === 'walk' ? 'Walk' : viewMode === 'orbit' ? 'Orbital' : 'Floor Plan'})
            </span>

            <button
              type="button"
              onClick={() => setViewMode('walk')}
              className={`ink-pill inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-extrabold text-[#0e0e2c] ${
                viewMode === 'walk' ? 'bg-[#3ed48c]' : 'bg-white'
              }`}
            >
              <Eye className="h-3.5 w-3.5" /> Walk (Tab)
            </button>

            <button
              type="button"
              onClick={() => setViewMode('orbit')}
              className={`ink-pill inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-extrabold text-[#0e0e2c] ${
                viewMode === 'orbit' ? 'bg-[#8fb8ff]' : 'bg-white'
              }`}
            >
              <Layers className="h-3.5 w-3.5" /> Orbital (O)
            </button>

            <button
              type="button"
              onClick={() => setViewMode('plan')}
              className={`ink-pill inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-extrabold text-[#0e0e2c] ${
                viewMode === 'plan' ? 'bg-[#ff86b8]' : 'bg-white'
              }`}
            >
              <MapIcon className="h-3.5 w-3.5" /> Plan (P)
            </button>

            {viewMode !== 'walk' && (
              <button
                type="button"
                onClick={() => setShowCeiling((v) => !v)}
                className="ink-pill rounded-full bg-[#fff3b0] px-3 py-1 text-xs font-extrabold text-[#0e0e2c]"
              >
                {showCeiling ? 'Hide Roof (T)' : 'Show Roof (T)'}
              </button>
            )}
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
              onClick={triggerEnterStore}
              onMouseEnter={() => prefetchRoute('/store')}
              className="ink-pill inline-flex items-center gap-1 rounded-full bg-[#ff8a3d] px-3 py-1 text-xs font-extrabold text-[#0e0e2c]"
            >
              <Archive className="h-3.5 w-3.5" /> Store
            </button>
          </div>
        </div>
      )}

      {/* Three.js WebGL 3D Viewport */}
      <div className="relative mx-auto max-w-7xl px-4 pb-5 sm:px-6">
        <div className="ink-card relative h-[520px] sm:h-[580px] w-full overflow-hidden rounded-3xl">
          <div ref={mountRef} className="h-full w-full cursor-grab active:cursor-grabbing" />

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

          {/* Corner Live Minimap */}
          <div
            aria-label="Live 3D Minimap"
            className="ink-card pointer-events-none absolute right-3 top-3 hidden w-36 rounded-2xl bg-[#fff8ec]/95 p-2.5 sm:block"
          >
            <div className="mb-1 flex items-center justify-between text-[10px] font-extrabold uppercase text-[#0e0e2c]">
              <span>Minimap</span>
              <span className="rounded bg-[#ffd93b] px-1">{playerMini.floor === 1 ? '1F' : 'GF'}</span>
            </div>
            <svg viewBox="-9 -26 18 35" className="h-28 w-full rounded border border-[#0e0e2c]/30 bg-white">
              <rect x="-7.5" y="-7.5" width="15" height="15" fill="#fff8ec" stroke="#0e0e2c" strokeWidth="0.6" />
              <rect x="-2.9" y="-25.5" width="5.8" height="18" fill="#dce8ff" stroke="#0e0e2c" strokeWidth="0.6" />
              <circle cx={playerMini.x} cy={playerMini.z} r="0.9" fill="#3ed48c" stroke="#0e0e2c" strokeWidth="0.4" />
            </svg>
            <div className="mt-1 text-[9px] font-bold text-[#4b4b63]">
              WASD / Drag to look around
            </div>
          </div>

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
    </section>
  );
}
