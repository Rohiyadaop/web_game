import { ArrowLeft, Crown, Flame, Lock, Shuffle, Swords, Trophy } from 'lucide-react';
import { CollegeStanding } from '../game/colleges';
import { GameMode, TournamentMatch } from '../game/types';
import { ROSTER_BY_ID } from '../game/roster';

interface TournamentScreenProps {
  standings: CollegeStanding[];
  selectedCollegeId: string;
  bracket: TournamentMatch[];
  bestSurvivalStreak: number;
  championshipsWon: number;
  onBack: () => void;
  onOpenDashboard: (collegeId: string) => void;
  onStartMode: (mode: GameMode) => void;
  onPlayBracketRound: (match: TournamentMatch) => void;
  onResetBracket: () => void;
}

export function TournamentScreen({
  standings,
  selectedCollegeId,
  bracket,
  bestSurvivalStreak,
  championshipsWon,
  onBack,
  onOpenDashboard,
  onStartMode,
  onPlayBracketRound,
  onResetBracket,
}: TournamentScreenProps) {
  const nextIndex = bracket.findIndex((m) => !m.completed);
  const nextMatch = nextIndex >= 0 ? bracket[nextIndex] : null;
  const college = standings.find((c) => c.id === selectedCollegeId);

  const bonusCards: { mode: GameMode; title: string; subtitle: string; icon: React.ReactNode; pts: string }[] = [
    {
      mode: 'quick',
      title: '1 vs 1 Battle',
      subtitle: 'Pick any college rival, fighter, and arena.',
      icon: <Swords className="h-5 w-5 text-[#38bdf8]" />,
      pts: '+10 PTS',
    },
    {
      mode: 'random',
      title: 'Random Challenge',
      subtitle: 'Randomized fighter, duo partner, and rival college.',
      icon: <Shuffle className="h-5 w-5 text-[#a855f7]" />,
      pts: '+10 PTS',
    },
    {
      mode: 'boss',
      title: 'Boss Fight',
      subtitle: 'Challenge Apex Legend to unlock KalaShadow.',
      icon: <Crown className="h-5 w-5 text-[#facc15]" />,
      pts: '+20 PTS',
    },
    {
      mode: 'survival',
      title: 'Survival Mode',
      subtitle: `Endless waves with carry-over HP. Best: Wave ${bestSurvivalStreak || 0}.`,
      icon: <Flame className="h-5 w-5 text-[#f43f5e]" />,
      pts: '+10 / Wave',
    },
  ];

  return (
    <div className="pointer-events-auto fixed inset-0 z-20 flex flex-col bg-[#070912]/96">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#38bdf8]/25 bg-[#0a0f1f] px-4 py-3 sm:px-6 sm:py-4">
        <div className="flex items-center gap-3 sm:gap-4">
          <button
            onClick={onBack}
            className="flex shrink-0 items-center gap-1.5 rounded-lg border border-[#334155] bg-[#0f172a] px-3 py-1.5 text-xs font-medium text-[#e2e8f0] hover:border-[#38bdf8]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Home
          </button>
          <div>
            <h1 className="font-display text-2xl font-extrabold leading-none tracking-wide text-[#f8fafc] sm:text-3xl">
              5-Round Championship Bracket
            </h1>
            <div className="text-[11px] text-[#94a3b8]">
              {college ? `Representing ${college.name} (#${college.rank} · ${college.totalPoints} pts)` : 'Select your college to earn points'}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2 text-xs text-[#facc15] tabular-nums">
          <Trophy className="h-4 w-4" />
          <span>{championshipsWon} Titles</span>
          {college && (
            <button
              onClick={() => onOpenDashboard(college.id)}
              className="rounded-lg border border-[#38bdf8]/40 bg-[#0d1c36] px-2.5 py-1 text-[11px] font-semibold text-[#38bdf8] hover:border-[#38bdf8]"
            >
              Dashboard
            </button>
          )}
        </div>
      </div>

      <div className="custom-scroll mx-auto flex w-full max-w-6xl flex-1 flex-col gap-5 overflow-y-auto p-4 sm:gap-6 sm:p-6">
        {/* MAIN 5-ROUND CHAMPIONSHIP BRACKET */}
        <section className="rounded-2xl border border-[#38bdf8]/35 bg-[#0a0f1f] p-4 shadow-[0_0_40px_rgba(56,189,248,0.1)] sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#1e293b] pb-4">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-widest text-[#a855f7]">
                Official Esports Circuit
              </div>
              <h2 className="font-display text-2xl font-extrabold tracking-wide text-[#facc15] sm:text-3xl">
                College Battle Finals (125 Max Points)
              </h2>
              <p className="text-xs text-[#94a3b8]">
                Clear all 5 rounds in order to crown your college and earn bonus championship points every victory.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={onResetBracket}
                className="rounded-lg border border-[#334155] px-3 py-2 text-xs font-medium text-[#cbd5e1] hover:border-[#38bdf8]"
              >
                New Bracket
              </button>
              {nextMatch && (
                <button
                  onClick={() => onPlayBracketRound(nextMatch)}
                  className="rounded-lg bg-gradient-to-r from-[#0ea5e9] to-[#a855f7] px-5 py-2 text-xs font-bold text-white hover:opacity-90"
                >
                  Play Round {nextMatch.roundNumber}: {nextMatch.roundName} (+{nextMatch.points})
                </button>
              )}
            </div>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {bracket.map((match, idx) => {
              const opp = ROSTER_BY_ID[match.opponentId];
              const oppCollege = standings.find((c) => c.id === match.opponentCollegeId);
              const isCurrent = nextIndex === idx;
              const isLocked = nextIndex !== -1 && idx > nextIndex && !match.completed;
              const isFinal = match.roundKey === 'grand_final';

              return (
                <div
                  key={match.id}
                  className={`relative flex flex-col justify-between rounded-xl border p-4 transition ${
                    isCurrent
                      ? isFinal
                        ? 'border-[#facc15] bg-gradient-to-b from-[#2b2106] to-[#0d1020] shadow-[0_0_24px_rgba(250,204,21,0.25)]'
                        : 'border-[#38bdf8] bg-gradient-to-b from-[#0e2040] to-[#0a0f1f] shadow-[0_0_20px_rgba(56,189,248,0.18)]'
                      : match.completed && match.won
                      ? 'border-[#10b981]/60 bg-[#081f18]'
                      : match.completed && !match.won
                      ? 'border-[#ef4444]/50 bg-[#220b12]'
                      : 'border-[#1e293b] bg-[#070a14] opacity-75'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-1 text-[10px] font-bold uppercase tracking-wider">
                      <span className="text-[#94a3b8]">Round {match.roundNumber}</span>
                      <span className="font-mono-num text-[#facc15]">+{match.points} PTS</span>
                    </div>
                    <div className="mt-1 font-display text-xl font-extrabold leading-tight text-[#f8fafc]">
                      {match.roundName}
                    </div>
                    <div className="mt-2.5 rounded-lg border border-white/10 bg-black/30 p-2 text-xs">
                      <div className="text-[10px] text-[#94a3b8]">Opponent College</div>
                      <div className="truncate font-bold text-[#e2e8f0]">
                        {oppCollege?.name || 'Rival Campus'}
                      </div>
                      <div className="truncate text-[10px] text-[#a855f7]">
                        Fighter: {opp.name}
                      </div>
                    </div>
                  </div>

                  <div className="mt-3">
                    {match.completed ? (
                      <div
                        className={`rounded-md py-1.5 text-center text-[11px] font-bold ${
                          match.won
                            ? 'bg-[#10b981]/20 text-[#34d399]'
                            : 'bg-[#ef4444]/20 text-[#f87171]'
                        }`}
                      >
                        {match.won ? `Cleared (+${match.points})` : 'Eliminated'}
                      </div>
                    ) : isLocked ? (
                      <div className="flex items-center justify-center gap-1 rounded-md border border-[#1e293b] py-1.5 text-[11px] font-medium text-[#64748b]">
                        <Lock className="h-3 w-3" />
                        Locked
                      </div>
                    ) : (
                      <button
                        onClick={() => onPlayBracketRound(match)}
                        className={`w-full rounded-md py-1.5 text-xs font-bold transition ${
                          isFinal
                            ? 'bg-[#facc15] text-[#070910] hover:bg-[#fde047]'
                            : 'bg-[#38bdf8] text-[#070910] hover:bg-[#7dd3fc]'
                        }`}
                      >
                        Start Round
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* ARCADE & SPECIAL MODES */}
        <section>
          <div className="mb-3 text-xs font-bold uppercase tracking-widest text-[#94a3b8]">
            Additional College Scoring Modes
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {bonusCards.map((c) => (
              <button
                key={c.mode}
                onClick={() => onStartMode(c.mode)}
                className="flex flex-col items-start rounded-xl border border-[#1e293b] bg-[#0b1020] p-4 text-left transition hover:border-[#a855f7] hover:bg-[#131934]"
              >
                <div className="mb-2 flex w-full items-center justify-between">
                  {c.icon}
                  <span className="font-mono-num text-[10px] font-bold text-[#facc15]">
                    {c.pts}
                  </span>
                </div>
                <div className="font-display text-2xl font-bold tracking-wide text-[#f8fafc]">
                  {c.title}
                </div>
                <p className="mt-1 text-xs leading-relaxed text-[#94a3b8]">{c.subtitle}</p>
              </button>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
