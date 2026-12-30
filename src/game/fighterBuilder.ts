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

function getShadowTex(): THREE.CanvasTexture {
  if (!sharedShadowTex) sharedShadowTex = createContactShadowTexture();
  return sharedShadowTex;
}

export function buildFighterRig(char: CharacterDef, skin: CharacterSkin): FighterRig {
  const disposables: { dispose: () => void }[] = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposables.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    disposables.push(m);
    return m;
  };

  const root = new THREE.Group();
  const { visual } = char;
  const h = visual.heightScale;
  const b = visual.buildScale;

  // Materials with varied roughness/metalness contrast
  const skinMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: visual.skinTone,
      roughness: 0.56,
      metalness: 0.04,
    })
  );
  const primaryMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: skin.primary,
      roughness: visual.outfitStyle === 'royal_armor' || visual.outfitStyle === 'phantom_armor' ? 0.34 : 0.72,
      metalness: visual.outfitStyle === 'royal_armor' ? 0.55 : visual.outfitStyle === 'phantom_armor' ? 0.35 : 0.08,
    })
  );
  const secondaryMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: skin.secondary,
      roughness: 0.80,
      metalness: 0.08,
    })
  );
  const accentMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: skin.accent,
      roughness: 0.32,
      metalness: 0.35,
      emissive: new THREE.Color(skin.trimEmissive),
      emissiveIntensity: skin.isLegendary ? 0.55 : 0.28,
    })
  );
  const metalMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: skin.metal,
      roughness: 0.20,
      metalness: 0.92,
    })
  );
  const hairMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: visual.hairColor,
      roughness: 0.75,
      metalness: 0.06,
    })
  );
  const eyeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#111111',
      roughness: 0.15,
      metalness: 0.1,
    })
  );
  const shoeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#18181b',
      roughness: 0.65,
      metalness: 0.1,
    })
  );

  // Soft contact shadow directly on the floor (y = 0.025)
  const shadowGeo = trackGeo(new THREE.PlaneGeometry(1.75, 1.75));
  const shadowMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: getShadowTex(),
      transparent: true,
      depthWrite: false,
      opacity: 0.55,
    })
  );
  const contactShadow = new THREE.Mesh(shadowGeo, shadowMat);
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.025;
  root.add(contactShadow);

  // Glowing ground ring underneath fighter
  const auraGeo = trackGeo(new THREE.RingGeometry(0.68, 0.80, 40));
  const auraMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: skin.trimEmissive,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    })
  );
  const auraRing = new THREE.Mesh(auraGeo, auraMat);
  auraRing.rotation.x = -Math.PI / 2;
  auraRing.position.y = 0.032;
  root.add(auraRing);

  // Articulated hierarchy pivoted at hips (grounded so sneakers sit at y=0)
  const hips = new THREE.Group();
  hips.position.y = 0.96 * h;
  root.add(hips);

  const pelvis = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.46 * b, 0.22 * h, 0.30 * b)), secondaryMat);
  pelvis.castShadow = true;
  pelvis.receiveShadow = true;
  hips.add(pelvis);

  // Belt trim with metal buckle
  const belt = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.48 * b, 0.06, 0.32 * b)), accentMat);
  belt.position.y = 0.08;
  hips.add(belt);
  const buckle = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.11, 0.08, 0.05)), metalMat);
  buckle.position.set(0, 0.08, 0.16 * b);
  hips.add(buckle);

  // Torso
  const torso = new THREE.Group();
  torso.position.y = 0.12;
  hips.add(torso);

  const chestW = 0.56 * b;
  const chestH = 0.62 * h;
  const chestD = 0.32 * b;
  const chestMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(chestW, chestH, chestD)), primaryMat);
  chestMesh.position.y = chestH / 2;
  chestMesh.castShadow = true;
  chestMesh.receiveShadow = true;
  torso.add(chestMesh);

  // Center front lapel / stripe / emblem
  const stripe = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.10, chestH * 0.92, chestD + 0.03)), accentMat);
  stripe.position.set(0, chestH / 2, 0.005);
  torso.add(stripe);

  // Outfit-specific silhouettes
  if (visual.outfitStyle === 'kurta_jacket') {
    // Draped royal kurta bottom + gold shoulder shawl
    const hem = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.27 * b, 0.32 * b, 0.36 * h, 10)), primaryMat);
    hem.position.y = -0.14;
    hem.castShadow = true;
    hips.add(hem);
    const drape = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.68 * h, chestD + 0.08)), accentMat);
    drape.position.set(0.18 * b, chestH * 0.56, 0.01);
    drape.rotation.z = -0.18;
    torso.add(drape);
    const collar = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.15, 0.03, 8, 18)), metalMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = chestH + 0.02;
    torso.add(collar);
  } else if (visual.outfitStyle === 'tactical_trench' || visual.outfitStyle === 'stage_blazer') {
    // Coat tails + lapels
    const coatBack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.50 * b, 0.44 * h, 0.09)), primaryMat);
    coatBack.position.set(0, -0.16, -0.14 * b);
    coatBack.castShadow = true;
    hips.add(coatBack);
    const leftLapel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.12, 0.34 * h, 0.05)), secondaryMat);
    leftLapel.position.set(-0.14 * b, chestH * 0.68, chestD / 2 + 0.02);
    leftLapel.rotation.z = 0.25;
    torso.add(leftLapel);
    const rightLapel = leftLapel.clone();
    rightLapel.position.x = 0.14 * b;
    rightLapel.rotation.z = -0.25;
    torso.add(rightLapel);
  } else if (visual.outfitStyle === 'oversized_hoodie' || visual.outfitStyle === 'phantom_armor') {
    // Thick shoulder cowl + rear hood
    const hood = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.22 * b, 0.08, 8, 16)), primaryMat);
    hood.position.set(0, chestH - 0.02, -0.04);
    hood.rotation.x = Math.PI * 0.42;
    torso.add(hood);
    const chain = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.16, 0.022, 8, 20)), metalMat);
    chain.position.set(0, chestH * 0.72, chestD / 2 + 0.03);
    chain.rotation.x = 0.22;
    torso.add(chain);
  } else if (visual.outfitStyle === 'royal_armor') {
    // Broad sculpted gold pauldrons + crimson cape
    [-1, 1].forEach((side) => {
      const pauldron = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.19 * b, 12, 10)), metalMat);
      pauldron.position.set(side * (chestW / 2 + 0.06), chestH - 0.04, 0);
      pauldron.scale.set(1.1, 0.75, 1.0);
      pauldron.castShadow = true;
      torso.add(pauldron);
    });
    const cape = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.68 * b, 1.15 * h, 0.05)), secondaryMat);
    cape.position.set(0, chestH * 0.18, -chestD / 2 - 0.08);
    cape.rotation.x = 0.12;
    cape.castShadow = true;
    torso.add(cape);
    // Floating crown halo ring behind shoulders
    const backHalo = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.55, 0.03, 10, 32)), metalMat);
    backHalo.position.set(0, chestH + 0.15, -0.25);
    torso.add(backHalo);
  } else {
    // Athletic / esports / bomber jacket shoulder plates
    [-1, 1].forEach((side) => {
      const pad = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.16 * b, 0.16, chestD + 0.04)), accentMat);
      pad.position.set(side * (chestW / 2 - 0.02), chestH - 0.05, 0);
      torso.add(pad);
    });
  }

  // Head + neck
  const head = new THREE.Group();
  head.position.y = chestH + 0.10;
  torso.add(head);

  const neck = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.085, 0.10, 0.14, 10)), skinMat);
  neck.position.y = 0.02;
  head.add(neck);

  const cranium = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.34, 0.32)), skinMat);
  cranium.position.y = 0.24;
  cranium.castShadow = true;
  head.add(cranium);

  // Sculpted jawline & nose
  const nose = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.055, 0.09, 0.06)), skinMat);
  nose.position.set(0, 0.22, 0.175);
  head.add(nose);

  // Eyes
  [-0.075, 0.075].forEach((ex) => {
    const eye = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.055, 0.035, 0.02)), eyeMat);
    eye.position.set(ex, 0.265, 0.165);
    head.add(eye);
  });

  // Subtle beard shadow on brawler/rapper styles
  if (visual.hairStyle === 'swept' || visual.hairStyle === 'quiff' || visual.hairStyle === 'curls' || visual.hairStyle === 'undercut') {
    const beard = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.326, 0.09, 0.22)), hairMat);
    beard.position.set(0, 0.11, 0.06);
    head.add(beard);
  }

  // Unique Hairstyles
  const hairBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.35, 0.14, 0.35)), hairMat);
  hairBase.position.set(0, 0.42, -0.01);
  hairBase.castShadow = true;
  head.add(hairBase);

  if (visual.hairStyle === 'spiked') {
    for (let i = -2; i <= 2; i++) {
      const spike = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.055, 0.18, 6)), hairMat);
      spike.position.set(i * 0.06, 0.52, 0.05);
      spike.rotation.x = 0.35;
      head.add(spike);
    }
  } else if (visual.hairStyle === 'swept' || visual.hairStyle === 'quiff') {
    const wave = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.31, 0.13, 0.28)), hairMat);
    wave.position.set(0, 0.49, 0.06);
    wave.rotation.x = -0.25;
    head.add(wave);
  } else if (visual.hairStyle === 'dreads' || visual.hairStyle === 'beaded_dreads') {
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 1.3 - Math.PI * 0.65;
      const dread = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.032, 0.025, 0.36, 6)), hairMat);
      dread.position.set(Math.sin(ang) * 0.18, 0.30, -Math.cos(ang) * 0.16);
      dread.rotation.x = 0.22;
      dread.rotation.z = -Math.sin(ang) * 0.25;
      head.add(dread);
      if (visual.hairStyle === 'beaded_dreads' && i % 2 === 0) {
        const bead = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.038, 6, 6)), accentMat);
        bead.position.set(dread.position.x, 0.16, dread.position.z);
        head.add(bead);
      }
    }
  } else if (visual.hairStyle === 'curls') {
    for (let i = 0; i < 7; i++) {
      const curl = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.075, 8, 8)), hairMat);
      curl.position.set(((i % 4) - 1.5) * 0.085, 0.47 + (i > 3 ? 0.04 : 0), (i > 3 ? -0.05 : 0.05));
      head.add(curl);
    }
  } else if (visual.hairStyle === 'athletic') {
    const tail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.26, 0.14)), hairMat);
    tail.position.set(0, 0.30, -0.22);
    tail.rotation.x = 0.4;
    head.add(tail);
  } else if (visual.hairStyle === 'hooded') {
    const hoodShell = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, 0.42, 0.42)), primaryMat);
    hoodShell.position.set(0, 0.28, -0.03);
    head.add(hoodShell);
  } else if (visual.hairStyle === 'crowned') {
    const crown = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.19, 0.16, 0.14, 6)), metalMat);
    crown.position.set(0, 0.50, 0);
    head.add(crown);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const tip = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.032, 0.10, 4)), metalMat);
      tip.position.set(Math.cos(a) * 0.17, 0.61, Math.sin(a) * 0.17);
      head.add(tip);
    }
  }

  // Unique Face / Neck Accessories
  if (visual.accessory === 'visor_headset') {
    const visor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.35, 0.075, 0.06)), accentMat);
    visor.position.set(0, 0.265, 0.165);
    head.add(visor);
    const band = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.19, 0.025, 8, 18, Math.PI)), metalMat);
    band.position.set(0, 0.30, 0);
    head.add(band);
    [-0.19, 0.19].forEach((cx) => {
      const cup = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.07, 0.07, 0.05, 10)), secondaryMat);
      cup.rotation.z = Math.PI / 2;
      cup.position.set(cx, 0.25, 0);
      head.add(cup);
    });
  } else if (visual.accessory === 'aviators' || visual.accessory === 'shades_chains') {
    const shades = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.34, 0.085, 0.05)), metalMat);
    shades.position.set(0, 0.265, 0.165);
    head.add(shades);
    if (visual.accessory === 'shades_chains') {
      const chunky = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.19, 0.034, 8, 18)), metalMat);
      chunky.position.set(0, chestH * 0.72, chestD / 2 + 0.05);
      torso.add(chunky);
    }
  } else if (visual.accessory === 'glasses') {
    const frame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.34, 0.065, 0.04)), accentMat);
    frame.position.set(0, 0.265, 0.168);
    head.add(frame);
  } else if (visual.accessory === 'headband_glow' || visual.accessory === 'ragetape') {
    const hb = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.36, 0.06, 0.36)), accentMat);
    hb.position.set(0, 0.36, 0);
    head.add(hb);
  } else if (visual.accessory === 'chains_bandana') {
    const band = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.36, 0.065, 0.36)), accentMat);
    band.position.set(0, 0.37, 0);
    head.add(band);
  } else if (visual.accessory === 'mask_scarf') {
    const slit = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 0.05, 0.05)), accentMat);
    slit.position.set(0, 0.265, 0.19);
    head.add(slit);
  }

  // Arms + Forearms + Unique Props
  const buildArm = (side: -1 | 1): { shoulder: THREE.Group; forearm: THREE.Group } => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * (chestW / 2 + 0.10), chestH - 0.10, 0);
    torso.add(shoulder);

    const upperArm = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.16 * b, 0.36 * h, 0.16 * b)),
      visual.outfitStyle === 'combat_vest' || visual.outfitStyle === 'varsity_brawler' ? skinMat : primaryMat
    );
    upperArm.position.y = -0.16 * h;
    upperArm.castShadow = true;
    shoulder.add(upperArm);

    const forearm = new THREE.Group();
    forearm.position.y = -0.34 * h;
    shoulder.add(forearm);

    const lower = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.145 * b, 0.33 * h, 0.145 * b)),
      visual.propType === 'magma_fists' || visual.propType === 'speaker_gauntlets' ? accentMat : skinMat
    );
    lower.position.y = -0.15 * h;
    lower.castShadow = true;
    forearm.add(lower);

    const fist = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.17 * b, 0.15, 0.18 * b)), accentMat);
    fist.position.y = -0.34 * h;
    fist.castShadow = true;
    forearm.add(fist);

    // Distinct signature props
    if (side === 1) {
      if (visual.propType === 'sniper_gauntlet') {
        const barrel = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.032, 0.04, 0.52, 8)), metalMat);
        barrel.rotation.x = Math.PI / 2;
        barrel.position.set(0.06, -0.30 * h, 0.24);
        forearm.add(barrel);
      } else if (visual.propType === 'wireless_mic') {
        const micHandle = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.025, 0.022, 0.24, 8)), secondaryMat);
        micHandle.position.set(0, -0.36 * h, 0.12);
        micHandle.rotation.x = Math.PI / 2.2;
        forearm.add(micHandle);
        const micHead = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.055, 10, 10)), metalMat);
        micHead.position.set(0, -0.35 * h, 0.24);
        forearm.add(micHead);
      } else if (visual.propType === 'golden_trident') {
        const shaft = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.026, 0.026, 1.45, 8)), metalMat);
        shaft.position.set(0.05, -0.10, 0.15);
        shaft.rotation.x = Math.PI / 5;
        forearm.add(shaft);
        const prong = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.08, 0.28, 6)), accentMat);
        prong.position.set(0.05, 0.42, 0.52);
        prong.rotation.x = Math.PI / 5;
        forearm.add(prong);
      } else if (visual.propType === 'blade_bracers' || visual.propType === 'shadow_blades') {
        const blade = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.04, 0.42, 0.10)), accentMat);
        blade.position.set(0.10, -0.32 * h, 0.12);
        blade.rotation.x = Math.PI / 2.2;
        forearm.add(blade);
      }
    }

    if (visual.propType === 'speaker_gauntlets') {
      const sub = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.10, 0.025, 6, 14)), metalMat);
      sub.position.set(side * 0.08, -0.24 * h, 0.05);
      sub.rotation.y = Math.PI / 2;
      forearm.add(sub);
    }

    return { shoulder, forearm };
  };

  const leftA = buildArm(-1);
  const rightA = buildArm(1);

  // Legs + Shins + High-Top Sneakers
  const buildLeg = (side: -1 | 1): { hip: THREE.Group; shin: THREE.Group } => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.15 * b, -0.06, 0);
    hips.add(hip);

    const thigh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.19 * b, 0.44 * h, 0.20 * b)), secondaryMat);
    thigh.position.y = -0.22 * h;
    thigh.castShadow = true;
    hip.add(thigh);

    const shin = new THREE.Group();
    shin.position.y = -0.44 * h;
    hip.add(shin);

    const calf = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.165 * b, 0.42 * h, 0.175 * b)),
      visual.propType === 'blazing_greaves' ? accentMat : secondaryMat
    );
    calf.position.y = -0.21 * h;
    calf.castShadow = true;
    shin.add(calf);

    // Sneaker / Boot resting flush on y=0 when upright
    const foot = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.19 * b, 0.12, 0.30)), shoeMat);
    foot.position.set(0, -0.42 * h + 0.02, 0.06);
    foot.castShadow = true;
    shin.add(foot);

    const sole = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.20 * b, 0.035, 0.315)), accentMat);
    sole.position.set(0, -0.42 * h - 0.028, 0.06);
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
