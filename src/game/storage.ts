import { CharacterId, SavedProgress } from './types';
import { MAIN_ROSTER } from './roster';

const STORAGE_KEY = 'creator_battle_3d_progress_v1';

export function getDefaultProgress(): SavedProgress {
  return {
    unlockedCharacters: MAIN_ROSTER.map((c) => c.id),
    unlockedSkins: MAIN_ROSTER.map((c) => c.defaultSkin.id),
    unlockedHiddenUltimates: [],
    wins: 0,
    tournamentChampionships: 0,
    bestSurvivalStreak: 0,
    bossDefeated: false,
    secretCodeEntered: false,
    perCharWins: {},
    musicVolume: 0.28,
    sfxVolume: 0.65,
    voiceEnabled: true,
  };
}

export function loadProgress(): SavedProgress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return getDefaultProgress();
    const parsed = JSON.parse(raw) as Partial<SavedProgress>;
    const defaults = getDefaultProgress();
    return {
      ...defaults,
      ...parsed,
      unlockedCharacters: Array.from(
        new Set([...defaults.unlockedCharacters, ...(parsed.unlockedCharacters || [])])
      ) as CharacterId[],
      unlockedSkins: Array.from(
        new Set([...defaults.unlockedSkins, ...(parsed.unlockedSkins || [])])
      ),
      unlockedHiddenUltimates: Array.from(
        new Set(parsed.unlockedHiddenUltimates || [])
      ) as CharacterId[],
      perCharWins: parsed.perCharWins || {},
    };
  } catch {
    return getDefaultProgress();
  }
}

export function saveProgress(progress: SavedProgress): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // ignore quota / private mode
  }
}

export function resetProgress(): SavedProgress {
  const def = getDefaultProgress();
  saveProgress(def);
  return def;
}
