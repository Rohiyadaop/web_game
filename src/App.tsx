import { useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { BarChart3, Brain, CheckCircle2, Trophy } from 'lucide-react';
import {
  ArenaThemeId,
  CharacterId,
  GameMode,
  GameScreen,
  MatchHudSnapshot,
  MatchResultSummary,
  SavedProgress,
  TournamentMatch,
} from './game/types';
import { MAIN_ROSTER, ROSTER, ROSTER_BY_ID, SECRET_CODES, getDuoCollaboration } from './game/roster';
import {
  CHAMPIONSHIP_ROUNDS,
  COLLEGE_BY_ID,
  ChampionshipRoundKey,
  CollegeStanding,
  MatchHistoryItem,
  ROUND_BY_KEY,
  pickRivalCollege,
} from './game/colleges';
import { auth, signInWithGoogle, signOutPlayer, testConnection } from './game/firebase';
import {
  buildRankedStandings,
  generateMatchId,
  loadLocalMatches,
  loadPlayerName,
  loadSelectedCollegeId,
  mergeMatchHistories,
  recordCompletedMatch,
  registerCollegeMembership,
  saveSelectedCollegeId,
  subscribeCollegesLeaderboard,
  subscribeRecentMatches,
} from './game/championshipStore';
import { loadProgress, saveProgress } from './game/storage';
import { soundEngine } from './game/audio';
import { CreatorBattleEngine } from './game/engine';
import { CollegeLeaderboardHome } from './components/CollegeLeaderboardHome';
import { CollegeDashboard } from './components/CollegeDashboard';
import { CharacterSelectScreen } from './components/CharacterSelectScreen';
import { TournamentScreen } from './components/TournamentScreen';
import { FightHud } from './components/FightHud';
import { SecretsVault } from './components/SecretsVault';
import { CoachModal } from './components/CoachModal';
import { GuideModal } from './components/GuideModal';

function createTournamentBracket(playerCollegeId: string): TournamentMatch[] {
  const pool = [...MAIN_ROSTER].sort(() => Math.random() - 0.5);
  const usedColleges = new Set<string>([playerCollegeId]);

  const nextRivalCollege = () => {
    for (let i = 0; i < 8; i++) {
      const c = pickRivalCollege(playerCollegeId);
      if (!usedColleges.has(c.id)) {
        usedColleges.add(c.id);
        return c.id;
      }
    }
    return pickRivalCollege(playerCollegeId).id;
  };

  return CHAMPIONSHIP_ROUNDS.map((round, idx) => ({
    id: `r${round.number}`,
    roundKey: round.key,
    roundNumber: round.number,
    roundName: round.title,
    points: round.points,
    opponentId:
      round.key === 'grand_final'
        ? 'apexlegend'
        : pool[idx % pool.length].id,
    opponentCollegeId: nextRivalCollege(),
    arena: round.arena,
    completed: false,
    won: false,
  }));
}

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<CreatorBattleEngine | null>(null);
  const activeMatchIdRef = useRef<string>('');
  const finishHandledRef = useRef<string>('');

  const [progress, setProgress] = useState<SavedProgress>(() => loadProgress());
  const [screen, setScreen] = useState<GameScreen>('title');
  const [mode, setMode] = useState<GameMode>('championship');

  // Firebase Auth & Live College Championship state
  const [user, setUser] = useState<User | null>(null);
  const [cloudConnected, setCloudConnected] = useState(false);
  const [cloudColleges, setCloudColleges] = useState<Record<string, Omit<CollegeStanding, 'rank'>>>({});
  const [cloudMatches, setCloudMatches] = useState<MatchHistoryItem[]>([]);
  const [localMatches, setLocalMatches] = useState<MatchHistoryItem[]>(() => loadLocalMatches());
  const [notice, setNotice] = useState<string | null>(null);

  const [selectedCollegeId, setSelectedCollegeId] = useState<string>(() => loadSelectedCollegeId());
  const [opponentCollegeId, setOpponentCollegeId] = useState<string>(() =>
    pickRivalCollege(loadSelectedCollegeId() || 'iit_bombay').id
  );
  const [dashboardCollegeId, setDashboardCollegeId] = useState<string>(
    () => loadSelectedCollegeId() || 'iit_bombay'
  );
  const [roundKey, setRoundKey] = useState<ChampionshipRoundKey>('qualifier');

  const [playerId, setPlayerId] = useState<CharacterId>('scout');
  const [playerLegendary, setPlayerLegendary] = useState(false);
  const [partnerId, setPartnerId] = useState<CharacterId>('quazi');
  const [opponentId, setOpponentId] = useState<CharacterId>('elvish');
  const [arenaId, setArenaId] = useState<ArenaThemeId>('dusk');

  const [bracket, setBracket] = useState<TournamentMatch[]>(() =>
    createTournamentBracket(loadSelectedCollegeId() || 'iit_bombay')
  );
  const [survivalWave, setSurvivalWave] = useState(1);
  const [survivalHpRatio, setSurvivalHpRatio] = useState<number>(1);
  const [hud, setHud] = useState<MatchHudSnapshot | null>(null);
  const [result, setResult] = useState<MatchResultSummary | null>(null);
  const [coachOpen, setCoachOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [muted, setMuted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const cloudMatchIds = useMemo(
    () => new Set(cloudMatches.map((m) => m.matchId)),
    [cloudMatches]
  );

  const standings = useMemo(
    () => buildRankedStandings(cloudColleges, localMatches, cloudMatchIds),
    [cloudColleges, localMatches, cloudMatchIds]
  );

  const allMatches = useMemo(
    () => mergeMatchHistories(cloudMatches, localMatches),
    [cloudMatches, localMatches]
  );

  const showToast = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => {
      setNotice((cur) => (cur === msg ? null : cur));
    }, 3600);
  };

  // Refs so stable engine callbacks always see latest state
  const stateRef = useRef({
    mode,
    roundKey,
    selectedCollegeId,
    opponentCollegeId,
    playerId,
    partnerId,
    opponentId,
    survivalWave,
    progress,
    bracket,
    user,
  });
  stateRef.current = {
    mode,
    roundKey,
    selectedCollegeId,
    opponentCollegeId,
    playerId,
    partnerId,
    opponentId,
    survivalWave,
    progress,
    bracket,
    user,
  };

  // Boot Firebase auth, connection check, and public live leaderboard listeners
  useEffect(() => {
    testConnection().then((ok) => setCloudConnected(ok));
    const unsubAuth = onAuthStateChanged(auth, (u) => {
      setUser(u);
    });
    const unsubColleges = subscribeCollegesLeaderboard(
      (map) => {
        setCloudColleges(map);
        setCloudConnected(true);
      },
      () => {
        // Keep local standings operational if offline
      }
    );
    const unsubMatches = subscribeRecentMatches(
      (items) => {
        setCloudMatches(items);
      },
      () => {
        // Keep local match history operational if offline
      }
    );
    return () => {
      unsubAuth();
      unsubColleges();
      unsubMatches();
    };
  }, []);

  useEffect(() => {
    soundEngine.setVolumes(
      muted ? 0 : progress.musicVolume,
      muted ? 0 : progress.sfxVolume,
      progress.voiceEnabled && !muted
    );
  }, [progress.musicVolume, progress.sfxVolume, progress.voiceEnabled, muted]);

  useEffect(() => {
    const syncFullscreen = () => {
      const doc = document as Document & { webkitFullscreenElement?: Element | null };
      setIsFullscreen(Boolean(document.fullscreenElement || doc.webkitFullscreenElement));
    };
    syncFullscreen();
    document.addEventListener('fullscreenchange', syncFullscreen);
    document.addEventListener('webkitfullscreenchange', syncFullscreen);
    return () => {
      document.removeEventListener('fullscreenchange', syncFullscreen);
      document.removeEventListener('webkitfullscreenchange', syncFullscreen);
    };
  }, []);

  const toggleFullscreen = () => {
    try {
      const doc = document as Document & {
        webkitFullscreenElement?: Element | null;
        webkitExitFullscreen?: () => Promise<void> | void;
      };
      const el = document.documentElement as HTMLElement & {
        webkitRequestFullscreen?: () => Promise<void> | void;
      };
      if (document.fullscreenElement || doc.webkitFullscreenElement) {
        if (document.exitFullscreen) {
          document.exitFullscreen().catch(() => {});
        } else if (doc.webkitExitFullscreen) {
          doc.webkitExitFullscreen();
        }
      } else if (el.requestFullscreen) {
        el.requestFullscreen().catch(() => {});
      } else if (el.webkitRequestFullscreen) {
        el.webkitRequestFullscreen();
      }
    } catch {
      // Ignore fullscreen denial inside restricted iframes
    }
  };

  // Mount Three.js engine once inside stable ref container
  useEffect(() => {
    if (!mountRef.current) return;
    const engine = new CreatorBattleEngine(mountRef.current, {
      onHudUpdate: (snap) => setHud(snap),
      onMatchFinish: (won, stats) => {
        const s = stateRef.current;
        const matchId = activeMatchIdRef.current || generateMatchId();
        // Guard against duplicate finish callbacks for the same match
        if (finishHandledRef.current === matchId) return;
        finishHandledRef.current = matchId;

        const collegeId = s.selectedCollegeId || 'iit_bombay';
        const oppCollegeId =
          s.opponentCollegeId && s.opponentCollegeId !== collegeId
            ? s.opponentCollegeId
            : pickRivalCollege(collegeId).id;
        const roundDef = ROUND_BY_KEY[s.roundKey] || ROUND_BY_KEY.qualifier;
        const collegeName = COLLEGE_BY_ID[collegeId]?.name || 'IIT Bombay';
        const oppCollegeName = COLLEGE_BY_ID[oppCollegeId]?.name || 'Rival Campus';

        const next: SavedProgress = {
          ...s.progress,
          unlockedCharacters: [...s.progress.unlockedCharacters],
          unlockedSkins: [...s.progress.unlockedSkins],
          unlockedHiddenUltimates: [...s.progress.unlockedHiddenUltimates],
          perCharWins: { ...s.progress.perCharWins },
        };
        const newUnlocks: string[] = [];
        let tournamentAdvanced = false;
        let championCrowned = false;

        if (won) {
          next.wins += 1;
          next.perCharWins[s.playerId] = (next.perCharWins[s.playerId] || 0) + 1;
          const pDef = ROSTER_BY_ID[s.playerId];
          if (
            next.perCharWins[s.playerId] >= 2 &&
            !next.unlockedSkins.includes(pDef.legendarySkin.id)
          ) {
            next.unlockedSkins.push(pDef.legendarySkin.id);
            newUnlocks.push(`Legendary Skin: ${pDef.legendarySkin.name}`);
          }
          if (next.wins >= 3 && !next.unlockedHiddenUltimates.includes(s.playerId)) {
            next.unlockedHiddenUltimates.push(s.playerId);
            newUnlocks.push(`Hidden Ultimate: ${pDef.hiddenUltimate.name}`);
          }
          if (s.mode === 'boss') {
            next.bossDefeated = true;
            if (!next.unlockedCharacters.includes('kalashadow')) {
              next.unlockedCharacters.push('kalashadow');
              newUnlocks.push('Secret Fighter: KalaShadow');
            }
          }
          if (s.mode === 'survival') {
            if (s.survivalWave > next.bestSurvivalStreak) {
              next.bestSurvivalStreak = s.survivalWave;
            }
            if (s.survivalWave >= 3 && !next.unlockedCharacters.includes('kalashadow')) {
              next.unlockedCharacters.push('kalashadow');
              newUnlocks.push('Secret Fighter: KalaShadow');
            }
            setSurvivalHpRatio(stats.remainingHpPct / 100);
          }
          if (s.mode === 'championship') {
            const idx = s.bracket.findIndex((m) => !m.completed && m.roundKey === s.roundKey);
            const fallbackIdx = idx >= 0 ? idx : s.bracket.findIndex((m) => !m.completed);
            if (fallbackIdx >= 0) {
              const updated = s.bracket.map((m, i) =>
                i === fallbackIdx ? { ...m, completed: true, won: true } : m
              );
              setBracket(updated);
              tournamentAdvanced = true;
              if (fallbackIdx === s.bracket.length - 1) {
                championCrowned = true;
                next.tournamentChampionships += 1;
                if (!next.unlockedCharacters.includes('apexlegend')) {
                  next.unlockedCharacters.push('apexlegend');
                  newUnlocks.push('Secret Fighter: Apex Legend');
                }
                if (!next.unlockedHiddenUltimates.includes(s.playerId)) {
                  next.unlockedHiddenUltimates.push(s.playerId);
                  newUnlocks.push(`Hidden Ultimate: ${pDef.hiddenUltimate.name}`);
                }
              }
            }
          }
        } else if (s.mode === 'championship') {
          const idx = s.bracket.findIndex((m) => !m.completed && m.roundKey === s.roundKey);
          const fallbackIdx = idx >= 0 ? idx : s.bracket.findIndex((m) => !m.completed);
          if (fallbackIdx >= 0) {
            const updated = s.bracket.map((m, i) =>
              i === fallbackIdx ? { ...m, completed: true, won: false } : m
            );
            setBracket(updated);
          }
        }

        saveProgress(next);
        setProgress(next);

        const prelimPoints = won ? roundDef.points : 0;
        setResult({
          matchId,
          won,
          mode: s.mode,
          roundKey: roundDef.key,
          roundNumber: roundDef.number,
          roundTitle: roundDef.title,
          pointsEarned: prelimPoints,
          collegeId,
          collegeName,
          opponentCollegeId: oppCollegeId,
          opponentCollegeName: oppCollegeName,
          playerId: s.playerId,
          partnerId: s.partnerId,
          opponentId: s.opponentId,
          durationSec: stats.durationSec,
          maxCombo: stats.maxCombo,
          remainingHpPct: stats.remainingHpPct,
          survivalWave: s.survivalWave,
          newUnlocks,
          dialogue: stats.dialogue,
          tournamentAdvanced,
          championCrowned,
          syncedToCloud: false,
        });
        setScreen('result');

        // Atomically persist match & update college leaderboard
        recordCompletedMatch({
          matchId,
          user: s.user,
          playerName: s.user?.displayName || loadPlayerName() || 'Campus Challenger',
          collegeId,
          opponentCollegeId: oppCollegeId,
          playerCharId: s.playerId,
          opponentCharId: s.opponentId,
          mode: s.mode,
          roundKey: roundDef.key,
          won,
          durationSec: stats.durationSec,
          maxCombo: stats.maxCombo,
          remainingHpPct: stats.remainingHpPct,
        }).then((rec) => {
          setLocalMatches(loadLocalMatches());
          setResult((prev) =>
            prev && prev.matchId === matchId
              ? { ...prev, pointsEarned: rec.pointsEarned, syncedToCloud: rec.syncedToCloud }
              : prev
          );
          if (rec.syncedToCloud) {
            showToast(
              won
                ? `+${rec.pointsEarned} pts saved to ${collegeName}'s live leaderboard!`
                : `Match recorded in ${collegeName}'s history.`
            );
          } else if (!s.user) {
            showToast('Saved locally! Sign in with Google to sync official points to the live leaderboard.');
          }
        });
      },
    });
    engineRef.current = engine;
    return () => {
      soundEngine.stopMusic();
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  const handleSelectCollege = async (collegeId: string) => {
    setSelectedCollegeId(collegeId);
    saveSelectedCollegeId(collegeId);
    setDashboardCollegeId(collegeId);
    if (opponentCollegeId === collegeId) {
      setOpponentCollegeId(pickRivalCollege(collegeId).id);
    }
    setBracket(createTournamentBracket(collegeId));
    if (user && user.emailVerified) {
      try {
        await registerCollegeMembership(user, collegeId);
        showToast(`Representing ${COLLEGE_BY_ID[collegeId]?.name || collegeId}!`);
      } catch {
        // Logged via handleFirestoreError
      }
    }
  };

  const handleSignIn = async () => {
    try {
      const signedInUser = await signInWithGoogle();
      setUser(signedInUser);
      if (selectedCollegeId) {
        await registerCollegeMembership(signedInUser, selectedCollegeId);
      }
      showToast(`Welcome, ${signedInUser.displayName?.split(' ')[0] || 'Champion'}!`);
    } catch {
      showToast('Sign-in was cancelled or blocked. You can still play locally.');
    }
  };

  const handleSignOut = async () => {
    await signOutPlayer();
    setUser(null);
    showToast('Signed out.');
  };

  const openSelect = (
    nextMode: GameMode,
    opts?: { roundKey?: ChampionshipRoundKey; opponentId?: CharacterId; opponentCollegeId?: string; arena?: ArenaThemeId }
  ) => {
    soundEngine.unlock();
    soundEngine.playUiClick(true);
    setMode(nextMode);

    if (opts?.roundKey) {
      setRoundKey(opts.roundKey);
    } else if (nextMode === 'boss') {
      setRoundKey('quarter');
    } else if (nextMode === 'championship') {
      const next = bracket.find((m) => !m.completed) || bracket[0];
      setRoundKey(next.roundKey);
      setOpponentId(next.opponentId);
      setOpponentCollegeId(next.opponentCollegeId);
      setArenaId(next.arena);
    } else {
      setRoundKey('qualifier');
    }

    if (opts?.opponentId) setOpponentId(opts.opponentId);
    if (opts?.opponentCollegeId) setOpponentCollegeId(opts.opponentCollegeId);
    if (opts?.arena) setArenaId(opts.arena);

    if (nextMode === 'boss') {
      setOpponentId('apexlegend');
      setArenaId('championship');
    } else if (nextMode === 'random') {
      randomizeLoadout();
    }

    setScreen('select');
    engineRef.current?.showCharacterShowcase(playerId, playerLegendary);
  };

  const randomizeLoadout = () => {
    const unlocked = ROSTER.filter(
      (c) => !c.isSecret || progress.unlockedCharacters.includes(c.id)
    );
    const p = unlocked[Math.floor(Math.random() * unlocked.length)];
    const others = unlocked.filter((c) => c.id !== p.id);
    const part = others[Math.floor(Math.random() * others.length)] || unlocked[0];
    const opp = ROSTER[Math.floor(Math.random() * ROSTER.length)];
    setPlayerId(p.id);
    setPlayerLegendary(false);
    setPartnerId(part.id);
    setOpponentId(opp.id);
    setOpponentCollegeId(pickRivalCollege(selectedCollegeId || 'iit_bombay').id);
    engineRef.current?.showCharacterShowcase(p.id, false);
  };

  const handleSelectPlayer = (id: CharacterId) => {
    soundEngine.playUiClick(false);
    setPlayerId(id);
    const def = ROSTER_BY_ID[id];
    const keepLeg = playerLegendary && progress.unlockedSkins.includes(def.legendarySkin.id);
    setPlayerLegendary(keepLeg);
    if (partnerId === id) {
      const alt = MAIN_ROSTER.find((c) => c.id !== id);
      if (alt) setPartnerId(alt.id);
    }
    engineRef.current?.showCharacterShowcase(id, keepLeg);
    soundEngine.speakCharacterLine(def, def.voice.selectLine);
  };

  const handleToggleLegendary = (leg: boolean) => {
    soundEngine.playUiClick(true);
    setPlayerLegendary(leg);
    engineRef.current?.showCharacterShowcase(playerId, leg);
  };

  const launchMatch = (opts?: {
    overrideOpp?: CharacterId;
    overrideOppCollege?: string;
    overrideArena?: ArenaThemeId;
    overrideRoundKey?: ChampionshipRoundKey;
    wave?: number;
    carryHp?: number;
  }) => {
    if (!selectedCollegeId) {
      showToast('Please select your college first!');
      return;
    }
    soundEngine.unlock();
    const rk = opts?.overrideRoundKey || roundKey;
    const roundDef = ROUND_BY_KEY[rk];
    const opp = opts?.overrideOpp || opponentId;
    const oppCol = opts?.overrideOppCollege || opponentCollegeId || pickRivalCollege(selectedCollegeId).id;
    const arena = opts?.overrideArena || arenaId || roundDef.arena;
    const wave = opts?.wave ?? 1;

    // Fresh unique match ID per launched battle prevents duplicate scoring
    const newMatchId = generateMatchId();
    activeMatchIdRef.current = newMatchId;
    finishHandledRef.current = '';

    setRoundKey(rk);
    setOpponentId(opp);
    setOpponentCollegeId(oppCol);
    setArenaId(arena);
    setSurvivalWave(wave);
    setScreen('fight');

    engineRef.current?.startFight({
      playerId,
      playerLegendary:
        playerLegendary &&
        progress.unlockedSkins.includes(ROSTER_BY_ID[playerId].legendarySkin.id),
      partnerId,
      partnerLegendary: progress.unlockedSkins.includes(
        ROSTER_BY_ID[partnerId].legendarySkin.id
      ),
      opponentId: opp,
      opponentLegendary: opp === 'apexlegend',
      arenaId: arena,
      mode,
      roundLabel:
        mode === 'survival'
          ? `Wave ${wave} · ${roundDef.shortLabel}`
          : `R${roundDef.number} · ${roundDef.title}`,
      survivalWave: wave,
      playerHiddenUltUnlocked: progress.unlockedHiddenUltimates.includes(playerId),
      bossScaled: mode === 'boss' || rk === 'grand_final',
      carryHpRatio: opts?.carryHp,
    });
  };

  const handleRedeemCode = (raw: string): { ok: boolean; message: string } => {
    const next = {
      ...progress,
      unlockedCharacters: [...progress.unlockedCharacters],
      unlockedSkins: [...progress.unlockedSkins],
      unlockedHiddenUltimates: [...progress.unlockedHiddenUltimates],
    };
    if (raw === SECRET_CODES.UNLOCK_KALA) {
      if (!next.unlockedCharacters.includes('kalashadow'))
        next.unlockedCharacters.push('kalashadow');
      saveProgress(next);
      setProgress(next);
      return { ok: true, message: 'KalaShadow unlocked!' };
    }
    if (raw === SECRET_CODES.UNLOCK_SKINS) {
      ROSTER.forEach((c) => {
        if (!next.unlockedSkins.includes(c.legendarySkin.id))
          next.unlockedSkins.push(c.legendarySkin.id);
      });
      saveProgress(next);
      setProgress(next);
      return { ok: true, message: 'All Legendary Skins unlocked!' };
    }
    if (raw === SECRET_CODES.UNLOCK_ALL) {
      ROSTER.forEach((c) => {
        if (!next.unlockedCharacters.includes(c.id)) next.unlockedCharacters.push(c.id);
        if (!next.unlockedSkins.includes(c.legendarySkin.id))
          next.unlockedSkins.push(c.legendarySkin.id);
        if (!next.unlockedHiddenUltimates.includes(c.id))
          next.unlockedHiddenUltimates.push(c.id);
      });
      next.secretCodeEntered = true;
      saveProgress(next);
      setProgress(next);
      return {
        ok: true,
        message: 'All secret fighters, legendary skins, and hidden ultimates unlocked!',
      };
    }
    return {
      ok: false,
      message: 'Invalid secret code. Try SHADOW, DRIP, or LEGENDS2026.',
    };
  };

  const handleUpdateAudio = (music: number, sfx: number, voice: boolean) => {
    const next = { ...progress, musicVolume: music, sfxVolume: sfx, voiceEnabled: voice };
    saveProgress(next);
    setProgress(next);
  };

  const goHome = () => {
    soundEngine.playUiClick(false);
    setScreen('title');
    engineRef.current?.setupTitleScene();
  };

  const duo = getDuoCollaboration(playerId, partnerId);
  const myCollegeStanding = standings.find((c) => c.id === selectedCollegeId);
  const playerCollegeMeta = COLLEGE_BY_ID[selectedCollegeId] || COLLEGE_BY_ID.iit_bombay;
  const oppCollegeMeta = COLLEGE_BY_ID[opponentCollegeId] || COLLEGE_BY_ID.iit_delhi;

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#070912]">
      {/* Isolated stable WebGL 3D Canvas */}
      <div ref={mountRef} className="fixed inset-0 z-0 h-full w-full" />

      {/* Subtle transient esports toast */}
      {notice && (
        <div className="pointer-events-none fixed bottom-4 left-1/2 z-50 -translate-x-1/2 rounded-xl border border-[#38bdf8]/60 bg-[#0a0f1f]/95 px-4 py-2 text-xs font-semibold text-[#f8fafc] shadow-2xl">
          {notice}
        </div>
      )}

      {/* HOME PAGE WITH LIVE COLLEGE CHAMPIONSHIP LEADERBOARD AT TOP */}
      {screen === 'title' && (
        <CollegeLeaderboardHome
          standings={standings}
          selectedCollegeId={selectedCollegeId}
          onSelectCollege={handleSelectCollege}
          onOpenDashboard={(cid) => {
            setDashboardCollegeId(cid);
            setScreen('dashboard');
          }}
          onPlayQuick={() => openSelect('quick')}
          onOpenTournament={() => setScreen('tournament')}
          onOpenSecrets={() => setScreen('secrets')}
          onOpenGuide={() => setGuideOpen(true)}
          onOpenCoach={() => setCoachOpen(true)}
          user={user}
          onSignIn={handleSignIn}
          onSignOut={handleSignOut}
          muted={muted}
          onToggleMute={() => setMuted((m) => !m)}
          isFullscreen={isFullscreen}
          onToggleFullscreen={toggleFullscreen}
          wins={progress.wins}
          championships={progress.tournamentChampionships}
          unlockedCount={progress.unlockedCharacters.length}
          totalRoster={ROSTER.length}
          cloudConnected={cloudConnected}
        />
      )}

      {/* DEDICATED COLLEGE DASHBOARD */}
      {screen === 'dashboard' && (
        <CollegeDashboard
          standings={standings}
          collegeId={dashboardCollegeId}
          onChangeCollege={setDashboardCollegeId}
          matches={allMatches}
          onPlayForCollege={(cid) => {
            handleSelectCollege(cid);
            openSelect('quick');
          }}
          onBack={goHome}
        />
      )}

      {/* 5-STEP FIGHT SELECTION SCREEN */}
      {screen === 'select' && (
        <CharacterSelectScreen
          mode={mode}
          roundKey={roundKey}
          onSelectRound={setRoundKey}
          standings={standings}
          selectedCollegeId={selectedCollegeId}
          opponentCollegeId={opponentCollegeId}
          onSelectCollege={handleSelectCollege}
          onSelectOpponentCollege={setOpponentCollegeId}
          playerId={playerId}
          playerLegendary={playerLegendary}
          partnerId={partnerId}
          opponentId={opponentId}
          arenaId={arenaId}
          progress={progress}
          onSelectPlayer={handleSelectPlayer}
          onToggleLegendary={handleToggleLegendary}
          onSelectPartner={setPartnerId}
          onSelectOpponent={setOpponentId}
          onSelectArena={(a) => {
            setArenaId(a);
            engineRef.current?.setArenaTheme(a);
          }}
          onPlayVoice={() => {
            const def = ROSTER_BY_ID[playerId];
            soundEngine.speakCharacterLine(def, def.voice.catchphrase);
          }}
          onRandomize={randomizeLoadout}
          onOpenCoach={() => setCoachOpen(true)}
          onOpenGuide={() => setGuideOpen(true)}
          isFullscreen={isFullscreen}
          onToggleFullscreen={toggleFullscreen}
          onStartMatch={() => launchMatch()}
          onBack={goHome}
        />
      )}

      {/* 5-ROUND CHAMPIONSHIP BRACKET HUB */}
      {screen === 'tournament' && (
        <TournamentScreen
          standings={standings}
          selectedCollegeId={selectedCollegeId}
          bracket={bracket}
          bestSurvivalStreak={progress.bestSurvivalStreak}
          championshipsWon={progress.tournamentChampionships}
          onBack={goHome}
          onOpenDashboard={(cid) => {
            setDashboardCollegeId(cid);
            setScreen('dashboard');
          }}
          onStartMode={(m) => openSelect(m)}
          onPlayBracketRound={(m) =>
            openSelect('championship', {
              roundKey: m.roundKey,
              opponentId: m.opponentId,
              opponentCollegeId: m.opponentCollegeId,
              arena: m.arena,
            })
          }
          onResetBracket={() => setBracket(createTournamentBracket(selectedCollegeId || 'iit_bombay'))}
        />
      )}

      {/* SECRETS & AUDIO VAULT */}
      {screen === 'secrets' && (
        <SecretsVault
          progress={progress}
          onBack={goHome}
          onRedeemCode={handleRedeemCode}
          onUpdateAudio={handleUpdateAudio}
          onPreviewSkin={(cid, leg) => {
            setPlayerId(cid);
            setPlayerLegendary(
              leg && progress.unlockedSkins.includes(ROSTER_BY_ID[cid].legendarySkin.id)
            );
            setScreen('select');
            engineRef.current?.showCharacterShowcase(
              cid,
              leg && progress.unlockedSkins.includes(ROSTER_BY_ID[cid].legendarySkin.id)
            );
          }}
        />
      )}

      {/* IN-MATCH FIGHT HUD WITH COLLEGE NAMES */}
      {screen === 'fight' && hud && (
        <FightHud
          hud={hud}
          playerDef={ROSTER_BY_ID[hud.player.id]}
          enemyDef={ROSTER_BY_ID[hud.enemy.id]}
          playerCollegeName={playerCollegeMeta.name}
          playerCollegeCode={playerCollegeMeta.shortCode}
          opponentCollegeName={oppCollegeMeta.name}
          opponentCollegeCode={oppCollegeMeta.shortCode}
          muted={muted}
          isFullscreen={isFullscreen}
          onToggleMute={() => setMuted((m) => !m)}
          onToggleFullscreen={toggleFullscreen}
          onPauseToggle={() => engineRef.current?.setPaused(hud.phase !== 'paused')}
          onOpenGuide={() => {
            if (hud.phase === 'fighting') engineRef.current?.setPaused(true);
            setGuideOpen(true);
          }}
          onQuit={goHome}
          onVirtualMove={(x, z) => engineRef.current?.setVirtualMove(x, z)}
          onAction={(a) => engineRef.current?.triggerPlayerAction(a)}
        />
      )}

      {/* MATCH RESULT WITH COLLEGE POINTS & NEXT ROUND PROGRESSION */}
      {screen === 'result' && result && (
        <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-black/80 p-3 sm:p-4">
          <div className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-2xl border border-[#38bdf8]/45 bg-[#0a0f1f] p-5 text-center shadow-[0_0_50px_rgba(56,189,248,0.2)] sm:p-7">
            <div className="text-[11px] font-bold uppercase tracking-widest text-[#a855f7]">
              {result.championCrowned
                ? 'Grand Final Champion!'
                : `Round ${result.roundNumber}: ${result.roundTitle}`}
            </div>
            <h2
              className={`mt-1 font-display text-4xl font-extrabold tracking-wide sm:text-5xl ${
                result.won ? 'text-[#facc15]' : 'text-[#f87171]'
              }`}
            >
              {result.won ? 'Victory' : 'Defeat'}
            </h2>

            {/* College Scoring Banner */}
            <div className="mt-3 rounded-xl border border-[#facc15]/35 bg-[#121629] px-4 py-3">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-[#94a3b8]">
                {result.collegeName} vs {result.opponentCollegeName}
              </div>
              <div className="mt-1 flex items-center justify-center gap-2 font-mono-num text-2xl font-extrabold text-[#facc15]">
                <Trophy className="h-5 w-5" />
                {result.won ? `+${result.pointsEarned} PTS` : '+0 PTS'}
              </div>
              <div className="mt-1 flex items-center justify-center gap-1.5 text-[11px] text-[#38bdf8]">
                <CheckCircle2 className="h-3.5 w-3.5" />
                {result.syncedToCloud
                  ? `Synced to live leaderboard · Rank #${myCollegeStanding?.rank || '-'}`
                  : 'Recorded locally · Sign in on Home to sync live'}
              </div>
            </div>

            <p className="mt-3 text-xs text-[#cbd5e1] sm:text-sm">
              &ldquo;{result.dialogue}&rdquo;
            </p>

            <div className="mt-4 grid grid-cols-3 gap-2 border-y border-[#1e293b] py-3 text-center">
              <div>
                <div className="font-mono-num text-lg font-bold text-[#f8fafc]">{result.durationSec}s</div>
                <div className="text-[10px] text-[#94a3b8]">Time</div>
              </div>
              <div>
                <div className="font-mono-num text-lg font-bold text-[#38bdf8]">{result.maxCombo}</div>
                <div className="text-[10px] text-[#94a3b8]">Max Combo</div>
              </div>
              <div>
                <div className="font-mono-num text-lg font-bold text-[#f8fafc]">{result.remainingHpPct}%</div>
                <div className="text-[10px] text-[#94a3b8]">HP Left</div>
              </div>
            </div>

            {result.newUnlocks.length > 0 && (
              <div className="mt-3 rounded-lg border border-[#facc15]/50 bg-[#261f07] p-3 text-xs text-[#fef08a]">
                <div className="font-semibold">Unlocked!</div>
                {result.newUnlocks.map((u) => (
                  <div key={u}>{u}</div>
                ))}
              </div>
            )}

            <div className="mt-5 flex flex-wrap justify-center gap-2">
              {result.won && result.mode === 'survival' && (
                <button
                  onClick={() => {
                    const nextWave = result.survivalWave + 1;
                    const randOpp = ROSTER[Math.floor(Math.random() * ROSTER.length)].id;
                    launchMatch({
                      overrideOpp: randOpp,
                      overrideOppCollege: pickRivalCollege(selectedCollegeId).id,
                      wave: nextWave,
                      carryHp: survivalHpRatio,
                    });
                  }}
                  className="rounded-lg bg-gradient-to-r from-[#0ea5e9] to-[#a855f7] px-5 py-2.5 text-sm font-bold text-white"
                >
                  Next Wave ({result.survivalWave + 1})
                </button>
              )}
              {result.won && result.mode === 'championship' && !result.championCrowned && (
                <button
                  onClick={() => {
                    const next = bracket.find((m) => !m.completed);
                    if (next) {
                      launchMatch({
                        overrideOpp: next.opponentId,
                        overrideOppCollege: next.opponentCollegeId,
                        overrideArena: next.arena,
                        overrideRoundKey: next.roundKey,
                      });
                    }
                  }}
                  className="rounded-lg bg-gradient-to-r from-[#0ea5e9] to-[#a855f7] px-5 py-2.5 text-sm font-bold text-white"
                >
                  Next Round ({bracket.find((m) => !m.completed)?.roundName})
                </button>
              )}
              <button
                onClick={() => launchMatch()}
                className="rounded-lg bg-[#facc15] px-4 py-2.5 text-sm font-bold text-[#070910] hover:bg-[#fde047]"
              >
                Rematch
              </button>
              <button
                onClick={() => {
                  setDashboardCollegeId(result.collegeId);
                  setScreen('dashboard');
                }}
                className="flex items-center gap-1 rounded-lg border border-[#38bdf8]/50 px-3.5 py-2.5 text-sm font-medium text-[#38bdf8] hover:bg-[#38bdf8]/10"
              >
                <BarChart3 className="h-4 w-4" />
                Dashboard
              </button>
              <button
                onClick={() => setCoachOpen(true)}
                className="flex items-center gap-1 rounded-lg border border-[#334155] px-3.5 py-2.5 text-sm font-medium text-[#cbd5e1] hover:border-[#a855f7]"
              >
                <Brain className="h-4 w-4" />
                Coach
              </button>
              <button
                onClick={goHome}
                className="rounded-lg border border-[#334155] px-4 py-2.5 text-sm font-medium text-[#e2e8f0] hover:bg-[#1e293b]"
              >
                Leaderboard
              </button>
            </div>
          </div>
        </div>
      )}

      {/* High-Thinking Fight Coach Modal */}
      <CoachModal
        open={coachOpen}
        onClose={() => setCoachOpen(false)}
        player={ROSTER_BY_ID[playerId]}
        partner={ROSTER_BY_ID[partnerId]}
        opponent={ROSTER_BY_ID[opponentId]}
        duoName={duo.name}
      />

      {/* Mobile & God of War Combat Guide Modal */}
      <GuideModal open={guideOpen} onClose={() => setGuideOpen(false)} />
    </div>
  );
}
