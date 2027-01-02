import { ArenaThemeId, CharacterId } from './types';

export type ChampionshipRoundKey =
  | 'qualifier'
  | 'pre_quarter'
  | 'quarter'
  | 'semi'
  | 'grand_final';

export interface ChampionshipRoundDef {
  key: ChampionshipRoundKey;
  number: number;
  title: string;
  shortLabel: string;
  points: number;
  arena: ArenaThemeId;
  accentHex: string;
  description: string;
}

export const CHAMPIONSHIP_ROUNDS: ChampionshipRoundDef[] = [
  {
    key: 'qualifier',
    number: 1,
    title: 'Qualifier Round',
    shortLabel: 'Q1',
    points: 10,
    arena: 'dusk',
    accentHex: '#38bdf8',
    description: 'Open bracket entry battle. Prove your college belongs on the main stage.',
  },
  {
    key: 'pre_quarter',
    number: 2,
    title: 'Pre-Quarter Final',
    shortLabel: 'PQ',
    points: 15,
    arena: 'dusk',
    accentHex: '#818cf8',
    description: 'Knockout intensity rises as rival campus champions clash.',
  },
  {
    key: 'quarter',
    number: 3,
    title: 'Quarter Final',
    shortLabel: 'QF',
    points: 20,
    arena: 'stadium',
    accentHex: '#a855f7',
    description: 'Top-eight arena spotlight. Every combo swings the college tally.',
  },
  {
    key: 'semi',
    number: 4,
    title: 'Semi Final',
    shortLabel: 'SF',
    points: 30,
    arena: 'stadium',
    accentHex: '#f59e0b',
    description: 'One step from glory. High-stakes matchup under full stadium lights.',
  },
  {
    key: 'grand_final',
    number: 5,
    title: 'Grand Final',
    shortLabel: 'GF',
    points: 50,
    arena: 'championship',
    accentHex: '#facc15',
    description: 'Championship decider for the crown and +50 college points.',
  },
];

export const ROUND_BY_KEY: Record<ChampionshipRoundKey, ChampionshipRoundDef> = CHAMPIONSHIP_ROUNDS.reduce(
  (acc, r) => {
    acc[r.key] = r;
    return acc;
  },
  {} as Record<ChampionshipRoundKey, ChampionshipRoundDef>
);

export const ROUND_POINTS: Record<ChampionshipRoundKey, number> = {
  qualifier: 10,
  pre_quarter: 15,
  quarter: 20,
  semi: 30,
  grand_final: 50,
};

export interface CollegeCatalogItem {
  id: string;
  name: string;
  shortCode: string;
  city: string;
  accentHex: string;
  rivalCharId: CharacterId;
}

export const COLLEGES_CATALOG: CollegeCatalogItem[] = [
  { id: 'iit_bombay', name: 'IIT Bombay', shortCode: 'IITB', city: 'Mumbai', accentHex: '#38bdf8', rivalCharId: 'scout' },
  { id: 'iit_delhi', name: 'IIT Delhi', shortCode: 'IITD', city: 'New Delhi', accentHex: '#a855f7', rivalCharId: 'elvish' },
  { id: 'iit_madras', name: 'IIT Madras', shortCode: 'IITM', city: 'Chennai', accentHex: '#f59e0b', rivalCharId: 'quazi' },
  { id: 'iit_kanpur', name: 'IIT Kanpur', shortCode: 'IITK', city: 'Kanpur', accentHex: '#6366f1', rivalCharId: 'munawar' },
  { id: 'iit_kharagpur', name: 'IIT Kharagpur', shortCode: 'IITKGP', city: 'Kharagpur', accentHex: '#06b6d4', rivalCharId: 'abhishek' },
  { id: 'bits_pilani', name: 'BITS Pilani', shortCode: 'BITS', city: 'Pilani', accentHex: '#ec4899', rivalCharId: 'yungdsa' },
  { id: 'nit_trichy', name: 'NIT Trichy', shortCode: 'NITT', city: 'Tiruchirappalli', accentHex: '#10b981', rivalCharId: 'lovegill' },
  { id: 'nit_surathkal', name: 'NIT Surathkal', shortCode: 'NITK', city: 'Mangaluru', accentHex: '#3b82f6', rivalCharId: 'mcstan' },
  { id: 'iiit_hyderabad', name: 'IIIT Hyderabad', shortCode: 'IIITH', city: 'Hyderabad', accentHex: '#8b5cf6', rivalCharId: 'scout' },
  { id: 'vit_vellore', name: 'VIT Vellore', shortCode: 'VIT', city: 'Vellore', accentHex: '#0ea5e9', rivalCharId: 'elvish' },
  { id: 'dtu_delhi', name: 'DTU Delhi', shortCode: 'DTU', city: 'New Delhi', accentHex: '#f43f5e', rivalCharId: 'abhishek' },
  { id: 'nsut_delhi', name: 'NSUT Delhi', shortCode: 'NSUT', city: 'New Delhi', accentHex: '#c084fc', rivalCharId: 'munawar' },
  { id: 'srm_chennai', name: 'SRM Institute', shortCode: 'SRM', city: 'Chennai', accentHex: '#22d3ee', rivalCharId: 'yungdsa' },
  { id: 'manipal_mit', name: 'Manipal Institute of Technology', shortCode: 'MIT', city: 'Manipal', accentHex: '#fb923c', rivalCharId: 'lovegill' },
  { id: 'jadavpur_univ', name: 'Jadavpur University', shortCode: 'JU', city: 'Kolkata', accentHex: '#2dd4bf', rivalCharId: 'quazi' },
  { id: 'amity_noida', name: 'Amity University', shortCode: 'AMITY', city: 'Noida', accentHex: '#facc15', rivalCharId: 'mcstan' },
  { id: 'chandigarh_univ', name: 'Chandigarh University', shortCode: 'CU', city: 'Mohali', accentHex: '#ef4444', rivalCharId: 'elvish' },
  { id: 'lpu_punjab', name: 'Lovely Professional University', shortCode: 'LPU', city: 'Phagwara', accentHex: '#f97316', rivalCharId: 'abhishek' },
];

export const COLLEGE_BY_ID: Record<string, CollegeCatalogItem> = COLLEGES_CATALOG.reduce(
  (acc, c) => {
    acc[c.id] = c;
    return acc;
  },
  {} as Record<string, CollegeCatalogItem>
);

export interface RoundBreakdownMap {
  qualifier: number;
  pre_quarter: number;
  quarter: number;
  semi: number;
  grand_final: number;
}

export function emptyRoundMap(): RoundBreakdownMap {
  return {
    qualifier: 0,
    pre_quarter: 0,
    quarter: 0,
    semi: 0,
    grand_final: 0,
  };
}

export interface CollegeStanding {
  id: string;
  name: string;
  shortCode: string;
  city: string;
  accentHex: string;
  totalPoints: number;
  totalMatches: number;
  totalWins: number;
  totalLosses: number;
  playerCount: number;
  roundPoints: RoundBreakdownMap;
  roundWins: RoundBreakdownMap;
  rank: number;
}

export interface MatchHistoryItem {
  matchId: string;
  playerUid: string;
  playerName: string;
  collegeId: string;
  collegeName: string;
  opponentCollegeId: string;
  opponentCollegeName: string;
  playerCharId: CharacterId;
  opponentCharId: CharacterId;
  mode: 'quick' | 'random' | 'boss' | 'survival' | 'championship';
  roundKey: ChampionshipRoundKey;
  roundNumber: number;
  roundTitle: string;
  won: boolean;
  pointsAwarded: number;
  durationSec: number;
  maxCombo: number;
  remainingHpPct: number;
  createdAtMs: number;
  syncedToCloud: boolean;
}

export function pickRivalCollege(excludeId: string): CollegeCatalogItem {
  const pool = COLLEGES_CATALOG.filter((c) => c.id !== excludeId);
  return pool[Math.floor(Math.random() * pool.length)] || COLLEGES_CATALOG[0];
}
