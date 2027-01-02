import { ArrowLeft, BookOpen, Brain, Lock, Shuffle, Swords, Volume2 } from 'lucide-react';
import { ArenaThemeId, CharacterId, GameMode, SavedProgress } from '../game/types';
import { ARENA_THEMES, ROSTER, ROSTER_BY_ID, getDuoCollaboration } from '../game/roster';

interface CharacterSelectScreenProps {
  mode: GameMode;
  playerId: CharacterId;
  playerLegendary: boolean;
  partnerId: CharacterId;
  opponentId: CharacterId;
  arenaId: ArenaThemeId;
  progress: SavedProgress;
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
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-5">
      {/* Top Bar */}
      <div className="pointer-events-auto flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="flex items-center gap-1.5 rounded-lg border border-[#2f3545] bg-[#11141c]/92 px-3 py-1.5 text-xs font-medium text-[#e5e7eb] hover:border-[#f59e0b]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back
          </button>
          <span className="font-display text-2xl font-bold tracking-wide text-[#f5f3ee]">
            {mode === 'boss'
              ? 'Boss Fight Loadout'
              : mode === 'survival'
              ? 'Survival Loadout'
              : mode === 'random'
              ? 'Random Challenge'
              : mode === 'championship'
              ? 'Final Championship'
              : 'Select Your Fighter'}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={onRandomize}
            className="flex items-center gap-1.5 rounded-lg border border-[#2f3545] bg-[#11141c]/92 px-3 py-1.5 text-xs font-medium text-[#e5e7eb] hover:border-[#f59e0b]"
          >
            <Shuffle className="h-3.5 w-3.5" />
            Random
          </button>
          <button
            onClick={onOpenGuide}
            className="flex items-center gap-1.5 rounded-lg border border-[#2f3545] bg-[#11141c]/92 px-3 py-1.5 text-xs font-medium text-[#e5e7eb] hover:border-[#f59e0b]"
          >
            <BookOpen className="h-3.5 w-3.5 text-[#f59e0b]" />
            Guide
          </button>
          <button
            onClick={onOpenCoach}
            className="flex items-center gap-1.5 rounded-lg border border-[#2f3545] bg-[#11141c]/92 px-3 py-1.5 text-xs font-medium text-[#f59e0b] hover:border-[#fbbf24]"
          >
            <Brain className="h-3.5 w-3.5" />
            Fight Coach
          </button>
        </div>
      </div>

      {/* Main Split: left open over 3D fighter, right compact loadout panel */}
      <div className="flex flex-1 items-center justify-between gap-6 py-4 overflow-hidden">
        {/* Left floating name & catchphrase */}
        <div className="hidden max-w-sm flex-col justify-end self-end pb-2 md:flex">
          <div className="text-xs font-medium text-[#d1d5db]">
            {player.archetype} &middot; {player.title}
          </div>
          <h2
            className="font-display text-6xl font-extrabold leading-none tracking-tight text-[#f5f3ee] drop-shadow-[0_4px_18px_rgba(0,0,0,0.85)]"
            style={{ color: playerLegendary ? '#fbbf24' : '#f5f3ee' }}
          >
            {player.name}
          </h2>
          <p className="mt-2 text-sm text-[#e5e7eb] drop-shadow">
            &ldquo;{player.voice.catchphrase}&rdquo;
          </p>
          <div className="pointer-events-auto mt-3 flex items-center gap-2">
            <button
              onClick={onPlayVoice}
              className="flex items-center gap-1.5 rounded-lg border border-[#2f3545] bg-[#11141c]/92 px-3 py-1.5 text-xs font-medium text-[#f5f3ee] hover:border-[#f59e0b]"
            >
              <Volume2 className="h-3.5 w-3.5 text-[#f59e0b]" />
              Preview Voice
            </button>
            <button
              onClick={() => onToggleLegendary(false)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium ${
                !playerLegendary
                  ? 'bg-[#f5f3ee] text-[#111318]'
                  : 'border border-[#2f3545] bg-[#11141c]/90 text-[#d1d5db]'
              }`}
            >
              {player.defaultSkin.name}
            </button>
            <button
              disabled={!legUnlocked}
              onClick={() => onToggleLegendary(true)}
              className={`flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-medium disabled:opacity-45 ${
                playerLegendary
                  ? 'bg-[#f59e0b] text-[#111318]'
                  : 'border border-[#2f3545] bg-[#11141c]/90 text-[#fbbf24]'
              }`}
            >
              {!legUnlocked && <Lock className="h-3 w-3" />}
              {player.legendarySkin.name}
            </button>
          </div>
        </div>

        {/* Right Loadout & Roster Drawer */}
        <div className="custom-scroll pointer-events-auto ml-auto flex max-h-full w-full max-w-[460px] flex-col gap-4 overflow-y-auto rounded-xl border border-[#2a2f3d] bg-[#10131b]/95 p-5 shadow-2xl">
          {/* Roster Grid */}
          <div>
            <div className="mb-2 flex items-center justify-between text-xs text-[#9ca3af]">
              <span className="font-semibold text-[#f5f3ee]">Fighters ({ROSTER.length})</span>
              <span>Balanced 300-pt stat pool</span>
            </div>
            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-2">
              {ROSTER.map((c) => {
                const locked = c.isSecret && !progress.unlockedCharacters.includes(c.id);
                const selected = c.id === playerId;
                return (
                  <button
                    key={c.id}
                    disabled={locked}
                    onClick={() => onSelectPlayer(c.id)}
                    className={`flex items-center justify-between rounded-lg border px-2.5 py-2 text-left transition ${
                      selected
                        ? 'border-[#f59e0b] bg-[#1d1912]'
                        : 'border-[#262b38] bg-[#161a24] hover:border-[#3e4659]'
                    } disabled:opacity-45`}
                  >
                    <div className="min-w-0">
                      <div className="truncate text-xs font-semibold text-[#f5f3ee]">
                        {c.name}
                      </div>
                      <div className="truncate text-[10px] text-[#9ca3af]">
                        {locked ? 'Secret Fighter' : c.title}
                      </div>
                    </div>
                    {locked ? (
                      <Lock className="h-3.5 w-3.5 shrink-0 text-[#6b7280]" />
                    ) : (
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: c.accentHex }}
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Balanced Stats */}
          <div className="grid grid-cols-5 gap-2 border-y border-[#232734] py-3">
            {statRows.map((s) => (
              <div key={s.label} className="text-center">
                <div className="font-mono-num text-sm font-bold text-[#f5f3ee]">{s.value}</div>
                <div className="mt-1 h-1.5 w-full overflow-hidden rounded-sm bg-[#1f2430]">
                  <div
                    className="h-full"
                    style={{ width: `${s.value}%`, backgroundColor: player.accentHex }}
                  />
                </div>
                <div className="mt-1 text-[10px] font-medium text-[#9ca3af]">{s.label}</div>
              </div>
            ))}
          </div>

          {/* Specials & Ultimate */}
          <div className="space-y-1.5">
            <div className="text-xs font-semibold text-[#f5f3ee]">Abilities</div>
            {player.specials.map((sp, i) => (
              <div
                key={sp.id}
                className="flex items-baseline justify-between gap-2 text-xs text-[#d1d5db]"
              >
                <span className="font-semibold text-[#f5f3ee]">
                  {i + 1}. {sp.name}
                </span>
                <span className="truncate text-[11px] text-[#9ca3af]">{sp.description}</span>
              </div>
            ))}
            <div className="flex items-baseline justify-between gap-2 pt-1 text-xs">
              <span className="font-bold text-[#fbbf24]">Ult: {player.ultimate.name}</span>
              <span className="text-[11px] text-[#9ca3af]">
                {hultUnlocked ? `Secret: ${player.hiddenUltimate.name}` : 'Secret Ult locked'}
              </span>
            </div>
          </div>

          {/* Duo Partner + Synergy */}
          <div className="border-t border-[#232734] pt-3">
            <div className="mb-1.5 flex items-baseline justify-between">
              <span className="text-xs font-semibold text-[#f5f3ee]">Duo Partner</span>
              <span className="text-[11px] font-semibold" style={{ color: duo.color }}>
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
            <p className="mt-1 text-[11px] text-[#9ca3af]">{duo.description}</p>
          </div>

          {/* Opponent & Arena */}
          <div className="grid grid-cols-2 gap-3 border-t border-[#232734] pt-3">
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
            <label className={`block text-xs ${mode === 'championship' || mode === 'survival' ? 'col-span-2' : ''}`}>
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
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#f59e0b] px-5 py-3 font-display text-xl font-bold tracking-wider text-[#111318] transition hover:bg-[#fbbf24]"
          >
            <Swords className="h-5 w-5" />
            Enter Arena
          </button>
        </div>
      </div>
    </div>
  );
}
