import * as THREE from 'three';
import { ArenaTheme } from './types';
import {
  createArenaFloorTexture,
  createBannerTexture,
  createFloorBumpTexture,
  createSkyGradientTexture,
} from './textures';

export interface ArenaHandles {
  group: THREE.Group;
  bannerTex: THREE.CanvasTexture;
  particles: THREE.InstancedMesh;
  particleData: { x: number; y: number; z: number; speed: number; phase: number }[];
  keyLight: THREE.DirectionalLight;
  hemiLight: THREE.HemisphereLight;
  rimLight: THREE.DirectionalLight;
  dispose: () => void;
}

export function buildArena(theme: ArenaTheme, maxAniso: number, isSoftwareGl: boolean): ArenaHandles {
  const disposables: { dispose: () => void }[] = [];
  const tGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposables.push(g);
    return g;
  };
  const tMat = <T extends THREE.Material>(m: T): T => {
    disposables.push(m);
    return m;
  };

  const group = new THREE.Group();

  // Sky gradient dome
  const skyTex = createSkyGradientTexture(theme.skyTop, theme.skyBottom);
  disposables.push(skyTex);
  const skyDome = new THREE.Mesh(
    tGeo(new THREE.SphereGeometry(95, 24, 16)),
    tMat(new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false }))
  );
  group.add(skyDome);

  // Expansive outer ground plane extending into horizon fog
  const outerGround = new THREE.Mesh(
    tGeo(new THREE.CircleGeometry(92, 48)),
    tMat(
      new THREE.MeshStandardMaterial({
        color: '#11141c',
        roughness: 0.92,
        metalness: 0.06,
      })
    )
  );
  outerGround.rotation.x = -Math.PI / 2;
  outerGround.position.y = -0.58;
  outerGround.receiveShadow = true;
  group.add(outerGround);

  // Raised beveled combat platform
  const floorTex = createArenaFloorTexture(theme.floorColor, theme.ringAccent, maxAniso);
  const bumpTex = createFloorBumpTexture();
  disposables.push(floorTex, bumpTex);

  const stageTop = new THREE.Mesh(
    tGeo(new THREE.CylinderGeometry(12.2, 12.6, 0.56, 48)),
    tMat(
      new THREE.MeshStandardMaterial({
        map: floorTex,
        bumpMap: bumpTex,
        bumpScale: 0.02,
        roughness: 0.54,
        metalness: 0.16,
      })
    )
  );
  stageTop.position.y = -0.28;
  stageTop.receiveShadow = true;
  group.add(stageTop);

  // Beveled glowing outer ring collar
  const ringCollar = new THREE.Mesh(
    tGeo(new THREE.TorusGeometry(12.25, 0.18, 12, 64)),
    tMat(
      new THREE.MeshStandardMaterial({
        color: theme.ringAccent,
        emissive: new THREE.Color(theme.ringAccent),
        emissiveIntensity: 0.72,
        roughness: 0.28,
        metalness: 0.85,
      })
    )
  );
  ringCollar.rotation.x = Math.PI / 2;
  ringCollar.position.y = -0.02;
  group.add(ringCollar);

  // 8 Stadium Pylons + Floodlight Towers (composite multi-part)
  const steelMat = tMat(
    new THREE.MeshStandardMaterial({
      color: '#252b38',
      roughness: 0.42,
      metalness: 0.76,
    })
  );
  const goldTrimMat = tMat(
    new THREE.MeshStandardMaterial({
      color: theme.ringAccent,
      roughness: 0.26,
      metalness: 0.88,
      emissive: new THREE.Color(theme.ringAccent),
      emissiveIntensity: 0.25,
    })
  );
  const bulbMat = tMat(
    new THREE.MeshBasicMaterial({
      color: '#fff4d6',
    })
  );

  const postBaseGeo = tGeo(new THREE.BoxGeometry(0.9, 1.4, 0.9));
  const postMastGeo = tGeo(new THREE.CylinderGeometry(0.22, 0.34, 15.5, 8));
  const lightBarGeo = tGeo(new THREE.BoxGeometry(2.6, 0.85, 0.6));
  const lampFaceGeo = tGeo(new THREE.PlaneGeometry(2.3, 0.62));

  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const dist = 16.5;
    const tower = new THREE.Group();
    tower.position.set(Math.cos(ang) * dist, -0.58, Math.sin(ang) * dist);
    tower.lookAt(0, 0, 0);

    const base = new THREE.Mesh(postBaseGeo, steelMat);
    base.position.y = 0.7;
    tower.add(base);

    const collar = new THREE.Mesh(tGeo(new THREE.BoxGeometry(1.05, 0.24, 1.05)), goldTrimMat);
    collar.position.y = 1.45;
    tower.add(collar);

    const mast = new THREE.Mesh(postMastGeo, steelMat);
    mast.position.y = 8.4;
    mast.rotation.x = -0.14;
    mast.position.z = -0.6;
    mast.castShadow = !isSoftwareGl;
    tower.add(mast);

    const bar = new THREE.Mesh(lightBarGeo, steelMat);
    bar.position.set(0, 15.8, 0.6);
    bar.rotation.x = 0.42;
    tower.add(bar);

    const lamp = new THREE.Mesh(lampFaceGeo, bulbMat);
    lamp.position.set(0, 15.72, 0.93);
    lamp.rotation.x = 0.42;
    tower.add(lamp);

    group.add(tower);
  }

  // Curved LED championship banner ring high above the stadium
  const bannerTex = createBannerTexture(theme.ringAccent, maxAniso);
  disposables.push(bannerTex);
  const bannerMesh = new THREE.Mesh(
    tGeo(new THREE.CylinderGeometry(18.5, 18.5, 2.1, 48, 1, true)),
    tMat(
      new THREE.MeshBasicMaterial({
        map: bannerTex,
        side: THREE.BackSide,
      })
    )
  );
  bannerMesh.position.y = 9.8;
  group.add(bannerMesh);

  // Outer tiered amphitheater rings + instanced crowd silhouettes
  for (let tier = 0; tier < 3; tier++) {
    const r = 19.5 + tier * 3.8;
    const step = new THREE.Mesh(
      tGeo(new THREE.CylinderGeometry(r + 1.8, r + 1.8, 1.6 + tier * 1.3, 40, 1, true)),
      tMat(
        new THREE.MeshStandardMaterial({
          color: tier % 2 === 0 ? '#181c26' : '#141720',
          roughness: 0.88,
          metalness: 0.08,
          side: THREE.DoubleSide,
        })
      )
    );
    step.position.y = 0.4 + tier * 1.2;
    group.add(step);
  }

  // Crowd silhouettes (InstancedMesh — super fast draw call)
  const crowdCount = 110;
  const crowdGeo = tGeo(new THREE.CapsuleGeometry(0.28, 0.72, 4, 6));
  const crowdMat = tMat(
    new THREE.MeshStandardMaterial({
      color: '#2d3345',
      roughness: 0.9,
      metalness: 0.05,
    })
  );
  const crowdMesh = new THREE.InstancedMesh(crowdGeo, crowdMat, crowdCount);
  const dummy = new THREE.Object3D();
  const cColor = new THREE.Color();
  for (let i = 0; i < crowdCount; i++) {
    const tier = i % 3;
    const ang = (i / crowdCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.08;
    const radius = 20.5 + tier * 3.8 + (Math.random() - 0.5) * 1.0;
    dummy.position.set(Math.cos(ang) * radius, 1.8 + tier * 1.45, Math.sin(ang) * radius);
    dummy.scale.set(1, 0.9 + Math.random() * 0.28, 1);
    dummy.rotation.y = -ang;
    dummy.updateMatrix();
    crowdMesh.setMatrixAt(i, dummy.matrix);
    cColor.setHSL(0.08 + Math.random() * 0.55, 0.25, 0.22 + Math.random() * 0.16);
    crowdMesh.setColorAt(i, cColor);
  }
  crowdMesh.computeBoundingSphere();
  group.add(crowdMesh);

  // Ambient distant city skyline silhouettes fading into horizon fog
  const bldgCount = 28;
  const bldgGeo = tGeo(new THREE.BoxGeometry(1, 1, 1));
  const bldgMat = tMat(
    new THREE.MeshStandardMaterial({
      color: '#141824',
      roughness: 0.85,
      metalness: 0.15,
    })
  );
  const bldgs = new THREE.InstancedMesh(bldgGeo, bldgMat, bldgCount);
  for (let i = 0; i < bldgCount; i++) {
    const ang = (i / bldgCount) * Math.PI * 2;
    const dist = 46 + Math.random() * 14;
    const w = 3.5 + Math.random() * 4.5;
    const h = 8 + Math.random() * 20;
    dummy.position.set(Math.cos(ang) * dist, h / 2 - 0.6, Math.sin(ang) * dist);
    dummy.scale.set(w, h, w);
    dummy.rotation.y = ang;
    dummy.updateMatrix();
    bldgs.setMatrixAt(i, dummy.matrix);
  }
  bldgs.computeBoundingSphere();
  group.add(bldgs);

  // Floating stadium ember / confetti particles (InstancedMesh)
  const pCount = 48;
  const pGeo = tGeo(new THREE.OctahedronGeometry(0.11, 0));
  const pMat = tMat(
    new THREE.MeshBasicMaterial({
      color: theme.ringAccent,
      transparent: true,
      opacity: 0.72,
    })
  );
  const particles = new THREE.InstancedMesh(pGeo, pMat, pCount);
  particles.frustumCulled = false;
  const particleData: { x: number; y: number; z: number; speed: number; phase: number }[] = [];
  for (let i = 0; i < pCount; i++) {
    const ang = Math.random() * Math.PI * 2;
    const r = 4 + Math.random() * 14;
    particleData.push({
      x: Math.cos(ang) * r,
      y: 0.8 + Math.random() * 10,
      z: Math.sin(ang) * r,
      speed: 0.45 + Math.random() * 0.9,
      phase: Math.random() * Math.PI * 2,
    });
  }
  group.add(particles);

  // Balanced 3-Point Studio Lighting Rig (warm key + cool hemi + rim)
  const hemiLight = new THREE.HemisphereLight(theme.hemiSky, theme.hemiGround, theme.hemiIntensity);
  group.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(theme.keyLightColor, theme.keyLightIntensity);
  keyLight.position.set(11, 18, 12);
  keyLight.castShadow = !isSoftwareGl;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.camera.near = 2;
  keyLight.shadow.camera.far = 48;
  keyLight.shadow.camera.left = -14;
  keyLight.shadow.camera.right = 14;
  keyLight.shadow.camera.top = 14;
  keyLight.shadow.camera.bottom = -14;
  keyLight.shadow.bias = -0.0005;
  keyLight.shadow.normalBias = 0.025;
  group.add(keyLight);

  const rimLight = new THREE.DirectionalLight(theme.rimColor, theme.rimIntensity);
  rimLight.position.set(-10, 9, -12);
  group.add(rimLight);

  return {
    group,
    bannerTex,
    particles,
    particleData,
    keyLight,
    hemiLight,
    rimLight,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
