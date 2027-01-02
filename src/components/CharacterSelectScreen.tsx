import { ArrowLeft, BookOpen, Brain, Lock, Maximize, Minimize, Shuffle, Swords, Volume2 } from 'lucide-react';
import { ArenaThemeId, CharacterId, GameMode, SavedProgress } from '../game/types';
import { ARENA_THEMES, ROSTER, ROSTER_BY_ID, getDuoCollaboration } from '../game/roster';
import { CHAMPIONSHIP_ROUNDS, ChampionshipRoundKey, CollegeStanding } from '../game/colleges';
import { FighterPortrait } from './FighterPortrait';
import { CollegePicker } from './CollegePicker';

interface CharacterSelectScreenProps {
  mode: GameMode;
  roundKey: ChampionshipRoundKey;
  onSelectRound: (key: ChampionshipRoundKey) => void;
  standings: CollegeStanding[];
  selectedCollegeId: string;
  opponentCollegeId: string;
  onSelectCollege: (id: string) => void;
  onSelectOpponentCollege: (id: string) => void;
  playerId: CharacterId;
  playerLegendary: boolean;
  partnerId: CharacterId;
  opponentId: CharacterId;
  arenaId: ArenaThemeId;
  progress: SavedProgress;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  onSelectPlayer: (id: CharacterId) => void;
  onToggleLegendary: (legendary: boolean) => void;
  onSelectPartner: (id: CharacterId) => void;
  onSelectOpponent: (id: CharacterId) => void;
  onSelectArena: (id: ArenaThemeId) => void;
  onPlayVoice: () => void;
  onRandomize: () => void;
  onOpenCoach: () => void;
  onOpenGuide: () => void;
  onStartMatch: () => void;
  onBack: () => void;
}

export function CharacterSelectScreen({
  mode,
  roundKey,
  onSelectRound,
  standings,
  selectedCollegeId,
  opponentCollegeId,
  onSelectCollege,
  onSelectOpponentCollege,
  playerId,
  playerLegendary,
  partnerId,
  opponentId,
  arenaId,
  progress,
  isFullscreen,
  onToggleFullscreen,
  onSelectPlayer,
  onToggleLegendary,
  onSelectPartner,
  onSelectOpponent,
  onSelectArena,
  onPlayVoice,
  onRandomize,
  onOpenCoach,
  onOpenGuide,
  onStartMatch,
  onBack,
}: CharacterSelectScreenProps) {
  const player = ROSTER_BY_ID[playerId];
  const opponent = ROSTER_BY_ID[opponentId];
  const myCollege = standings.find((c) => c.id === selectedCollegeId) || null;
  const oppCollege = standings.find((c) => c.id === opponentCollegeId) || null;
  const activeRound = CHAMPIONSHIP_ROUNDS.find((r) => r.key === roundKey) || CHAMPIONSHIP_ROUNDS[0];
  const duo = getDuoCollaboration(playerId, partnerId);
  const legUnlocked = progress.unlockedSkins.includes(player.legendarySkin.id);
  const hultUnlocked = progress.unlockedHiddenUltimates.includes(player.id);

  const statRows: { label: string; value: number }[] = [
    { label: 'HP', value: player.stats.hp },
    { label: 'SPD', value: player.stats.speed },
    { label: 'PWR', value: player.stats.power },
    { label: 'DEF', value: player.stats.defense },
    { label: 'ENG', value: player.stats.energy },
  ];

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-3 sm:p-5">
      {/* Responsive Top Bar */}
      <div className="pointer-events-auto flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 sm:gap-3">
          <button
            onClick={onBack}
            className="flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#38bdf8]/40 bg-[#0b1020]/95 px-3 py-1.5 text-xs font-medium text-[#e2e8f0] hover:border-[#a855f7]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Back</span>
          </button>
          <div>
            <span className="font-display text-xl font-extrabold leading-none tracking-wide text-[#f8fafc] sm:text-2xl">
              {mode === 'championship'
                ? `Round ${activeRound.number}: ${activeRound.title}`
                : mode === 'boss'
                ? 'Boss Fight'
                : mode === 'survival'
                ? 'Survival Mode'
                : mode === 'random'
                ? 'Random Challenge'
                : 'Battle Setup'}
            </span>
            <div className="font-mono-num text-[10px] font-semibold text-[#facc15]">
              Win Reward: +{activeRound.points} College Points
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            onClick={onRandomize}
            aria-label="Randomize"
            className="flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#334155] bg-[#0b1020]/95 px-2.5 py-1.5 text-xs font-medium text-[#e2e8f0] hover:border-[#38bdf8] sm:px-3"
          >
            <Shuffle className="h-3.5 w-3.5 text-[#38bdf8]" />
            <span className="hidden sm:inline">Random</span>
          </button>
          <button
            onClick={onOpenGuide}
            aria-label="Open Guide"
            className="flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#334155] bg-[#0b1020]/95 px-2.5 py-1.5 text-xs font-medium text-[#e2e8f0] hover:border-[#38bdf8] sm:px-3"
          >
            <BookOpen className="h-3.5 w-3.5 text-[#a855f7]" />
            <span className="hidden sm:inline">Guide</span>
          </button>
          <button
            onClick={onOpenCoach}
            aria-label="Fight Coach"
            className="flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#334155] bg-[#0b1020]/95 px-2.5 py-1.5 text-xs font-medium text-[#38bdf8] hover:border-[#a855f7] sm:px-3"
          >
            <Brain className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Coach</span>
          </button>
          <button
            onClick={onToggleFullscreen}
            aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
            className="flex h-[38px] w-[38px] items-center justify-center rounded-lg border border-[#334155] bg-[#0b1020]/95 text-[#f8fafc] hover:border-[#38bdf8]"
          >
            {isFullscreen ? <Minimize className="h-4 w-4" /> : <Maximize className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Main Responsive Split */}
      <div className="flex flex-1 flex-col justify-end gap-3 overflow-hidden py-2 lg:flex-row lg:items-center lg:justify-between lg:gap-6 lg:py-4">
        {/* Left Featured Matchup Card (Player vs Opponent College) */}
        <div className="hidden flex-col gap-3 self-end pb-1 lg:flex">
          <div className="relative h-[240px] w-[330px] overflow-hidden rounded-xl border border-[#38bdf8]/40 bg-[#090d1a] shadow-2xl">
            <FighterPortrait
              charId={playerId}
              className="absolute inset-0 h-full w-full"
              imgClassName="object-cover object-top"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#070912] via-[#070912]/55 to-transparent" />
            <div className="relative flex h-full flex-col justify-end p-4">
              {myCollege && (
                <div className="mb-1 flex items-center gap-1.5 text-[11px] font-bold">
                  <span
                    className="rounded px-1.5 py-0.5 font-mono-num text-[9px] text-[#070910]"
                    style={{ backgroundColor: myCollege.accentHex }}
                  >
                    {myCollege.shortCode}
                  </span>
                  <span className="truncate text-[#e2e8f0]">{myCollege.name}</span>
                </div>
              )}
              <h2
                className="font-display text-4xl font-extrabold leading-none tracking-tight drop-shadow"
                style={{ color: playerLegendary ? '#facc15' : '#f8fafc' }}
              >
                {player.name}
              </h2>
              <p className="mt-1 line-clamp-2 text-xs text-[#cbd5e1]">
                &ldquo;{player.voice.catchphrase}&rdquo;
              </p>
              <div className="pointer-events-auto mt-2.5 flex flex-wrap items-center gap-1.5">
                <button
                  onClick={onPlayVoice}
                  className="flex items-center gap-1 rounded-md border border-white/20 bg-[#0b1020]/90 px-2.5 py-1 text-[11px] font-medium text-[#f8fafc] hover:border-[#38bdf8]"
                >
                  <Volume2 className="h-3 w-3 text-[#38bdf8]" />
                  Voice
                </button>
                <button
                  onClick={() => onToggleLegendary(false)}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-medium ${
                    !playerLegendary
                      ? 'bg-[#f8fafc] text-[#070910]'
                      : 'border border-white/20 bg-[#0b1020]/85 text-[#cbd5e1]'
                  }`}
                >
                  Default
                </button>
                <button
                  disabled={!legUnlocked}
                  onClick={() => onToggleLegendary(true)}
                  className={`flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-medium disabled:opacity-45 ${
                    playerLegendary
                      ? 'bg-[#facc15] text-[#070910]'
                      : 'border border-white/20 bg-[#0b1020]/85 text-[#facc15]'
                  }`}
                >
                  {!legUnlocked && <Lock className="h-2.5 w-2.5" />}
                  Legendary
                </button>
              </div>
            </div>
          </div>

          {/* Opponent Preview */}
          <div className="flex w-[330px] items-center justify-between gap-3 rounded-xl border border-[#a855f7]/40 bg-[#0a0f1f]/95 px-3.5 py-2.5">
            <div className="min-w-0">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[#a855f7]">
                Opponent College
              </div>
              <div className="truncate font-display text-lg font-bold leading-tight text-[#f8fafc]">
                {oppCollege?.name || 'Rival Campus'}
              </div>
              <div className="truncate text-[11px] text-[#94a3b8]">
                Fighter: {opponent.name} &middot; {opponent.title}
              </div>
            </div>
            <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-[#a855f7]/60">
              <FighterPortrait charId={opponentId} className="h-full w-full" imgClassName="object-cover object-top" />
            </div>
          </div>
        </div>

        {/* Right 5-Step Loadout & Roster Drawer */}
        <div className="custom-scroll pointer-events-auto flex max-h-[62vh] w-full flex-col gap-3 overflow-y-auto rounded-xl border border-[#38bdf8]/30 bg-[#0a0e1d]/96 p-3.5 shadow-2xl sm:p-5 lg:ml-auto lg:max-h-full lg:max-w-[510px] lg:gap-3.5">
          {/* STEP 1: Select Your College */}
          <CollegePicker
            standings={standings}
            selectedId={selectedCollegeId}
            onSelect={onSelectCollege}
            label="1. Select Your College"
            compact
          />

          {/* Mobile Compact Selected Banner */}
          <div className="relative flex h-20 w-full shrink-0 overflow-hidden rounded-lg border border-[#38bdf8]/40 bg-[#090d1a] lg:hidden">
            <FighterPortrait
              charId={playerId}
              className="absolute inset-0 h-full w-full"
              imgClassName="object-cover object-top"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#070912]/95 via-[#070912]/70 to-transparent" />
            <div className="relative flex flex-1 items-end justify-between gap-2 p-2.5">
              <div className="min-w-0">
                <div className="truncate text-[10px] font-semibold text-[#38bdf8]">
                  {myCollege?.name || 'Pick your college'}
                </div>
                <div
                  className="truncate font-display text-2xl font-extrabold leading-none"
                  style={{ color: playerLegendary ? '#facc15' : '#f8fafc' }}
                >
                  {player.name}
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <button
                  onClick={onPlayVoice}
                  aria-label="Preview Voice"
                  className="flex h-8 w-8 items-center justify-center rounded-md border border-white/25 bg-[#0b1020]/90 text-[#38bdf8]"
                >
                  <Volume2 className="h-3.5 w-3.5" />
                </button>
                <button
                  disabled={!legUnlocked}
                  onClick={() => onToggleLegendary(!playerLegendary)}
                  className={`rounded-md px-2 py-1.5 text-[10px] font-bold disabled:opacity-45 ${
                    playerLegendary
                      ? 'bg-[#facc15] text-[#070910]'
                      : 'border border-white/25 bg-[#0b1020]/90 text-[#facc15]'
                  }`}
                >
                  {playerLegendary ? 'Legend' : 'Skin'}
                </button>
              </div>
            </div>
          </div>

          {/* STEP 2: Fighter Roster Grid */}
          <div>
            <div className="mb-1.5 flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-[#94a3b8]">
              <span>2. Select Your Fighter ({ROSTER.length})</span>
              <span className="text-[#38bdf8]">Balanced 300-pt</span>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {ROSTER.map((c) => {
                const locked = c.isSecret && !progress.unlockedCharacters.includes(c.id);
                const selected = c.id === playerId;
                return (
                  <button
                    key={c.id}
                    disabled={locked}
                    onClick={() => onSelectPlayer(c.id)}
                    className={`relative flex h-12 items-end overflow-hidden rounded-lg border text-left transition ${
                      selected
                        ? 'border-[#38bdf8] ring-1 ring-[#38bdf8]/60'
                        : 'border-[#1e293b] hover:border-[#a855f7]'
                    } disabled:opacity-45`}
                  >
                    <FighterPortrait
                      charId={c.id}
                      className="absolute inset-0 h-full w-full"
                      imgClassName="object-cover object-top"
                      showMonogram={false}
                    />
                    <div
                      className={`absolute inset-0 ${
                        selected
                          ? 'bg-gradient-to-r from-[#070912]/90 via-[#070912]/55 to-transparent'
                          : 'bg-gradient-to-r from-[#070912]/92 via-[#070912]/65 to-[#070912]/25'
                      }`}
                    />
                    <div className="relative flex w-full items-center justify-between gap-1 px-2 pb-1">
                      <div className="min-w-0">
                        <div className="truncate text-xs font-bold leading-tight text-[#f8fafc]">
                          {c.name}
                        </div>
                        <div className="truncate text-[9px] text-[#cbd5e1]">
                          {locked ? 'Secret Fighter' : c.title}
                        </div>
                      </div>
                      {locked && <Lock className="h-3 w-3 shrink-0 text-[#facc15]" />}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Balanced Stats */}
          <div className="grid grid-cols-5 gap-2 border-y border-[#1e293b] py-2">
            {statRows.map((s) => (
              <div key={s.label} className="text-center">
                <div className="font-mono-num text-xs font-bold text-[#f8fafc]">{s.value}</div>
                <div className="mt-1 h-1.5 w-full overflow-hidden rounded-sm bg-[#1e293b]">
                  <div
                    className="h-full"
                    style={{ width: `${s.value}%`, backgroundColor: player.accentHex }}
                  />
                </div>
                <div className="mt-0.5 text-[9px] font-medium text-[#94a3b8]">{s.label}</div>
              </div>
            ))}
          </div>

          {/* STEP 3: Tournament Round / Scoring Selector */}
          {mode !== 'championship' && (
            <div>
              <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#94a3b8]">
                3. Tournament Round &amp; Points
              </div>
              <div className="grid grid-cols-5 gap-1">
                {CHAMPIONSHIP_ROUNDS.map((r) => {
                  const active = r.key === roundKey;
                  return (
                    <button
                      key={r.key}
                      type="button"
                      onClick={() => onSelectRound(r.key)}
                      className={`rounded-lg border px-1 py-1.5 text-center transition ${
                        active
                          ? 'border-[#facc15] bg-[#2a2107] text-[#facc15]'
                          : 'border-[#1e293b] bg-[#070a14] text-[#94a3b8] hover:border-[#38bdf8]'
                      }`}
                    >
                      <div className="text-[10px] font-bold">{r.shortLabel}</div>
                      <div className="font-mono-num text-[9px]">+{r.points}</div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* STEP 4: Opponent College + Opponent Fighter + Duo Partner + Arena */}
          <div className="grid grid-cols-2 gap-2 border-t border-[#1e293b] pt-2">
            {mode !== 'championship' && mode !== 'survival' && (
              <label className="block text-xs">
                <span className="mb-1 block text-[10px] font-semibold uppercase text-[#94a3b8]">
                  4. Rival College
                </span>
                <select
                  value={opponentCollegeId}
                  onChange={(e) => onSelectOpponentCollege(e.target.value)}
                  className="w-full rounded-lg border border-[#334155] bg-[#0d1324] px-2 py-1.5 text-xs text-[#f8fafc] focus:border-[#a855f7] focus:outline-none"
                >
                  {standings
                    .filter((c) => c.id !== selectedCollegeId)
                    .map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.shortCode} - {c.name}
                      </option>
                    ))}
                </select>
              </label>
            )}
            {mode !== 'championship' && mode !== 'survival' && (
              <label className="block text-xs">
                <span className="mb-1 block text-[10px] font-semibold uppercase text-[#94a3b8]">
                  Rival Fighter
                </span>
                <select
                  value={opponentId}
                  onChange={(e) => onSelectOpponent(e.target.value as CharacterId)}
                  className="w-full rounded-lg border border-[#334155] bg-[#0d1324] px-2 py-1.5 text-xs text-[#f8fafc] focus:border-[#a855f7] focus:outline-none"
                >
                  {ROSTER.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <label className="block text-xs">
              <span className="mb-1 block text-[10px] font-semibold uppercase text-[#94a3b8]">
                Duo ({duo.name})
              </span>
              <select
                value={partnerId}
                onChange={(e) => onSelectPartner(e.target.value as CharacterId)}
                className="w-full rounded-lg border border-[#334155] bg-[#0d1324] px-2 py-1.5 text-xs text-[#f8fafc] focus:border-[#38bdf8] focus:outline-none"
              >
                {ROSTER.filter(
                  (c) => c.id !== playerId && (!c.isSecret || progress.unlockedCharacters.includes(c.id))
                ).map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-xs">
              <span className="mb-1 block text-[10px] font-semibold uppercase text-[#94a3b8]">
                Arena
              </span>
              <select
                value={arenaId}
                onChange={(e) => onSelectArena(e.target.value as ArenaThemeId)}
                className="w-full rounded-lg border border-[#334155] bg-[#0d1324] px-2 py-1.5 text-xs text-[#f8fafc] focus:border-[#38bdf8] focus:outline-none"
              >
                {ARENA_THEMES.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="flex items-center justify-between text-[11px] text-[#94a3b8]">
            <span>Ult: <strong className="text-[#facc15]">{player.ultimate.name}</strong></span>
            <span>{hultUnlocked ? `Secret: ${player.hiddenUltimate.name}` : 'Secret Ult locked'}</span>
          </div>

          {/* STEP 5: Start Battle CTA */}
          <button
            disabled={!selectedCollegeId}
            onClick={onStartMatch}
            className="flex min-h-[46px] w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#0ea5e9] via-[#6366f1] to-[#a855f7] px-5 py-2.5 font-display text-xl font-extrabold tracking-wider text-white shadow-[0_0_24px_rgba(99,102,241,0.35)] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Swords className="h-5 w-5" />
            {selectedCollegeId
              ? `5. Start Battle (+${activeRound.points} PTS)`
              : 'Select Your College First'}
          </button>
        </div>
      </div>
    </div>
  );
}
