import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Compass, Grid3X3, LayoutGrid, Search, Sparkles } from 'lucide-react';
import { MEMBERS } from '@/data/members';
import type { Member } from '@/types';
import { ScrapbookSticker, type StickerKind } from '@/components/common/ScrapbookStickers';
import {
  WomMemberBottomSheet,
  WomMemoriesAlbumModal,
  WomMiniMascotFace,
  WomTitleHero,
} from './WomMascotAndTitle';

const ACCENT_HEX = ['#3ED48C', '#FFD93B', '#FF86B8', '#8FB8FF', '#4F6BFF', '#FF8A3D'];
const STICKER_KINDS: StickerKind[] = [
  'graduation-cap',
  'polaroid',
  'coffee',
  'headphones',
  'friends-forever',
  'camera',
];

const WORLD_W = 3560;
const WORLD_H = 3820;

interface WorldNode {
  uid: number;
  kind: 'member' | 'sticker';
  memberIndex: number;
  stickerKind?: StickerKind;
  x: number;
  y: number;
  w: number;
  h: number;
  rot: number;
  accent: string;
}

function createRng(seed: number) {
  let state = seed | 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 0x100000000;
  };
}

function wrapDelta(delta: number, span: number): number {
  let d = delta % span;
  if (d > span / 2) d -= span;
  if (d < -span / 2) d += span;
  return d;
}

function wrapPos(v: number, span: number): number {
  return ((v + span / 2) % span + span) % span - span / 2;
}

function buildWorldNodes(count: number, scaleFactor = 1): WorldNode[] {
  const rng = createRng(202754);
  const raw: {
    kind: 'member' | 'sticker';
    memberIndex: number;
    stickerKind?: StickerKind;
    w: number;
    h: number;
    ax: number;
    ay: number;
  }[] = [];

  for (let i = 0; i < count; i++) {
    const w = (224 + Math.round(36 * rng())) * scaleFactor;
    raw.push({
      kind: 'member',
      memberIndex: i,
      w,
      h: w * 1.24,
      ax: 294 * scaleFactor,
      ay: 364 * scaleFactor,
    });
  }

  for (let s = 0; s < STICKER_KINDS.length; s++) {
    const sz = (118 + Math.round(28 * rng())) * scaleFactor;
    raw.push({
      kind: 'sticker',
      memberIndex: -1,
      stickerKind: STICKER_KINDS[s],
      w: sz,
      h: sz,
      ax: sz + 40 * scaleFactor,
      ay: sz + 40 * scaleFactor,
    });
  }

  const centerHalfW = 360 * scaleFactor;
  const centerHalfH = 215 * scaleFactor;
  const cx = WORLD_W / 2;
  const cy = WORLD_H / 2;

  const isInCenter = (x: number, y: number, w: number, h: number) =>
    Math.abs(wrapDelta(x - cx, WORLD_W)) < centerHalfW + w * 0.55 &&
    Math.abs(wrapDelta(y - cy, WORLD_H)) < centerHalfH + h * 0.55;

  const pos: { x: number; y: number }[] = [];
  for (let idx = 0; idx < raw.length; idx++) {
    const item = raw[idx];
    let best = { x: rng() * WORLD_W, y: rng() * WORLD_H };
    let bestScore = -1;
    for (let attempt = 0; attempt < 36; attempt++) {
      const px = rng() * WORLD_W;
      const py = rng() * WORLD_H;
      if (isInCenter(px, py, item.w, item.h)) continue;
      let minDist = Infinity;
      for (let j = 0; j < idx; j++) {
        const dx = wrapDelta(px - pos[j].x, WORLD_W) / ((item.ax + raw[j].ax) / 2);
        const dy = wrapDelta(py - pos[j].y, WORLD_H) / ((item.ay + raw[j].ay) / 2);
        minDist = Math.min(minDist, Math.max(Math.abs(dx), Math.abs(dy)));
      }
      if (minDist > bestScore) {
        bestScore = minDist;
        best = { x: px, y: py };
      }
    }
    pos.push(best);
  }

  // Relax overlaps across toroidal space
  for (let pass = 0; pass < 90; pass++) {
    for (let i = 0; i < raw.length; i++) {
      for (let j = i + 1; j < raw.length; j++) {
        const a = raw[i];
        const b = raw[j];
        const minX = (a.ax + b.ax) / 2;
        const minY = (a.ay + b.ay) / 2;
        const dx = wrapDelta(pos[i].x - pos[j].x, WORLD_W);
        const dy = wrapDelta(pos[i].y - pos[j].y, WORLD_H);
        const sx = Math.abs(dx) / minX;
        const sy = Math.abs(dy) / minY;
        if (Math.max(sx, sy) < 1) {
          if (sx >= sy) {
            const push = (1 - sx) * minX * 0.32 * (dx >= 0 ? 1 : -1);
            pos[i].x += push;
            pos[j].x -= push;
          } else {
            const push = (1 - sy) * minY * 0.32 * (dy >= 0 ? 1 : -1);
            pos[i].y += push;
            pos[j].y -= push;
          }
        }
      }
    }
    for (let i = 0; i < raw.length; i++) {
      const item = raw[i];
      if (isInCenter(pos[i].x, pos[i].y, item.w, item.h)) {
        const dx = wrapDelta(pos[i].x - cx, WORLD_W);
        const dy = wrapDelta(pos[i].y - cy, WORLD_H);
        const limitX = centerHalfW + item.w * 0.58;
        const limitY = centerHalfH + item.h * 0.58;
        if (limitX - Math.abs(dx) < limitY - Math.abs(dy)) {
          pos[i].x = cx + (dx >= 0 ? 1 : -1) * (limitX + 2);
        } else {
          pos[i].y = cy + (dy >= 0 ? 1 : -1) * (limitY + 2);
        }
      }
      pos[i].x = ((pos[i].x % WORLD_W) + WORLD_W) % WORLD_W;
      pos[i].y = ((pos[i].y % WORLD_H) + WORLD_H) % WORLD_H;
    }
  }

  return raw.map((item, idx) => ({
    uid: idx,
    kind: item.kind,
    memberIndex: item.memberIndex,
    stickerKind: item.stickerKind,
    x: pos[idx].x - WORLD_W / 2,
    y: pos[idx].y - WORLD_H / 2,
    w: item.w,
    h: item.h,
    rot: item.kind === 'member' ? (rng() - 0.5) * 9.5 : (rng() - 0.5) * 22,
    accent: ACCENT_HEX[Math.floor(rng() * ACCENT_HEX.length)],
  }));
}

interface MemoryStoreWorldProps {
  onSwitchToShelf: () => void;
}

export function MemoryStoreWorld({ onSwitchToShelf }: MemoryStoreWorldProps) {
  const [ready, setReady] = useState(false);
  const [viewMode, setViewMode] = useState<'world' | 'gallery'>('world');
  const [panning, setPanning] = useState(false);
  const [hasInteracted, setHasInteracted] = useState(false);
  const [awayFromCenter, setAwayFromCenter] = useState(false);
  const [selectedMember, setSelectedMember] = useState<Member | null>(null);
  const [hoveredMember, setHoveredMember] = useState<{
    member: Member;
    sx: number;
    sy: number;
  } | null>(null);
  const [spotlightUid, setSpotlightUid] = useState<number | null>(null);
  const [memoriesOpen, setMemoriesOpen] = useState(false);

  // "Lost?" Finder menu state
  const [finderState, setFinderState] = useState<'closed' | 'menu' | 'search'>('closed');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeMatchIdx, setActiveMatchIdx] = useState(0);

  // Mascot chalkboard lines
  const [boardLines, setBoardLines] = useState<string[]>(['Tap me.', 'Flip the', 'view.']);

  const nodes = useMemo(() => {
    const mobileScale =
      typeof window !== 'undefined' && window.innerWidth < 640 ? 0.72 : 0.98;
    return buildWorldNodes(MEMBERS.length, mobileScale);
  }, []);

  const viewportRef = useRef<HTMLDivElement>(null);
  const nodeRefs = useRef<(HTMLDivElement | null)[]>([]);
  const titleRef = useRef<HTMLDivElement>(null);
  const finderRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const camRef = useRef({ x: 0, y: 0, vx: 0, vy: 0 });
  const wheelDeltaRef = useRef({ x: 0, y: 0 });
  const flyRef = useRef<{
    active: boolean;
    x0: number;
    y0: number;
    dx: number;
    dy: number;
    t: number;
    dur: number;
    onDone?: () => void;
  }>({ active: false, x0: 0, y0: 0, dx: 0, dy: 0, t: 0, dur: 0.9 });

  const dragRef = useRef({
    active: false,
    pointerId: -1,
    moved: 0,
    lx: 0,
    ly: 0,
    lt: 0,
  });
  const lastActivityRef = useRef<number>(performance.now());
  const driftAngleRef = useRef<number>(Math.random() * Math.PI * 2);

  // Match wallofmemories.page member search (by last 2 digits / regNo / name)
  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return MEMBERS.map((member, index) => {
      const lowerName = member.name.toLowerCase();
      const lowerReg = member.regNo.toLowerCase();
      const lastTwo = lowerReg.slice(-2);
      let score = 99;
      if (lastTwo === q) score = 0;
      else if (lowerReg.endsWith(q)) score = 1;
      else if (lowerName.startsWith(q)) score = 2;
      else if (lowerName.split(/\s+/).some((w) => w.startsWith(q))) score = 3;
      else if (lowerName.includes(q) || lowerReg.includes(q)) score = 4;
      return { member, index, score };
    })
      .filter((x) => x.score < 99)
      .sort((a, b) => a.score - b.score || a.index - b.index)
      .slice(0, 6);
  }, [searchQuery]);

  // Update chalkboard messages dynamically
  useEffect(() => {
    if (!ready) return;
    if (selectedMember) {
      const firstWord = selectedMember.name.trim().split(/\s+/)[0]?.slice(0, 10) || 'Friend';
      setBoardLines(['Ah,', `${firstWord}.`, 'Classic.']);
      return;
    }
    if (viewMode === 'gallery') {
      setBoardLines(['Tap me to', 'spread out']);
    } else if (hasInteracted) {
      setBoardLines(['4 years.', '1 wall.']);
    }
  }, [hasInteracted, ready, selectedMember, viewMode]);

  // Close finder when clicking outside or pressing Escape
  useEffect(() => {
    if (finderState === 'closed') return;
    const onDown = (e: PointerEvent) => {
      if (finderRef.current && !finderRef.current.contains(e.target as Node)) {
        setFinderState('closed');
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setFinderState('closed');
    };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [finderState]);

  useEffect(() => {
    if (finderState === 'search') {
      window.setTimeout(() => searchInputRef.current?.focus(), 60);
    }
  }, [finderState]);

  const flyTo = useCallback((tx: number, ty: number, onDone?: () => void) => {
    const cam = camRef.current;
    const dx = wrapDelta(tx - cam.x, WORLD_W);
    const dy = wrapDelta(ty - cam.y, WORLD_H);
    flyRef.current = {
      active: true,
      x0: cam.x,
      y0: cam.y,
      dx,
      dy,
      t: 0,
      dur: Math.min(1.6, 0.65 + Math.hypot(dx, dy) / 2400),
      onDone,
    };
    cam.vx = 0;
    cam.vy = 0;
    wheelDeltaRef.current = { x: 0, y: 0 };
    lastActivityRef.current = performance.now();
  }, []);

  const flyToMember = useCallback(
    (memberIndex: number) => {
      const node = nodes.find((n) => n.kind === 'member' && n.memberIndex === memberIndex);
      if (!node) return;
      setViewMode('world');
      setFinderState('closed');
      setSearchQuery('');
      flyTo(node.x, node.y + 18, () => {
        setSpotlightUid(node.uid);
        window.setTimeout(() => {
          setSpotlightUid((prev) => (prev === node.uid ? null : prev));
        }, 3200);
      });
    },
    [flyTo, nodes],
  );

  // 60fps Infinite Toroidal Animation Loop
  useEffect(() => {
    if (viewMode !== 'world') return;
    let raf = 0;
    let lastTs = performance.now();

    const step = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;

      const vp = viewportRef.current;
      if (!vp) {
        raf = requestAnimationFrame(step);
        return;
      }

      const cam = camRef.current;
      const vw = vp.clientWidth;
      const vh = vp.clientHeight;

      if (!selectedMember && !memoriesOpen) {
        // Momentum decay
        if (!dragRef.current.active && (cam.vx || cam.vy)) {
          cam.x += cam.vx * dt;
          cam.y += cam.vy * dt;
          const damp = Math.exp(-4.0 * dt);
          cam.vx *= damp;
          cam.vy *= damp;
          if (Math.abs(cam.vx) < 4) cam.vx = 0;
          if (Math.abs(cam.vy) < 4) cam.vy = 0;
        }

        // Smooth wheel easing
        if (wheelDeltaRef.current.x || wheelDeltaRef.current.y) {
          const factor = 1 - Math.exp(-5.5 * dt);
          const stepX = wheelDeltaRef.current.x * factor;
          const stepY = wheelDeltaRef.current.y * factor;
          cam.x += stepX;
          cam.y += stepY;
          wheelDeltaRef.current.x -= stepX;
          wheelDeltaRef.current.y -= stepY;
          if (Math.abs(wheelDeltaRef.current.x) < 0.05) wheelDeltaRef.current.x = 0;
          if (Math.abs(wheelDeltaRef.current.y) < 0.05) wheelDeltaRef.current.y = 0;
        }

        // Camera fly animation
        if (flyRef.current.active) {
          flyRef.current.t += dt / flyRef.current.dur;
          const u = Math.min(1, Math.max(0, flyRef.current.t));
          const ease = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
          cam.x = flyRef.current.x0 + flyRef.current.dx * ease;
          cam.y = flyRef.current.y0 + flyRef.current.dy * ease;
          if (u >= 1) {
            flyRef.current.active = false;
            flyRef.current.onDone?.();
          }
        }

        // Gentle ambient idle drift
        const idleSec = (now - lastActivityRef.current) / 1000;
        if (
          ready &&
          !dragRef.current.active &&
          !cam.vx &&
          !cam.vy &&
          !flyRef.current.active &&
          idleSec > 3.8
        ) {
          driftAngleRef.current += 0.045 * dt;
          cam.x += Math.cos(driftAngleRef.current) * 18 * dt;
          cam.y += Math.sin(driftAngleRef.current) * 14 * dt;
        }
      }

      // Sync dot-grid background with infinite camera
      vp.style.backgroundPosition = `${(vw / 2 - cam.x).toFixed(1)}px ${(vh / 2 - cam.y).toFixed(1)}px`;

      // Check away-from-center status
      const offCenterX = Math.abs(wrapPos(-cam.x, WORLD_W)) / Math.max(1, vw);
      const offCenterY = Math.abs(wrapPos(-cam.y, WORLD_H)) / Math.max(1, vh);
      const isAway = ready && (offCenterX > 0.25 || offCenterY > 0.25);
      setAwayFromCenter((prev) => (prev === isAway ? prev : isAway));

      // Sync center hero title
      if (titleRef.current) {
        const tx = vw / 2 + wrapPos(-cam.x, WORLD_W);
        const ty = vh / 2 + wrapPos(-cam.y, WORLD_H);
        const onScreen = Math.abs(tx - vw / 2) < vw && Math.abs(ty - vh / 2) < vh;
        titleRef.current.style.transform = `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0) translate(-50%, -50%)`;
        titleRef.current.style.opacity = onScreen ? '1' : '0';
      }

      // Position wrapped items smoothly in viewport
      for (let i = 0; i < nodes.length; i++) {
        const node = nodes[i];
        const el = nodeRefs.current[i];
        if (!el) continue;

        const sx = vw / 2 + wrapDelta(node.x - cam.x, WORLD_W);
        const sy = vh / 2 + wrapDelta(node.y - cam.y, WORLD_H);
        const isVisible =
          sx + node.w * 0.85 > 0 &&
          sx - node.w * 0.85 < vw &&
          sy + node.h * 0.85 > 0 &&
          sy - node.h * 0.85 < vh;

        if (!isVisible || !ready) {
          el.style.opacity = '0';
          el.style.pointerEvents = 'none';
          continue;
        }

        // Subtle spring velocity lag
        const lagX = Math.max(-18, Math.min(18, -cam.vx * 0.014));
        const lagY = Math.max(-18, Math.min(18, -cam.vy * 0.014));
        const tiltDeg = Math.max(-3.5, Math.min(3.5, -cam.vx * 0.002));
        el.style.transform = `translate3d(${(sx + lagX).toFixed(1)}px, ${(sy + lagY).toFixed(1)}px, 0) translate(-50%, -50%) rotate(${(node.rot + tiltDeg).toFixed(2)}deg)`;
        el.style.opacity = '1';
        el.style.pointerEvents = 'auto';
      }

      raf = requestAnimationFrame(step);
    };

    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [memoriesOpen, nodes, ready, selectedMember, viewMode]);

  // Pointer & Wheel Handlers
  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!ready || viewMode !== 'world') return;
    if ((e.target as HTMLElement).closest('button, a, input, [data-stop-drag]')) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    flyRef.current.active = false;
    setSpotlightUid(null);
    lastActivityRef.current = performance.now();
    dragRef.current = {
      active: true,
      pointerId: e.pointerId,
      moved: 0,
      lx: e.clientX,
      ly: e.clientY,
      lt: performance.now(),
    };
    camRef.current.vx = 0;
    camRef.current.vy = 0;
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag.active || e.pointerId !== drag.pointerId) return;
    const dx = e.clientX - drag.lx;
    const dy = e.clientY - drag.ly;
    const now = performance.now();
    const dtSec = Math.max(1, now - drag.lt) / 1000;

    drag.moved += Math.abs(dx) + Math.abs(dy);
    camRef.current.x -= dx;
    camRef.current.y -= dy;
    camRef.current.vx = camRef.current.vx * 0.6 + (-dx / dtSec) * 0.4;
    camRef.current.vy = camRef.current.vy * 0.6 + (-dy / dtSec) * 0.4;
    drag.lx = e.clientX;
    drag.ly = e.clientY;
    drag.lt = now;
    lastActivityRef.current = now;
    if (drag.moved > 6) {
      if (viewportRef.current && !viewportRef.current.hasPointerCapture(e.pointerId)) {
        try {
          viewportRef.current.setPointerCapture(e.pointerId);
        } catch {
          // ignore if pointer already released
        }
      }
      setPanning(true);
      setHasInteracted(true);
      setHoveredMember(null);
    }
  };

  const onPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag.active || e.pointerId !== drag.pointerId) return;
    drag.active = false;
    setPanning(false);
    if (viewportRef.current?.hasPointerCapture(e.pointerId)) {
      viewportRef.current.releasePointerCapture(e.pointerId);
    }
    if (performance.now() - drag.lt > 85) {
      camRef.current.vx = 0;
      camRef.current.vy = 0;
    }
  };

  const onWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (!ready || viewMode !== 'world') return;
    if ((e.target as HTMLElement).closest('[data-stop-wheel]')) return;
    flyRef.current.active = false;
    lastActivityRef.current = performance.now();
    wheelDeltaRef.current.x += e.deltaX;
    wheelDeltaRef.current.y += e.deltaY;
    camRef.current.vx = 0;
    camRef.current.vy = 0;
    setHasInteracted(true);
    setHoveredMember(null);
  };

  // Responsive column count so ALL 71 classmates render cleanly with larger frames (2 mobile, 3 tablet, 4 desktop)
  const [colCount, setColCount] = useState<number>(() => {
    if (typeof window === 'undefined') return 4;
    if (window.innerWidth < 640) return 2;
    if (window.innerWidth < 1024) return 3;
    return 4;
  });

  useEffect(() => {
    const onResize = () => {
      const next =
        window.innerWidth < 640 ? 2 : window.innerWidth < 1024 ? 3 : 4;
      setColCount((prev) => (prev === next ? prev : next));
    };
    window.addEventListener('resize', onResize, { passive: true });
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const galleryColumns = useMemo(() => {
    const cols: Member[][] = Array.from({ length: colCount }, () => []);
    MEMBERS.forEach((m, i) => {
      cols[i % colCount].push(m);
    });
    return cols;
  }, [colCount]);

  return (
    <div
      ref={viewportRef}
      data-cursor-drag={viewMode === 'world' ? 'true' : undefined}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onWheel={onWheel}
      className={`wom-dot-bg relative min-h-[calc(100dvh-58px)] w-full overflow-hidden select-none ${
        viewMode === 'world' ? 'h-[calc(100dvh-58px)] touch-none' : 'min-h-[calc(100dvh-58px)]'
      } ${panning ? 'cursor-grabbing' : viewMode === 'world' ? 'cursor-grab' : ''}`}
    >
      {/* Draped Copper Fairy-Light Wire Canopy across top (matches photo-clip design, keeps light theme) */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1200 110"
        preserveAspectRatio="none"
        className="pointer-events-none fixed inset-x-0 top-[54px] z-20 h-16 w-full sm:h-20"
      >
        <defs>
          <radialGradient id="womLedGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#fffbe0" stopOpacity="1" />
            <stop offset="40%" stopColor="#ffd93b" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#ffae2b" stopOpacity="0" />
          </radialGradient>
        </defs>
        <path
          d="M-20,6 Q150,74 310,12 Q470,78 620,10 Q780,76 940,14 Q1090,72 1220,8"
          fill="none"
          stroke="#c98e38"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <path
          d="M-20,18 Q210,56 440,8 Q670,62 900,10 Q1070,52 1220,16"
          fill="none"
          stroke="#b67d2c"
          strokeWidth="1.6"
          strokeOpacity="0.65"
        />
        {[75, 165, 255, 395, 480, 560, 705, 795, 880, 1020, 1110].map((bx, idx) => {
          const by = idx % 3 === 1 ? 45 : idx % 2 === 0 ? 34 : 26;
          return (
            <g key={bx} transform={`translate(${bx}, ${by})`}>
              <circle cx="0" cy="0" r="18" fill="url(#womLedGlow)" />
              <rect
                x="-4.5"
                y="-11"
                width="9"
                height="13"
                rx="2"
                fill="rgba(255,248,225,0.82)"
                stroke="#c98e38"
                strokeWidth="1"
              />
              <circle cx="0" cy="1" r="4.5" fill="#fff7b8" />
            </g>
          );
        })}
      </svg>

      {/* Unified Mobile-Safe Top Floating Bar */}
      <div className="pointer-events-none fixed inset-x-0 top-[66px] z-30 flex items-start justify-between gap-2 px-3 sm:px-6">
        <div className="pointer-events-auto flex flex-wrap items-center gap-1.5 sm:gap-2">
          <Link
            to="/hall"
            className="ink-pill inline-flex h-10 items-center gap-1.5 rounded-full bg-white px-3 text-xs font-extrabold text-[#0e0e2c] sm:px-3.5"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Back to Hall</span>
            <span className="sm:hidden">Hall</span>
          </Link>

          <button
            type="button"
            onClick={onSwitchToShelf}
            className="ink-pill inline-flex h-10 items-center gap-1.5 rounded-full bg-[#ffd93b] px-3 text-xs font-extrabold text-[#0e0e2c] sm:px-3.5"
          >
            <Grid3X3 className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Shelf &amp; Upload</span>
            <span className="sm:hidden">Shelf</span>
          </button>
        </div>

        {/* Right/Center "Lost?" Finder Pill OR Morphing Stacked Title Chip */}
        <div
          ref={finderRef}
          className="pointer-events-auto flex flex-col items-end gap-2"
        >
          <div className="flex items-center gap-1.5 sm:gap-2">
            {viewMode === 'gallery' && (
              <button
                type="button"
                onClick={() => setViewMode('world')}
                className="ink-pill hidden h-10 items-center gap-2 rounded-full bg-white px-3.5 font-display text-xs font-extrabold text-[#0e0e2c] sm:inline-flex"
              >
                <span className="h-2.5 w-2.5 rounded-full bg-[#4f6bff]" />
                SRKR - AIDS-B
              </button>
            )}

            {ready && (
              <button
                type="button"
                aria-haspopup="dialog"
                aria-expanded={finderState !== 'closed'}
                onClick={() =>
                  setFinderState((prev) => (prev === 'closed' ? 'menu' : 'closed'))
                }
                className="ink-pill flex h-10 items-center gap-1.5 rounded-full bg-white px-2.5 text-xs font-extrabold text-[#0e0e2c] sm:min-h-11 sm:px-3 sm:text-sm"
              >
                <WomMiniMascotFace className="h-6 w-6 sm:h-7 sm:w-7" />
                <span>{awayFromCenter || viewMode === 'gallery' ? 'Lost?' : 'Find'}</span>
              </button>
            )}
          </div>

        {/* Finder Dropdown Menu */}
        {finderState === 'menu' && (
          <div
            role="menu"
            className="ink-card flex min-w-[190px] flex-col gap-1 rounded-2xl p-2"
          >
            <button
              type="button"
              onClick={() => {
                if (viewMode === 'gallery') {
                  setViewMode('world');
                  setFinderState('closed');
                } else {
                  setFinderState('closed');
                  flyTo(0, 0);
                }
              }}
              className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-extrabold text-[#0e0e2c] hover:bg-[#dce8ff]"
            >
              <Compass className="h-4 w-4 text-[#4f6bff]" />
              {viewMode === 'gallery' ? 'Spread them out' : 'Go to center'}
            </button>

            <button
              type="button"
              onClick={() => {
                setViewMode((v) => (v === 'world' ? 'gallery' : 'world'));
                setFinderState('closed');
              }}
              className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-extrabold text-[#0e0e2c] hover:bg-[#cff5e2]"
            >
              <LayoutGrid className="h-4 w-4 text-[#3ed48c]" />
              {viewMode === 'world' ? 'Infinite scroll view' : 'Infinite canvas view'}
            </button>

            <button
              type="button"
              onClick={() => setFinderState('search')}
              className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-extrabold text-[#0e0e2c] hover:bg-[#ffd3e6]"
            >
              <Search className="h-4 w-4 text-[#ff86b8]" />
              Find a classmate
            </button>
          </div>
        )}

        {/* Member Search Box */}
        {finderState === 'search' && (
          <div className="flex w-[min(86vw,310px)] flex-col gap-2">
            <input
              ref={searchInputRef}
              type="text"
              inputMode="search"
              autoComplete="off"
              placeholder="Search name"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setActiveMatchIdx(0);
              }}
              onKeyDown={(e) => {
                if (!searchResults.length) return;
                if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                  e.preventDefault();
                  const dir = e.key === 'ArrowDown' ? 1 : -1;
                  setActiveMatchIdx((i) => (i + dir + searchResults.length) % searchResults.length);
                } else if (e.key === 'Enter') {
                  e.preventDefault();
                  const pick = searchResults[activeMatchIdx] ?? searchResults[0];
                  if (pick) flyToMember(pick.index);
                }
              }}
              className="h-11 w-full rounded-full border-[2.5px] border-[#0e0e2c] bg-white px-4 text-center text-sm font-extrabold text-[#0e0e2c] shadow-[0_4px_0_0_#0e0e2c] placeholder:text-[#4b4b63]/65 focus:outline-none"
            />

            {searchResults.length > 0 && (
              <ul className="ink-card w-full rounded-2xl p-1.5">
                {searchResults.map(({ member, index }, idx) => (
                  <li key={member.regNo}>
                    <button
                      type="button"
                      onMouseEnter={() => setActiveMatchIdx(idx)}
                      onClick={() => flyToMember(index)}
                      className={`flex min-h-9 w-full items-baseline justify-between gap-3 rounded-xl px-3 py-1.5 text-left text-xs ${
                        idx === activeMatchIdx ? 'bg-[#dce8ff]' : ''
                      }`}
                    >
                      <span className="truncate font-extrabold text-[#0e0e2c]">{member.name}</span>
                      <span className="shrink-0 font-mono text-[11px] font-bold text-[#4b4b63]">
                        {member.regNo.slice(-4)}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}

            {searchQuery.trim() !== '' && searchResults.length === 0 && (
              <p className="rounded-full border-2 border-[#0e0e2c] bg-white px-3 py-1 text-center text-xs font-bold text-[#4b4b63]">
                No classmate found — try another spelling or 2-digit roll no.
              </p>
            )}
          </div>
        )}
        </div>
      </div>

      {/* MODE 1: INFINITE TOROIDAL SCATTER WORLD */}
      {viewMode === 'world' ? (
        <>
          {/* Center Title Hero Lockup */}
          <div
            ref={titleRef}
            className="pointer-events-none absolute left-0 top-0 z-20 will-change-transform"
          >
            <WomTitleHero
              ready={ready}
              panning={panning}
              boardLines={boardLines}
              onIntroComplete={() => setReady(true)}
              onMascotClick={() => {
                setHasInteracted(true);
                setViewMode('gallery');
              }}
            />
          </div>

          {/* Floating Polaroid Frames & Scrapbook Stickers */}
          {nodes.map((node, i) => {
            if (node.kind === 'sticker' && node.stickerKind) {
              return (
                <div
                  key={`sticker-${node.uid}`}
                  ref={(el) => {
                    nodeRefs.current[i] = el;
                  }}
                  aria-hidden="true"
                  className="pointer-events-none absolute left-0 top-0 z-10 will-change-transform"
                  style={{ width: node.w, height: node.h, opacity: 0 }}
                >
                  <ScrapbookSticker kind={node.stickerKind} className="h-full w-full drop-shadow" />
                </div>
              );
            }

            const member = MEMBERS[node.memberIndex];
            if (!member) return null;
            const isSpotlit = spotlightUid === node.uid;

            return (
              <div
                key={`member-${member.regNo}`}
                ref={(el) => {
                  nodeRefs.current[i] = el;
                }}
                onMouseEnter={(e) => {
                  if (dragRef.current.active) return;
                  const rect = e.currentTarget.getBoundingClientRect();
                  setHoveredMember({
                    member,
                    sx: rect.left + rect.width / 2,
                    sy: rect.bottom + 8,
                  });
                }}
                onMouseLeave={() => setHoveredMember(null)}
                onClick={() => {
                  if (dragRef.current.moved > 10) return;
                  setSelectedMember(member);
                }}
                role="button"
                tabIndex={0}
                aria-label={`${member.name} (${member.regNo})`}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelectedMember(member);
                  }
                }}
                style={{ width: node.w, height: node.h, opacity: 0 }}
                className="group absolute left-0 top-0 z-10 cursor-pointer will-change-transform transition-[box-shadow] duration-200"
              >
                {/* Glowing Fairy-Light Clothespin Clip on top center */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-3.5 left-1/2 z-20 flex -translate-x-1/2 flex-col items-center"
                >
                  <span className="h-2.5 w-3.5 rounded-t-sm border border-[#0e0e2c] bg-[#fff8dc]/95 shadow-[0_0_12px_4px_rgba(255,217,59,0.75)]" />
                  <span className="h-2.5 w-2.5 rounded-b-sm border border-t-0 border-[#0e0e2c] bg-[#ffd93b]" />
                </span>

                {isSpotlit && (
                  <span className="anim-ring pointer-events-none -inset-2 absolute rounded-[22px] border-[3px] border-[#4f6bff]" />
                )}
                <div
                  className="relative flex h-full w-full flex-col overflow-hidden rounded-[20px] border-[2.5px] border-[#0e0e2c] p-2 pb-2.5 shadow-[0_7px_0_0_#0e0e2c] transition-transform duration-200 group-hover:-translate-y-1.5 group-hover:scale-[1.03]"
                  style={{ backgroundColor: node.accent }}
                >
                  <div className="relative h-full w-full overflow-hidden rounded-[14px] border-2 border-[#0e0e2c] bg-[#fff8ec]">
                    {member.photo?.thumbnail ? (
                      <img
                        src={member.photo.thumbnail}
                        alt={member.name}
                        draggable={false}
                        loading="lazy"
                        className="h-full w-full select-none object-cover object-[50%_14%]"
                      />
                    ) : (
                      <span className="grid h-full w-full place-items-center text-4xl font-extrabold text-[#0e0e2c]">
                        {member.name[0]}
                      </span>
                    )}

                    {/* Subtle RegNo stamp in corner */}
                    <span className="pointer-events-none absolute bottom-1.5 right-1.5 rounded-md border border-[#0e0e2c] bg-white/95 px-1.5 py-0.5 font-mono text-[9px] font-extrabold text-[#0e0e2c]">
                      {member.regNo.slice(-2)}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}

          {/* Hover Tooltip Pill */}
          {hoveredMember && !panning && !selectedMember && (
            <div
              aria-hidden="true"
              className="pointer-events-none fixed z-30 -translate-x-1/2"
              style={{ left: hoveredMember.sx, top: hoveredMember.sy }}
            >
              <div className="flex flex-col items-center rounded-2xl border-2 border-[#0e0e2c] bg-white px-3.5 py-1.5 shadow-[0_4px_0_0_#0e0e2c]">
                <span className="whitespace-nowrap font-display text-xs font-extrabold text-[#0e0e2c]">
                  {hoveredMember.member.name}
                </span>
                <span className="font-mono text-[10px] font-bold text-[#4b4b63]">
                  {hoveredMember.member.regNo}
                </span>
              </div>
            </div>
          )}

          {/* Bottom-Center Explore Hint */}
          <div
            aria-hidden="true"
            className={`pointer-events-none fixed inset-x-0 bottom-20 z-20 flex justify-center sm:bottom-8 transition-opacity duration-500 ${
              ready && !hasInteracted ? 'opacity-100' : 'opacity-0'
            }`}
          >
            <span className="rounded-full border-[2.5px] border-[#0e0e2c] bg-white px-5 py-2 text-xs font-extrabold text-[#0e0e2c] shadow-[0_4px_0_0_#0e0e2c] sm:text-sm">
              Drag or scroll to explore · tap the mascot
            </span>
          </div>
        </>
      ) : (
        /* MODE 2: INFINITE AUTO-SCROLLING COLUMNS GALLERY VIEW */
        <div className="relative h-[calc(100dvh-58px)] w-full overflow-hidden pt-20 sm:pt-24">
          <div className="pointer-events-none absolute inset-x-0 top-14 z-20 flex justify-center sm:top-16">
            <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#0e0e2c] bg-[#fff3b0] px-3 py-1 text-[11px] font-extrabold text-[#0e0e2c] shadow-[0_3px_0_0_#0e0e2c] sm:px-4 sm:text-xs">
              <Sparkles className="h-3.5 w-3.5 text-[#ff8a3d]" />
              Infinite Scroll Wall · Tap any friend
            </span>
          </div>

          <div
            className={`grid h-full gap-3 px-3 sm:gap-5 sm:px-6 ${
              colCount === 2 ? 'grid-cols-2' : colCount === 3 ? 'grid-cols-3' : 'grid-cols-4'
            }`}
          >
            {galleryColumns.map((col, colIdx) => {
              const duration = 36 + (colIdx % 3) * 8;
              const reverse = colIdx % 2 === 1;
              return (
                <div
                  key={`col-${colIdx}`}
                  className="group/col relative h-full overflow-hidden"
                >
                  <div
                    className="flex flex-col gap-4 group-hover/col:[animation-play-state:paused] group-active/col:[animation-play-state:paused]"
                    style={{
                      animation: `${
                        reverse ? 'womMarqueeDown' : 'womMarqueeUp'
                      } ${duration}s linear infinite`,
                    }}
                  >
                    {[...col, ...col].map((member, copyIdx) => (
                      <button
                        key={`${member.regNo}-${copyIdx}`}
                        type="button"
                        onClick={() => setSelectedMember(member)}
                        className="group relative mt-2 block w-full rounded-2xl border-[2.5px] border-[#0e0e2c] bg-white p-2.5 text-left shadow-[0_6px_0_0_#0e0e2c] transition-transform duration-200 hover:-translate-y-1 hover:bg-[#fff3b0]"
                      >
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute -top-2.5 left-1/2 z-10 h-4 w-3 -translate-x-1/2 rounded-sm border border-[#0e0e2c] bg-[#ffd93b] shadow-[0_0_10px_3px_rgba(255,217,59,0.75)]"
                        />
                        <div className="relative aspect-[4/5] w-full overflow-hidden rounded-xl border-2 border-[#0e0e2c] bg-[#dce8ff]">
                          {member.photo?.thumbnail ? (
                            <img
                              src={member.photo.thumbnail}
                              alt={member.name}
                              loading="lazy"
                              className="h-full w-full object-cover object-[50%_14%] transition-transform duration-500 group-hover:scale-105"
                            />
                          ) : (
                            <span className="grid h-full w-full place-items-center text-3xl font-extrabold text-[#0e0e2c]">
                              {member.name[0]}
                            </span>
                          )}
                          <span className="absolute bottom-1.5 left-1.5 rounded-full border border-[#0e0e2c] bg-white/95 px-2 py-0.5 font-mono text-[10px] font-extrabold text-[#0e0e2c]">
                            {member.regNo.slice(-2)}
                          </span>
                        </div>
                        <div className="px-1 pt-2">
                          <div className="truncate font-display text-xs font-extrabold text-[#0e0e2c]">
                            {member.name}
                          </div>
                          <div className="truncate font-mono text-[10px] font-bold text-[#4b4b63]">
                            {member.regNo}
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>

          <style>{`
            @keyframes womMarqueeUp {
              0% { transform: translate3d(0, 0, 0); }
              100% { transform: translate3d(0, -50%, 0); }
            }
            @keyframes womMarqueeDown {
              0% { transform: translate3d(0, -50%, 0); }
              100% { transform: translate3d(0, 0, 0); }
            }
          `}</style>
        </div>
      )}

      {/* Bottom-Left Floating "#memories" Mint Pill (exact wallofmemories.page nav) */}
      <nav
        aria-label="Memory Store Sections"
        className={`fixed bottom-[max(1rem,env(safe-area-inset-bottom))] left-3 z-30 flex items-center gap-2 transition-[transform,opacity] duration-500 sm:bottom-8 sm:left-8 ${
          panning ? 'pointer-events-none translate-y-6 opacity-0' : 'translate-y-0 opacity-100'
        }`}
      >
        <button
          type="button"
          onClick={() => setMemoriesOpen(true)}
          className="ink-pill inline-flex h-11 items-center justify-center rounded-full bg-[#3ed48c] px-4 font-display text-xs font-extrabold tracking-tight text-[#0e0e2c] sm:h-14 sm:px-6 sm:text-base"
        >
          #memories
        </button>

        <button
          type="button"
          onClick={() => setViewMode((v) => (v === 'world' ? 'gallery' : 'world'))}
          className="ink-pill inline-flex h-11 items-center gap-1.5 rounded-full bg-white px-3.5 font-display text-xs font-extrabold text-[#0e0e2c] sm:h-14 sm:px-4 sm:text-sm"
        >
          <LayoutGrid className="h-4 w-4 text-[#4f6bff]" />
          <span>{viewMode === 'world' ? 'Infinite Scroll' : 'Spread Wall'}</span>
        </button>
      </nav>

      {/* Bottom-Sheet Student Profile Modal */}
      <WomMemberBottomSheet
        member={selectedMember}
        onClose={() => setSelectedMember(null)}
      />

      {/* #memories Masonry Album Overlay */}
      <WomMemoriesAlbumModal
        isOpen={memoriesOpen}
        onClose={() => setMemoriesOpen(false)}
      />
    </div>
  );
}
