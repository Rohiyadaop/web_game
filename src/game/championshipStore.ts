import { User } from 'firebase/auth';
import {
  collection,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  Timestamp,
  where,
} from 'firebase/firestore';
import {
  COLLEGES_CATALOG,
  COLLEGE_BY_ID,
  ChampionshipRoundKey,
  CollegeStanding,
  MatchHistoryItem,
  ROUND_BY_KEY,
  ROUND_POINTS,
  RoundBreakdownMap,
  emptyRoundMap,
} from './colleges';
import { CharacterId, GameMode } from './types';
import { OperationType, db, handleFirestoreError } from './firebase';

const LOCAL_MATCHES_KEY = 'cbc_local_matches_v1';
const LOCAL_COLLEGE_KEY = 'cbc_selected_college_v1';
const LOCAL_RECORDED_IDS_KEY = 'cbc_recorded_match_ids_v1';
const LOCAL_PLAYER_NAME_KEY = 'cbc_player_name_v1';

export interface LocalChampionshipState {
  selectedCollegeId: string;
  playerName: string;
  localMatches: MatchHistoryItem[];
  recordedMatchIds: string[];
}

export function generateMatchId(): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `m_${Date.now()}_${rand}`;
}

export function loadSelectedCollegeId(): string {
  try {
    const saved = localStorage.getItem(LOCAL_COLLEGE_KEY);
    if (saved && COLLEGE_BY_ID[saved]) return saved;
  } catch {
    // ignore storage errors
  }
  return '';
}

export function saveSelectedCollegeId(collegeId: string): void {
  try {
    if (collegeId && COLLEGE_BY_ID[collegeId]) {
      localStorage.setItem(LOCAL_COLLEGE_KEY, collegeId);
    }
  } catch {
    // ignore storage errors
  }
}

export function loadPlayerName(): string {
  try {
    return localStorage.getItem(LOCAL_PLAYER_NAME_KEY) || '';
  } catch {
    return '';
  }
}

export function savePlayerName(name: string): void {
  try {
    localStorage.setItem(LOCAL_PLAYER_NAME_KEY, name.slice(0, 60));
  } catch {
    // ignore storage errors
  }
}

export function loadLocalMatches(): MatchHistoryItem[] {
  try {
    const raw = localStorage.getItem(LOCAL_MATCHES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveLocalMatches(matches: MatchHistoryItem[]): void {
  try {
    localStorage.setItem(LOCAL_MATCHES_KEY, JSON.stringify(matches.slice(0, 120)));
  } catch {
    // ignore storage errors
  }
}

function loadRecordedIds(): Set<string> {
  try {
    const raw = localStorage.getItem(LOCAL_RECORDED_IDS_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return new Set(Array.isArray(parsed) ? parsed : []);
  } catch {
    return new Set();
  }
}

function saveRecordedIds(ids: Set<string>): void {
  try {
    const arr = Array.from(ids).slice(-400);
    localStorage.setItem(LOCAL_RECORDED_IDS_KEY, JSON.stringify(arr));
  } catch {
    // ignore storage errors
  }
}

function sanitizeDisplayName(raw: string | null | undefined): string {
  const cleaned = (raw || 'Campus Challenger').trim().slice(0, 60);
  return cleaned.length > 0 ? cleaned : 'Campus Challenger';
}

function sanitizeRoundMap(raw: unknown): RoundBreakdownMap {
  const base = emptyRoundMap();
  if (!raw || typeof raw !== 'object') return base;
  const obj = raw as Record<string, unknown>;
  (Object.keys(base) as ChampionshipRoundKey[]).forEach((k) => {
    const v = obj[k];
    base[k] = typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.floor(v) : 0;
  });
  return base;
}

export function subscribeCollegesLeaderboard(
  onUpdate: (collegesMap: Record<string, Omit<CollegeStanding, 'rank'>>) => void,
  onError?: (err: Error) => void
): () => void {
  const path = 'colleges';
  const q = query(collection(db, path), where('totalMatches', '>=', 0), limit(50));
  return onSnapshot(
    q,
    (snapshot) => {
      const map: Record<string, Omit<CollegeStanding, 'rank'>> = {};
      snapshot.forEach((d) => {
        const data = d.data();
        const id = typeof data.id === 'string' ? data.id : d.id;
        const catalog = COLLEGE_BY_ID[id];
        map[id] = {
          id,
          name: typeof data.name === 'string' ? data.name : catalog?.name || id,
          shortCode: typeof data.shortCode === 'string' ? data.shortCode : catalog?.shortCode || id.slice(0, 5).toUpperCase(),
          city: typeof data.city === 'string' ? data.city : catalog?.city || 'India',
          accentHex: typeof data.accentHex === 'string' ? data.accentHex : catalog?.accentHex || '#38bdf8',
          totalPoints: Number(data.totalPoints) || 0,
          totalMatches: Number(data.totalMatches) || 0,
          totalWins: Number(data.totalWins) || 0,
          totalLosses: Number(data.totalLosses) || 0,
          playerCount: Number(data.playerCount) || 0,
          roundPoints: sanitizeRoundMap(data.roundPoints),
          roundWins: sanitizeRoundMap(data.roundWins),
        };
      });
      onUpdate(map);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError?.(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export function subscribeRecentMatches(
  onUpdate: (matches: MatchHistoryItem[]) => void,
  onError?: (err: Error) => void
): () => void {
  const path = 'matches';
  const q = query(
    collection(db, path),
    where('roundNumber', '>=', 1),
    where('roundNumber', '<=', 5),
    orderBy('roundNumber'),
    limit(100)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const items: MatchHistoryItem[] = [];
      snapshot.forEach((d) => {
        const data = d.data();
        const ts = data.createdAt instanceof Timestamp ? data.createdAt.toMillis() : Date.now();
        items.push({
          matchId: String(data.matchId || d.id),
          playerUid: String(data.playerUid || ''),
          playerName: String(data.playerName || 'Player'),
          collegeId: String(data.collegeId || ''),
          collegeName: String(data.collegeName || ''),
          opponentCollegeId: String(data.opponentCollegeId || ''),
          opponentCollegeName: String(data.opponentCollegeName || ''),
          playerCharId: data.playerCharId as CharacterId,
          opponentCharId: data.opponentCharId as CharacterId,
          mode: (data.mode || 'quick') as GameMode,
          roundKey: (data.roundKey || 'qualifier') as ChampionshipRoundKey,
          roundNumber: Number(data.roundNumber) || 1,
          roundTitle: String(data.roundTitle || 'Qualifier Round'),
          won: Boolean(data.won),
          pointsAwarded: Number(data.pointsAwarded) || 0,
          durationSec: Number(data.durationSec) || 0,
          maxCombo: Number(data.maxCombo) || 0,
          remainingHpPct: Number(data.remainingHpPct) || 0,
          createdAtMs: ts,
          syncedToCloud: true,
        });
      });
      items.sort((a, b) => b.createdAtMs - a.createdAtMs);
      onUpdate(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError?.(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

/**
 * Registers the signed-in user as an active player representing a college.
 * Uses a transaction so playerCount only increments once per (college, uid).
 */
export async function registerCollegeMembership(
  user: User,
  collegeId: string,
  displayNameOverride?: string
): Promise<void> {
  if (!user.emailVerified) return;
  const collegeMeta = COLLEGE_BY_ID[collegeId];
  if (!collegeMeta) return;
  const displayName = sanitizeDisplayName(displayNameOverride || user.displayName);

  const collegeRef = doc(db, 'colleges', collegeId);
  const memberRef = doc(db, 'colleges', collegeId, 'members', user.uid);
  const playerRef = doc(db, 'players', user.uid);
  const privateRef = doc(db, 'users', user.uid, 'private', 'info');

  try {
    await runTransaction(db, async (tx) => {
      const [collegeSnap, memberSnap, playerSnap, privateSnap] = await Promise.all([
        tx.get(collegeRef),
        tx.get(memberRef),
        tx.get(playerRef),
        tx.get(privateRef),
      ]);

      if (!collegeSnap.exists()) {
        tx.set(collegeRef, {
          id: collegeMeta.id,
          name: collegeMeta.name,
          shortCode: collegeMeta.shortCode,
          city: collegeMeta.city,
          accentHex: collegeMeta.accentHex,
          totalPoints: 0,
          totalMatches: 0,
          totalWins: 0,
          totalLosses: 0,
          playerCount: 1,
          roundPoints: emptyRoundMap(),
          roundWins: emptyRoundMap(),
          updatedAt: serverTimestamp(),
        });
      } else if (!memberSnap.exists()) {
        const curCount = Number(collegeSnap.data().playerCount) || 0;
        tx.update(collegeRef, {
          playerCount: curCount + 1,
          updatedAt: serverTimestamp(),
        });
      }

      if (!memberSnap.exists()) {
        tx.set(memberRef, {
          uid: user.uid,
          displayName,
          collegeId: collegeMeta.id,
          wins: 0,
          losses: 0,
          pointsContributed: 0,
          joinedAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      if (!playerSnap.exists()) {
        tx.set(playerRef, {
          uid: user.uid,
          displayName,
          collegeId: collegeMeta.id,
          collegeName: collegeMeta.name,
          totalPoints: 0,
          totalMatches: 0,
          totalWins: 0,
          totalLosses: 0,
          highestRoundNumber: 0,
          updatedAt: serverTimestamp(),
        });
      } else {
        tx.update(playerRef, {
          displayName,
          collegeId: collegeMeta.id,
          collegeName: collegeMeta.name,
          updatedAt: serverTimestamp(),
        });
      }

      if (!privateSnap.exists() && user.email) {
        tx.set(privateRef, {
          uid: user.uid,
          email: user.email.slice(0, 160),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `colleges/${collegeId}/members/${user.uid}`);
  }
}

export interface RecordMatchInput {
  matchId: string;
  user: User | null;
  playerName: string;
  collegeId: string;
  opponentCollegeId: string;
  playerCharId: CharacterId;
  opponentCharId: CharacterId;
  mode: GameMode;
  roundKey: ChampionshipRoundKey;
  won: boolean;
  durationSec: number;
  maxCombo: number;
  remainingHpPct: number;
}

export interface RecordMatchResult {
  pointsEarned: number;
  alreadyRecorded: boolean;
  syncedToCloud: boolean;
  localItem: MatchHistoryItem;
}

/**
 * Atomically records a completed match and updates college/player scores.
 * Guarantees NO duplicate scoring both locally (recordedMatchIds) and
 * in Firestore (immutable matchId doc check inside runTransaction).
 */
export async function recordCompletedMatch(input: RecordMatchInput): Promise<RecordMatchResult> {
  const collegeMeta = COLLEGE_BY_ID[input.collegeId] || COLLEGES_CATALOG[0];
  const oppMeta = COLLEGE_BY_ID[input.opponentCollegeId] || COLLEGES_CATALOG[1];
  const roundDef = ROUND_BY_KEY[input.roundKey];
  const pointsEarned = input.won ? ROUND_POINTS[input.roundKey] : 0;
  const playerName = sanitizeDisplayName(input.playerName || input.user?.displayName);
  const clampedDur = Math.max(0, Math.min(3600, Math.round(input.durationSec)));
  const clampedCombo = Math.max(0, Math.min(500, Math.round(input.maxCombo)));
  const clampedHp = Math.max(0, Math.min(100, Math.round(input.remainingHpPct)));

  const recordedIds = loadRecordedIds();
  if (recordedIds.has(input.matchId)) {
    const existingLocal = loadLocalMatches().find((m) => m.matchId === input.matchId);
    return {
      pointsEarned: existingLocal?.pointsAwarded ?? 0,
      alreadyRecorded: true,
      syncedToCloud: existingLocal?.syncedToCloud ?? false,
      localItem: existingLocal || {
        matchId: input.matchId,
        playerUid: input.user?.uid || 'local',
        playerName,
        collegeId: collegeMeta.id,
        collegeName: collegeMeta.name,
        opponentCollegeId: oppMeta.id,
        opponentCollegeName: oppMeta.name,
        playerCharId: input.playerCharId,
        opponentCharId: input.opponentCharId,
        mode: input.mode,
        roundKey: roundDef.key,
        roundNumber: roundDef.number,
        roundTitle: roundDef.title,
        won: input.won,
        pointsAwarded: pointsEarned,
        durationSec: clampedDur,
        maxCombo: clampedCombo,
        remainingHpPct: clampedHp,
        createdAtMs: Date.now(),
        syncedToCloud: false,
      },
    };
  }

  let syncedToCloud = false;

  if (input.user && input.user.emailVerified) {
    const matchRef = doc(db, 'matches', input.matchId);
    const collegeRef = doc(db, 'colleges', collegeMeta.id);
    const memberRef = doc(db, 'colleges', collegeMeta.id, 'members', input.user.uid);
    const playerRef = doc(db, 'players', input.user.uid);

    try {
      const txResult = await runTransaction(db, async (tx) => {
        const [matchSnap, collegeSnap, memberSnap, playerSnap] = await Promise.all([
          tx.get(matchRef),
          tx.get(collegeRef),
          tx.get(memberRef),
          tx.get(playerRef),
        ]);

        if (matchSnap.exists()) {
          return { alreadyExists: true };
        }

        const winAdd = input.won ? 1 : 0;
        const lossAdd = input.won ? 0 : 1;

        if (!collegeSnap.exists()) {
          const rp = emptyRoundMap();
          const rw = emptyRoundMap();
          rp[roundDef.key] = pointsEarned;
          rw[roundDef.key] = winAdd;
          tx.set(collegeRef, {
            id: collegeMeta.id,
            name: collegeMeta.name,
            shortCode: collegeMeta.shortCode,
            city: collegeMeta.city,
            accentHex: collegeMeta.accentHex,
            totalPoints: pointsEarned,
            totalMatches: 1,
            totalWins: winAdd,
            totalLosses: lossAdd,
            playerCount: 1,
            roundPoints: rp,
            roundWins: rw,
            updatedAt: serverTimestamp(),
          });
        } else {
          const cd = collegeSnap.data();
          const rp = sanitizeRoundMap(cd.roundPoints);
          const rw = sanitizeRoundMap(cd.roundWins);
          rp[roundDef.key] += pointsEarned;
          rw[roundDef.key] += winAdd;
          tx.update(collegeRef, {
            totalPoints: (Number(cd.totalPoints) || 0) + pointsEarned,
            totalMatches: (Number(cd.totalMatches) || 0) + 1,
            totalWins: (Number(cd.totalWins) || 0) + winAdd,
            totalLosses: (Number(cd.totalLosses) || 0) + lossAdd,
            playerCount: (Number(cd.playerCount) || 0) + (memberSnap.exists() ? 0 : 1),
            roundPoints: rp,
            roundWins: rw,
            updatedAt: serverTimestamp(),
          });
        }

        if (!memberSnap.exists()) {
          tx.set(memberRef, {
            uid: input.user!.uid,
            displayName: playerName,
            collegeId: collegeMeta.id,
            wins: winAdd,
            losses: lossAdd,
            pointsContributed: pointsEarned,
            joinedAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } else {
          const md = memberSnap.data();
          tx.update(memberRef, {
            displayName: playerName,
            wins: (Number(md.wins) || 0) + winAdd,
            losses: (Number(md.losses) || 0) + lossAdd,
            pointsContributed: (Number(md.pointsContributed) || 0) + pointsEarned,
            updatedAt: serverTimestamp(),
          });
        }

        if (!playerSnap.exists()) {
          tx.set(playerRef, {
            uid: input.user!.uid,
            displayName: playerName,
            collegeId: collegeMeta.id,
            collegeName: collegeMeta.name,
            totalPoints: pointsEarned,
            totalMatches: 1,
            totalWins: winAdd,
            totalLosses: lossAdd,
            highestRoundNumber: input.won ? roundDef.number : 0,
            updatedAt: serverTimestamp(),
          });
        } else {
          const pd = playerSnap.data();
          const prevHigh = Number(pd.highestRoundNumber) || 0;
          tx.update(playerRef, {
            displayName: playerName,
            collegeId: collegeMeta.id,
            collegeName: collegeMeta.name,
            totalPoints: (Number(pd.totalPoints) || 0) + pointsEarned,
            totalMatches: (Number(pd.totalMatches) || 0) + 1,
            totalWins: (Number(pd.totalWins) || 0) + winAdd,
            totalLosses: (Number(pd.totalLosses) || 0) + lossAdd,
            highestRoundNumber: input.won ? Math.max(prevHigh, roundDef.number) : prevHigh,
            updatedAt: serverTimestamp(),
          });
        }

        tx.set(matchRef, {
          matchId: input.matchId,
          playerUid: input.user!.uid,
          playerName,
          collegeId: collegeMeta.id,
          collegeName: collegeMeta.name,
          opponentCollegeId: oppMeta.id,
          opponentCollegeName: oppMeta.name,
          playerCharId: input.playerCharId,
          opponentCharId: input.opponentCharId,
          mode: input.mode,
          roundKey: roundDef.key,
          roundNumber: roundDef.number,
          roundTitle: roundDef.title,
          won: input.won,
          pointsAwarded: pointsEarned,
          durationSec: clampedDur,
          maxCombo: clampedCombo,
          remainingHpPct: clampedHp,
          createdAt: serverTimestamp(),
        });

        return { alreadyExists: false };
      });

      if (txResult.alreadyExists) {
        recordedIds.add(input.matchId);
        saveRecordedIds(recordedIds);
        return {
          pointsEarned: 0,
          alreadyRecorded: true,
          syncedToCloud: true,
          localItem: {
            matchId: input.matchId,
            playerUid: input.user.uid,
            playerName,
            collegeId: collegeMeta.id,
            collegeName: collegeMeta.name,
            opponentCollegeId: oppMeta.id,
            opponentCollegeName: oppMeta.name,
            playerCharId: input.playerCharId,
            opponentCharId: input.opponentCharId,
            mode: input.mode,
            roundKey: roundDef.key,
            roundNumber: roundDef.number,
            roundTitle: roundDef.title,
            won: input.won,
            pointsAwarded: pointsEarned,
            durationSec: clampedDur,
            maxCombo: clampedCombo,
            remainingHpPct: clampedHp,
            createdAtMs: Date.now(),
            syncedToCloud: true,
          },
        };
      }
      syncedToCloud = true;
    } catch (error) {
      // Save locally so player never loses progress even on transient network errors
      try {
        handleFirestoreError(error, OperationType.WRITE, `matches/${input.matchId}`);
      } catch {
        // Logged structured FirestoreErrorInfo; proceed with local persistence
      }
    }
  }

  const localItem: MatchHistoryItem = {
    matchId: input.matchId,
    playerUid: input.user?.uid || 'local',
    playerName,
    collegeId: collegeMeta.id,
    collegeName: collegeMeta.name,
    opponentCollegeId: oppMeta.id,
    opponentCollegeName: oppMeta.name,
    playerCharId: input.playerCharId,
    opponentCharId: input.opponentCharId,
    mode: input.mode,
    roundKey: roundDef.key,
    roundNumber: roundDef.number,
    roundTitle: roundDef.title,
    won: input.won,
    pointsAwarded: pointsEarned,
    durationSec: clampedDur,
    maxCombo: clampedCombo,
    remainingHpPct: clampedHp,
    createdAtMs: Date.now(),
    syncedToCloud,
  };

  recordedIds.add(input.matchId);
  saveRecordedIds(recordedIds);
  const prevLocal = loadLocalMatches();
  saveLocalMatches([localItem, ...prevLocal]);

  return {
    pointsEarned,
    alreadyRecorded: false,
    syncedToCloud,
    localItem,
  };
}

/**
 * Merges the catalog, Firestore live college standings, and unsynced local-only matches
 * (so offline/guest wins still update the UI instantaneously without double-counting cloud matches).
 */
export function buildRankedStandings(
  cloudColleges: Record<string, Omit<CollegeStanding, 'rank'>>,
  localMatches: MatchHistoryItem[],
  cloudMatchIds: Set<string>
): CollegeStanding[] {
  const byId: Record<string, Omit<CollegeStanding, 'rank'>> = {};

  COLLEGES_CATALOG.forEach((c) => {
    const cloud = cloudColleges[c.id];
    byId[c.id] = cloud
      ? {
          ...cloud,
          roundPoints: { ...cloud.roundPoints },
          roundWins: { ...cloud.roundWins },
        }
      : {
          id: c.id,
          name: c.name,
          shortCode: c.shortCode,
          city: c.city,
          accentHex: c.accentHex,
          totalPoints: 0,
          totalMatches: 0,
          totalWins: 0,
          totalLosses: 0,
          playerCount: 0,
          roundPoints: emptyRoundMap(),
          roundWins: emptyRoundMap(),
        };
  });

  // Track unique local-only players per college
  const localPlayersPerCollege: Record<string, Set<string>> = {};

  localMatches.forEach((m) => {
    if (m.syncedToCloud || cloudMatchIds.has(m.matchId)) return;
    const entry = byId[m.collegeId];
    if (!entry) return;
    entry.totalMatches += 1;
    if (m.won) {
      entry.totalWins += 1;
      entry.totalPoints += m.pointsAwarded;
      entry.roundPoints[m.roundKey] += m.pointsAwarded;
      entry.roundWins[m.roundKey] += 1;
    } else {
      entry.totalLosses += 1;
    }
    if (!localPlayersPerCollege[m.collegeId]) {
      localPlayersPerCollege[m.collegeId] = new Set();
    }
    localPlayersPerCollege[m.collegeId].add(m.playerUid);
  });

  Object.entries(localPlayersPerCollege).forEach(([cid, set]) => {
    if (byId[cid] && byId[cid].playerCount === 0) {
      byId[cid].playerCount = set.size;
    }
  });

  const sorted = Object.values(byId).sort((a, b) => {
    if (b.totalPoints !== a.totalPoints) return b.totalPoints - a.totalPoints;
    if (b.totalWins !== a.totalWins) return b.totalWins - a.totalWins;
    if (b.totalMatches !== a.totalMatches) return b.totalMatches - a.totalMatches;
    return a.name.localeCompare(b.name);
  });

  return sorted.map((c, idx) => ({ ...c, rank: idx + 1 }));
}

export function mergeMatchHistories(
  cloudMatches: MatchHistoryItem[],
  localMatches: MatchHistoryItem[]
): MatchHistoryItem[] {
  const seen = new Set<string>();
  const combined: MatchHistoryItem[] = [];
  for (const m of cloudMatches) {
    if (!seen.has(m.matchId)) {
      seen.add(m.matchId);
      combined.push(m);
    }
  }
  for (const m of localMatches) {
    if (!seen.has(m.matchId)) {
      seen.add(m.matchId);
      combined.push(m);
    }
  }
  combined.sort((a, b) => b.createdAtMs - a.createdAtMs);
  return combined;
}
