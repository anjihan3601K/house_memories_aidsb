import * as THREE from 'three';

export interface PbrTextureSet {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
}

/**
 * Generates realistic veined marble / ceramic floor tile textures (color, bump & roughness)
 * so 3D floors show crisp grout lines, natural stone veins, and specular sheen.
 */
export function createPorcelainTileTextures(
  repeatX: number,
  repeatY: number,
  variant: boolean | 'slate' | 'cream' | 'marbleWhite' = false,
): PbrTextureSet {
  const isDarkSlate = variant === true || variant === 'slate';
  const isMarbleWhite = variant === 'marbleWhite';
  const size = 512;
  const tile = 128;

  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d')!;

  // Deterministic pseudo-random helper for stone veins
  let seed = 4201;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 4; col++) {
      const x = col * tile;
      const y = row * tile;
      const alt = (row + col) % 2 === 0;

      cCtx.fillStyle = isDarkSlate
        ? alt
          ? '#2f323d'
          : '#272a34'
        : isMarbleWhite
          ? alt
            ? '#f8f8fa'
            : '#eff0f3'
          : alt
            ? '#ebe5da'
            : '#dfd6c7';
      cCtx.fillRect(x, y, tile, tile);

      // Flat glossy tile interior in bump (white = raised) & roughness (dark = glossy)
      bCtx.fillStyle = '#efefef';
      bCtx.fillRect(x + 3, y + 3, tile - 6, tile - 6);

      rCtx.fillStyle = isDarkSlate ? '#6a6a6a' : '#404040';
      rCtx.fillRect(x + 3, y + 3, tile - 6, tile - 6);

      // Natural marble mineral veins inside each tile
      cCtx.save();
      cCtx.beginPath();
      cCtx.rect(x + 2, y + 2, tile - 4, tile - 4);
      cCtx.clip();

      for (let v = 0; v < 4; v++) {
        cCtx.beginPath();
        let vx = x + rand() * tile;
        let vy = y + rand() * tile;
        cCtx.moveTo(vx, vy);
        for (let s = 0; s < 5; s++) {
          vx += (rand() - 0.3) * 38;
          vy += (rand() - 0.3) * 34;
          cCtx.lineTo(vx, vy);
        }
        cCtx.strokeStyle = isDarkSlate
          ? 'rgba(205, 212, 230, 0.10)'
          : isMarbleWhite
            ? v % 2 === 0
              ? 'rgba(130, 138, 150, 0.16)'
              : 'rgba(255, 255, 255, 0.5)'
            : v % 2 === 0
              ? 'rgba(138, 122, 98, 0.16)'
              : 'rgba(255, 255, 255, 0.35)';
        cCtx.lineWidth = 1 + rand() * 1.4;
        cCtx.stroke();
      }
      cCtx.restore();
    }
  }

  // Deep recessed grout joints in color, bump, and roughness
  cCtx.strokeStyle = isDarkSlate ? '#15171e' : isMarbleWhite ? '#c9ccd4' : '#9c8f7b';
  cCtx.lineWidth = 5;
  bCtx.strokeStyle = '#303030';
  bCtx.lineWidth = 6;
  rCtx.strokeStyle = '#e8e8e8';
  rCtx.lineWidth = 6;

  for (let i = 0; i <= 4; i++) {
    const p = i * tile;
    [cCtx, bCtx, rCtx].forEach((ctx) => {
      ctx.beginPath();
      ctx.moveTo(p, 0);
      ctx.lineTo(p, size);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(0, p);
      ctx.lineTo(size, p);
      ctx.stroke();
    });
  }

  const configure = (canvas: HTMLCanvasElement, srgb: boolean) => {
    const tex = new THREE.CanvasTexture(canvas);
    if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.anisotropy = 8;
    return tex;
  };

  return {
    map: configure(colorCanvas, true),
    bumpMap: configure(bumpCanvas, false),
    roughnessMap: configure(roughCanvas, false),
  };
}

/**
 * Generates realistic warm wood grain planks with grain striations & seams.
 */
export function createHardwoodTextures(
  repeatX = 3,
  repeatY = 3,
  baseHex = '#6c4529',
  grainHex = '#4b2d18',
): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const size = 256;
  const cCanvas = document.createElement('canvas');
  cCanvas.width = size;
  cCanvas.height = size;
  const cCtx = cCanvas.getContext('2d')!;

  const bCanvas = document.createElement('canvas');
  bCanvas.width = size;
  bCanvas.height = size;
  const bCtx = bCanvas.getContext('2d')!;

  cCtx.fillStyle = baseHex;
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#999999';
  bCtx.fillRect(0, 0, size, size);

  let s = 9183;
  const r = () => {
    s = (s * 48271) % 2147483647;
    return (s - 1) / 2147483646;
  };

  // Wood fibers
  for (let i = 0; i < 160; i++) {
    const y = r() * size;
    cCtx.strokeStyle = grainHex;
    cCtx.globalAlpha = 0.08 + r() * 0.16;
    cCtx.lineWidth = 0.8 + r() * 1.8;
    cCtx.beginPath();
    cCtx.moveTo(0, y);
    cCtx.bezierCurveTo(size * 0.33, y + (r() - 0.5) * 6, size * 0.66, y + (r() - 0.5) * 6, size, y);
    cCtx.stroke();

    bCtx.strokeStyle = '#5a5a5a';
    bCtx.globalAlpha = 0.2;
    bCtx.lineWidth = 1;
    bCtx.beginPath();
    bCtx.moveTo(0, y);
    bCtx.lineTo(size, y);
    bCtx.stroke();
  }
  cCtx.globalAlpha = 1;
  bCtx.globalAlpha = 1;

  // Plank join lines
  cCtx.strokeStyle = '#2d180a';
  cCtx.lineWidth = 2;
  bCtx.strokeStyle = '#333333';
  bCtx.lineWidth = 2;
  for (let p = 0; p < size; p += 64) {
    cCtx.beginPath();
    cCtx.moveTo(0, p);
    cCtx.lineTo(size, p);
    cCtx.stroke();
    bCtx.beginPath();
    bCtx.moveTo(0, p);
    bCtx.lineTo(size, p);
    bCtx.stroke();
  }

  const wrap = (canvas: HTMLCanvasElement, isColor: boolean) => {
    const t = new THREE.CanvasTexture(canvas);
    if (isColor) t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeatX, repeatY);
    t.anisotropy = 4;
    return t;
  };

  return { map: wrap(cCanvas, true), bumpMap: wrap(bCanvas, false) };
}

/**
 * Generates subtle micro-textured architectural plaster/stucco map & bump.
 */
export function createPlasterTextures(
  repeatX = 4,
  repeatY = 2,
  tintHex = '#f1ece1',
): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const size = 256;
  const cCanvas = document.createElement('canvas');
  cCanvas.width = size;
  cCanvas.height = size;
  const cCtx = cCanvas.getContext('2d')!;

  const bCanvas = document.createElement('canvas');
  bCanvas.width = size;
  bCanvas.height = size;
  const bCtx = bCanvas.getContext('2d')!;

  cCtx.fillStyle = tintHex;
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  let s = 3137;
  const r = () => {
    s = (s * 48271) % 2147483647;
    return (s - 1) / 2147483646;
  };

  for (let i = 0; i < 1800; i++) {
    const x = r() * size;
    const y = r() * size;
    const w = 1 + r() * 1.5;
    cCtx.fillStyle = r() > 0.5 ? 'rgba(255,255,255,0.045)' : 'rgba(120,108,90,0.025)';
    cCtx.fillRect(x, y, w, w);

    bCtx.fillStyle = r() > 0.5 ? 'rgba(170,170,170,0.14)' : 'rgba(105,105,105,0.14)';
    bCtx.fillRect(x, y, w, w);
  }

  const wrap = (canvas: HTMLCanvasElement, isColor: boolean) => {
    const t = new THREE.CanvasTexture(canvas);
    if (isColor) t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeatX, repeatY);
    return t;
  };

  return { map: wrap(cCanvas, true), bumpMap: wrap(bCanvas, false) };
}

/**
 * Generates realistic outdoor stone / travertine pavers & lawn textures.
 */
export function createTravertineTextures(repeatX = 4, repeatY = 4): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 256;
  const cCanvas = document.createElement('canvas');
  cCanvas.width = size;
  cCanvas.height = size;
  const cCtx = cCanvas.getContext('2d')!;

  const bCanvas = document.createElement('canvas');
  bCanvas.width = size;
  bCanvas.height = size;
  const bCtx = bCanvas.getContext('2d')!;

  cCtx.fillStyle = '#c8bfb0';
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#c8c8c8';
  bCtx.fillRect(0, 0, size, size);

  let s = 7717;
  const r = () => {
    s = (s * 48271) % 2147483647;
    return (s - 1) / 2147483646;
  };

  for (let row = 0; row < 4; row++) {
    const offset = row % 2 === 0 ? 0 : 32;
    for (let col = -1; col < 4; col++) {
      const x = col * 64 + offset;
      const y = row * 64;
      const shade = 192 + Math.floor(r() * 20);
      cCtx.fillStyle = `rgb(${shade}, ${shade - 9}, ${shade - 22})`;
      cCtx.fillRect(x + 2, y + 2, 60, 60);
      cCtx.strokeStyle = '#8b8173';
      cCtx.lineWidth = 2;
      cCtx.strokeRect(x + 1, y + 1, 62, 62);

      bCtx.strokeStyle = '#3a3a3a';
      bCtx.lineWidth = 3;
      bCtx.strokeRect(x + 1, y + 1, 62, 62);
    }
  }

  const wrap = (canvas: HTMLCanvasElement, isColor: boolean) => {
    const t = new THREE.CanvasTexture(canvas);
    if (isColor) t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeatX, repeatY);
    t.anisotropy = 4;
    return t;
  };

  return { map: wrap(cCanvas, true), bumpMap: wrap(bCanvas, false) };
}

/**
 * Builds a realistic multi-stemmed potted botanical plant (ceramic planter, soil, woody stems & arched leaves)
 * instead of low-poly faceted polygon spheres.
 */
export function buildBotanicalPlant(scale = 1): THREE.Group {
  const group = new THREE.Group();
  group.scale.setScalar(scale);

  const potMat = new THREE.MeshStandardMaterial({ color: '#c4b8a6', roughness: 0.55 });
  const trimMat = new THREE.MeshStandardMaterial({ color: '#9c8e7a', roughness: 0.6 });
  const soilMat = new THREE.MeshStandardMaterial({ color: '#2b1e16', roughness: 0.95 });
  const stemMat = new THREE.MeshStandardMaterial({ color: '#3b4a2b', roughness: 0.75 });
  const leafDark = new THREE.MeshStandardMaterial({ color: '#25442b', roughness: 0.48, side: THREE.DoubleSide });
  const leafMid = new THREE.MeshStandardMaterial({ color: '#325a38', roughness: 0.42, side: THREE.DoubleSide });

  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.17, 0.42, 20), potMat);
  pot.position.y = 0.21;
  pot.castShadow = true;
  pot.receiveShadow = true;

  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.025, 10, 22), trimMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.42;

  const soil = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.03, 18), soilMat);
  soil.position.y = 0.41;

  group.add(pot, rim, soil);

  // Build 10 graceful arching foliage stems & broad curved leaf blades
  for (let i = 0; i < 10; i++) {
    const angle = (i / 10) * Math.PI * 2 + (i % 2) * 0.2;
    const height = 0.46 + (i % 3) * 0.16;
    const reach = 0.16 + (i % 3) * 0.08;

    const stemCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(angle) * 0.04, 0.42, Math.sin(angle) * 0.04),
      new THREE.Vector3(Math.cos(angle) * reach * 0.55, 0.42 + height * 0.65, Math.sin(angle) * reach * 0.55),
      new THREE.Vector3(Math.cos(angle) * reach, 0.42 + height, Math.sin(angle) * reach),
    ]);
    const stem = new THREE.Mesh(new THREE.TubeGeometry(stemCurve, 6, 0.011, 6, false), stemMat);
    stem.castShadow = true;
    group.add(stem);

    // Broad sculpted leaf blade at tip
    const tip = stemCurve.getPoint(1);
    const leaf = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 10, 8),
      i % 2 === 0 ? leafDark : leafMid,
    );
    leaf.scale.set(0.7, 0.16, 1.55);
    leaf.position.copy(tip);
    leaf.rotation.y = -angle + Math.PI / 2;
    leaf.rotation.x = 0.42 + (i % 3) * 0.12;
    leaf.castShadow = true;
    group.add(leaf);
  }

  return group;
}
