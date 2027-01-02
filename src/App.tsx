import { useEffect, useRef, useState } from 'react';
import { BookOpen, Brain, Maximize, Minimize, Shield, Swords, Trophy, Volume2, VolumeX } from 'lucide-react';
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
import { loadProgress, saveProgress } from './game/storage';
import { soundEngine } from './game/audio';
import { CreatorBattleEngine } from './game/engine';
import { CharacterSelectScreen } from './components/CharacterSelectScreen';
import { TournamentScreen } from './components/TournamentScreen';
import { FightHud } from './components/FightHud';
import { SecretsVault } from './components/SecretsVault';
import { CoachModal } from './components/CoachModal';
import { GuideModal } from './components/GuideModal';

function createTournamentBracket(): TournamentMatch[] {
  const pool = [...MAIN_ROSTER].sort(() => Math.random() - 0.5).slice(0, 3);
  return [
    { id: 'r1', roundName: 'Quarterfinal', opponentId: pool[0].id, arena: 'dusk', completed: false, won: false },
    { id: 'r2', roundName: 'Semifinal', opponentId: pool[1].id, arena: 'stadium', completed: false, won: false },
    { id: 'r3', roundName: 'Rival Clash', opponentId: pool[2].id, arena: 'stadium', completed: false, won: false },
    { id: 'r4', roundName: 'Grand Final', opponentId: 'apexlegend', arena: 'championship', completed: false, won: false },
  ];
}

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<CreatorBattleEngine | null>(null);

  const [progress, setProgress] = useState<SavedProgress>(() => loadProgress());
  const [screen, setScreen] = useState<GameScreen>('title');
  const [mode, setMode] = useState<GameMode>('quick');

  const [playerId, setPlayerId] = useState<CharacterId>('scout');
  const [playerLegendary, setPlayerLegendary] = useState(false);
  const [partnerId, setPartnerId] = useState<CharacterId>('quazi');
  const [opponentId, setOpponentId] = useState<CharacterId>('elvish');
  const [arenaId, setArenaId] = useState<ArenaThemeId>('dusk');

  const [bracket, setBracket] = useState<TournamentMatch[]>(() => createTournamentBracket());
  const [survivalWave, setSurvivalWave] = useState(1);
  const [survivalHpRatio, setSurvivalHpRatio] = useState<number>(1);
  const [hud, setHud] = useState<MatchHudSnapshot | null>(null);
  const [result, setResult] = useState<MatchResultSummary | null>(null);
  const [coachOpen, setCoachOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [muted, setMuted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Refs so stable engine callbacks always see latest state
  const stateRef = useRef({
    mode,
    playerId,
    partnerId,
    opponentId,
    survivalWave,
    progress,
    bracket,
  });
  stateRef.current = {
    mode,
    playerId,
    partnerId,
    opponentId,
    survivalWave,
    progress,
    bracket,
  };

  useEffect(() => {
    soundEngine.setVolumes(muted ? 0 : progress.musicVolume, muted ? 0 : progress.sfxVolume, progress.voiceEnabled && !muted);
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
          if (next.perCharWins[s.playerId] >= 2 && !next.unlockedSkins.includes(pDef.legendarySkin.id)) {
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
            const idx = s.bracket.findIndex((m) => !m.completed);
            if (idx >= 0) {
              const updated = s.bracket.map((m, i) => (i === idx ? { ...m, completed: true, won: true } : m));
              setBracket(updated);
              tournamentAdvanced = true;
              if (idx === s.bracket.length - 1) {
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
          const idx = s.bracket.findIndex((m) => !m.completed);
          if (idx >= 0) {
            const updated = s.bracket.map((m, i) => (i === idx ? { ...m, completed: true, won: false } : m));
            setBracket(updated);
          }
        }

        saveProgress(next);
        setProgress(next);
        setResult({
          won,
          mode: s.mode,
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
        });
        setScreen('result');
      },
    });
    engineRef.current = engine;
    return () => {
      soundEngine.stopMusic();
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  const openSelect = (nextMode: GameMode) => {
    soundEngine.unlock();
    soundEngine.playUiClick(true);
    setMode(nextMode);
    if (nextMode === 'boss') {
      setOpponentId('apexlegend');
      setArenaId('championship');
    } else if (nextMode === 'random') {
      randomizeLoadout();
    } else if (nextMode === 'championship') {
      const next = bracket.find((m) => !m.completed) || bracket[0];
      setOpponentId(next.opponentId);
      setArenaId(next.arena);
    }
    setScreen('select');
    engineRef.current?.showCharacterShowcase(playerId, playerLegendary);
  };

  const randomizeLoadout = () => {
    const unlocked = ROSTER.filter((c) => !c.isSecret || progress.unlockedCharacters.includes(c.id));
    const p = unlocked[Math.floor(Math.random() * unlocked.length)];
    const others = unlocked.filter((c) => c.id !== p.id);
    const part = others[Math.floor(Math.random() * others.length)] || unlocked[0];
    const opp = ROSTER[Math.floor(Math.random() * ROSTER.length)];
    setPlayerId(p.id);
    setPlayerLegendary(false);
    setPartnerId(part.id);
    setOpponentId(opp.id);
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

  const launchMatch = (opts?: { overrideOpp?: CharacterId; overrideArena?: ArenaThemeId; wave?: number; carryHp?: number; roundLabel?: string }) => {
    soundEngine.unlock();
    const opp = opts?.overrideOpp || opponentId;
    const arena = opts?.overrideArena || arenaId;
    const wave = opts?.wave ?? (mode === 'survival' ? 1 : 1);
    setOpponentId(opp);
    setArenaId(arena);
    setSurvivalWave(wave);
    setScreen('fight');
    engineRef.current?.startFight({
      playerId,
      playerLegendary: playerLegendary && progress.unlockedSkins.includes(ROSTER_BY_ID[playerId].legendarySkin.id),
      partnerId,
      partnerLegendary: progress.unlockedSkins.includes(ROSTER_BY_ID[partnerId].legendarySkin.id),
      opponentId: opp,
      opponentLegendary: opp === 'apexlegend',
      arenaId: arena,
      mode,
      roundLabel:
        opts?.roundLabel ||
        (mode === 'boss'
          ? 'Boss Fight'
          : mode === 'survival'
          ? `Wave ${wave}`
          : mode === 'championship'
          ? bracket.find((m) => !m.completed)?.roundName || 'Grand Final'
          : '1 vs 1 Battle'),
      survivalWave: wave,
      playerHiddenUltUnlocked: progress.unlockedHiddenUltimates.includes(playerId),
      bossScaled: mode === 'boss' || (mode === 'championship' && opp === 'apexlegend'),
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
      if (!next.unlockedCharacters.includes('kalashadow')) next.unlockedCharacters.push('kalashadow');
      saveProgress(next);
      setProgress(next);
      return { ok: true, message: 'KalaShadow unlocked!' };
    }
    if (raw === SECRET_CODES.UNLOCK_SKINS) {
      ROSTER.forEach((c) => {
        if (!next.unlockedSkins.includes(c.legendarySkin.id)) next.unlockedSkins.push(c.legendarySkin.id);
      });
      saveProgress(next);
      setProgress(next);
      return { ok: true, message: 'All Legendary Skins unlocked!' };
    }
    if (raw === SECRET_CODES.UNLOCK_ALL) {
      ROSTER.forEach((c) => {
        if (!next.unlockedCharacters.includes(c.id)) next.unlockedCharacters.push(c.id);
        if (!next.unlockedSkins.includes(c.legendarySkin.id)) next.unlockedSkins.push(c.legendarySkin.id);
        if (!next.unlockedHiddenUltimates.includes(c.id)) next.unlockedHiddenUltimates.push(c.id);
      });
      next.secretCodeEntered = true;
      saveProgress(next);
      setProgress(next);
      return { ok: true, message: 'All secret fighters, legendary skins, and hidden ultimates unlocked!' };
    }
    return { ok: false, message: 'Invalid secret code. Try SHADOW, DRIP, or LEGENDS2026.' };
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

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#0b0d12]">
      {/* Isolated stable WebGL 3D Canvas */}
      <div ref={mountRef} className="fixed inset-0 z-0 h-full w-full" />

      {/* TITLE SCREEN */}
      {screen === 'title' && (
        <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-4 sm:p-6 md:p-10">
          <header className="pointer-events-auto flex items-center justify-between gap-3 sm:gap-6">
            <span className="shrink-0 whitespace-nowrap font-display text-xl font-extrabold tracking-wide text-[#f5f3ee] sm:text-2xl">
              Creator Battle 3D
            </span>
            <nav className="hidden items-center gap-7 text-sm font-medium text-[#d1d5db] md:flex">
              <button onClick={() => openSelect('quick')} className="hover:text-[#f59e0b] whitespace-nowrap">
                Fighters
              </button>
              <button onClick={() => setScreen('tournament')} className="hover:text-[#f59e0b] whitespace-nowrap">
                Tournament
              </button>
              <button onClick={() => setScreen('secrets')} className="hover:text-[#f59e0b] whitespace-nowrap">
                Secrets &amp; Duos
              </button>
              <button onClick={() => setGuideOpen(true)} className="hover:text-[#f59e0b] whitespace-nowrap">
                Guide
              </button>
              <button onClick={() => setCoachOpen(true)} className="hover:text-[#f59e0b] whitespace-nowrap">
                Fight Coach
              </button>
            </nav>
            <div className="flex shrink-0 items-center gap-2">
              <button
                onClick={toggleFullscreen}
                aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
                title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen Game'}
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#343a4a] bg-[#10131b]/90 text-[#f5f3ee] hover:border-[#f59e0b] sm:h-10 sm:w-10"
              >
                {isFullscreen ? <Minimize className="h-4 w-4" /> : <Maximize className="h-4 w-4" />}
              </button>
              <button
                onClick={() => setMuted((m) => !m)}
                aria-label={muted ? 'Unmute' : 'Mute'}
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#343a4a] bg-[#10131b]/90 text-[#f5f3ee] hover:border-[#f59e0b] sm:h-10 sm:w-10"
              >
                {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
              </button>
            </div>
          </header>

          <div className="flex flex-col items-start gap-3 pb-4 sm:gap-4 sm:pb-6 md:pb-12">
            <div className="text-[11px] font-medium tracking-wide text-[#fbbf24] sm:text-xs">
              8 Iconic Creator Archetypes &middot; 2 Hidden Legends &middot; 3D Arena Combat
            </div>
            <h1 className="max-w-xl text-balance font-display text-4xl font-extrabold leading-[0.95] tracking-tight text-[#f5f3ee] drop-shadow-[0_6px_28px_rgba(0,0,0,0.85)] sm:text-6xl md:text-7xl">
              Arena of Indian Legends
            </h1>
            <p className="max-w-md text-xs leading-relaxed text-[#d1d5db] drop-shadow sm:text-sm">
              Original creator-inspired 3D fighters, unique specials, duo collaboration attacks, legendary skins, and a full championship bracket.
            </p>
            <div className="pointer-events-auto mt-1 flex flex-wrap items-center gap-2 sm:mt-2 sm:gap-3">
              <button
                onClick={() => openSelect('quick')}
                className="flex items-center gap-2 rounded-lg bg-[#f59e0b] px-5 py-2.5 font-display text-lg font-bold tracking-wider text-[#111318] transition hover:bg-[#fbbf24] sm:px-6 sm:py-3 sm:text-xl"
              >
                <Swords className="h-4 w-4 sm:h-5 sm:w-5" />
                Play 1 vs 1
              </button>
              <button
                onClick={() => setScreen('tournament')}
                className="flex items-center gap-2 rounded-lg border border-[#3c4355] bg-[#11141c]/92 px-4 py-2.5 font-display text-lg font-bold tracking-wider text-[#f5f3ee] transition hover:border-[#f59e0b] sm:px-5 sm:py-3 sm:text-xl"
              >
                <Trophy className="h-4 w-4 text-[#f59e0b] sm:h-5 sm:w-5" />
                Creator Tournament
              </button>
              <button
                onClick={() => setScreen('secrets')}
                className="flex items-center gap-1.5 rounded-lg border border-[#3c4355] bg-[#11141c]/92 px-3.5 py-2 text-xs font-semibold text-[#d1d5db] transition hover:border-[#f59e0b] sm:gap-2 sm:px-4 sm:py-3 sm:text-sm"
              >
                <Shield className="h-4 w-4 text-[#f59e0b]" />
                Secrets Vault
              </button>
              <button
                onClick={() => setGuideOpen(true)}
                className="flex items-center gap-1.5 rounded-lg border border-[#3c4355] bg-[#11141c]/92 px-3.5 py-2 text-xs font-semibold text-[#d1d5db] transition hover:border-[#f59e0b] sm:gap-2 sm:px-4 sm:py-3 sm:text-sm"
              >
                <BookOpen className="h-4 w-4 text-[#f59e0b]" />
                Controls Guide
              </button>
            </div>
          </div>

          <div className="text-[10px] text-[#9ca3af] tabular-nums sm:text-[11px]">
            {progress.wins} Wins &middot; {progress.tournamentChampionships} Championships &middot; {progress.unlockedCharacters.length}/{ROSTER.length} Fighters Unlocked
          </div>
        </div>
      )}

      {/* CHARACTER SELECT */}
      {screen === 'select' && (
        <CharacterSelectScreen
          mode={mode}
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

      {/* TOURNAMENT HUB */}
      {screen === 'tournament' && (
        <TournamentScreen
          progress={progress}
          bracket={bracket}
          onBack={goHome}
          onStartMode={(m) => openSelect(m)}
          onStartNextBracket={() => {
            const next = bracket.find((m) => !m.completed);
            if (!next) {
              const fresh = createTournamentBracket();
              setBracket(fresh);
              setMode('championship');
              setOpponentId(fresh[0].opponentId);
              setArenaId(fresh[0].arena);
              openSelect('championship');
            } else {
              openSelect('championship');
            }
          }}
          onResetBracket={() => setBracket(createTournamentBracket())}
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
            setPlayerLegendary(leg && progress.unlockedSkins.includes(ROSTER_BY_ID[cid].legendarySkin.id));
            setScreen('select');
            engineRef.current?.showCharacterShowcase(cid, leg && progress.unlockedSkins.includes(ROSTER_BY_ID[cid].legendarySkin.id));
          }}
        />
      )}

      {/* FIGHT HUD */}
      {screen === 'fight' && hud && (
        <FightHud
          hud={hud}
          playerDef={ROSTER_BY_ID[hud.player.id]}
          enemyDef={ROSTER_BY_ID[hud.enemy.id]}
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

      {/* MATCH RESULT */}
      {screen === 'result' && result && (
        <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-black/75 p-3 sm:p-4">
          <div className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-xl border border-[#2f3545] bg-[#12151d] p-5 text-center shadow-2xl sm:p-7">
            <div className="text-xs font-semibold text-[#fbbf24]">
              {result.championCrowned ? 'Ultimate Indian Champion!' : result.mode.toUpperCase()}
            </div>
            <h2 className="mt-1 font-display text-4xl font-extrabold tracking-wide text-[#f5f3ee] sm:text-5xl">
              {result.won ? 'Victory' : 'Defeat'}
            </h2>
            <p className="mt-2 text-sm text-[#d1d5db]">
              &ldquo;{result.dialogue}&rdquo;
            </p>

            <div className="mt-5 grid grid-cols-3 gap-2 border-y border-[#232734] py-4 text-center">
              <div>
                <div className="font-mono-num text-xl font-bold text-[#f5f3ee]">{result.durationSec}s</div>
                <div className="text-[11px] text-[#9ca3af]">Time</div>
              </div>
              <div>
                <div className="font-mono-num text-xl font-bold text-[#fbbf24]">{result.maxCombo}</div>
                <div className="text-[11px] text-[#9ca3af]">Max Combo</div>
              </div>
              <div>
                <div className="font-mono-num text-xl font-bold text-[#f5f3ee]">{result.remainingHpPct}%</div>
                <div className="text-[11px] text-[#9ca3af]">HP Left</div>
              </div>
            </div>

            {result.newUnlocks.length > 0 && (
              <div className="mt-4 rounded-lg border border-[#f59e0b]/50 bg-[#1d180f] p-3 text-xs text-[#fde68a]">
                <div className="font-semibold">Unlocked!</div>
                {result.newUnlocks.map((u) => (
                  <div key={u}>{u}</div>
                ))}
              </div>
            )}

            <div className="mt-6 flex flex-wrap justify-center gap-2">
              {result.won && result.mode === 'survival' && (
                <button
                  onClick={() => {
                    const nextWave = result.survivalWave + 1;
                    const randOpp = ROSTER[Math.floor(Math.random() * ROSTER.length)].id;
                    launchMatch({ overrideOpp: randOpp, wave: nextWave, carryHp: survivalHpRatio });
                  }}
                  className="rounded-lg bg-[#f59e0b] px-5 py-2.5 text-sm font-bold text-[#111318] hover:bg-[#fbbf24]"
                >
                  Next Wave ({result.survivalWave + 1})
                </button>
              )}
              {result.won && result.mode === 'championship' && !result.championCrowned && (
                <button
                  onClick={() => {
                    const next = bracket.find((m) => !m.completed);
                    if (next) {
                      launchMatch({ overrideOpp: next.opponentId, overrideArena: next.arena, roundLabel: next.roundName });
                    }
                  }}
                  className="rounded-lg bg-[#f59e0b] px-5 py-2.5 text-sm font-bold text-[#111318] hover:bg-[#fbbf24]"
                >
                  Next Tournament Round
                </button>
              )}
              <button
                onClick={() => launchMatch()}
                className="rounded-lg bg-[#f59e0b] px-5 py-2.5 text-sm font-bold text-[#111318] hover:bg-[#fbbf24]"
              >
                Rematch
              </button>
              <button
                onClick={() => setCoachOpen(true)}
                className="flex items-center gap-1.5 rounded-lg border border-[#343a4a] px-4 py-2.5 text-sm font-medium text-[#f59e0b] hover:border-[#f59e0b]"
              >
                <Brain className="h-4 w-4" />
                Coach
              </button>
              <button
                onClick={goHome}
                className="rounded-lg border border-[#343a4a] px-4 py-2.5 text-sm font-medium text-[#e5e7eb] hover:bg-[#1f2430]"
              >
                Menu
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
