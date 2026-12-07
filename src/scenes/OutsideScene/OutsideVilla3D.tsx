import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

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

    // Materials
    const creamWallMat = new THREE.MeshStandardMaterial({ color: 0xf7efe1, roughness: 0.72 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0xe6dac5, roughness: 0.65 });
    const darkFrameMat = new THREE.MeshStandardMaterial({ color: 0x1e202c, roughness: 0.45, metalness: 0.35 });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x2c333a, roughness: 0.5, metalness: 0.25 });
    const woodDoorMat = new THREE.MeshStandardMaterial({ color: 0x5c361c, roughness: 0.55 });
    const lawnMat = new THREE.MeshStandardMaterial({ color: 0x2c6e49, roughness: 0.9 });
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0xd5cab7, roughness: 0.75 });
    const foliageMat = new THREE.MeshStandardMaterial({ color: 0x3ed48c, roughness: 0.75 });
    const foliageDarkMat = new THREE.MeshStandardMaterial({ color: 0x236b47, roughness: 0.8 });

    const windowMat = new THREE.MeshStandardMaterial({
      color: 0x2a333d,
      emissive: 0xffd24d,
      emissiveIntensity: 0,
      roughness: 0.2,
      metalness: 0.1,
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

    // Interior glowing floor & backdrop inside entrance
    const innerGlowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(2.4, 2.5),
      new THREE.MeshBasicMaterial({ color: 0xffe896 }),
    );
    innerGlowPlane.position.set(0, 1.25, -1.5);
    groundFloor.add(innerGlowPlane);

    // Tall Left & Right Front Windows + Side Windows
    const addWindow = (w: number, h: number, x: number, y: number, z: number, ry = 0) => {
      const frame = new THREE.Group();
      frame.position.set(x, y, z);
      frame.rotation.y = ry;
      const border = new THREE.Mesh(new THREE.BoxGeometry(w + 0.16, h + 0.16, 0.12), darkFrameMat);
      const glass = new THREE.Mesh(new THREE.PlaneGeometry(w, h), windowMat);
      glass.position.z = 0.07;
      frame.add(border, glass);
      groundFloor.add(frame);
    };
    addWindow(1.5, 2.0, -2.3, 1.45, 2.61);
    addWindow(1.2, 1.3, 2.3, 1.6, 2.61);
    addWindow(1.6, 1.6, 3.51, 1.55, 0.4, Math.PI / 2);
    addWindow(1.6, 1.6, -3.51, 1.55, 0.4, -Math.PI / 2);

    // Hinged Double Glass Entrance Doors
    const leftDoorPivot = new THREE.Group();
    leftDoorPivot.position.set(-1.05, 0, 2.55);
    const leftDoorLeaf = new THREE.Mesh(new THREE.BoxGeometry(1.03, 2.35, 0.08), woodDoorMat);
    leftDoorLeaf.position.set(0.515, 1.175, 0);
    const leftDoorGlass = new THREE.Mesh(new THREE.BoxGeometry(0.76, 1.95, 0.1), windowMat);
    leftDoorGlass.position.set(0.515, 1.2, 0);
    leftDoorPivot.add(leftDoorLeaf, leftDoorGlass);
    groundFloor.add(leftDoorPivot);

    const rightDoorPivot = new THREE.Group();
    rightDoorPivot.position.set(1.05, 0, 2.55);
    const rightDoorLeaf = new THREE.Mesh(new THREE.BoxGeometry(1.03, 2.35, 0.08), woodDoorMat);
    rightDoorLeaf.position.set(-0.515, 1.175, 0);
    const rightDoorGlass = new THREE.Mesh(new THREE.BoxGeometry(0.76, 1.95, 0.1), windowMat);
    rightDoorGlass.position.set(-0.515, 1.2, 0);
    rightDoorPivot.add(rightDoorLeaf, rightDoorGlass);
    groundFloor.add(rightDoorPivot);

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

    // Potted Trees & Garden Bushes
    const addPlant = (x: number, y: number, z: number, scale = 1, dark = false) => {
      const g = new THREE.Group();
      g.position.set(x, y, z);
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.28 * scale, 0.2 * scale, 0.42 * scale, 12), trimMat);
      pot.position.y = 0.21 * scale;
      const bush = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.45 * scale, 1),
        dark ? foliageDarkMat : foliageMat,
      );
      bush.position.y = 0.65 * scale;
      bush.castShadow = true;
      g.add(pot, bush);
      houseGroup.add(g);
    };

    addPlant(-2.35, 0.34, 3.85, 1.05, false);
    addPlant(2.35, 0.34, 3.85, 1.05, true);
    addPlant(-2.6, 3.64, 3.4, 0.85, false);
    addPlant(2.1, 3.64, 3.3, 1.15, true);
    addPlant(-1.6, 6.5, 1.2, 0.95, false);
    addPlant(-6.2, 0, -1.5, 2.3, true);
    addPlant(6.4, 0, -1.2, 2.5, false);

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
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return <div ref={mountRef} className="h-full w-full cursor-grab active:cursor-grabbing" />;
}
