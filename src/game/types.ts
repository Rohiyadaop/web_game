export type CharacterId =
  | 'scout'
  | 'elvish'
  | 'yungdsa'
  | 'quazi'
  | 'lovegill'
  | 'munawar'
  | 'abhishek'
  | 'mcstan'
  | 'kalashadow'
  | 'apexlegend';

export type GameScreen =
  | 'title'
  | 'select'
  | 'tournament'
  | 'dashboard'
  | 'fight'
  | 'result'
  | 'secrets';

export type GameMode =
  | 'quick'
  | 'random'
  | 'boss'
  | 'survival'
  | 'championship';

export type ArenaThemeId = 'dusk' | 'stadium' | 'championship';

export type MoveKind = 'light' | 'heavy' | 'special1' | 'special2' | 'special3' | 'ultimate' | 'hidden_ultimate' | 'duo';

export type SpecialBehavior = 'projectile' | 'dash_strike' | 'beam' | 'shockwave' | 'parry_counter' | 'trap' | 'uppercut' | 'buff_rush' | 'flurry';

export interface CharacterMove {
  id: string;
  name: string;
  kind: MoveKind;
  behavior: SpecialBehavior;
  damage: number;
  range: number;
  energyCost: number;
  cooldown: number;
  description: string;
  color: string;
}

export interface CharacterSkin {
  id: string;
  name: string;
  primary: string;
  secondary: string;
  accent: string;
  metal: string;
  trimEmissive: string;
  isLegendary: boolean;
  unlockRequirement: string;
}

export interface CharacterVisualSpec {
  skinTone: string;
  hairStyle: 'spiked' | 'swept' | 'dreads' | 'quiff' | 'athletic' | 'curls' | 'undercut' | 'beaded_dreads' | 'hooded' | 'crowned';
  hairColor: string;
  outfitStyle: 'esports_jacket' | 'kurta_jacket' | 'street_bomber' | 'tactical_trench' | 'combat_vest' | 'stage_blazer' | 'varsity_brawler' | 'oversized_hoodie' | 'phantom_armor' | 'royal_armor';
  accessory: 'visor_headset' | 'aviators' | 'chains_bandana' | 'glasses' | 'headband_glow' | 'stage_mic' | 'ragetape' | 'shades_chains' | 'mask_scarf' | 'crown_cape';
  heightScale: number;
  buildScale: number;
  propType: 'sniper_gauntlet' | 'royal_bangle' | 'mic_knuckles' | 'blade_bracers' | 'blazing_greaves' | 'wireless_mic' | 'magma_fists' | 'speaker_gauntlets' | 'shadow_blades' | 'golden_trident';
}

export interface CharacterVoiceSpec {
  pitch: number;
  rate: number;
  synthRootHz: number;
  catchphrase: string;
  selectLine: string;
  winLine: string;
  defeatLine: string;
  ultLine: string;
}

export interface CharacterMusicSpec {
  bpm: number;
  rootMidi: number;
  scale: number[];
  style: 'synth' | 'dhol' | 'trap' | 'sitar' | 'rock' | 'funk' | 'brass' | 'sub808' | 'shadow' | 'royal';
}

export interface CharacterStats {
  hp: number;       // 0-100 display scale (maps to 950-1150 real HP)
  speed: number;    // 0-100 display scale
  power: number;    // 0-100 display scale
  defense: number;  // 0-100 display scale
  energy: number;   // 0-100 display scale
}

export interface CharacterDef {
  id: CharacterId;
  name: string;
  title: string;
  archetype: string;
  bio: string;
  isSecret?: boolean;
  secretHint?: string;
  stats: CharacterStats;
  visual: CharacterVisualSpec;
  defaultSkin: CharacterSkin;
  legendarySkin: CharacterSkin;
  specials: [CharacterMove, CharacterMove, CharacterMove];
  ultimate: CharacterMove;
  hiddenUltimate: CharacterMove;
  voice: CharacterVoiceSpec;
  music: CharacterMusicSpec;
  stance: 'alert' | 'swagger' | 'groove' | 'tactical' | 'kicker' | 'witty' | 'boxer' | 'bass' | 'phantom' | 'boss';
  accentHex: string;
}

export interface DuoCollaboration {
  pair: [CharacterId, CharacterId];
  name: string;
  description: string;
  color: string;
  damage: number;
  energyBonus: number;
}

export interface SavedProgress {
  unlockedCharacters: CharacterId[];
  unlockedSkins: string[];
  unlockedHiddenUltimates: CharacterId[];
  wins: number;
  tournamentChampionships: number;
  bestSurvivalStreak: number;
  bossDefeated: boolean;
  secretCodeEntered: boolean;
  perCharWins: Record<string, number>;
  musicVolume: number;
  sfxVolume: number;
  voiceEnabled: boolean;
}

export interface FighterHudSnapshot {
  id: CharacterId;
  name: string;
  hp: number;
  maxHp: number;
  energy: number;
  duoGauge: number;
  combo: number;
  guarding: boolean;
  rageActive: boolean;
  hiddenUltReady: boolean;
  activeDialogue: string | null;
  cooldowns: [number, number, number];
  stateLabel: string;
}

export interface MatchHudSnapshot {
  phase: 'intro' | 'fighting' | 'ko' | 'paused' | 'victory' | 'defeat';
  timer: number;
  roundLabel: string;
  mode: GameMode;
  survivalWave: number;
  announcement: string | null;
  player: FighterHudSnapshot;
  enemy: FighterHudSnapshot;
  duoName: string;
  hitFlash: number;
  ultimateBanner: { fighter: string; move: string; color: string } | null;
}

export interface TournamentMatch {
  id: string;
  roundKey: 'qualifier' | 'pre_quarter' | 'quarter' | 'semi' | 'grand_final';
  roundNumber: number;
  roundName: string;
  points: number;
  opponentId: CharacterId;
  opponentCollegeId: string;
  arena: ArenaThemeId;
  completed: boolean;
  won: boolean;
}

export interface MatchResultSummary {
  matchId: string;
  won: boolean;
  mode: GameMode;
  roundKey: 'qualifier' | 'pre_quarter' | 'quarter' | 'semi' | 'grand_final';
  roundNumber: number;
  roundTitle: string;
  pointsEarned: number;
  collegeId: string;
  collegeName: string;
  opponentCollegeId: string;
  opponentCollegeName: string;
  playerId: CharacterId;
  partnerId: CharacterId;
  opponentId: CharacterId;
  durationSec: number;
  maxCombo: number;
  remainingHpPct: number;
  survivalWave: number;
  newUnlocks: string[];
  dialogue: string;
  tournamentAdvanced: boolean;
  championCrowned: boolean;
  syncedToCloud: boolean;
}

export interface ArenaTheme {
  id: ArenaThemeId;
  name: string;
  subtitle: string;
  skyTop: string;
  skyBottom: string;
  fogColor: string;
  fogDensity: number;
  floorColor: string;
  ringAccent: string;
  keyLightColor: string;
  keyLightIntensity: number;
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  rimColor: string;
  rimIntensity: number;
}
