import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Crown,
  Flame,
  Swords,
  Trophy,
  Users,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CHAMPIONSHIP_ROUNDS, CollegeStanding, MatchHistoryItem } from '../game/colleges';
import { ROSTER_BY_ID } from '../game/roster';
import { CollegePicker } from './CollegePicker';

interface CollegeDashboardProps {
  standings: CollegeStanding[];
  collegeId: string;
  onChangeCollege: (id: string) => void;
  matches: MatchHistoryItem[];
  onPlayForCollege: (collegeId: string) => void;
  onBack: () => void;
}

export function CollegeDashboard({
  standings,
  collegeId,
  onChangeCollege,
  matches,
  onPlayForCollege,
  onBack,
}: CollegeDashboardProps) {
  const [filter, setFilter] = useState<'all' | 'win' | 'loss'>('all');

  const college = useMemo(
    () => standings.find((c) => c.id === collegeId) || standings[0],
    [standings, collegeId]
  );

  const collegeMatches = useMemo(
    () => matches.filter((m) => m.collegeId === college.id),
    [matches, college.id]
  );

  const filteredMatches = useMemo(() => {
    if (filter === 'win') return collegeMatches.filter((m) => m.won);
    if (filter === 'loss') return collegeMatches.filter((m) => !m.won);
    return collegeMatches;
  }, [collegeMatches, filter]);

  const winRate =
    college.totalMatches > 0
      ? Math.round((college.totalWins / college.totalMatches) * 100)
      : 0;

  const roundChartData = useMemo(
    () =>
      CHAMPIONSHIP_ROUNDS.map((r) => ({
        label: r.shortLabel,
        title: r.title,
        points: college.roundPoints[r.key] || 0,
        wins: college.roundWins[r.key] || 0,
        color: r.accentHex,
      })),
    [college]
  );

  const pieData = useMemo(() => {
    if (college.totalMatches === 0) {
      return [{ name: 'No Matches', value: 1, color: '#1e293b' }];
    }
    return [
      { name: 'Wins', value: college.totalWins, color: '#38bdf8' },
      { name: 'Losses', value: college.totalLosses, color: '#a855f7' },
    ];
  }, [college]);

  const momentumData = useMemo(() => {
    const chron = [...collegeMatches].sort((a, b) => a.createdAtMs - b.createdAtMs);
    let running = 0;
    return chron.slice(-15).map((m, idx) => {
      running += m.pointsAwarded;
      return {
        match: `M${idx + 1}`,
        score: running,
        pts: m.pointsAwarded,
      };
    });
  }, [collegeMatches]);

  return (
    <div className="pointer-events-auto fixed inset-0 z-20 flex flex-col bg-[#070912]/96">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#38bdf8]/25 bg-[#0a0f1f] px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="flex items-center gap-1.5 rounded-lg border border-[#334155] bg-[#0f172a] px-3 py-1.5 text-xs font-medium text-[#e2e8f0] hover:border-[#38bdf8]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Home
          </button>
          <div>
            <h1 className="font-display text-2xl font-extrabold leading-none tracking-wide text-[#f8fafc] sm:text-3xl">
              College Dashboard
            </h1>
            <div className="text-[11px] text-[#94a3b8]">
              Live stats, round breakdown &amp; match history
            </div>
          </div>
        </div>

        <div className="flex w-full items-center gap-2 sm:w-auto">
          <div className="min-w-0 flex-1 sm:w-64">
            <CollegePicker
              standings={standings}
              selectedId={college.id}
              onSelect={onChangeCollege}
              label=""
              compact
            />
          </div>
          <button
            onClick={() => onPlayForCollege(college.id)}
            className="flex shrink-0 items-center gap-1.5 rounded-lg bg-gradient-to-r from-[#0ea5e9] to-[#a855f7] px-3.5 py-2 text-xs font-bold text-white hover:opacity-90"
          >
            <Swords className="h-3.5 w-3.5" />
            Fight
          </button>
        </div>
      </div>

      {/* Scrollable Dashboard Content */}
      <div className="custom-scroll mx-auto flex w-full max-w-6xl flex-1 flex-col gap-5 overflow-y-auto p-4 sm:p-6">
        {/* Hero Banner */}
        <section
          className={`flex flex-wrap items-center justify-between gap-4 rounded-2xl border p-5 ${
            college.rank === 1
              ? 'border-[#facc15] bg-gradient-to-r from-[#281f05] via-[#10142a] to-[#1a0d2e]'
              : 'border-[#38bdf8]/40 bg-gradient-to-r from-[#0b152a] via-[#0d1224] to-[#190d2e]'
          }`}
        >
          <div className="flex items-center gap-4">
            <div
              className="flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-xl border-2 font-display text-3xl font-extrabold"
              style={{
                borderColor: college.rank === 1 ? '#facc15' : college.accentHex,
                color: college.rank === 1 ? '#facc15' : '#f8fafc',
                backgroundColor: 'rgba(7,9,18,0.8)',
              }}
            >
              {college.rank === 1 ? <Crown className="h-8 w-8" /> : `#${college.rank}`}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className="rounded px-2 py-0.5 font-mono-num text-[10px] font-bold text-[#070910]"
                  style={{ backgroundColor: college.accentHex }}
                >
                  {college.shortCode}
                </span>
                <span className="text-xs text-[#94a3b8]">{college.city}</span>
                {college.rank === 1 && (
                  <span className="text-[11px] font-bold text-[#facc15]">
                    Defending #1 College
                  </span>
                )}
              </div>
              <h2 className="mt-0.5 font-display text-3xl font-extrabold tracking-wide text-[#f8fafc] sm:text-4xl">
                {college.name}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-6">
            <div className="text-right">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-[#94a3b8]">
                Total College Score
              </div>
              <div className="font-mono-num text-4xl font-extrabold text-[#facc15]">
                {college.totalPoints}
              </div>
            </div>
          </div>
        </section>

        {/* KPI Grid */}
        <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {[
            { label: 'Rank', value: `#${college.rank}`, color: '#facc15', icon: <Trophy className="h-4 w-4 text-[#facc15]" /> },
            { label: 'Matches', value: college.totalMatches, color: '#f8fafc', icon: <Swords className="h-4 w-4 text-[#38bdf8]" /> },
            { label: 'Wins', value: college.totalWins, color: '#38bdf8', icon: <CheckCircle2 className="h-4 w-4 text-[#38bdf8]" /> },
            { label: 'Losses', value: college.totalLosses, color: '#a855f7', icon: <Flame className="h-4 w-4 text-[#a855f7]" /> },
            { label: 'Win %', value: `${winRate}%`, color: '#10b981', icon: <Trophy className="h-4 w-4 text-[#10b981]" /> },
            { label: 'Active Players', value: college.playerCount, color: '#c084fc', icon: <Users className="h-4 w-4 text-[#c084fc]" /> },
          ].map((kpi) => (
            <div
              key={kpi.label}
              className="rounded-xl border border-[#1e293b] bg-[#0b1020] p-3.5"
            >
              <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-[#94a3b8]">
                <span>{kpi.label}</span>
                {kpi.icon}
              </div>
              <div className="mt-1.5 font-mono-num text-2xl font-extrabold" style={{ color: kpi.color }}>
                {kpi.value}
              </div>
            </div>
          ))}
        </section>

        {/* Charts Row */}
        <section className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {/* Points Earned Per Round */}
          <div className="rounded-xl border border-[#1e293b] bg-[#0b1020] p-4 lg:col-span-2">
            <div className="mb-3 flex items-baseline justify-between">
              <h3 className="font-display text-xl font-bold tracking-wide text-[#f8fafc]">
                Points Earned by Tournament Round
              </h3>
              <span className="text-[11px] text-[#94a3b8]">Q1 → Grand Final</span>
            </div>
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={roundChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="label" stroke="#94a3b8" fontSize={12} />
                  <YAxis stroke="#94a3b8" fontSize={12} allowDecimals={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#090d1a',
                      border: '1px solid #38bdf8',
                      borderRadius: '8px',
                      color: '#f8fafc',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="points" name="Points" radius={[6, 6, 0, 0]}>
                    {roundChartData.map((entry) => (
                      <Cell key={entry.label} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Win/Loss Ratio Donut */}
          <div className="rounded-xl border border-[#1e293b] bg-[#0b1020] p-4">
            <div className="mb-2 flex items-baseline justify-between">
              <h3 className="font-display text-xl font-bold tracking-wide text-[#f8fafc]">
                Win / Loss Ratio
              </h3>
              <span className="font-mono-num text-xs text-[#38bdf8]">{winRate}% WR</span>
            </div>
            <div className="h-44 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={48}
                    outerRadius={70}
                    paddingAngle={college.totalMatches > 0 ? 4 : 0}
                  >
                    {pieData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#090d1a',
                      border: '1px solid #a855f7',
                      borderRadius: '8px',
                      color: '#f8fafc',
                      fontSize: '12px',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="flex justify-center gap-5 text-xs">
              <span className="flex items-center gap-1.5 text-[#cbd5e1]">
                <span className="h-2.5 w-2.5 rounded-full bg-[#38bdf8]" />
                Wins ({college.totalWins})
              </span>
              <span className="flex items-center gap-1.5 text-[#cbd5e1]">
                <span className="h-2.5 w-2.5 rounded-full bg-[#a855f7]" />
                Losses ({college.totalLosses})
              </span>
            </div>
          </div>
        </section>

        {/* Tournament Progress + Score Trend */}
        <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="rounded-xl border border-[#1e293b] bg-[#0b1020] p-4">
            <h3 className="mb-3 font-display text-xl font-bold tracking-wide text-[#f8fafc]">
              Tournament Round Progress
            </h3>
            <div className="space-y-2.5">
              {CHAMPIONSHIP_ROUNDS.map((r) => {
                const rWins = college.roundWins[r.key] || 0;
                const rPts = college.roundPoints[r.key] || 0;
                const cleared = rWins > 0;
                return (
                  <div
                    key={r.key}
                    className={`flex items-center justify-between gap-3 rounded-lg border px-3 py-2.5 ${
                      cleared
                        ? 'border-[#38bdf8]/45 bg-[#0e1f3a]/70'
                        : 'border-[#1e293b] bg-[#070a14]'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <span
                        className="flex h-7 w-7 items-center justify-center rounded-md font-mono-num text-[10px] font-bold text-[#070910]"
                        style={{ backgroundColor: cleared ? r.accentHex : '#334155', color: cleared ? '#070910' : '#94a3b8' }}
                      >
                        R{r.number}
                      </span>
                      <div>
                        <div className="text-xs font-bold text-[#f8fafc]">{r.title}</div>
                        <div className="text-[10px] text-[#94a3b8]">+{r.points} pts per win</div>
                      </div>
                    </div>
                    <div className="text-right font-mono-num text-xs">
                      <div className="font-bold" style={{ color: r.accentHex }}>
                        {rPts} pts
                      </div>
                      <div className="text-[10px] text-[#94a3b8]">{rWins} wins</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="rounded-xl border border-[#1e293b] bg-[#0b1020] p-4">
            <h3 className="mb-3 font-display text-xl font-bold tracking-wide text-[#f8fafc]">
              Cumulative Score Momentum
            </h3>
            {momentumData.length === 0 ? (
              <div className="flex h-56 items-center justify-center rounded-lg border border-dashed border-[#334155] text-xs text-[#64748b]">
                Complete a battle for {college.shortCode} to chart live score momentum.
              </div>
            ) : (
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={momentumData}>
                    <defs>
                      <linearGradient id="cbcScoreGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#38bdf8" stopOpacity={0.5} />
                        <stop offset="95%" stopColor="#a855f7" stopOpacity={0.05} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis dataKey="match" stroke="#94a3b8" fontSize={12} />
                    <YAxis stroke="#94a3b8" fontSize={12} allowDecimals={false} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#090d1a',
                        border: '1px solid #38bdf8',
                        borderRadius: '8px',
                        color: '#f8fafc',
                        fontSize: '12px',
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="score"
                      name="Total Score"
                      stroke="#38bdf8"
                      strokeWidth={2.5}
                      fill="url(#cbcScoreGrad)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </section>

        {/* Recent Match History */}
        <section className="rounded-xl border border-[#1e293b] bg-[#0b1020] p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-xl font-bold tracking-wide text-[#f8fafc]">
              Recent Match Results ({collegeMatches.length})
            </h3>
            <div className="flex gap-1.5">
              {(['all', 'win', 'loss'] as const).map((f) => (
                <button
                  key={f}
                  onClick={() => setFilter(f)}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-semibold uppercase ${
                    filter === f
                      ? 'bg-[#38bdf8] text-[#070910]'
                      : 'border border-[#334155] text-[#94a3b8] hover:text-[#f8fafc]'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          {filteredMatches.length === 0 ? (
            <div className="rounded-lg border border-dashed border-[#334155] py-8 text-center text-xs text-[#64748b]">
              No matches recorded yet for {college.name}.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[#1e293b] text-[10px] font-semibold uppercase tracking-wider text-[#64748b]">
                    <th className="px-3 py-2">Round</th>
                    <th className="px-3 py-2">Player</th>
                    <th className="px-3 py-2">Matchup</th>
                    <th className="px-3 py-2">Result</th>
                    <th className="px-3 py-2 text-right">Points</th>
                    <th className="px-3 py-2 text-right">Combo</th>
                    <th className="px-3 py-2 text-right">Time</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredMatches.slice(0, 25).map((m) => {
                    const pChar = ROSTER_BY_ID[m.playerCharId]?.name || m.playerCharId;
                    const oChar = ROSTER_BY_ID[m.opponentCharId]?.name || m.opponentCharId;
                    return (
                      <tr key={m.matchId} className="border-b border-[#131a2e] hover:bg-[#111936]">
                        <td className="px-3 py-2 font-semibold text-[#e2e8f0]">
                          R{m.roundNumber}: {m.roundTitle}
                        </td>
                        <td className="px-3 py-2 text-[#cbd5e1]">{m.playerName}</td>
                        <td className="px-3 py-2 text-[#94a3b8]">
                          <span className="text-[#f8fafc]">{pChar}</span> vs {oChar} ({m.opponentCollegeName})
                        </td>
                        <td className="px-3 py-2">
                          <span
                            className={`font-bold ${
                              m.won ? 'text-[#38bdf8]' : 'text-[#a855f7]'
                            }`}
                          >
                            {m.won ? 'WIN' : 'LOSS'}
                          </span>
                        </td>
                        <td className="px-3 py-2 text-right font-mono-num font-bold text-[#facc15]">
                          {m.pointsAwarded > 0 ? `+${m.pointsAwarded}` : '0'}
                        </td>
                        <td className="px-3 py-2 text-right font-mono-num text-[#cbd5e1]">
                          {m.maxCombo}
                        </td>
                        <td className="px-3 py-2 text-right font-mono-num text-[#94a3b8]">
                          {m.durationSec}s
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
