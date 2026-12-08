import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import {
  buildBotanicalPlant,
  createHardwoodTextures,
  createPlasterTextures,
  createTravertineTextures,
} from '@/lib/pbrTextures';

interface OutsideVilla3DProps {
  isLit: boolean;
  isEntering: boolean;
  reducedMotion: boolean;
}

export function OutsideVilla3D({ isLit, isEntering, reducedMotion }: OutsideVilla3DProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const stateRef = useRef({ isLit, isEntering, reducedMotion });

  useEffect(() => {
    stateRef.current = { isLit, isEntering, reducedMotion };
  }, [isLit, isEntering, reducedMotion]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x3b2234, 0.018);

    const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 150);
    camera.position.set(6.8, 4.4, 15.8);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.target.set(0, 2.3, 0);
    controls.minDistance = 7;
    controls.maxDistance = 26;
    controls.maxPolarAngle = Math.PI / 2 - 0.04;
    controls.minPolarAngle = 0.25;
    controls.enablePan = false;
    controls.autoRotate = !stateRef.current.reducedMotion;
    controls.autoRotateSpeed = 0.45;

    // Warm sunset/dusk lighting
    const hemi = new THREE.HemisphereLight(0xffdfb8, 0x2a3b2e, 0.85);
    scene.add(hemi);

    const sunLight = new THREE.DirectionalLight(0xffbe7b, 1.55);
    sunLight.position.set(12, 14, 10);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.set(1024, 1024);
    sunLight.shadow.camera.near = 1;
    sunLight.shadow.camera.far = 45;
    sunLight.shadow.camera.left = -12;
    sunLight.shadow.camera.right = 12;
    sunLight.shadow.camera.top = 12;
    sunLight.shadow.camera.bottom = -12;
    scene.add(sunLight);

    const porchLight = new THREE.PointLight(0xffd93b, 0, 12, 1.6);
    porchLight.position.set(0, 2.7, 3.6);
    scene.add(porchLight);

    const interiorLight = new THREE.PointLight(0xffe787, 0, 14, 1.4);
    interiorLight.position.set(0, 2.1, 0.6);
    scene.add(interiorLight);

    // Realistic Architectural PBR Textures & Materials
    const wallTex = createPlasterTextures(4, 2, '#eee8dc');
    const woodTex = createHardwoodTextures(2, 2, '#5a361e', '#3a2010');
    const travTex = createTravertineTextures(5, 5);
    const texturesToDispose = [
      wallTex.map,
      wallTex.bumpMap,
      woodTex.map,
      woodTex.bumpMap,
      travTex.map,
      travTex.bumpMap,
    ];

    const creamWallMat = new THREE.MeshStandardMaterial({
      map: wallTex.map,
      bumpMap: wallTex.bumpMap,
      bumpScale: 0.015,
      roughness: 0.78,
    });
    const trimMat = new THREE.MeshStandardMaterial({ color: '#ddd4c4', roughness: 0.58 });
    const darkFrameMat = new THREE.MeshStandardMaterial({
      color: '#1b1d24',
      roughness: 0.35,
      metalness: 0.65,
    });
    const roofMat = new THREE.MeshStandardMaterial({
      color: '#262b33',
      roughness: 0.42,
      metalness: 0.45,
    });
    const woodDoorMat = new THREE.MeshStandardMaterial({
      map: woodTex.map,
      bumpMap: woodTex.bumpMap,
      bumpScale: 0.018,
      roughness: 0.45,
    });
    const brassHardwareMat = new THREE.MeshStandardMaterial({
      color: '#d4af37',
      metalness: 0.85,
      roughness: 0.25,
    });
    const lawnMat = new THREE.MeshStandardMaterial({ color: '#244528', roughness: 0.94 });
    const stoneMat = new THREE.MeshStandardMaterial({
      map: travTex.map,
      bumpMap: travTex.bumpMap,
      bumpScale: 0.025,
      roughness: 0.68,
    });
    const trunkMat = new THREE.MeshStandardMaterial({ color: '#473628', roughness: 0.9 });
    const foliageMat = new THREE.MeshStandardMaterial({ color: '#2c4d2f', roughness: 0.72 });
    const foliageDarkMat = new THREE.MeshStandardMaterial({ color: '#1d3621', roughness: 0.78 });

    const windowMat = new THREE.MeshPhysicalMaterial({
      color: 0x1e2833,
      emissive: 0xffc966,
      emissiveIntensity: 0,
      roughness: 0.08,
      metalness: 0.18,
      clearcoat: 1,
      clearcoatRoughness: 0.06,
      reflectivity: 0.9,
    });

    const houseGroup = new THREE.Group();
    scene.add(houseGroup);

    // 1. Lawn & Paved Courtyard Plinth
    const lawn = new THREE.Mesh(new THREE.CylinderGeometry(18, 18, 0.4, 48), lawnMat);
    lawn.position.y = -0.22;
    lawn.receiveShadow = true;
    houseGroup.add(lawn);

    const plinth = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.36, 7.6), stoneMat);
    plinth.position.set(0, 0.16, 0.4);
    plinth.receiveShadow = true;
    plinth.castShadow = true;
    houseGroup.add(plinth);

    // Front Wide Steps (3 steps)
    for (let i = 0; i < 3; i++) {
      const step = new THREE.Mesh(
        new THREE.BoxGeometry(5.2 + i * 0.45, 0.14, 0.45),
        stoneMat,
      );
      step.position.set(0, 0.28 - i * 0.12, 4.15 + i * 0.42);
      step.receiveShadow = true;
      step.castShadow = true;
      houseGroup.add(step);
    }

    // Walkway path
    const path = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.04, 8), stoneMat);
    path.position.set(0, 0.01, 9.2);
    path.receiveShadow = true;
    houseGroup.add(path);

    // 2. Ground Floor Structure (left, right, back, interior glow wall)
    const groundFloor = new THREE.Group();
    groundFloor.position.y = 0.34;
    houseGroup.add(groundFloor);

    // Left wall block & right wall block leaving center doorway open
    const leftBlock = new THREE.Mesh(new THREE.BoxGeometry(2.4, 3.0, 5.2), creamWallMat);
    leftBlock.position.set(-2.3, 1.5, 0);
    leftBlock.castShadow = true;
    leftBlock.receiveShadow = true;
    groundFloor.add(leftBlock);

    const rightBlock = new THREE.Mesh(new THREE.BoxGeometry(2.4, 3.0, 5.2), creamWallMat);
    rightBlock.position.set(2.3, 1.5, 0);
    rightBlock.castShadow = true;
    rightBlock.receiveShadow = true;
    groundFloor.add(rightBlock);

    const backWall = new THREE.Mesh(new THREE.BoxGeometry(7.0, 3.0, 0.4), creamWallMat);
    backWall.position.set(0, 1.5, -2.4);
    backWall.castShadow = true;
    groundFloor.add(backWall);

    const headerAboveDoor = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.6, 5.2), creamWallMat);
    headerAboveDoor.position.set(0, 2.7, 0);
    headerAboveDoor.castShadow = true;
    groundFloor.add(headerAboveDoor);

    // Interior foyer backdrop & tiled threshold (no flat cream void inside doorway)
    const foyerFloor = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.06, 4.6), stoneMat);
    foyerFloor.position.set(0, 0.03, 0.2);
    foyerFloor.receiveShadow = true;
    const innerFoyerBack = new THREE.Mesh(
      new THREE.PlaneGeometry(2.4, 2.55),
      woodDoorMat,
    );
    innerFoyerBack.position.set(0, 1.28, -2.15);
    const foyerWarmTrim = new THREE.Mesh(
      new THREE.PlaneGeometry(1.5, 1.85),
      new THREE.MeshStandardMaterial({
        color: '#2e2218',
        emissive: '#ffb84d',
        emissiveIntensity: 0.42,
        roughness: 0.4,
      }),
    );
    foyerWarmTrim.position.set(0, 1.32, -2.12);
    groundFloor.add(foyerFloor, innerFoyerBack, foyerWarmTrim);

    // Tall Left & Right Architectural Windows with Mullion Grids
    const addWindow = (w: number, h: number, x: number, y: number, z: number, ry = 0) => {
      const frame = new THREE.Group();
      frame.position.set(x, y, z);
      frame.rotation.y = ry;
      const border = new THREE.Mesh(new THREE.BoxGeometry(w + 0.16, h + 0.16, 0.14), darkFrameMat);
      const sill = new THREE.Mesh(new THREE.BoxGeometry(w + 0.24, 0.08, 0.24), trimMat);
      sill.position.set(0, -h / 2 - 0.07, 0.05);
      const glass = new THREE.Mesh(new THREE.PlaneGeometry(w, h), windowMat);
      glass.position.z = 0.08;
      const vBar = new THREE.Mesh(new THREE.BoxGeometry(0.035, h, 0.04), darkFrameMat);
      vBar.position.z = 0.095;
      const hBar = new THREE.Mesh(new THREE.BoxGeometry(w, 0.035, 0.04), darkFrameMat);
      hBar.position.set(0, h * 0.12, 0.095);
      frame.add(border, sill, glass, vBar, hBar);
      groundFloor.add(frame);
    };
    addWindow(1.5, 2.0, -2.3, 1.45, 2.61);
    addWindow(1.2, 1.3, 2.3, 1.6, 2.61);
    addWindow(1.6, 1.6, 3.51, 1.55, 0.4, Math.PI / 2);
    addWindow(1.6, 1.6, -3.51, 1.55, 0.4, -Math.PI / 2);

    // Hinged Double Teak & Glass Entrance Doors + Brass Pull Handles
    const leftDoorPivot = new THREE.Group();
    leftDoorPivot.position.set(-1.05, 0, 2.55);
    const leftDoorLeaf = new THREE.Mesh(new THREE.BoxGeometry(1.03, 2.35, 0.08), woodDoorMat);
    leftDoorLeaf.position.set(0.515, 1.175, 0);
    const leftDoorGlass = new THREE.Mesh(new THREE.BoxGeometry(0.76, 1.95, 0.1), windowMat);
    leftDoorGlass.position.set(0.515, 1.2, 0);
    const leftHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.42, 10), brassHardwareMat);
    leftHandle.position.set(0.94, 1.1, 0.08);
    leftDoorPivot.add(leftDoorLeaf, leftDoorGlass, leftHandle);
    groundFloor.add(leftDoorPivot);

    const rightDoorPivot = new THREE.Group();
    rightDoorPivot.position.set(1.05, 0, 2.55);
    const rightDoorLeaf = new THREE.Mesh(new THREE.BoxGeometry(1.03, 2.35, 0.08), woodDoorMat);
    rightDoorLeaf.position.set(-0.515, 1.175, 0);
    const rightDoorGlass = new THREE.Mesh(new THREE.BoxGeometry(0.76, 1.95, 0.1), windowMat);
    rightDoorGlass.position.set(-0.515, 1.2, 0);
    const rightHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.42, 10), brassHardwareMat);
    rightHandle.position.set(-0.94, 1.1, 0.08);
    rightDoorPivot.add(rightDoorLeaf, rightDoorGlass, rightHandle);
    groundFloor.add(rightDoorPivot);

    // Warm Architectural Wall Sconce Lanterns beside Portico
    [-1.42, 1.42].forEach((lx) => {
      const fixture = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.28, 0.12), darkFrameMat);
      fixture.position.set(lx, 1.95, 2.66);
      const lens = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.2, 0.13), windowMat);
      lens.position.set(lx, 1.95, 2.67);
      groundFloor.add(fixture, lens);
    });

    // Two Grand Cylindrical Portico Columns
    [-1.75, 1.75].forEach((cx) => {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.27, 3.0, 20), trimMat);
      col.position.set(cx, 1.5, 3.65);
      col.castShadow = true;
      col.receiveShadow = true;
      groundFloor.add(col);
    });

    // Curved Portico Roof / Balcony Slab
    const porticoSlab = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.34, 4.4), trimMat);
    porticoSlab.position.set(0, 3.12, 2.0);
    porticoSlab.castShadow = true;
    porticoSlab.receiveShadow = true;
    groundFloor.add(porticoSlab);

    const curvedLip = new THREE.Mesh(
      new THREE.CylinderGeometry(3.8, 3.8, 0.34, 32, 1, false, -Math.PI / 2, Math.PI),
      trimMat,
    );
    curvedLip.scale.set(1, 1, 0.32);
    curvedLip.position.set(0, 3.12, 3.8);
    curvedLip.castShadow = true;
    groundFloor.add(curvedLip);

    // Exterior Side Staircase (right side of villa)
    for (let s = 0; s < 9; s++) {
      const extStep = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.2, 0.45), stoneMat);
      extStep.position.set(4.05, 0.12 + s * 0.33, 2.6 - s * 0.42);
      extStep.castShadow = true;
      extStep.receiveShadow = true;
      groundFloor.add(extStep);
    }

    // 3. First Floor Structure & Balcony Railing
    const firstFloor = new THREE.Group();
    firstFloor.position.y = 3.64;
    houseGroup.add(firstFloor);

    const upperVolume = new THREE.Mesh(new THREE.BoxGeometry(6.4, 2.6, 4.6), creamWallMat);
    upperVolume.position.set(0, 1.3, -0.3);
    upperVolume.castShadow = true;
    upperVolume.receiveShadow = true;
    firstFloor.add(upperVolume);

    // Upper Balcony Windows
    const upperWin1 = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.9, 0.12), darkFrameMat);
    upperWin1.position.set(-1.3, 1.3, 2.01);
    const upperGlass1 = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 1.7), windowMat);
    upperGlass1.position.set(-1.3, 1.3, 2.08);
    const upperWin2 = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.7, 0.12), darkFrameMat);
    upperWin2.position.set(1.5, 1.3, 2.01);
    const upperGlass2 = new THREE.Mesh(new THREE.PlaneGeometry(1.22, 1.52), windowMat);
    upperGlass2.position.set(1.5, 1.3, 2.08);
    firstFloor.add(upperWin1, upperGlass1, upperWin2, upperGlass2);

    // First Floor Balcony Railing
    const railTop = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.07, 0.07), darkFrameMat);
    railTop.position.set(0, 0.85, 4.1);
    firstFloor.add(railTop);
    for (let rx = -3.2; rx <= 3.2; rx += 0.8) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.9, 0.06), darkFrameMat);
      post.position.set(rx, 0.42, 4.1);
      firstFloor.add(post);
    }

    // 4. Rooftop Terrace & Overhanging Dark Pitched Roof
    const terraceRoof = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.28, 5.4), roofMat);
    terraceRoof.position.set(0.2, 6.45, -0.2);
    terraceRoof.rotation.z = -0.09;
    terraceRoof.castShadow = true;
    houseGroup.add(terraceRoof);

    // Rooftop railing + plant
    const topRail = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.06, 0.06), darkFrameMat);
    topRail.position.set(-1.4, 7.1, 2.1);
    houseGroup.add(topRail);
    for (let tx = -2.8; tx <= 0; tx += 0.7) {
      const tp = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.7, 0.05), darkFrameMat);
      tp.position.set(tx, 6.75, 2.1);
      houseGroup.add(tp);
    }

    // Sculpted Realistic Botanical Courtyard Trees & Potted Shrubs
    const addExteriorTree = (x: number, y: number, z: number, scale = 1, dark = false) => {
      const tree = new THREE.Group();
      tree.position.set(x, y, z);
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14 * scale, 0.22 * scale, 1.5 * scale, 10), trunkMat);
      trunk.position.y = 0.75 * scale;
      trunk.castShadow = true;
      tree.add(trunk);

      const canopyMat = dark ? foliageDarkMat : foliageMat;
      [
        [0, 1.75, 0, 0.72],
        [-0.36, 1.55, 0.22, 0.52],
        [0.36, 1.6, -0.18, 0.5],
        [0.14, 2.08, 0.16, 0.48],
      ].forEach(([cx, cy, cz, r]) => {
        const crown = new THREE.Mesh(new THREE.SphereGeometry(r * scale, 14, 12), canopyMat);
        crown.scale.set(1.05, 0.86, 1.05);
        crown.position.set(cx * scale, cy * scale, cz * scale);
        crown.castShadow = true;
        crown.receiveShadow = true;
        tree.add(crown);
      });
      houseGroup.add(tree);
    };

    const p1 = buildBotanicalPlant(1.1);
    p1.position.set(-2.35, 0.34, 3.85);
    const p2 = buildBotanicalPlant(1.1);
    p2.position.set(2.35, 0.34, 3.85);
    const p3 = buildBotanicalPlant(0.9);
    p3.position.set(-2.6, 3.64, 3.4);
    const p4 = buildBotanicalPlant(1.15);
    p4.position.set(2.1, 3.64, 3.3);
    const p5 = buildBotanicalPlant(0.95);
    p5.position.set(-1.6, 6.5, 1.2);
    houseGroup.add(p1, p2, p3, p4, p5);

    addExteriorTree(-6.2, 0, -1.5, 1.75, true);
    addExteriorTree(6.4, 0, -1.2, 1.85, false);

    // Floating Firefly particles
    const ffGeo = new THREE.BufferGeometry();
    const ffCount = 36;
    const ffPos = new Float32Array(ffCount * 3);
    for (let i = 0; i < ffCount; i++) {
      ffPos[i * 3] = (Math.random() - 0.5) * 18;
      ffPos[i * 3 + 1] = 0.6 + Math.random() * 6.5;
      ffPos[i * 3 + 2] = (Math.random() - 0.5) * 16;
    }
    ffGeo.setAttribute('position', new THREE.BufferAttribute(ffPos, 3));
    const ffMat = new THREE.PointsMaterial({ color: 0xffd93b, size: 0.14, transparent: true, opacity: 0.85 });
    const fireflies = new THREE.Points(ffGeo, ffMat);
    scene.add(fireflies);

    // Animation loop
    let animId = 0;
    let enterProgress = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      animId = window.requestAnimationFrame(animate);
      if (document.hidden) return;

      const dt = Math.min(0.05, clock.getDelta());
      const { isLit: lit, isEntering: entering, reducedMotion: rm } = stateRef.current;

      // Smooth window & porch illumination
      const targetEmissive = lit ? (entering ? 1.8 : 1.15) : 0;
      windowMat.emissiveIntensity += (targetEmissive - windowMat.emissiveIntensity) * 0.08;
      porchLight.intensity += ((lit ? 2.4 : 0) - porchLight.intensity) * 0.08;
      interiorLight.intensity += ((entering ? 5.2 : lit ? 1.5 : 0) - interiorLight.intensity) * 0.08;

      if (!rm) {
        fireflies.rotation.y += dt * 0.06;
      }

      if (entering) {
        controls.autoRotate = false;
        controls.enabled = false;
        enterProgress = Math.min(1, enterProgress + dt * 0.72);
        const doorAngle = Math.min(1.48, enterProgress * 2.2);
        leftDoorPivot.rotation.y = -doorAngle;
        rightDoorPivot.rotation.y = doorAngle;

        // Smooth camera push straight through open front doors
        const targetCam = new THREE.Vector3(0, 1.85, 0.2);
        camera.position.lerp(targetCam, 0.065);
        controls.target.lerp(new THREE.Vector3(0, 1.7, -3.5), 0.08);
        camera.lookAt(controls.target);
      } else {
        controls.autoRotate = !rm;
        controls.update();
      }

      renderer.render(scene, camera);
    };

    animate();

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    return () => {
      window.cancelAnimationFrame(animId);
      window.removeEventListener('resize', onResize);
      controls.dispose();
      texturesToDispose.forEach((t) => t.dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return <div ref={mountRef} className="h-full w-full cursor-grab active:cursor-grabbing" />;
}
