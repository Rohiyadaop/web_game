import { ArrowLeft, Crown, Flame, Shuffle, Swords, Trophy } from 'lucide-react';
import { GameMode, SavedProgress, TournamentMatch } from '../game/types';
import { ROSTER_BY_ID } from '../game/roster';

interface TournamentScreenProps {
  progress: SavedProgress;
  bracket: TournamentMatch[];
  onBack: () => void;
  onStartMode: (mode: GameMode) => void;
  onStartNextBracket: () => void;
  onResetBracket: () => void;
}

export function TournamentScreen({
  progress,
  bracket,
  onBack,
  onStartMode,
  onStartNextBracket,
  onResetBracket,
}: TournamentScreenProps) {
  const nextMatch = bracket.find((m) => !m.completed);

  const cards: { mode: GameMode; title: string; subtitle: string; icon: React.ReactNode }[] = [
    {
      mode: 'quick',
      title: '1 vs 1 Battle',
      subtitle: 'Pick any creator, partner, opponent, and arena.',
      icon: <Swords className="h-5 w-5 text-[#f59e0b]" />,
    },
    {
      mode: 'random',
      title: 'Random Challenge',
      subtitle: 'Randomized fighter, duo partner, and opponent.',
      icon: <Shuffle className="h-5 w-5 text-[#38bdf8]" />,
    },
    {
      mode: 'boss',
      title: 'Boss Fight',
      subtitle: 'Face boosted Apex Legend to unlock KalaShadow.',
      icon: <Crown className="h-5 w-5 text-[#fde047]" />,
    },
    {
      mode: 'survival',
      title: 'Survival Mode',
      subtitle: `Endless waves with partial heal. Best: Wave ${progress.bestSurvivalStreak || 0}.`,
      icon: <Flame className="h-5 w-5 text-[#f43f5e]" />,
    },
  ];

  return (
    <div className="pointer-events-auto fixed inset-0 z-20 flex flex-col bg-[#0b0d12]/88">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#232734] px-4 py-3 sm:px-6 sm:py-4">
        <div className="flex items-center gap-3 sm:gap-4">
          <button
            onClick={onBack}
            className="flex shrink-0 items-center gap-1.5 rounded-lg border border-[#2d3240] bg-[#141821] px-3 py-1.5 text-xs font-medium text-[#e5e7eb] hover:border-[#f59e0b]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back
          </button>
          <h1 className="font-display text-xl font-bold tracking-wide text-[#f5f3ee] sm:text-3xl">
            Creator Battle Modes
          </h1>
        </div>
        <div className="flex items-center gap-1.5 text-[11px] text-[#fbbf24] tabular-nums sm:gap-2 sm:text-xs">
          <Trophy className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          <span>{progress.tournamentChampionships} Championships Won</span>
        </div>
      </div>

      <div className="custom-scroll mx-auto flex w-full max-w-5xl flex-1 flex-col gap-5 overflow-y-auto p-4 sm:gap-6 sm:p-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {cards.map((c) => (
            <button
              key={c.mode}
              onClick={() => onStartMode(c.mode)}
              className="flex flex-col items-start rounded-xl border border-[#262b38] bg-[#12151d] p-5 text-left transition hover:border-[#f59e0b] hover:bg-[#171b26]"
            >
              <div className="mb-3">{c.icon}</div>
              <div className="font-display text-2xl font-bold tracking-wide text-[#f5f3ee]">
                {c.title}
              </div>
              <p className="mt-1 text-xs leading-relaxed text-[#9ca3af]">{c.subtitle}</p>
            </button>
          ))}
        </div>

        {/* Final Championship Bracket */}
        <section className="rounded-xl border border-[#2d3240] bg-[#12151d] p-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#232734] pb-4">
            <div>
              <h2 className="font-display text-2xl font-bold tracking-wide text-[#fbbf24]">
                Final Championship Tournament
              </h2>
              <p className="text-xs text-[#9ca3af]">
                Win all 4 rounds to claim the Ultimate Indian Champion crown and unlock Apex Legend.
              </p>
            </div>
            <div className="flex gap-2">
              <button
                onClick={onResetBracket}
                className="rounded-lg border border-[#343a4a] px-3 py-2 text-xs font-medium text-[#d1d5db] hover:border-[#f59e0b]"
              >
                New Bracket
              </button>
              <button
                onClick={onStartNextBracket}
                className="rounded-lg bg-[#f59e0b] px-5 py-2 text-xs font-bold text-[#111318] hover:bg-[#fbbf24]"
              >
                {nextMatch ? `Play ${nextMatch.roundName}` : 'Play Again'}
              </button>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {bracket.map((match, idx) => {
              const opp = ROSTER_BY_ID[match.opponentId];
              const active = nextMatch?.id === match.id;
              return (
                <div
                  key={match.id}
                  className={`rounded-lg border p-4 ${
                    active
                      ? 'border-[#f59e0b] bg-[#1b1710]'
                      : match.completed && match.won
                      ? 'border-[#10b981]/50 bg-[#0d1a16]'
                      : 'border-[#232734] bg-[#0e1118]'
                  }`}
                >
                  <div className="text-[11px] font-medium text-[#9ca3af]">
                    Stage {idx + 1} &middot; {match.roundName}
                  </div>
                  <div className="mt-1 font-display text-xl font-bold text-[#f5f3ee]">
                    vs {opp.name}
                  </div>
                  <div className="mt-1 text-xs text-[#d1d5db]">
                    {match.completed ? (match.won ? 'Cleared' : 'Defeated') : active ? 'Next Match' : 'Upcoming'}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
