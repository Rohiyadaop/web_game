import { ArrowLeft, BookOpen, Brain, Lock, Maximize, Minimize, Shuffle, Swords, Volume2 } from 'lucide-react';
import { ArenaThemeId, CharacterId, GameMode, SavedProgress } from '../game/types';
import { ARENA_THEMES, ROSTER, ROSTER_BY_ID, getDuoCollaboration } from '../game/roster';
import { FighterPortrait } from './FighterPortrait';

interface CharacterSelectScreenProps {
  mode: GameMode;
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
            className="flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#2f3545] bg-[#11141c]/92 px-3 py-1.5 text-xs font-medium text-[#e5e7eb] hover:border-[#f59e0b]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Back</span>
          </button>
          <span className="font-display text-xl font-bold tracking-wide text-[#f5f3ee] sm:text-2xl">
            {mode === 'boss'
              ? 'Boss Fight'
              : mode === 'survival'
              ? 'Survival Mode'
              : mode === 'random'
              ? 'Random Challenge'
              : mode === 'championship'
              ? 'Championship'
              : 'Select Fighter'}
          </span>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            onClick={onRandomize}
            aria-label="Randomize"
            className="flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#2f3545] bg-[#11141c]/92 px-2.5 py-1.5 text-xs font-medium text-[#e5e7eb] hover:border-[#f59e0b] sm:px-3"
          >
            <Shuffle className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Random</span>
          </button>
          <button
            onClick={onOpenGuide}
            aria-label="Open Guide"
            className="flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#2f3545] bg-[#11141c]/92 px-2.5 py-1.5 text-xs font-medium text-[#e5e7eb] hover:border-[#f59e0b] sm:px-3"
          >
            <BookOpen className="h-3.5 w-3.5 text-[#f59e0b]" />
            <span className="hidden sm:inline">Guide</span>
          </button>
          <button
            onClick={onOpenCoach}
            aria-label="Fight Coach"
            className="flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#2f3545] bg-[#11141c]/92 px-2.5 py-1.5 text-xs font-medium text-[#f59e0b] hover:border-[#fbbf24] sm:px-3"
          >
            <Brain className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Coach</span>
          </button>
          <button
            onClick={onToggleFullscreen}
            aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
            className="flex h-[38px] w-[38px] items-center justify-center rounded-lg border border-[#2f3545] bg-[#11141c]/92 text-[#f5f3ee] hover:border-[#f59e0b]"
          >
            {isFullscreen ? <Minimize className="h-4 w-4" /> : <Maximize className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Main Responsive Split */}
      <div className="flex flex-1 flex-col justify-end gap-3 overflow-hidden py-2 lg:flex-row lg:items-center lg:justify-between lg:gap-6 lg:py-4">
        {/* Left Featured Character Portrait Card (behind Name!) */}
        <div className="hidden self-end pb-1 lg:flex">
          <div className="relative h-[240px] w-[320px] overflow-hidden rounded-xl border border-white/15 bg-[#0e1118] shadow-2xl">
            <FighterPortrait
              charId={playerId}
              className="absolute inset-0 h-full w-full"
              imgClassName="object-cover object-top"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#090b10] via-[#090b10]/50 to-transparent" />
            <div className="relative flex h-full flex-col justify-end p-4">
              <div className="text-[11px] font-medium text-[#e5e7eb]">
                {player.archetype} &middot; {player.title}
              </div>
              <h2
                className="font-display text-4xl font-extrabold leading-none tracking-tight drop-shadow"
                style={{ color: playerLegendary ? '#fbbf24' : '#f5f3ee' }}
              >
                {player.name}
              </h2>
              <p className="mt-1 line-clamp-2 text-xs text-[#d1d5db]">
                &ldquo;{player.voice.catchphrase}&rdquo;
              </p>
              <div className="pointer-events-auto mt-2.5 flex flex-wrap items-center gap-1.5">
                <button
                  onClick={onPlayVoice}
                  className="flex items-center gap-1 rounded-md border border-white/20 bg-[#10131b]/90 px-2.5 py-1 text-[11px] font-medium text-[#f5f3ee] hover:border-[#f59e0b]"
                >
                  <Volume2 className="h-3 w-3 text-[#f59e0b]" />
                  Voice
                </button>
                <button
                  onClick={() => onToggleLegendary(false)}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-medium ${
                    !playerLegendary
                      ? 'bg-[#f5f3ee] text-[#111318]'
                      : 'border border-white/20 bg-[#10131b]/85 text-[#d1d5db]'
                  }`}
                >
                  Default
                </button>
                <button
                  disabled={!legUnlocked}
                  onClick={() => onToggleLegendary(true)}
                  className={`flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-medium disabled:opacity-45 ${
                    playerLegendary
                      ? 'bg-[#f59e0b] text-[#111318]'
                      : 'border border-white/20 bg-[#10131b]/85 text-[#fbbf24]'
                  }`}
                >
                  {!legUnlocked && <Lock className="h-2.5 w-2.5" />}
                  Legendary
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Right Loadout & Roster Drawer (Responsive Full-Width Sheet on Mobile) */}
        <div className="custom-scroll pointer-events-auto flex max-h-[58vh] w-full flex-col gap-3 overflow-y-auto rounded-xl border border-[#2a2f3d] bg-[#10131b]/95 p-3.5 shadow-2xl sm:p-5 lg:ml-auto lg:max-h-full lg:max-w-[490px] lg:gap-4">
          {/* Mobile Compact Selected Banner with Portrait Behind Name */}
          <div className="relative flex h-24 w-full shrink-0 overflow-hidden rounded-lg border border-white/15 bg-[#0e1118] lg:hidden">
            <FighterPortrait
              charId={playerId}
              className="absolute inset-0 h-full w-full"
              imgClassName="object-cover object-top"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#090b10]/95 via-[#090b10]/70 to-transparent" />
            <div className="relative flex flex-1 items-end justify-between gap-2 p-3">
              <div className="min-w-0">
                <div className="truncate text-[10px] font-medium text-[#d1d5db]">
                  {player.archetype}
                </div>
                <div
                  className="truncate font-display text-3xl font-extrabold leading-none"
                  style={{ color: playerLegendary ? '#fbbf24' : '#f5f3ee' }}
                >
                  {player.name}
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <button
                  onClick={onPlayVoice}
                  aria-label="Preview Voice"
                  className="flex h-8 w-8 items-center justify-center rounded-md border border-white/25 bg-[#10131b]/90 text-[#f59e0b]"
                >
                  <Volume2 className="h-3.5 w-3.5" />
                </button>
                <button
                  disabled={!legUnlocked}
                  onClick={() => onToggleLegendary(!playerLegendary)}
                  className={`rounded-md px-2 py-1.5 text-[10px] font-bold disabled:opacity-45 ${
                    playerLegendary
                      ? 'bg-[#f59e0b] text-[#111318]'
                      : 'border border-white/25 bg-[#10131b]/90 text-[#fbbf24]'
                  }`}
                >
                  {playerLegendary ? 'Legend' : 'Skin'}
                </button>
              </div>
            </div>
          </div>

          {/* Roster Grid with Portrait Behind Every Name! */}
          <div>
            <div className="mb-2 flex items-center justify-between text-xs text-[#9ca3af]">
              <span className="font-semibold text-[#f5f3ee]">Fighters ({ROSTER.length})</span>
              <span>Balanced 300-pt pool</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {ROSTER.map((c) => {
                const locked = c.isSecret && !progress.unlockedCharacters.includes(c.id);
                const selected = c.id === playerId;
                return (
                  <button
                    key={c.id}
                    disabled={locked}
                    onClick={() => onSelectPlayer(c.id)}
                    className={`relative flex h-14 items-end overflow-hidden rounded-lg border text-left transition ${
                      selected
                        ? 'border-[#f59e0b] ring-1 ring-[#f59e0b]/60'
                        : 'border-[#262b38] hover:border-[#4b5563]'
                    } disabled:opacity-45`}
                  >
                    {/* Full portrait image behind the fighter name */}
                    <FighterPortrait
                      charId={c.id}
                      className="absolute inset-0 h-full w-full"
                      imgClassName="object-cover object-top"
                      showMonogram={false}
                    />
                    {/* Readability dark scrim */}
                    <div
                      className={`absolute inset-0 ${
                        selected
                          ? 'bg-gradient-to-r from-[#090b10]/90 via-[#090b10]/55 to-transparent'
                          : 'bg-gradient-to-r from-[#090b10]/92 via-[#090b10]/65 to-[#090b10]/20'
                      }`}
                    />
                    <div className="relative flex w-full items-center justify-between gap-1 px-2.5 pb-1.5 pt-1">
                      <div className="min-w-0">
                        <div className="truncate text-xs font-bold leading-tight text-[#f5f3ee] drop-shadow">
                          {c.name}
                        </div>
                        <div className="truncate text-[10px] text-[#d1d5db]">
                          {locked ? 'Secret Fighter' : c.title}
                        </div>
                      </div>
                      {locked && <Lock className="h-3.5 w-3.5 shrink-0 text-[#f59e0b]" />}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Balanced Stats */}
          <div className="grid grid-cols-5 gap-2 border-y border-[#232734] py-2.5">
            {statRows.map((s) => (
              <div key={s.label} className="text-center">
                <div className="font-mono-num text-xs font-bold text-[#f5f3ee] sm:text-sm">
                  {s.value}
                </div>
                <div className="mt-1 h-1.5 w-full overflow-hidden rounded-sm bg-[#1f2430]">
                  <div
                    className="h-full"
                    style={{ width: `${s.value}%`, backgroundColor: player.accentHex }}
                  />
                </div>
                <div className="mt-1 text-[9px] font-medium text-[#9ca3af] sm:text-[10px]">
                  {s.label}
                </div>
              </div>
            ))}
          </div>

          {/* Specials & Ultimate */}
          <div className="space-y-1">
            <div className="text-xs font-semibold text-[#f5f3ee]">Abilities</div>
            {player.specials.map((sp, i) => (
              <div
                key={sp.id}
                className="flex items-baseline justify-between gap-2 text-xs text-[#d1d5db]"
              >
                <span className="shrink-0 font-semibold text-[#f5f3ee]">
                  {i + 1}. {sp.name}
                </span>
                <span className="truncate text-[11px] text-[#9ca3af]">{sp.description}</span>
              </div>
            ))}
            <div className="flex items-baseline justify-between gap-2 pt-0.5 text-xs">
              <span className="font-bold text-[#fbbf24]">Ult: {player.ultimate.name}</span>
              <span className="truncate text-[11px] text-[#9ca3af]">
                {hultUnlocked ? `Secret: ${player.hiddenUltimate.name}` : 'Secret Ult locked'}
              </span>
            </div>
          </div>

          {/* Duo Partner + Synergy */}
          <div className="border-t border-[#232734] pt-2.5">
            <div className="mb-1.5 flex items-baseline justify-between gap-2">
              <span className="text-xs font-semibold text-[#f5f3ee]">Duo Partner</span>
              <span className="truncate text-[11px] font-semibold" style={{ color: duo.color }}>
                {duo.name} (+{duo.energyBonus} ENG)
              </span>
            </div>
            <select
              value={partnerId}
              onChange={(e) => onSelectPartner(e.target.value as CharacterId)}
              className="w-full rounded-lg border border-[#2d3240] bg-[#161a24] px-3 py-2 text-xs text-[#f5f3ee] focus:border-[#f59e0b] focus:outline-none"
            >
              {ROSTER.filter(
                (c) => c.id !== playerId && (!c.isSecret || progress.unlockedCharacters.includes(c.id))
              ).map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.title})
                </option>
              ))}
            </select>
          </div>

          {/* Opponent & Arena */}
          <div className="grid grid-cols-2 gap-2.5 border-t border-[#232734] pt-2.5">
            {mode !== 'championship' && mode !== 'survival' && (
              <label className="block text-xs">
                <span className="mb-1 block font-semibold text-[#f5f3ee]">Opponent</span>
                <select
                  value={opponentId}
                  onChange={(e) => onSelectOpponent(e.target.value as CharacterId)}
                  className="w-full rounded-lg border border-[#2d3240] bg-[#161a24] px-2.5 py-2 text-xs text-[#f5f3ee] focus:border-[#f59e0b] focus:outline-none"
                >
                  {ROSTER.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <label
              className={`block text-xs ${mode === 'championship' || mode === 'survival' ? 'col-span-2' : ''}`}
            >
              <span className="mb-1 block font-semibold text-[#f5f3ee]">Arena</span>
              <select
                value={arenaId}
                onChange={(e) => onSelectArena(e.target.value as ArenaThemeId)}
                className="w-full rounded-lg border border-[#2d3240] bg-[#161a24] px-2.5 py-2 text-xs text-[#f5f3ee] focus:border-[#f59e0b] focus:outline-none"
              >
                {ARENA_THEMES.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {/* Start Match CTA */}
          <button
            onClick={onStartMatch}
            className="flex min-h-[46px] w-full shrink-0 items-center justify-center gap-2 rounded-lg bg-[#f59e0b] px-5 py-2.5 font-display text-xl font-bold tracking-wider text-[#111318] transition hover:bg-[#fbbf24]"
          >
            <Swords className="h-5 w-5" />
            Enter Arena
          </button>
        </div>
      </div>
    </div>
  );
}
