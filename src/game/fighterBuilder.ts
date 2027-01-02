import * as THREE from 'three';
import { CharacterDef, CharacterSkin } from './types';
import { createContactShadowTexture } from './textures';

export interface FighterRig {
  root: THREE.Group;
  hips: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftForearm: THREE.Group;
  rightForearm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftShin: THREE.Group;
  rightShin: THREE.Group;
  auraRing: THREE.Mesh;
  contactShadow: THREE.Mesh;
  accentMat: THREE.MeshStandardMaterial;
  dispose: () => void;
}

let sharedShadowTex: THREE.CanvasTexture | null = null;
let sharedFabricBumpTex: THREE.CanvasTexture | null = null;

function getShadowTex(): THREE.CanvasTexture {
  if (!sharedShadowTex) sharedShadowTex = createContactShadowTexture();
  return sharedShadowTex;
}

function getFabricBumpTex(): THREE.CanvasTexture {
  if (sharedFabricBumpTex) return sharedFabricBumpTex;
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);
  for (let y = 0; y < size; y += 4) {
    for (let x = 0; x < size; x += 4) {
      const checker = (x / 4 + y / 4) % 2 === 0;
      ctx.fillStyle = checker ? '#929292' : '#6c6c6c';
      ctx.fillRect(x, y, 3, 3);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  sharedFabricBumpTex = tex;
  return tex;
}

/**
 * Generates a realistic procedural face texture mapped onto the front of the sculpted head.
 */
function createFaceTexture(
  skinHex: string,
  hairHex: string,
  hasBeard: boolean,
  fierce: boolean
): THREE.CanvasTexture {
  const w = 512;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Base warm skin tone
  ctx.fillStyle = skinHex;
  ctx.fillRect(0, 0, w, h);

  // Subtle subsurface warmth across cheeks, nose & forehead
  const glow = ctx.createRadialGradient(w * 0.5, h * 0.44, 30, w * 0.5, h * 0.48, 220);
  glow.addColorStop(0, 'rgba(255, 195, 165, 0.22)');
  glow.addColorStop(0.55, 'rgba(180, 95, 65, 0.08)');
  glow.addColorStop(1, 'rgba(25, 12, 10, 0.28)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);

  // Fine natural skin grain
  for (let i = 0; i < 1800; i++) {
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.03)';
    ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2);
  }

  // Beard / Stubble contouring
  if (hasBeard) {
    const bGrad = ctx.createLinearGradient(0, h * 0.58, 0, h * 0.96);
    bGrad.addColorStop(0, 'rgba(22,18,16,0.0)');
    bGrad.addColorStop(0.28, 'rgba(22,18,16,0.58)');
    bGrad.addColorStop(1, 'rgba(20,16,14,0.88)');
    ctx.fillStyle = bGrad;
    ctx.beginPath();
    ctx.moveTo(w * 0.14, h * 0.56);
    ctx.quadraticCurveTo(w * 0.5, h * 0.72, w * 0.86, h * 0.56);
    ctx.lineTo(w * 0.92, h * 0.98);
    ctx.lineTo(w * 0.08, h * 0.98);
    ctx.closePath();
    ctx.fill();

    // Mustache
    ctx.fillStyle = hairHex;
    ctx.globalAlpha = 0.88;
    ctx.beginPath();
    ctx.ellipse(w * 0.5, h * 0.65, 62, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  // Expressive Eyes (sclera + iris + pupil + specular catchlight)
  const eyeY = h * 0.41;
  [-1, 1].forEach((side) => {
    const ex = w * 0.5 + side * 68;
    // Soft eye socket shade
    ctx.fillStyle = 'rgba(30, 14, 10, 0.24)';
    ctx.beginPath();
    ctx.ellipse(ex, eyeY, 44, 24, 0, 0, Math.PI * 2);
    ctx.fill();

    // Sclera
    ctx.fillStyle = '#f3f2ee';
    ctx.beginPath();
    ctx.ellipse(ex, eyeY, 32, 14, side * (fierce ? 0.08 : 0.02), 0, Math.PI * 2);
    ctx.fill();

    // Dark brown iris
    ctx.fillStyle = '#2d1c12';
    ctx.beginPath();
    ctx.arc(ex, eyeY, 13, 0, Math.PI * 2);
    ctx.fill();

    // Pupil
    ctx.fillStyle = '#09090b';
    ctx.beginPath();
    ctx.arc(ex, eyeY, 6.5, 0, Math.PI * 2);
    ctx.fill();

    // Crisp catchlight
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(ex - 4, eyeY - 4, 3.2, 0, Math.PI * 2);
    ctx.fill();

    // Upper lash line
    ctx.strokeStyle = '#121010';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(ex - 32, eyeY - 1);
    ctx.quadraticCurveTo(ex, eyeY - 20, ex + 32, eyeY - 1);
    ctx.stroke();

    // Eyebrows
    ctx.fillStyle = hairHex;
    ctx.save();
    ctx.translate(ex, eyeY - 34);
    ctx.rotate(side * (fierce ? -0.18 : -0.06));
    ctx.beginPath();
    ctx.roundRect(-38, -8, 76, 15, 7);
    ctx.fill();
    ctx.restore();
  });

  // Nose bridge highlight & nostrils
  ctx.fillStyle = 'rgba(255,220,195,0.22)';
  ctx.beginPath();
  ctx.roundRect(w * 0.5 - 10, h * 0.42, 20, 76, 10);
  ctx.fill();
  ctx.fillStyle = 'rgba(40,18,14,0.38)';
  ctx.beginPath();
  ctx.ellipse(w * 0.5 - 16, h * 0.59, 9, 5, 0.2, 0, Math.PI * 2);
  ctx.ellipse(w * 0.5 + 16, h * 0.59, 9, 5, -0.2, 0, Math.PI * 2);
  ctx.fill();

  // Sculpted Mouth
  ctx.fillStyle = 'rgba(130, 56, 52, 0.85)';
  ctx.beginPath();
  ctx.ellipse(w * 0.5, h * 0.72, 42, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(42, 18, 16, 0.7)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(w * 0.5 - 40, h * 0.72);
  ctx.quadraticCurveTo(w * 0.5, h * (fierce ? 0.705 : 0.742), w * 0.5 + 40, h * 0.72);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildFighterRig(char: CharacterDef, skin: CharacterSkin): FighterRig {
  const disposables: { dispose: () => void }[] = [];
  const tGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposables.push(g);
    return g;
  };
  const tMat = <T extends THREE.Material>(m: T): T => {
    disposables.push(m);
    return m;
  };

  const root = new THREE.Group();
  const { visual } = char;
  const h = visual.heightScale;
  const b = visual.buildScale;
  const fabricBump = getFabricBumpTex();
  const hasBeard =
    visual.hairStyle === 'swept' ||
    visual.hairStyle === 'quiff' ||
    visual.hairStyle === 'curls' ||
    visual.hairStyle === 'undercut' ||
    visual.hairStyle === 'dreads';
  const isFierce = char.stance === 'alert' || char.stance === 'boxer' || char.stance === 'kicker' || char.stance === 'phantom';

  const faceTex = createFaceTexture(visual.skinTone, visual.hairColor, hasBeard, isFierce);
  disposables.push(faceTex);

  // Calibrated PBR Materials
  const skinMat = tMat(
    new THREE.MeshPhysicalMaterial({
      color: visual.skinTone,
      roughness: 0.48,
      metalness: 0.02,
      sheen: 0.18,
      sheenRoughness: 0.7,
      sheenColor: new THREE.Color('#ffbe98'),
    })
  );
  const faceMat = tMat(
    new THREE.MeshPhysicalMaterial({
      map: faceTex,
      roughness: 0.46,
      metalness: 0.02,
      sheen: 0.15,
      sheenRoughness: 0.65,
      sheenColor: new THREE.Color('#ffbe98'),
    })
  );
  const primaryMat = tMat(
    new THREE.MeshPhysicalMaterial({
      color: skin.primary,
      bumpMap: fabricBump,
      bumpScale: visual.outfitStyle === 'royal_armor' ? 0.004 : 0.012,
      roughness: visual.outfitStyle === 'royal_armor' || visual.outfitStyle === 'phantom_armor' ? 0.30 : 0.72,
      metalness: visual.outfitStyle === 'royal_armor' ? 0.62 : visual.outfitStyle === 'phantom_armor' ? 0.38 : 0.06,
      sheen: visual.outfitStyle === 'royal_armor' ? 0.0 : 0.45,
      sheenRoughness: 0.65,
    })
  );
  const secondaryMat = tMat(
    new THREE.MeshStandardMaterial({
      color: skin.secondary,
      bumpMap: fabricBump,
      bumpScale: 0.009,
      roughness: 0.80,
      metalness: 0.08,
    })
  );
  const accentMat = tMat(
    new THREE.MeshStandardMaterial({
      color: skin.accent,
      roughness: 0.28,
      metalness: 0.38,
      emissive: new THREE.Color(skin.trimEmissive),
      emissiveIntensity: skin.isLegendary ? 0.58 : 0.30,
    })
  );
  const metalMat = tMat(
    new THREE.MeshPhysicalMaterial({
      color: skin.metal,
      roughness: 0.16,
      metalness: 0.94,
      clearcoat: 0.6,
      clearcoatRoughness: 0.12,
    })
  );
  const lensMat = tMat(
    new THREE.MeshPhysicalMaterial({
      color: '#0d1321',
      roughness: 0.06,
      metalness: 0.88,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
    })
  );
  const hairMat = tMat(
    new THREE.MeshStandardMaterial({
      color: visual.hairColor,
      roughness: 0.68,
      metalness: 0.08,
    })
  );
  const shoeMat = tMat(
    new THREE.MeshStandardMaterial({
      color: '#191b20',
      roughness: 0.55,
      metalness: 0.12,
    })
  );

  // Soft radial contact shadow flush on y = 0.025
  const contactShadow = new THREE.Mesh(
    tGeo(new THREE.PlaneGeometry(1.9, 1.9)),
    tMat(
      new THREE.MeshBasicMaterial({
        map: getShadowTex(),
        transparent: true,
        depthWrite: false,
        opacity: 0.58,
      })
    )
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.025;
  root.add(contactShadow);

  // Ground energy aura ring
  const auraRing = new THREE.Mesh(
    tGeo(new THREE.RingGeometry(0.68, 0.80, 48)),
    tMat(
      new THREE.MeshBasicMaterial({
        color: skin.trimEmissive,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.42,
        depthWrite: false,
      })
    )
  );
  auraRing.rotation.x = -Math.PI / 2;
  auraRing.position.y = 0.032;
  root.add(auraRing);

  // Articulated Pelvis / Hips
  const hips = new THREE.Group();
  hips.position.y = 0.96 * h;
  root.add(hips);

  const pelvis = new THREE.Mesh(
    tGeo(new THREE.CylinderGeometry(0.22 * b, 0.24 * b, 0.24 * h, 18)),
    secondaryMat
  );
  pelvis.scale.set(1.12, 1, 0.78);
  pelvis.castShadow = true;
  pelvis.receiveShadow = true;
  hips.add(pelvis);

  // Sculpted Leather Belt + Metallic Buckle
  const belt = new THREE.Mesh(
    tGeo(new THREE.CylinderGeometry(0.235 * b, 0.235 * b, 0.06, 20)),
    accentMat
  );
  belt.scale.set(1.12, 1, 0.80);
  belt.position.y = 0.09;
  hips.add(belt);
  const buckle = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.11, 0.075, 0.045)), metalMat);
  buckle.position.set(0, 0.09, 0.195 * b);
  hips.add(buckle);

  // Anatomically Tapered Muscular Torso (LatheGeometry silhouette)
  const torso = new THREE.Group();
  torso.position.y = 0.12;
  hips.add(torso);

  const torsoPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.215 * b, 0.02),
    new THREE.Vector2(0.23 * b, 0.18 * h),
    new THREE.Vector2(0.275 * b, 0.42 * h),
    new THREE.Vector2(0.295 * b, 0.56 * h),
    new THREE.Vector2(0.22 * b, 0.64 * h),
    new THREE.Vector2(0.09, 0.67 * h),
  ];
  const chestH = 0.64 * h;
  const chestMesh = new THREE.Mesh(tGeo(new THREE.LatheGeometry(torsoPts, 24)), primaryMat);
  chestMesh.scale.set(1.08, 1.0, 0.72);
  chestMesh.castShadow = true;
  chestMesh.receiveShadow = true;
  torso.add(chestMesh);

  // Center front jacket placket / chest trim
  const chestTrim = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.075, chestH * 0.88, 0.04)), accentMat);
  chestTrim.position.set(0, chestH * 0.48, 0.21 * b);
  torso.add(chestTrim);

  // Muscular collar / neckline
  const collarRing = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.135, 0.032, 10, 24)), secondaryMat);
  collarRing.rotation.x = Math.PI / 2;
  collarRing.position.set(0, chestH + 0.02, 0.01);
  torso.add(collarRing);

  // Outfit-specific sculpted details
  if (visual.outfitStyle === 'kurta_jacket') {
    const hem = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.24 * b, 0.30 * b, 0.40 * h, 20)), primaryMat);
    hem.scale.set(1.06, 1, 0.78);
    hem.position.y = -0.16;
    hem.castShadow = true;
    hips.add(hem);
    // Rich embroidered shoulder drape shawl
    const shawl = new THREE.Mesh(tGeo(new THREE.CapsuleGeometry(0.075, 0.62 * h, 8, 12)), accentMat);
    shawl.position.set(0.18 * b, chestH * 0.56, 0.14 * b);
    shawl.rotation.z = -0.28;
    shawl.scale.set(1.2, 1, 0.42);
    torso.add(shawl);
    // Gold chain necklace
    const goldChain = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.14, 0.018, 8, 22)), metalMat);
    goldChain.position.set(0, chestH * 0.82, 0.13 * b);
    goldChain.rotation.x = 0.38;
    torso.add(goldChain);
  } else if (visual.outfitStyle === 'tactical_trench' || visual.outfitStyle === 'stage_blazer') {
    const coatBack = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.24 * b, 0.31 * b, 0.46 * h, 18, 1, true, Math.PI * 0.5, Math.PI)), primaryMat);
    coatBack.scale.set(1.06, 1, 0.80);
    coatBack.position.y = -0.18;
    coatBack.castShadow = true;
    hips.add(coatBack);
    [-1, 1].forEach((side) => {
      const lapel = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.11, 0.36 * h, 0.045)), secondaryMat);
      lapel.position.set(side * 0.125 * b, chestH * 0.68, 0.205 * b);
      lapel.rotation.z = -side * 0.26;
      torso.add(lapel);
    });
  } else if (visual.outfitStyle === 'oversized_hoodie' || visual.outfitStyle === 'phantom_armor') {
    const hood = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.21 * b, 0.08, 12, 24)), primaryMat);
    hood.position.set(0, chestH - 0.01, -0.05);
    hood.rotation.x = Math.PI * 0.42;
    torso.add(hood);
    const chain = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.155, 0.022, 8, 24)), metalMat);
    chain.position.set(0, chestH * 0.72, 0.16 * b);
    chain.rotation.x = 0.32;
    torso.add(chain);
  } else if (visual.outfitStyle === 'royal_armor') {
    [-1, 1].forEach((side) => {
      const pauldron = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.185 * b, 16, 12)), metalMat);
      pauldron.position.set(side * 0.31 * b, chestH - 0.04, 0);
      pauldron.scale.set(1.1, 0.76, 1.0);
      pauldron.castShadow = true;
      torso.add(pauldron);
    });
    const cape = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.66 * b, 1.18 * h, 0.035)), secondaryMat);
    cape.position.set(0, chestH * 0.18, -0.22 * b);
    cape.rotation.x = 0.12;
    cape.castShadow = true;
    torso.add(cape);
    const backHalo = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.56, 0.028, 12, 36)), metalMat);
    backHalo.position.set(0, chestH + 0.18, -0.24);
    torso.add(backHalo);
  } else {
    // Athletic/Esports sculpted shoulder armor pads
    [-1, 1].forEach((side) => {
      const pad = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.14 * b, 14, 10)), accentMat);
      pad.position.set(side * 0.28 * b, chestH - 0.04, 0);
      pad.scale.set(1.1, 0.65, 1.1);
      torso.add(pad);
    });
  }

  // Sculpted Realistic Head & Neck
  const head = new THREE.Group();
  head.position.y = chestH + 0.09;
  torso.add(head);

  const neck = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.075, 0.092, 0.16, 16)), skinMat);
  neck.position.y = 0.03;
  neck.castShadow = true;
  head.add(neck);

  // Smooth sculpted head sphere with procedural face texture
  const cranium = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.182, 28, 22)), faceMat);
  cranium.scale.set(0.92, 1.09, 0.98);
  cranium.rotation.y = -Math.PI / 2; // Align front texture facing +Z
  cranium.position.y = 0.27;
  cranium.castShadow = true;
  head.add(cranium);

  // Sculpted 3D nose bridge + ears for authentic side-angle silhouette
  const nose = new THREE.Mesh(tGeo(new THREE.ConeGeometry(0.028, 0.075, 8)), skinMat);
  nose.rotation.x = Math.PI * 0.42;
  nose.position.set(0, 0.255, 0.182);
  head.add(nose);

  [-1, 1].forEach((side) => {
    const ear = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.042, 10, 8)), skinMat);
    ear.scale.set(0.42, 0.85, 0.65);
    ear.position.set(side * 0.168, 0.27, -0.01);
    head.add(ear);
  });

  // Layered Realistic Hairstyles
  const hairCap = new THREE.Mesh(
    tGeo(new THREE.SphereGeometry(0.188, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.56)),
    hairMat
  );
  hairCap.scale.set(0.94, 1.08, 1.02);
  hairCap.position.set(0, 0.285, -0.012);
  hairCap.castShadow = true;
  head.add(hairCap);

  if (visual.hairStyle === 'spiked') {
    for (let i = -3; i <= 3; i++) {
      const spike = new THREE.Mesh(tGeo(new THREE.ConeGeometry(0.048, 0.16, 8)), hairMat);
      spike.position.set(i * 0.042, 0.47, 0.04 - Math.abs(i) * 0.015);
      spike.rotation.x = 0.38;
      spike.rotation.z = -i * 0.12;
      head.add(spike);
    }
  } else if (visual.hairStyle === 'swept' || visual.hairStyle === 'quiff') {
    for (let i = -2; i <= 2; i++) {
      const lock = new THREE.Mesh(tGeo(new THREE.CapsuleGeometry(0.045, 0.14, 6, 10)), hairMat);
      lock.position.set(i * 0.05, 0.45, 0.03 - Math.abs(i) * 0.015);
      lock.rotation.x = -1.05;
      lock.rotation.z = -0.15;
      head.add(lock);
    }
  } else if (visual.hairStyle === 'dreads' || visual.hairStyle === 'beaded_dreads') {
    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * Math.PI * 1.4 - Math.PI * 0.7;
      const dread = new THREE.Mesh(tGeo(new THREE.CapsuleGeometry(0.026, 0.28, 6, 8)), hairMat);
      dread.position.set(Math.sin(ang) * 0.175, 0.28, -Math.cos(ang) * 0.155);
      dread.rotation.x = 0.25;
      dread.rotation.z = -Math.sin(ang) * 0.28;
      head.add(dread);
      if (visual.hairStyle === 'beaded_dreads' && i % 2 === 0) {
        const bead = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.032, 8, 8)), metalMat);
        bead.position.set(dread.position.x, 0.14, dread.position.z);
        head.add(bead);
      }
    }
  } else if (visual.hairStyle === 'curls') {
    for (let i = 0; i < 12; i++) {
      const row = Math.floor(i / 4);
      const col = (i % 4) - 1.5;
      const curl = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.062, 10, 8)), hairMat);
      curl.position.set(col * 0.075, 0.44 + (row === 1 ? 0.04 : 0), (row - 1) * -0.07 + 0.04);
      head.add(curl);
    }
  } else if (visual.hairStyle === 'athletic') {
    const bun = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.088, 12, 10)), hairMat);
    bun.position.set(0, 0.43, -0.17);
    head.add(bun);
  } else if (visual.hairStyle === 'hooded') {
    const hoodShell = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.24, 18, 16)), primaryMat);
    hoodShell.scale.set(0.96, 1.06, 1.06);
    hoodShell.position.set(0, 0.29, -0.035);
    head.add(hoodShell);
  } else if (visual.hairStyle === 'crowned') {
    const crown = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.175, 0.15, 0.12, 8)), metalMat);
    crown.position.set(0, 0.48, 0);
    head.add(crown);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const tip = new THREE.Mesh(tGeo(new THREE.ConeGeometry(0.028, 0.10, 6)), metalMat);
      tip.position.set(Math.cos(a) * 0.16, 0.58, Math.sin(a) * 0.16);
      head.add(tip);
    }
  }

  // Glossy Accessories (visor, aviators, glasses, headband)
  if (visual.accessory === 'visor_headset') {
    const visor = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.185, 0.185, 0.075, 20, 1, true, -0.9, 1.8)), accentMat);
    visor.position.set(0, 0.295, 0.015);
    head.add(visor);
    const band = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.19, 0.022, 8, 24, Math.PI)), metalMat);
    band.position.set(0, 0.30, 0);
    head.add(band);
    [-0.188, 0.188].forEach((cx) => {
      const cup = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.064, 0.064, 0.048, 16)), secondaryMat);
      cup.rotation.z = Math.PI / 2;
      cup.position.set(cx, 0.27, 0);
      head.add(cup);
    });
  } else if (visual.accessory === 'aviators' || visual.accessory === 'shades_chains') {
    [-0.072, 0.072].forEach((gx) => {
      const lens = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.056, 0.048, 0.016, 16)), lensMat);
      lens.rotation.x = Math.PI / 2;
      lens.position.set(gx, 0.292, 0.172);
      head.add(lens);
      const rim = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.055, 0.007, 8, 18)), metalMat);
      rim.position.set(gx, 0.292, 0.178);
      head.add(rim);
    });
    const bridge = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.05, 0.01, 0.01)), metalMat);
    bridge.position.set(0, 0.305, 0.18);
    head.add(bridge);
    if (visual.accessory === 'shades_chains') {
      const chunky = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.175, 0.032, 10, 24)), metalMat);
      chunky.position.set(0, chestH * 0.72, 0.17 * b);
      torso.add(chunky);
    }
  } else if (visual.accessory === 'glasses') {
    [-0.072, 0.072].forEach((gx) => {
      const frame = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.05, 0.008, 6, 4)), metalMat);
      frame.rotation.z = Math.PI / 4;
      frame.position.set(gx, 0.295, 0.176);
      head.add(frame);
    });
  } else if (visual.accessory === 'headband_glow' || visual.accessory === 'ragetape' || visual.accessory === 'chains_bandana') {
    const hb = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.176, 0.032, 8, 28)), accentMat);
    hb.rotation.x = Math.PI / 2;
    hb.scale.set(0.95, 1.04, 1);
    hb.position.set(0, 0.375, -0.005);
    head.add(hb);
  } else if (visual.accessory === 'mask_scarf') {
    const slit = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.24, 0.04, 0.04)), accentMat);
    slit.position.set(0, 0.295, 0.195);
    head.add(slit);
  }

  // Anatomically Sculpted Arms + Shoulders + Hands
  const buildArm = (side: -1 | 1): { shoulder: THREE.Group; forearm: THREE.Group } => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * (0.315 * b), chestH - 0.10, 0);
    torso.add(shoulder);

    // Deltoid shoulder muscle sphere
    const armMat =
      visual.outfitStyle === 'combat_vest' || visual.outfitStyle === 'varsity_brawler' ? skinMat : primaryMat;
    const delt = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.105 * b, 14, 12)), armMat);
    delt.castShadow = true;
    shoulder.add(delt);

    const upperArm = new THREE.Mesh(tGeo(new THREE.CapsuleGeometry(0.072 * b, 0.22 * h, 8, 12)), armMat);
    upperArm.position.y = -0.17 * h;
    upperArm.castShadow = true;
    shoulder.add(upperArm);

    const forearm = new THREE.Group();
    forearm.position.y = -0.33 * h;
    shoulder.add(forearm);

    const elbow = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.068 * b, 10, 8)), skinMat);
    forearm.add(elbow);

    const lowerMat =
      visual.propType === 'magma_fists' || visual.propType === 'speaker_gauntlets' ? accentMat : skinMat;
    const lower = new THREE.Mesh(tGeo(new THREE.CapsuleGeometry(0.062 * b, 0.21 * h, 8, 12)), lowerMat);
    lower.position.y = -0.16 * h;
    lower.castShadow = true;
    forearm.add(lower);

    // Sculpted Wrapped Fist + Thumb
    const fist = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.082 * b, 12, 10)), accentMat);
    fist.scale.set(0.95, 1.05, 1.1);
    fist.position.y = -0.33 * h;
    fist.castShadow = true;
    forearm.add(fist);

    const cuff = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.064 * b, 0.016, 8, 16)), metalMat);
    cuff.rotation.x = Math.PI / 2;
    cuff.position.y = -0.27 * h;
    forearm.add(cuff);

    // Signature props
    if (side === 1) {
      if (visual.propType === 'sniper_gauntlet') {
        const barrel = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.028, 0.036, 0.54, 12)), metalMat);
        barrel.rotation.x = Math.PI / 2;
        barrel.position.set(0.05, -0.30 * h, 0.24);
        forearm.add(barrel);
      } else if (visual.propType === 'wireless_mic') {
        const micHandle = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.022, 0.02, 0.24, 10)), secondaryMat);
        micHandle.position.set(0, -0.34 * h, 0.12);
        micHandle.rotation.x = Math.PI / 2.2;
        forearm.add(micHandle);
        const micHead = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.052, 12, 12)), metalMat);
        micHead.position.set(0, -0.33 * h, 0.24);
        forearm.add(micHead);
      } else if (visual.propType === 'golden_trident') {
        const shaft = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.024, 0.024, 1.48, 10)), metalMat);
        shaft.position.set(0.05, -0.10, 0.15);
        shaft.rotation.x = Math.PI / 5;
        forearm.add(shaft);
        const prong = new THREE.Mesh(tGeo(new THREE.ConeGeometry(0.075, 0.28, 8)), accentMat);
        prong.position.set(0.05, 0.42, 0.52);
        prong.rotation.x = Math.PI / 5;
        forearm.add(prong);
      } else if (visual.propType === 'blade_bracers' || visual.propType === 'shadow_blades') {
        const blade = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.028, 0.44, 0.09)), accentMat);
        blade.position.set(0.09, -0.31 * h, 0.12);
        blade.rotation.x = Math.PI / 2.2;
        forearm.add(blade);
      }
    }

    if (visual.propType === 'speaker_gauntlets') {
      const sub = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.09, 0.022, 8, 18)), metalMat);
      sub.position.set(side * 0.07, -0.22 * h, 0.05);
      sub.rotation.y = Math.PI / 2;
      forearm.add(sub);
    }

    return { shoulder, forearm };
  };

  const leftA = buildArm(-1);
  const rightA = buildArm(1);

  // Sculpted Legs + Rounded Sneakers
  const buildLeg = (side: -1 | 1): { hip: THREE.Group; shin: THREE.Group } => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.145 * b, -0.05, 0);
    hips.add(hip);

    const thigh = new THREE.Mesh(tGeo(new THREE.CapsuleGeometry(0.096 * b, 0.28 * h, 8, 12)), secondaryMat);
    thigh.position.y = -0.21 * h;
    thigh.castShadow = true;
    hip.add(thigh);

    const shin = new THREE.Group();
    shin.position.y = -0.43 * h;
    hip.add(shin);

    const knee = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.082 * b, 10, 8)), secondaryMat);
    shin.add(knee);

    const calf = new THREE.Mesh(
      tGeo(new THREE.CapsuleGeometry(0.080 * b, 0.26 * h, 8, 12)),
      visual.propType === 'blazing_greaves' ? accentMat : secondaryMat
    );
    calf.position.y = -0.20 * h;
    calf.castShadow = true;
    shin.add(calf);

    // Detailed High-Top Sneaker with rounded toe box & colored midsole
    const heel = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.17 * b, 0.11, 0.21)), shoeMat);
    heel.position.set(0, -0.41 * h + 0.02, 0.02);
    heel.castShadow = true;
    shin.add(heel);

    const toe = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.086 * b, 12, 8)), shoeMat);
    toe.scale.set(1.0, 0.58, 1.3);
    toe.position.set(0, -0.41 * h, 0.13);
    shin.add(toe);

    const sole = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.185 * b, 0.036, 0.31)), accentMat);
    sole.position.set(0, -0.42 * h - 0.025, 0.065);
    shin.add(sole);

    return { hip, shin };
  };

  const leftL = buildLeg(-1);
  const rightL = buildLeg(1);

  return {
    root,
    hips,
    torso,
    head,
    leftArm: leftA.shoulder,
    rightArm: rightA.shoulder,
    leftForearm: leftA.forearm,
    rightForearm: rightA.forearm,
    leftLeg: leftL.hip,
    rightLeg: rightL.hip,
    leftShin: leftL.shin,
    rightShin: rightL.shin,
    auraRing,
    contactShadow,
    accentMat,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
