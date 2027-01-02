import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  ArenaThemeId,
  CharacterDef,
  CharacterId,
  CharacterMove,
  GameMode,
  MatchHudSnapshot,
} from './types';
import { ARENA_THEMES, ROSTER_BY_ID, getDuoCollaboration } from './roster';
import { ArenaHandles, buildArena } from './arenaBuilder';
import { FighterRig, buildFighterRig } from './fighterBuilder';
import { soundEngine } from './audio';

// Reusable scratch math objects (zero GC per frame)
const _dummy = new THREE.Object3D();
const _vA = new THREE.Vector3();
const _vB = new THREE.Vector3();
const _camTargetPos = new THREE.Vector3();
const _camTargetLook = new THREE.Vector3();
const _camCurrentLook = new THREE.Vector3(0, 1.5, 0);

type FighterState = 'idle' | 'walk' | 'jump' | 'dodge' | 'attack' | 'guard' | 'hurt' | 'ult' | 'victory' | 'defeat';

interface FighterActor {
  isPlayer: boolean;
  def: CharacterDef;
  skinId: string;
  rig: FighterRig;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  facing: number; // angle around Y
  hp: number;
  maxHp: number;
  energy: number;
  duoGauge: number;
  combo: number;
  maxCombo: number;
  comboTimer: number;
  state: FighterState;
  stateTimer: number;
  attackDuration: number;
  activeMove: CharacterMove | null;
  moveHitApplied: boolean;
  guarding: boolean;
  parryWindow: number;
  invulnTimer: number;
  dodgeCooldown: number;
  rageTimer: number;
  cooldowns: [number, number, number];
  aiThinkTimer: number;
  aiGoal: 'approach' | 'retreat' | 'circle' | 'guard';
  activeDialogue: string | null;
  dialogueTimer: number;
  hiddenUltUnlocked: boolean;
  lightStep: number;
  bossScaled: boolean;
}

interface ActiveVfx {
  mesh: THREE.Mesh;
  kind: 'projectile' | 'shockwave' | 'beam' | 'trap' | 'spark';
  ownerIsPlayer: boolean;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  damage: number;
  range: number;
  hitDone: boolean;
}

export interface EngineCallbacks {
  onHudUpdate: (snap: MatchHudSnapshot) => void;
  onMatchFinish: (won: boolean, stats: { durationSec: number; maxCombo: number; remainingHpPct: number; dialogue: string }) => void;
}

function detectSoftwareGl(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export class CreatorBattleEngine {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private pmrem: THREE.PMREMGenerator;
  private isSoftwareGl: boolean;
  private callbacks: EngineCallbacks;

  private arena: ArenaHandles | null = null;
  private currentThemeId: ArenaThemeId = 'dusk';

  private viewMode: 'title' | 'showcase' | 'fight' = 'title';
  private showcaseRig: FighterRig | null = null;
  private showcaseDef: CharacterDef = ROSTER_BY_ID.scout;
  private showcaseTimer = 0;

  private player: FighterActor | null = null;
  private enemy: FighterActor | null = null;
  private partnerRig: FighterRig | null = null;
  private partnerTimer = 0;
  private partnerDef: CharacterDef = ROSTER_BY_ID.quazi;
  private partnerSkinId: string = ROSTER_BY_ID.quazi.defaultSkin.id;

  private vfxList: ActiveVfx[] = [];
  private sharedGeoSphere = new THREE.SphereGeometry(0.32, 12, 10);
  private sharedGeoRing = new THREE.TorusGeometry(1.0, 0.11, 8, 32);
  private sharedGeoBeam = new THREE.CylinderGeometry(0.24, 0.34, 1, 12, 1, true);
  private sharedGeoSpark = new THREE.OctahedronGeometry(0.14, 0);

  private keys = new Set<string>();
  private virtualMoveX = 0;
  private virtualMoveZ = 0;
  private phase: MatchHudSnapshot['phase'] = 'intro';
  private mode: GameMode = 'quick';
  private roundLabel = '1 vs 1 Battle';
  private survivalWave = 1;
  private matchTimer = 99;
  private elapsedMatchTime = 0;
  private introTimer = 0;
  private koTimer = 0;
  private shakeTime = 0;
  private shakeStrength = 0;
  private hitstopTimer = 0;
  private hitFlash = 0;
  private announcement: string | null = null;
  private announcementTimer = 0;
  private ultimateBanner: { fighter: string; move: string; color: string } | null = null;
  private ultimateBannerTimer = 0;
  private hudEmitAccum = 0;

  private frameId = 0;
  private lastTime = 0;
  private clockElapsed = 0;
  private disposed = false;

  private boundKeyDown: (e: KeyboardEvent) => void;
  private boundKeyUp: (e: KeyboardEvent) => void;
  private boundResize: () => void;
  private boundContextLost: (e: Event) => void;

  constructor(container: HTMLElement, callbacks: EngineCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareGl();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);

    container.innerHTML = '';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(
      46,
      (container.clientWidth || window.innerWidth) / (container.clientHeight || window.innerHeight),
      0.1,
      160
    );
    this.camera.position.set(0, 5.5, 13);

    // Mandatory studio environment map for PBR reflections
    this.pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = this.pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

    this.setArenaTheme('dusk');
    this.setupTitleScene();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.boundKeyDown = (e) => this.handleKeyDown(e);
    this.boundKeyUp = (e) => this.handleKeyUp(e);
    this.boundResize = () => this.handleResize();
    this.boundContextLost = (e) => e.preventDefault();

    window.addEventListener('keydown', this.boundKeyDown);
    window.addEventListener('keyup', this.boundKeyUp);
    window.addEventListener('resize', this.boundResize);
    this.renderer.domElement.addEventListener('webglcontextlost', this.boundContextLost);

    this.lastTime = performance.now();
    this.tick();
  }

  public setArenaTheme(themeId: ArenaThemeId): void {
    const theme = ARENA_THEMES.find((t) => t.id === themeId) || ARENA_THEMES[0];
    this.currentThemeId = theme.id;
    if (this.arena) {
      this.scene.remove(this.arena.group);
      this.arena.dispose();
    }
    this.arena = buildArena(theme, this.renderer.capabilities.getMaxAnisotropy(), this.isSoftwareGl);
    this.scene.add(this.arena.group);
    this.scene.background = new THREE.Color(theme.fogColor);
    this.scene.fog = new THREE.FogExp2(theme.fogColor, theme.fogDensity);
  }

  private clearCombatObjects(): void {
    if (this.player) {
      this.scene.remove(this.player.rig.root);
      this.player.rig.dispose();
      this.player = null;
    }
    if (this.enemy) {
      this.scene.remove(this.enemy.rig.root);
      this.enemy.rig.dispose();
      this.enemy = null;
    }
    if (this.partnerRig) {
      this.scene.remove(this.partnerRig.root);
      this.partnerRig.dispose();
      this.partnerRig = null;
    }
    if (this.showcaseRig) {
      this.scene.remove(this.showcaseRig.root);
      this.showcaseRig.dispose();
      this.showcaseRig = null;
    }
    this.clearVfx();
  }

  private clearVfx(): void {
    this.vfxList.forEach((v) => {
      this.scene.remove(v.mesh);
      (v.mesh.material as THREE.Material).dispose();
    });
    this.vfxList = [];
  }

  public setupTitleScene(): void {
    this.viewMode = 'title';
    this.clearCombatObjects();
    // Place two iconic fighters facing off on the live stadium platform
    const p1 = ROSTER_BY_ID.scout;
    const p2 = ROSTER_BY_ID.elvish;
    this.player = this.createActor(p1, p1.defaultSkin.id, true, -3.2, 0, false, false);
    this.enemy = this.createActor(p2, p2.defaultSkin.id, false, 3.2, 0, false, false);
    this.player.facing = Math.PI / 2;
    this.enemy.facing = -Math.PI / 2;
    this.scene.add(this.player.rig.root);
    this.scene.add(this.enemy.rig.root);
  }

  public showCharacterShowcase(charId: CharacterId, useLegendarySkin: boolean): void {
    this.viewMode = 'showcase';
    this.clearCombatObjects();
    const def = ROSTER_BY_ID[charId];
    const skin = useLegendarySkin ? def.legendarySkin : def.defaultSkin;
    this.showcaseDef = def;
    this.showcaseRig = buildFighterRig(def, skin);
    this.showcaseRig.root.position.set(0, 0, 0);
    this.showcaseRig.root.rotation.y = 0.25;
    this.showcaseTimer = 0;
    this.scene.add(this.showcaseRig.root);
    soundEngine.startCharacterMusic(def.music);
  }

  public startFight(config: {
    playerId: CharacterId;
    playerLegendary: boolean;
    partnerId: CharacterId;
    partnerLegendary: boolean;
    opponentId: CharacterId;
    opponentLegendary: boolean;
    arenaId: ArenaThemeId;
    mode: GameMode;
    roundLabel: string;
    survivalWave?: number;
    playerHiddenUltUnlocked: boolean;
    bossScaled?: boolean;
    carryHpRatio?: number;
  }): void {
    this.viewMode = 'fight';
    this.mode = config.mode;
    this.roundLabel = config.roundLabel;
    this.survivalWave = config.survivalWave || 1;
    if (config.arenaId !== this.currentThemeId) {
      this.setArenaTheme(config.arenaId);
    }
    this.clearCombatObjects();

    const pDef = ROSTER_BY_ID[config.playerId];
    const oDef = ROSTER_BY_ID[config.opponentId];
    const partDef = ROSTER_BY_ID[config.partnerId];
    this.partnerDef = partDef;
    this.partnerSkinId = config.partnerLegendary ? partDef.legendarySkin.id : partDef.defaultSkin.id;

    const pSkinId = config.playerLegendary ? pDef.legendarySkin.id : pDef.defaultSkin.id;
    const oSkinId = config.opponentLegendary ? oDef.legendarySkin.id : oDef.defaultSkin.id;

    this.player = this.createActor(pDef, pSkinId, true, -3.8, 0, config.playerHiddenUltUnlocked, false);
    this.enemy = this.createActor(oDef, oSkinId, false, 3.8, 0, false, Boolean(config.bossScaled));

    if (config.carryHpRatio !== undefined && config.carryHpRatio > 0 && config.carryHpRatio < 1) {
      this.player.hp = Math.round(this.player.maxHp * Math.max(0.45, Math.min(1, config.carryHpRatio + 0.25)));
    }

    // Duo collaboration passive synergy energy bonus
    const duo = getDuoCollaboration(pDef.id, partDef.id);
    this.player.energy = Math.min(100, duo.energyBonus);

    this.scene.add(this.player.rig.root);
    this.scene.add(this.enemy.rig.root);

    this.phase = 'intro';
    this.introTimer = 1.6;
    this.koTimer = 0;
    this.matchTimer = 99;
    this.elapsedMatchTime = 0;
    this.announcement = config.mode === 'boss' ? 'BOSS CHALLENGE' : config.roundLabel.toUpperCase();
    this.announcementTimer = 1.5;
    this.ultimateBanner = null;
    this.ultimateBannerTimer = 0;
    this.partnerTimer = 0;
    this.keys.clear();
    this.virtualMoveX = 0;
    this.virtualMoveZ = 0;

    soundEngine.startCharacterMusic(pDef.music);
    soundEngine.speakCharacterLine(pDef, pDef.voice.catchphrase);
    this.emitHud(true);
  }

  public setVirtualMove(x: number, z: number): void {
    this.virtualMoveX = THREE.MathUtils.clamp(x, -1, 1);
    this.virtualMoveZ = THREE.MathUtils.clamp(z, -1, 1);
  }

  public setPaused(paused: boolean): void {
    if (this.viewMode !== 'fight') return;
    if (paused && this.phase === 'fighting') this.phase = 'paused';
    else if (!paused && this.phase === 'paused') this.phase = 'fighting';
    this.emitHud(true);
  }

  public triggerPlayerAction(
    action: 'light' | 'heavy' | 'guard_on' | 'guard_off' | 'jump' | 'dodge' | 'special1' | 'special2' | 'special3' | 'ultimate' | 'hidden_ultimate' | 'duo'
  ): void {
    if (this.viewMode !== 'fight' || this.phase !== 'fighting' || !this.player || !this.enemy) return;
    const p = this.player;
    if (action === 'guard_on') {
      if (p.state === 'idle' || p.state === 'walk' || p.state === 'guard') {
        p.guarding = true;
        p.parryWindow = 0.24;
        p.state = 'guard';
      }
      return;
    }
    if (action === 'guard_off') {
      p.guarding = false;
      if (p.state === 'guard') p.state = 'idle';
      return;
    }
    if (action === 'jump') {
      this.tryJump(p);
      return;
    }
    if (action === 'dodge') {
      this.tryDodge(p, this.enemy);
      return;
    }
    if (action === 'light') {
      this.tryBasicAttack(p, false);
      return;
    }
    if (action === 'heavy') {
      this.tryBasicAttack(p, true);
      return;
    }
    if (action === 'special1') {
      this.tryMove(p, this.enemy, p.def.specials[0], 0);
      return;
    }
    if (action === 'special2') {
      this.tryMove(p, this.enemy, p.def.specials[1], 1);
      return;
    }
    if (action === 'special3') {
      this.tryMove(p, this.enemy, p.def.specials[2], 2);
      return;
    }
    if (action === 'ultimate') {
      this.tryMove(p, this.enemy, p.def.ultimate, -1);
      return;
    }
    if (action === 'hidden_ultimate') {
      if (p.hiddenUltUnlocked && p.hp <= p.maxHp * 0.45 && p.energy >= 100) {
        this.tryMove(p, this.enemy, p.def.hiddenUltimate, -1);
      }
      return;
    }
    if (action === 'duo') {
      this.tryDuoAttack();
    }
  }

  private createActor(
    def: CharacterDef,
    skinId: string,
    isPlayer: boolean,
    x: number,
    z: number,
    hiddenUltUnlocked: boolean,
    bossScaled: boolean
  ): FighterActor {
    const skin = skinId === def.legendarySkin.id ? def.legendarySkin : def.defaultSkin;
    const rig = buildFighterRig(def, skin);
    rig.root.position.set(x, 0, z);
    if (bossScaled) {
      rig.root.scale.setScalar(1.12);
    }
    const baseHp = 900 + def.stats.hp * 4.0;
    const maxHp = Math.round(bossScaled ? baseHp * 1.28 : baseHp);
    return {
      isPlayer,
      def,
      skinId,
      rig,
      x,
      y: 0,
      z,
      vx: 0,
      vy: 0,
      vz: 0,
      facing: isPlayer ? Math.PI / 2 : -Math.PI / 2,
      hp: maxHp,
      maxHp,
      energy: 0,
      duoGauge: 0,
      combo: 0,
      maxCombo: 0,
      comboTimer: 0,
      state: 'idle',
      stateTimer: 0,
      attackDuration: 0,
      activeMove: null,
      moveHitApplied: false,
      guarding: false,
      parryWindow: 0,
      invulnTimer: 0,
      dodgeCooldown: 0,
      rageTimer: 0,
      cooldowns: [0, 0, 0],
      aiThinkTimer: 0.4,
      aiGoal: 'approach',
      activeDialogue: null,
      dialogueTimer: 0,
      hiddenUltUnlocked,
      lightStep: 0,
      bossScaled,
    };
  }

  private handleKeyDown(e: KeyboardEvent): void {
    const code = e.code;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code) && this.viewMode === 'fight') {
      e.preventDefault();
    }
    if (this.keys.has(code)) return;
    this.keys.add(code);

    if (this.viewMode !== 'fight' || this.phase !== 'fighting') return;
    if (code === 'Space') this.triggerPlayerAction('jump');
    else if (code === 'KeyC') this.triggerPlayerAction('dodge');
    else if (code === 'KeyJ' || code === 'KeyZ') this.triggerPlayerAction('light');
    else if (code === 'KeyK' || code === 'KeyX') this.triggerPlayerAction('heavy');
    else if (code === 'KeyL' || code === 'ShiftLeft' || code === 'ShiftRight') this.triggerPlayerAction('guard_on');
    else if (code === 'Digit1' || code === 'KeyQ') this.triggerPlayerAction('special1');
    else if (code === 'Digit2' || code === 'KeyE') this.triggerPlayerAction('special2');
    else if (code === 'Digit3' || code === 'KeyR') this.triggerPlayerAction('special3');
    else if (code === 'KeyF') this.triggerPlayerAction('ultimate');
    else if (code === 'KeyH') this.triggerPlayerAction('hidden_ultimate');
    else if (code === 'KeyU') this.triggerPlayerAction('duo');
  }

  private handleKeyUp(e: KeyboardEvent): void {
    const code = e.code;
    this.keys.delete(code);
    if (code === 'KeyL' || code === 'ShiftLeft' || code === 'ShiftRight') {
      this.triggerPlayerAction('guard_off');
    }
  }

  private handleResize(): void {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  private tryJump(a: FighterActor): void {
    if (a.y > 0.05 || a.state === 'attack' || a.state === 'ult' || a.state === 'hurt' || a.state === 'dodge') return;
    a.vy = 11.2;
    a.state = 'jump';
    a.guarding = false;
  }

  private tryDodge(a: FighterActor, opp: FighterActor): void {
    if (a.dodgeCooldown > 0 || a.state === 'ult' || a.state === 'defeat' || a.state === 'dodge') return;
    let dx = 0;
    let dz = 0;
    if (a.isPlayer) {
      if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) dx -= 1;
      if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) dx += 1;
      if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) dz -= 1;
      if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) dz += 1;
      if (Math.hypot(this.virtualMoveX, this.virtualMoveZ) > 0.12) {
        dx = this.virtualMoveX;
        dz = this.virtualMoveZ;
      }
    }
    const len = Math.hypot(dx, dz);
    if (len < 0.05) {
      // Back-step evade away from opponent
      const awayX = a.x - opp.x;
      const awayZ = a.z - opp.z;
      const awayLen = Math.hypot(awayX, awayZ) || 1;
      dx = awayX / awayLen;
      dz = awayZ / awayLen;
    } else {
      dx /= len;
      dz /= len;
    }
    a.guarding = false;
    a.state = 'dodge';
    a.stateTimer = 0.28;
    a.invulnTimer = 0.34;
    a.dodgeCooldown = 0.85;
    a.vx = dx * 15.5;
    a.vz = dz * 12.0;
    soundEngine.playSpecial('dash_strike');
    this.spawnSparks(a, '#38bdf8', 5);
  }

  private tryBasicAttack(a: FighterActor, heavy: boolean): void {
    if (a.state === 'attack' || a.state === 'ult' || a.state === 'hurt' || a.state === 'defeat') return;
    a.guarding = false;
    a.state = 'attack';
    a.lightStep = (a.lightStep + 1) % 3;
    a.attackDuration = heavy ? 0.42 : 0.24;
    a.stateTimer = a.attackDuration;
    a.moveHitApplied = false;
    a.activeMove = {
      id: heavy ? 'heavy' : 'light',
      name: heavy ? 'Heavy Strike' : `Combo ${a.lightStep + 1}`,
      kind: heavy ? 'heavy' : 'light',
      behavior: 'dash_strike',
      damage: heavy ? 78 : 42,
      range: heavy ? 3.2 : 2.65,
      energyCost: 0,
      cooldown: 0,
      description: '',
      color: a.def.accentHex,
    };
  }

  private tryMove(a: FighterActor, target: FighterActor, move: CharacterMove, slotIdx: number): void {
    if (a.state === 'hurt' || a.state === 'ult' || a.state === 'defeat') return;
    if (a.state === 'attack' && move.kind !== 'ultimate' && move.kind !== 'hidden_ultimate') return;
    if (slotIdx >= 0 && a.cooldowns[slotIdx] > 0) return;
    if (a.energy < move.energyCost) return;

    a.guarding = false;
    a.energy = Math.max(0, a.energy - move.energyCost);
    if (slotIdx >= 0) a.cooldowns[slotIdx] = move.cooldown;

    const isUlt = move.kind === 'ultimate' || move.kind === 'hidden_ultimate';
    a.state = isUlt ? 'ult' : 'attack';
    a.attackDuration = isUlt ? 1.05 : 0.48;
    a.stateTimer = a.attackDuration;
    a.activeMove = move;
    a.moveHitApplied = false;

    // Face opponent
    a.facing = Math.atan2(target.x - a.x, target.z - a.z);

    if (isUlt) {
      a.rageTimer = 6.0;
      this.ultimateBanner = { fighter: a.def.name, move: move.name, color: move.color };
      this.ultimateBannerTimer = 1.6;
      this.shake(0.55, 0.42);
      soundEngine.playUltimate();
      this.showDialogue(a, a.def.voice.ultLine, 2.0);
    } else {
      soundEngine.playSpecial(move.behavior);
      if (move.behavior === 'buff_rush') {
        a.rageTimer = Math.max(a.rageTimer, 3.2);
      }
      if (move.behavior === 'parry_counter') {
        a.parryWindow = 0.48;
      }
    }
  }

  private tryDuoAttack(): void {
    if (!this.player || !this.enemy) return;
    if (this.player.duoGauge < 100 || this.player.state === 'ult' || this.player.state === 'hurt') return;
    const duo = getDuoCollaboration(this.player.def.id, this.partnerDef.id);
    this.player.duoGauge = 0;
    this.player.state = 'ult';
    this.player.stateTimer = 1.25;
    this.player.attackDuration = 1.25;
    this.player.activeMove = {
      id: 'duo',
      name: duo.name,
      kind: 'duo',
      behavior: 'shockwave',
      damage: duo.damage,
      range: 13.0,
      energyCost: 0,
      cooldown: 0,
      description: duo.description,
      color: duo.color,
    };
    this.player.moveHitApplied = false;

    // Summon partner rig right alongside player!
    if (this.partnerRig) {
      this.scene.remove(this.partnerRig.root);
      this.partnerRig.dispose();
    }
    const partSkin =
      this.partnerSkinId === this.partnerDef.legendarySkin.id
        ? this.partnerDef.legendarySkin
        : this.partnerDef.defaultSkin;
    this.partnerRig = buildFighterRig(this.partnerDef, partSkin);
    this.partnerRig.root.position.set(this.player.x + 1.4, 2.5, this.player.z + 1.2);
    this.partnerRig.root.rotation.y = this.player.facing;
    this.scene.add(this.partnerRig.root);
    this.partnerTimer = 1.35;

    this.ultimateBanner = {
      fighter: `${this.player.def.name} × ${this.partnerDef.name}`,
      move: duo.name,
      color: duo.color,
    };
    this.ultimateBannerTimer = 1.9;
    this.shake(0.65, 0.55);
    soundEngine.playUltimate();
    this.showDialogue(this.player, `${duo.name}!`, 2.0);
  }

  private showDialogue(actor: FighterActor, text: string, duration = 1.9): void {
    actor.activeDialogue = text;
    actor.dialogueTimer = duration;
    soundEngine.speakCharacterLine(actor.def, text);
  }

  private shake(duration: number, strength: number): void {
    this.shakeTime = Math.max(this.shakeTime, duration);
    this.shakeStrength = Math.max(this.shakeStrength, strength);
  }

  private spawnVfx(
    kind: ActiveVfx['kind'],
    owner: FighterActor,
    target: FighterActor,
    move: CharacterMove
  ): void {
    const color = new THREE.Color(move.color);
    const mat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: kind === 'beam' ? 0.85 : 0.92,
      side: THREE.DoubleSide,
    });

    let mesh: THREE.Mesh;
    let vx = 0;
    let vy = 0;
    let vz = 0;
    let maxLife = 0.65;

    const dx = target.x - owner.x;
    const dz = target.z - owner.z;
    const len = Math.hypot(dx, dz) || 1;
    const nx = dx / len;
    const nz = dz / len;

    if (kind === 'projectile') {
      mesh = new THREE.Mesh(this.sharedGeoSphere, mat);
      mesh.position.set(owner.x + nx * 1.1, owner.y + 1.35, owner.z + nz * 1.1);
      vx = nx * 17.5;
      vz = nz * 17.5;
      maxLife = 1.25;
    } else if (kind === 'shockwave') {
      mesh = new THREE.Mesh(this.sharedGeoRing, mat);
      mesh.rotation.x = Math.PI / 2;
      mesh.position.set(owner.x, 0.25, owner.z);
      mesh.scale.setScalar(0.6);
      maxLife = 0.62;
    } else if (kind === 'beam') {
      mesh = new THREE.Mesh(this.sharedGeoBeam, mat);
      const beamLen = Math.min(move.range, 14);
      mesh.scale.set(move.kind === 'ultimate' || move.kind === 'hidden_ultimate' ? 2.1 : 1.0, beamLen, 1.0);
      mesh.position.set(owner.x + nx * (beamLen / 2 + 0.8), owner.y + 1.35, owner.z + nz * (beamLen / 2 + 0.8));
      mesh.rotation.z = Math.PI / 2;
      mesh.rotation.y = -Math.atan2(nz, nx);
      maxLife = 0.42;
    } else if (kind === 'trap') {
      mesh = new THREE.Mesh(this.sharedGeoRing, mat);
      mesh.rotation.x = Math.PI / 2;
      mesh.position.set(target.x, 0.14, target.z);
      mesh.scale.setScalar(2.0);
      maxLife = 0.85;
    } else {
      mesh = new THREE.Mesh(this.sharedGeoSpark, mat);
      mesh.position.set(target.x, target.y + 1.3, target.z);
      vx = (Math.random() - 0.5) * 9;
      vy = 2 + Math.random() * 6;
      vz = (Math.random() - 0.5) * 9;
      maxLife = 0.42;
    }

    this.scene.add(mesh);
    this.vfxList.push({
      mesh,
      kind,
      ownerIsPlayer: owner.isPlayer,
      vx,
      vy,
      vz,
      life: maxLife,
      maxLife,
      damage: move.damage,
      range: move.range,
      hitDone: kind === 'spark',
    });
  }

  private applyDamage(attacker: FighterActor, defender: FighterActor, baseDmg: number, isHeavy: boolean, isSpecial: boolean): void {
    if (defender.state === 'defeat') return;

    // God of War Evade / Dodge i-frame check
    if (defender.invulnTimer > 0) {
      defender.energy = Math.min(100, defender.energy + 10);
      this.announcement = 'EVADE!';
      this.announcementTimer = 0.55;
      this.spawnSparks(defender, '#38bdf8', 4);
      return;
    }

    // Parry window check
    if (defender.parryWindow > 0) {
      defender.energy = Math.min(100, defender.energy + 16);
      defender.duoGauge = Math.min(100, defender.duoGauge + 14);
      soundEngine.playGuard(true);
      this.spawnSparks(defender, '#fde047', 6);
      this.announcement = `${defender.def.name.toUpperCase()} PARRY!`;
      this.announcementTimer = 0.8;
      // Stagger attacker slightly
      attacker.state = 'hurt';
      attacker.stateTimer = 0.25;
      return;
    }

    const powerMult = 0.82 + attacker.def.stats.power / 160;
    const defMitigation = 0.65 + defender.def.stats.defense / 280;
    const rageMult = attacker.rageTimer > 0 ? 1.18 : 1.0;
    const bossMult = attacker.bossScaled ? 1.12 : 1.0;

    let dmg = Math.round((baseDmg * powerMult * rageMult * bossMult) / defMitigation);
    if (defender.guarding) {
      dmg = Math.round(dmg * 0.26);
      soundEngine.playGuard(false);
    } else {
      soundEngine.playHit(isHeavy || isSpecial);
      defender.state = 'hurt';
      defender.stateTimer = isHeavy || isSpecial ? 0.34 : 0.18;
      const pushDir = Math.sign(defender.x - attacker.x) || 1;
      defender.vx = pushDir * (isHeavy || isSpecial ? 7.5 : 3.2);
      if (isHeavy) defender.vy = 3.5;
    }

    defender.hp = Math.max(0, defender.hp - dmg);
    attacker.combo += 1;
    attacker.maxCombo = Math.max(attacker.maxCombo, attacker.combo);
    attacker.comboTimer = 2.4;

    const eGain = isSpecial ? 10 : isHeavy ? 14 : 9;
    attacker.energy = Math.min(100, attacker.energy + eGain);
    attacker.duoGauge = Math.min(100, attacker.duoGauge + (isHeavy ? 11 : 7));
    defender.energy = Math.min(100, defender.energy + Math.round(eGain * 0.6));
    defender.duoGauge = Math.min(100, defender.duoGauge + 5);

    this.spawnSparks(defender, attacker.def.accentHex, isHeavy || isSpecial ? 10 : 5);
    if (isHeavy || isSpecial) {
      this.hitstopTimer = 0.045;
      this.shake(0.22, 0.22);
      this.hitFlash = defender.isPlayer ? 0.35 : 0.22;
    }

    if (defender.hp <= 0) {
      this.handleKo(attacker, defender);
    }
  }

  private spawnSparks(target: FighterActor, color: string, count: number): void {
    const fakeMove: CharacterMove = {
      id: 'spark',
      name: '',
      kind: 'light',
      behavior: 'projectile',
      damage: 0,
      range: 0,
      energyCost: 0,
      cooldown: 0,
      description: '',
      color,
    };
    for (let i = 0; i < count; i++) {
      this.spawnVfx('spark', target, target, fakeMove);
    }
  }

  private handleKo(winner: FighterActor, loser: FighterActor): void {
    if (this.phase === 'ko' || this.phase === 'victory' || this.phase === 'defeat') return;
    this.phase = 'ko';
    this.koTimer = 2.3;
    winner.state = 'victory';
    loser.state = 'defeat';
    this.announcement = 'K.O.!';
    this.announcementTimer = 2.2;
    this.shake(0.55, 0.45);
    soundEngine.playKoBell();
    this.showDialogue(winner, winner.def.voice.winLine, 2.2);
    this.emitHud(true);
  }

  private updateActor(a: FighterActor, opp: FighterActor, dt: number): void {
    // Timers
    for (let i = 0; i < 3; i++) a.cooldowns[i] = Math.max(0, a.cooldowns[i] - dt);
    if (a.parryWindow > 0) a.parryWindow -= dt;
    if (a.invulnTimer > 0) a.invulnTimer -= dt;
    if (a.dodgeCooldown > 0) a.dodgeCooldown -= dt;
    if (a.rageTimer > 0) a.rageTimer -= dt;
    if (a.dialogueTimer > 0) {
      a.dialogueTimer -= dt;
      if (a.dialogueTimer <= 0) a.activeDialogue = null;
    }
    if (a.comboTimer > 0) {
      a.comboTimer -= dt;
      if (a.comboTimer <= 0) a.combo = 0;
    }

    // Player movement input (keyboard + Free Fire virtual analog joystick)
    let moveX = 0;
    let moveZ = 0;
    if (this.phase === 'fighting' && a.isPlayer) {
      if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) moveX -= 1;
      if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) moveX += 1;
      if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) moveZ -= 1;
      if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) moveZ += 1;
      if (Math.hypot(this.virtualMoveX, this.virtualMoveZ) > 0.08) {
        moveX = this.virtualMoveX;
        moveZ = this.virtualMoveZ;
      }
    } else if (this.phase === 'fighting' && !a.isPlayer) {
      const aiMove = this.computeAi(a, opp, dt);
      moveX = aiMove.x;
      moveZ = aiMove.z;
    }

    const canMove = a.state === 'idle' || a.state === 'walk' || a.state === 'jump';
    const speed = (5.4 + (a.def.stats.speed / 100) * 4.0) * (a.rageTimer > 0 ? 1.22 : 1.0);
    if (canMove) {
      const len = Math.hypot(moveX, moveZ);
      if (len > 0.01) {
        a.vx = THREE.MathUtils.damp(a.vx, (moveX / len) * speed, 14, dt);
        a.vz = THREE.MathUtils.damp(a.vz, (moveZ / len) * speed * 0.72, 14, dt);
        if (a.y <= 0.02) a.state = 'walk';
      } else {
        a.vx = THREE.MathUtils.damp(a.vx, 0, 12, dt);
        a.vz = THREE.MathUtils.damp(a.vz, 0, 12, dt);
        if (a.y <= 0.02 && a.state === 'walk') a.state = 'idle';
      }
      // Always gently face opponent when moving neutrally
      const targetAngle = Math.atan2(opp.x - a.x, opp.z - a.z);
      a.facing = targetAngle;
    } else {
      a.vx = THREE.MathUtils.damp(a.vx, 0, 9, dt);
      a.vz = THREE.MathUtils.damp(a.vz, 0, 9, dt);
    }

    // Active attack / special execution
    if ((a.state === 'attack' || a.state === 'ult') && a.activeMove) {
      a.stateTimer -= dt;
      const progress = 1 - a.stateTimer / (a.attackDuration || 0.3);
      if (a.activeMove.behavior === 'dash_strike' || a.activeMove.behavior === 'buff_rush' || a.activeMove.behavior === 'flurry') {
        if (progress < 0.55) {
          const dirX = Math.sin(a.facing);
          const dirZ = Math.cos(a.facing);
          const lunge = a.activeMove.kind === 'light' ? 6 : 13.5;
          a.vx = dirX * lunge;
          a.vz = dirZ * lunge * 0.6;
        }
      }
      if (!a.moveHitApplied && progress >= 0.36) {
        a.moveHitApplied = true;
        this.executeMoveImpact(a, opp, a.activeMove);
      }
      if (a.stateTimer <= 0) {
        a.state = 'idle';
        a.activeMove = null;
      }
    } else if (a.state === 'hurt' || a.state === 'dodge') {
      a.stateTimer -= dt;
      if (a.stateTimer <= 0) a.state = 'idle';
    }

    // Physics & circular stadium boundary
    a.vy -= 28 * dt;
    a.x += a.vx * dt;
    a.y += a.vy * dt;
    a.z += a.vz * dt;
    if (a.y <= 0) {
      a.y = 0;
      a.vy = 0;
      if (a.state === 'jump') a.state = 'idle';
    }

    const distCenter = Math.hypot(a.x, a.z);
    if (distCenter > 10.6) {
      const s = 10.6 / distCenter;
      a.x *= s;
      a.z *= s;
    }

    // Subtle body separation
    const dx = opp.x - a.x;
    const dz = opp.z - a.z;
    const sep = Math.hypot(dx, dz);
    if (sep < 1.1 && sep > 0.001) {
      const push = (1.1 - sep) * 0.5;
      a.x -= (dx / sep) * push;
      a.z -= (dz / sep) * push;
    }

    // Passive energy trickle
    if (this.phase === 'fighting') {
      a.energy = Math.min(100, a.energy + (1.6 + a.def.stats.energy / 50) * dt);
      a.duoGauge = Math.min(100, a.duoGauge + 2.2 * dt);
    }

    // Sync transform + procedural animations
    a.rig.root.position.set(a.x, a.y, a.z);
    a.rig.root.rotation.y = a.facing;
    a.rig.contactShadow.position.y = -a.y + 0.025;
    a.rig.contactShadow.scale.setScalar(Math.max(0.45, 1 - a.y * 0.14));
    a.rig.accentMat.emissiveIntensity = a.rageTimer > 0 ? 1.4 : a.skinId === a.def.legendarySkin.id ? 0.65 : 0.3;
    a.rig.auraRing.rotation.z += dt * (a.rageTimer > 0 ? 4.5 : 1.0);
    a.rig.auraRing.scale.setScalar(a.rageTimer > 0 ? 1.25 + Math.sin(this.clockElapsed * 12) * 0.1 : 1.0);
    this.animateRig(a.rig, a.def.stance, a.state, this.clockElapsed, a.attackDuration > 0 ? 1 - Math.max(0, a.stateTimer) / a.attackDuration : 0, a.lightStep);
  }

  private executeMoveImpact(attacker: FighterActor, defender: FighterActor, move: CharacterMove): void {
    const dist = Math.hypot(defender.x - attacker.x, defender.z - attacker.z);
    const isSpecial = move.kind !== 'light' && move.kind !== 'heavy';

    if (move.behavior === 'projectile') {
      this.spawnVfx('projectile', attacker, defender, move);
    } else if (move.behavior === 'beam') {
      this.spawnVfx('beam', attacker, defender, move);
      if (dist <= move.range) {
        this.applyDamage(attacker, defender, move.damage, true, true);
      }
    } else if (move.behavior === 'shockwave' || move.behavior === 'trap') {
      this.spawnVfx(move.behavior, attacker, defender, move);
      if (dist <= move.range) {
        this.applyDamage(attacker, defender, move.damage, true, true);
      }
    } else {
      // Melee / dash / uppercut / flurry / parry_counter
      if (dist <= move.range) {
        this.applyDamage(attacker, defender, move.damage, move.kind === 'heavy' || isSpecial, isSpecial);
      }
    }
  }

  private computeAi(ai: FighterActor, player: FighterActor, dt: number): { x: number; z: number } {
    ai.aiThinkTimer -= dt;
    const dx = player.x - ai.x;
    const dz = player.z - ai.z;
    const dist = Math.hypot(dx, dz) || 1;
    const diffBoost = this.mode === 'boss' ? 1.35 : this.mode === 'survival' ? Math.min(1.4, 0.88 + this.survivalWave * 0.08) : 1.0;

    if (ai.aiThinkTimer <= 0) {
      ai.aiThinkTimer = (0.35 + Math.random() * 0.35) / diffBoost;
      ai.guarding = false;
      if (ai.state === 'guard') ai.state = 'idle';

      // Decide ultimate
      if (ai.energy >= 100 && dist < ai.def.ultimate.range * 0.85 && Math.random() < 0.6 * diffBoost) {
        this.tryMove(ai, player, ai.def.ultimate, -1);
        return { x: 0, z: 0 };
      }

      // Decide special
      if (Math.random() < 0.35 * diffBoost) {
        const sIdx = Math.floor(Math.random() * 3);
        const s = ai.def.specials[sIdx];
        if (ai.energy >= s.energyCost && ai.cooldowns[sIdx] <= 0 && dist <= s.range) {
          this.tryMove(ai, player, s, sIdx);
          return { x: 0, z: 0 };
        }
      }

      if (dist < 2.9 && Math.random() < 0.65) {
        this.tryBasicAttack(ai, Math.random() < 0.38);
        return { x: 0, z: 0 };
      }

      if (player.state === 'attack' && dist < 3.6 && Math.random() < 0.32 * diffBoost) {
        ai.guarding = true;
        ai.state = 'guard';
        ai.parryWindow = 0.14;
        return { x: 0, z: 0 };
      }

      if (dist > 4.2) ai.aiGoal = 'approach';
      else if (dist < 2.0 && Math.random() < 0.3) ai.aiGoal = 'retreat';
      else ai.aiGoal = 'circle';
    }

    if (ai.aiGoal === 'approach') return { x: dx / dist, z: dz / dist };
    if (ai.aiGoal === 'retreat') return { x: -dx / dist, z: -dz / dist };
    return { x: -dz / dist * 0.7, z: dx / dist * 0.7 };
  }

  private animateRig(
    rig: FighterRig,
    stance: CharacterDef['stance'],
    state: FighterState,
    t: number,
    atkProgress: number,
    lightStep: number
  ): void {
    const bob = Math.sin(t * (stance === 'kicker' || stance === 'alert' ? 4.8 : 3.2)) * 0.04;
    rig.hips.position.y = 0.96 + bob;
    rig.torso.rotation.set(0, 0, 0);
    rig.head.rotation.set(0, 0, 0);
    rig.leftArm.rotation.set(0, 0, 0);
    rig.rightArm.rotation.set(0, 0, 0);
    rig.leftForearm.rotation.set(0, 0, 0);
    rig.rightForearm.rotation.set(0, 0, 0);
    rig.leftLeg.rotation.set(0, 0, 0);
    rig.rightLeg.rotation.set(0, 0, 0);
    rig.leftShin.rotation.set(0, 0, 0);
    rig.rightShin.rotation.set(0, 0, 0);

    if (state === 'idle') {
      // Unique personality stances
      if (stance === 'swagger' || stance === 'boss') {
        rig.torso.rotation.x = -0.06;
        rig.leftArm.rotation.set(-0.2, 0, -0.35);
        rig.rightArm.rotation.set(-0.25, 0, 0.32);
        rig.leftForearm.rotation.x = -0.6;
        rig.rightForearm.rotation.x = -0.5;
      } else if (stance === 'groove' || stance === 'bass') {
        rig.hips.position.y = 0.94 + Math.sin(t * 6.0) * 0.07;
        rig.torso.rotation.x = 0.1 + Math.sin(t * 3.0) * 0.05;
        rig.leftArm.rotation.set(-0.7, 0, -0.25);
        rig.rightArm.rotation.set(-0.85, 0, 0.25);
        rig.leftForearm.rotation.x = -1.1;
        rig.rightForearm.rotation.x = -1.1;
      } else if (stance === 'kicker') {
        rig.torso.rotation.y = 0.3;
        rig.leftArm.rotation.set(-0.85, 0, -0.3);
        rig.rightArm.rotation.set(-0.65, 0, 0.3);
        rig.rightLeg.rotation.x = -0.18;
      } else {
        // Alert boxer / tactical / witty / phantom
        rig.torso.rotation.x = 0.1;
        rig.leftArm.rotation.set(-0.95 + Math.sin(t * 4) * 0.08, 0, -0.22);
        rig.rightArm.rotation.set(-1.05 - Math.sin(t * 4) * 0.08, 0, 0.22);
        rig.leftForearm.rotation.x = -1.2;
        rig.rightForearm.rotation.x = -1.25;
      }
      rig.leftLeg.rotation.x = 0.12;
      rig.rightLeg.rotation.x = -0.12;
    } else if (state === 'walk') {
      const s = Math.sin(t * 11);
      rig.hips.position.y = 0.95 + Math.abs(s) * 0.07;
      rig.torso.rotation.x = 0.18;
      rig.leftLeg.rotation.x = s * 0.58;
      rig.rightLeg.rotation.x = -s * 0.58;
      rig.leftArm.rotation.x = -s * 0.5 - 0.3;
      rig.rightArm.rotation.x = s * 0.5 - 0.3;
      rig.leftForearm.rotation.x = -0.8;
      rig.rightForearm.rotation.x = -0.8;
    } else if (state === 'jump') {
      rig.leftLeg.rotation.x = -0.45;
      rig.rightLeg.rotation.x = 0.35;
      rig.leftShin.rotation.x = 0.7;
      rig.rightShin.rotation.x = 0.4;
      rig.leftArm.rotation.x = -1.6;
      rig.rightArm.rotation.x = -1.6;
    } else if (state === 'dodge') {
      rig.hips.position.y = 0.68;
      rig.torso.rotation.x = 0.58;
      rig.leftArm.rotation.set(-0.9, 0, -0.45);
      rig.rightArm.rotation.set(-0.9, 0, 0.45);
      rig.leftLeg.rotation.x = -0.65;
      rig.rightLeg.rotation.x = 0.45;
    } else if (state === 'guard') {
      rig.torso.rotation.x = 0.16;
      rig.leftArm.rotation.set(-1.35, 0.3, -0.25);
      rig.rightArm.rotation.set(-1.35, -0.3, 0.25);
      rig.leftForearm.rotation.x = -1.1;
      rig.rightForearm.rotation.x = -1.1;
    } else if (state === 'attack') {
      const snap = Math.sin(atkProgress * Math.PI);
      if (lightStep === 2 || stance === 'kicker') {
        rig.torso.rotation.x = -0.22 * snap;
        rig.rightLeg.rotation.x = -1.45 * snap;
        rig.leftArm.rotation.x = -0.8;
      } else {
        rig.torso.rotation.y = (lightStep % 2 === 0 ? -0.55 : 0.55) * snap;
        const mainArm = lightStep % 2 === 0 ? rig.rightArm : rig.leftArm;
        mainArm.rotation.x = -1.6 * snap;
        rig.torso.rotation.x = 0.26 * snap;
      }
    } else if (state === 'ult') {
      const pulse = Math.sin(atkProgress * Math.PI);
      rig.hips.position.y = 0.96 + pulse * 0.45;
      rig.leftArm.rotation.set(-2.3 * pulse, 0, -0.5);
      rig.rightArm.rotation.set(-2.3 * pulse, 0, 0.5);
      rig.torso.rotation.x = -0.2 * pulse;
    } else if (state === 'hurt') {
      rig.torso.rotation.x = -0.38;
      rig.head.rotation.x = -0.25;
      rig.leftArm.rotation.set(-0.6, 0, -0.5);
      rig.rightArm.rotation.set(-0.6, 0, 0.5);
    } else if (state === 'victory') {
      rig.hips.position.y = 0.96 + Math.abs(Math.sin(t * 5.2)) * 0.14;
      rig.rightArm.rotation.set(-2.55, 0, 0.35);
      rig.leftArm.rotation.set(-1.1, 0, -0.45);
      rig.torso.rotation.x = -0.1;
    } else if (state === 'defeat') {
      rig.hips.position.y = 0.42;
      rig.torso.rotation.x = 1.2;
      rig.head.rotation.x = 0.4;
      rig.leftLeg.rotation.x = -1.2;
      rig.rightLeg.rotation.x = -1.2;
      rig.leftArm.rotation.x = 0.5;
      rig.rightArm.rotation.x = 0.5;
    }
  }

  private updateVfx(dt: number): void {
    for (let i = this.vfxList.length - 1; i >= 0; i--) {
      const v = this.vfxList[i];
      v.life -= dt;
      const ratio = 1 - Math.max(0, v.life) / v.maxLife;
      const mat = v.mesh.material as THREE.MeshBasicMaterial;
      if (v.kind === 'projectile') {
        v.mesh.position.x += v.vx * dt;
        v.mesh.position.z += v.vz * dt;
        const target = v.ownerIsPlayer ? this.enemy : this.player;
        const owner = v.ownerIsPlayer ? this.player : this.enemy;
        if (!v.hitDone && target && owner) {
          const d = Math.hypot(v.mesh.position.x - target.x, v.mesh.position.z - target.z);
          if (d < 1.25) {
            v.hitDone = true;
            this.applyDamage(owner, target, v.damage, false, true);
            v.life = 0;
          }
        }
      } else if (v.kind === 'shockwave') {
        v.mesh.scale.setScalar(0.6 + ratio * Math.min(v.range * 0.9, 10));
        mat.opacity = 1 - ratio;
      } else if (v.kind === 'beam') {
        mat.opacity = 1 - ratio;
      } else if (v.kind === 'trap') {
        v.mesh.scale.setScalar(2.2 - ratio * 1.1);
        mat.opacity = 0.85 * (1 - ratio);
      } else if (v.kind === 'spark') {
        v.mesh.position.x += v.vx * dt;
        v.mesh.position.y += v.vy * dt;
        v.mesh.position.z += v.vz * dt;
        v.vy -= 14 * dt;
        mat.opacity = 1 - ratio;
      }

      if (v.life <= 0) {
        this.scene.remove(v.mesh);
        mat.dispose();
        this.vfxList.splice(i, 1);
      }
    }
  }

  private emitHud(force = false): void {
    if (!force && this.hudEmitAccum < 0.05) return;
    this.hudEmitAccum = 0;
    if (!this.player || !this.enemy) return;

    const duo = getDuoCollaboration(this.player.def.id, this.partnerDef.id);
    this.callbacks.onHudUpdate({
      phase: this.phase,
      timer: Math.ceil(this.matchTimer),
      roundLabel: this.roundLabel,
      mode: this.mode,
      survivalWave: this.survivalWave,
      announcement: this.announcementTimer > 0 ? this.announcement : null,
      duoName: duo.name,
      hitFlash: this.hitFlash,
      ultimateBanner: this.ultimateBannerTimer > 0 ? this.ultimateBanner : null,
      player: {
        id: this.player.def.id,
        name: this.player.def.name,
        hp: this.player.hp,
        maxHp: this.player.maxHp,
        energy: Math.round(this.player.energy),
        duoGauge: Math.round(this.player.duoGauge),
        combo: this.player.combo,
        guarding: this.player.guarding,
        rageActive: this.player.rageTimer > 0,
        hiddenUltReady: this.player.hiddenUltUnlocked && this.player.hp <= this.player.maxHp * 0.45 && this.player.energy >= 100,
        activeDialogue: this.player.activeDialogue,
        cooldowns: [...this.player.cooldowns] as [number, number, number],
        stateLabel: this.player.state,
      },
      enemy: {
        id: this.enemy.def.id,
        name: this.enemy.def.name,
        hp: this.enemy.hp,
        maxHp: this.enemy.maxHp,
        energy: Math.round(this.enemy.energy),
        duoGauge: Math.round(this.enemy.duoGauge),
        combo: this.enemy.combo,
        guarding: this.enemy.guarding,
        rageActive: this.enemy.rageTimer > 0,
        hiddenUltReady: false,
        activeDialogue: this.enemy.activeDialogue,
        cooldowns: [...this.enemy.cooldowns] as [number, number, number],
        stateLabel: this.enemy.state,
      },
    });
  }

  private updateArenaAmbience(dt: number): void {
    if (!this.arena) return;
    this.arena.bannerTex.offset.x += dt * 0.03;
    const pData = this.arena.particleData;
    for (let i = 0; i < pData.length; i++) {
      const p = pData[i];
      p.y += p.speed * dt;
      if (p.y > 11.5) p.y = 0.6;
      const sway = Math.sin(this.clockElapsed * 1.1 + p.phase) * 0.4;
      _dummy.position.set(p.x + sway, p.y, p.z + Math.cos(this.clockElapsed * 0.8 + p.phase) * 0.3);
      _dummy.rotation.set(this.clockElapsed + i, this.clockElapsed * 0.7, 0);
      _dummy.scale.setScalar(0.65 + Math.sin(this.clockElapsed * 2.5 + p.phase) * 0.3);
      _dummy.updateMatrix();
      this.arena.particles.setMatrixAt(i, _dummy.matrix);
    }
    this.arena.particles.instanceMatrix.needsUpdate = true;
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl.fenceSync) {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick = (): void => {
    if (this.disposed) return;
    const now = performance.now();
    const rawDt = (now - this.lastTime) / 1000;
    this.lastTime = now;
    const dt = Math.min(rawDt, 0.05);
    this.clockElapsed += dt;

    this.updateArenaAmbience(dt);

    if (this.viewMode === 'title') {
      const ang = this.clockElapsed * 0.16;
      _camTargetPos.set(Math.sin(ang) * 11.2, 4.2 + Math.sin(ang * 0.7) * 0.6, Math.cos(ang) * 11.2);
      _camTargetLook.set(0, 1.35, 0);
      this.camera.position.lerp(_camTargetPos, 1 - Math.exp(-3.5 * dt));
      _camCurrentLook.lerp(_camTargetLook, 1 - Math.exp(-4.0 * dt));
      this.camera.lookAt(_camCurrentLook);
      if (this.player) this.animateRig(this.player.rig, this.player.def.stance, 'idle', this.clockElapsed, 0, 0);
      if (this.enemy) this.animateRig(this.enemy.rig, this.enemy.def.stance, 'idle', this.clockElapsed, 0, 0);
    } else if (this.viewMode === 'showcase' && this.showcaseRig) {
      this.showcaseTimer += dt;
      // Rotate slowly with playful showcase taunt wave on selection
      this.showcaseRig.root.rotation.y = Math.sin(this.clockElapsed * 0.55) * 0.65;
      const state: FighterState = this.showcaseTimer < 1.3 ? 'victory' : 'idle';
      this.animateRig(this.showcaseRig, this.showcaseDef.stance, state, this.clockElapsed, 0, 0);
      this.showcaseRig.auraRing.rotation.z += dt * 1.4;

      _camTargetPos.set(1.4, 2.15, 5.2);
      _camTargetLook.set(0.7, 1.15, 0);
      this.camera.position.lerp(_camTargetPos, 1 - Math.exp(-5.0 * dt));
      _camCurrentLook.lerp(_camTargetLook, 1 - Math.exp(-6.0 * dt));
      this.camera.lookAt(_camCurrentLook);
    } else if (this.viewMode === 'fight' && this.player && this.enemy) {
      if (this.hitFlash > 0) this.hitFlash = Math.max(0, this.hitFlash - dt * 1.8);
      if (this.announcementTimer > 0) this.announcementTimer -= dt;
      if (this.ultimateBannerTimer > 0) this.ultimateBannerTimer -= dt;

      if (this.phase === 'paused') {
        // Keep rendering paused scene softly
      } else if (this.hitstopTimer > 0) {
        this.hitstopTimer -= dt;
      } else {
        if (this.phase === 'intro') {
          this.introTimer -= dt;
          if (this.introTimer <= 0) {
            this.phase = 'fighting';
            this.announcement = 'FIGHT!';
            this.announcementTimer = 0.85;
            soundEngine.playUiClick(true);
          }
        } else if (this.phase === 'fighting') {
          this.elapsedMatchTime += dt;
          this.matchTimer = Math.max(0, this.matchTimer - dt);
          if (this.matchTimer <= 0) {
            const pWins = this.player.hp >= this.enemy.hp;
            this.handleKo(pWins ? this.player : this.enemy, pWins ? this.enemy : this.player);
          }
        } else if (this.phase === 'ko') {
          this.koTimer -= dt;
          if (this.koTimer <= 0) {
            const won = this.enemy.hp <= 0 || (this.matchTimer <= 0 && this.player.hp >= this.enemy.hp);
            this.phase = won ? 'victory' : 'defeat';
            const dialog = won ? this.player.def.voice.winLine : this.player.def.voice.defeatLine;
            this.callbacks.onMatchFinish(won, {
              durationSec: Math.max(1, Math.round(this.elapsedMatchTime)),
              maxCombo: this.player.maxCombo,
              remainingHpPct: Math.round((this.player.hp / this.player.maxHp) * 100),
              dialogue: dialog,
            });
          }
        }

        this.updateActor(this.player, this.enemy, dt);
        this.updateActor(this.enemy, this.player, dt);
        this.updateVfx(dt);

        // Partner summon animation
        if (this.partnerRig && this.partnerTimer > 0) {
          this.partnerTimer -= dt;
          this.partnerRig.root.position.y = Math.max(0, this.partnerRig.root.position.y - dt * 10);
          this.animateRig(this.partnerRig, this.partnerDef.stance, 'ult', this.clockElapsed, 0.5, 0);
          if (this.partnerTimer <= 0) {
            this.scene.remove(this.partnerRig.root);
            this.partnerRig.dispose();
            this.partnerRig = null;
          }
        }
      }

      // Dynamic fighting camera with smooth exponential damping
      _vA.set(this.player.x, this.player.y, this.player.z);
      _vB.set(this.enemy.x, this.enemy.y, this.enemy.z);
      const midX = (_vA.x + _vB.x) * 0.5;
      const midZ = (_vA.z + _vB.z) * 0.5;
      const sep = _vA.distanceTo(_vB);
      const camDist = THREE.MathUtils.clamp(7.2 + sep * 0.72, 7.6, 15.2);

      let camX = midX;
      let camY = 3.25 + sep * 0.14;
      let camZ = midZ + camDist;

      if (this.ultimateBannerTimer > 0.6) {
        camDist > 10 && (camZ = midZ + 7.4);
        camY = 2.6;
      }
      if (this.shakeTime > 0) {
        this.shakeTime -= dt;
        camX += (Math.random() - 0.5) * this.shakeStrength;
        camY += (Math.random() - 0.5) * this.shakeStrength;
      }

      _camTargetPos.set(camX, camY, camZ);
      _camTargetLook.set(midX, 1.35, midZ);
      this.camera.position.lerp(_camTargetPos, 1 - Math.exp(-5.5 * dt));
      _camCurrentLook.lerp(_camTargetLook, 1 - Math.exp(-7.5 * dt));
      this.camera.lookAt(_camCurrentLook);

      this.hudEmitAccum += dt;
      this.emitHud(false);
    }

    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    window.removeEventListener('keydown', this.boundKeyDown);
    window.removeEventListener('keyup', this.boundKeyUp);
    window.removeEventListener('resize', this.boundResize);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.boundContextLost);
    this.clearCombatObjects();
    if (this.arena) this.arena.dispose();
    this.sharedGeoSphere.dispose();
    this.sharedGeoRing.dispose();
    this.sharedGeoBeam.dispose();
    this.sharedGeoSpark.dispose();
    this.pmrem.dispose();
    this.renderer.dispose();
  }
}
