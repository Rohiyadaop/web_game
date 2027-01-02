import { useState } from 'react';
import {
  BarChart3,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Crown,
  LogIn,
  LogOut,
  Maximize,
  Minimize,
  Shield,
  Swords,
  Trophy,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { User } from 'firebase/auth';
import { CollegeStanding } from '../game/colleges';
import { CollegePicker } from './CollegePicker';

interface CollegeLeaderboardHomeProps {
  standings: CollegeStanding[];
  selectedCollegeId: string;
  onSelectCollege: (id: string) => void;
  onOpenDashboard: (collegeId: string) => void;
  onPlayQuick: () => void;
  onOpenTournament: () => void;
  onOpenSecrets: () => void;
  onOpenGuide: () => void;
  onOpenCoach: () => void;
  user: User | null;
  onSignIn: () => void;
  onSignOut: () => void;
  muted: boolean;
  onToggleMute: () => void;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  wins: number;
  championships: number;
  unlockedCount: number;
  totalRoster: number;
  cloudConnected: boolean;
}

export function CollegeLeaderboardHome({
  standings,
  selectedCollegeId,
  onSelectCollege,
  onOpenDashboard,
  onPlayQuick,
  onOpenTournament,
  onOpenSecrets,
  onOpenGuide,
  onOpenCoach,
  user,
  onSignIn,
  onSignOut,
  muted,
  onToggleMute,
  isFullscreen,
  onToggleFullscreen,
  wins,
  championships,
  unlockedCount,
  totalRoster,
  cloudConnected,
}: CollegeLeaderboardHomeProps) {
  const [showAll, setShowAll] = useState(false);

  const leader = standings[0];
  const topThree = standings.slice(0, 3);
  const rest = showAll ? standings.slice(3) : standings.slice(3, 8);
  const hasAnyScore = standings.some((c) => c.totalPoints > 0 || c.totalMatches > 0);
  const selectedCollege = standings.find((c) => c.id === selectedCollegeId);

  return (
    <div className="custom-scroll pointer-events-auto fixed inset-0 z-10 overflow-y-auto bg-gradient-to-b from-[#070912]/95 via-[#070912]/72 to-[#070912]/94">
      <div className="mx-auto flex min-h-full w-full max-w-6xl flex-col gap-5 px-4 py-4 sm:gap-6 sm:px-6 sm:py-5">
        {/* TOP ESPORTS NAVBAR */}
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[#38bdf8]/20 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#facc15]/60 bg-gradient-to-br from-[#38bdf8]/25 to-[#a855f7]/35">
              <Crown className="h-5 w-5 text-[#facc15]" />
            </div>
            <div>
              <div className="font-display text-xl font-extrabold leading-none tracking-wider text-[#f8fafc] sm:text-2xl">
                COLLEGE BATTLE <span className="text-[#38bdf8]">CHAMPIONSHIP</span>
              </div>
              <div className="mt-0.5 text-[10px] font-medium tracking-wider text-[#a855f7]">
                {cloudConnected ? 'LIVE CLOUD LEADERBOARD' : 'ARENA EDITION'}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <button
              onClick={() => onOpenDashboard(selectedCollegeId || leader?.id || 'iit_bombay')}
              className="flex items-center gap-1.5 rounded-lg border border-[#a855f7]/50 bg-[#120d26]/92 px-3 py-1.5 text-xs font-semibold text-[#e9d5ff] transition hover:border-[#38bdf8]"
            >
              <BarChart3 className="h-3.5 w-3.5 text-[#a855f7]" />
              <span className="hidden sm:inline">Dashboards</span>
            </button>
            <button
              onClick={onOpenGuide}
              className="flex items-center gap-1.5 rounded-lg border border-[#1e293b] bg-[#0b1020]/92 px-2.5 py-1.5 text-xs font-medium text-[#cbd5e1] transition hover:border-[#38bdf8]"
            >
              <BookOpen className="h-3.5 w-3.5 text-[#38bdf8]" />
              <span className="hidden sm:inline">Guide</span>
            </button>
            {user ? (
              <button
                onClick={onSignOut}
                title={`Signed in as ${user.displayName || user.email}`}
                className="flex items-center gap-1.5 rounded-lg border border-[#10b981]/40 bg-[#071f18]/92 px-2.5 py-1.5 text-xs font-semibold text-[#6ee7b7] transition hover:border-[#34d399]"
              >
                <span className="max-w-[90px] truncate">{user.displayName?.split(' ')[0] || 'Player'}</span>
                <LogOut className="h-3.5 w-3.5" />
              </button>
            ) : (
              <button
                onClick={onSignIn}
                className="flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-[#0ea5e9] to-[#8b5cf6] px-3 py-1.5 text-xs font-bold text-white transition hover:opacity-90"
              >
                <LogIn className="h-3.5 w-3.5" />
                Sign in to Save Score
              </button>
            )}
            <button
              onClick={onToggleFullscreen}
              aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#1e293b] bg-[#0b1020]/92 text-[#f8fafc] hover:border-[#38bdf8]"
            >
              {isFullscreen ? <Minimize className="h-4 w-4" /> : <Maximize className="h-4 w-4" />}
            </button>
            <button
              onClick={onToggleMute}
              aria-label={muted ? 'Unmute' : 'Mute'}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#1e293b] bg-[#0b1020]/92 text-[#f8fafc] hover:border-[#38bdf8]"
            >
              {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>
          </div>
        </header>

        {/* SECTION 1 (TOP): LIVE COLLEGE CHAMPIONSHIP LEADERBOARD */}
        <section className="rounded-2xl border border-[#38bdf8]/30 bg-[#090d1a]/92 p-4 shadow-[0_0_45px_rgba(56,189,248,0.12)] sm:p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <Trophy className="h-5 w-5 text-[#facc15]" />
                <h2 className="font-display text-2xl font-extrabold tracking-wide text-[#f8fafc] sm:text-3xl">
                  Live College Championship Leaderboard
                </h2>
              </div>
              <p className="text-xs text-[#94a3b8]">
                {hasAnyScore
                  ? `Currently Leading: ${leader.name} (${leader.totalPoints} pts) — Ranked automatically after every battle.`
                  : 'Season standings are live! Select your college below and win the first battle to claim #1.'}
              </p>
            </div>
            <div className="flex items-center gap-2 text-[11px] font-mono-num text-[#94a3b8]">
              <span className="rounded border border-[#facc15]/40 bg-[#facc15]/10 px-2 py-0.5 text-[#facc15]">
                Q1 +10 &middot; PQ +15 &middot; QF +20 &middot; SF +30 &middot; GF +50
              </span>
            </div>
          </div>

          {/* TOP 3 PODIUM CARDS */}
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            {topThree.map((college, i) => {
              const isFirst = i === 0;
              const isSecond = i === 1;
              const borderClass = isFirst
                ? 'border-[#facc15] bg-gradient-to-br from-[#2a2107] via-[#121222] to-[#0a0f1f] shadow-[0_0_28px_rgba(250,204,21,0.22)]'
                : isSecond
                ? 'border-[#cbd5e1]/60 bg-gradient-to-br from-[#1b2232] via-[#101627] to-[#0a0f1f]'
                : 'border-[#fb923c]/60 bg-gradient-to-br from-[#24160c] via-[#101526] to-[#0a0f1f]';
              const rankColor = isFirst ? '#facc15' : isSecond ? '#e2e8f0' : '#fb923c';

              return (
                <div
                  key={college.id}
                  className={`group relative overflow-hidden rounded-xl border p-4 transition-transform duration-200 hover:-translate-y-0.5 ${borderClass}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {isFirst ? (
                        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#facc15] text-[#0b0d12]">
                          <Crown className="h-5 w-5" />
                        </div>
                      ) : (
                        <div
                          className="flex h-8 w-8 items-center justify-center rounded-lg border font-display text-xl font-extrabold"
                          style={{ borderColor: rankColor, color: rankColor }}
                        >
                          #{i + 1}
                        </div>
                      )}
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span
                            className="rounded px-1.5 py-0.5 font-mono-num text-[9px] font-bold text-[#070910]"
                            style={{ backgroundColor: college.accentHex }}
                          >
                            {college.shortCode}
                          </span>
                          {isFirst && (
                            <span className="text-[10px] font-bold uppercase tracking-wider text-[#facc15]">
                              1st Place Leader
                            </span>
                          )}
                        </div>
                        <h3 className="mt-0.5 font-display text-xl font-bold leading-tight text-[#f8fafc]">
                          {college.name}
                        </h3>
                      </div>
                    </div>
                    <div className="text-right">
                      <div
                        className="font-mono-num text-2xl font-extrabold leading-none"
                        style={{ color: rankColor }}
                      >
                        {college.totalPoints}
                      </div>
                      <div className="text-[10px] font-semibold uppercase tracking-wider text-[#94a3b8]">
                        PTS
                      </div>
                    </div>
                  </div>

                  <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-2.5 text-[11px] text-[#cbd5e1]">
                    <span className="flex items-center gap-1 font-mono-num">
                      <Trophy className="h-3 w-3 text-[#38bdf8]" />
                      {college.totalWins} Wins
                    </span>
                    <span className="flex items-center gap-1 font-mono-num">
                      <Users className="h-3 w-3 text-[#a855f7]" />
                      {college.playerCount} Players
                    </span>
                    <button
                      onClick={() => onOpenDashboard(college.id)}
                      className="rounded-md border border-white/20 bg-white/5 px-2 py-0.5 text-[10px] font-semibold text-[#38bdf8] transition hover:border-[#38bdf8] hover:bg-[#38bdf8]/15"
                    >
                      Dashboard
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* REMAINING RANKINGS TABLE */}
          <div className="mt-3 overflow-x-auto rounded-xl border border-[#1e293b] bg-[#070a14]">
            <table className="w-full min-w-[520px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#1e293b] text-[10px] font-semibold uppercase tracking-wider text-[#64748b]">
                  <th className="px-3 py-2">Rank</th>
                  <th className="px-3 py-2">College</th>
                  <th className="px-3 py-2 text-right">Points</th>
                  <th className="px-3 py-2 text-right">Wins</th>
                  <th className="px-3 py-2 text-right">Players</th>
                  <th className="px-3 py-2 text-right">Stats</th>
                </tr>
              </thead>
              <tbody>
                {rest.map((college) => {
                  const isMine = college.id === selectedCollegeId;
                  return (
                    <tr
                      key={college.id}
                      className={`border-b border-[#131a2e] transition hover:bg-[#111936] ${
                        isMine ? 'bg-[#0f1f3d]/80' : ''
                      }`}
                    >
                      <td className="px-3 py-2 font-mono-num font-bold text-[#94a3b8]">
                        #{college.rank}
                      </td>
                      <td className="px-3 py-2">
                        <div className="flex items-center gap-2">
                          <span
                            className="inline-block h-2.5 w-2.5 shrink-0 rounded-full"
                            style={{ backgroundColor: college.accentHex }}
                          />
                          <span className="font-semibold text-[#f8fafc]">{college.name}</span>
                          <span className="hidden text-[10px] text-[#64748b] sm:inline">
                            {college.city}
                          </span>
                          {isMine && (
                            <span className="rounded bg-[#38bdf8]/20 px-1.5 py-0.5 text-[9px] font-bold text-[#38bdf8]">
                              YOUR COLLEGE
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-3 py-2 text-right font-mono-num font-bold text-[#38bdf8]">
                        {college.totalPoints}
                      </td>
                      <td className="px-3 py-2 text-right font-mono-num text-[#cbd5e1]">
                        {college.totalWins}
                      </td>
                      <td className="px-3 py-2 text-right font-mono-num text-[#a855f7]">
                        {college.playerCount}
                      </td>
                      <td className="px-3 py-2 text-right">
                        <button
                          onClick={() => onOpenDashboard(college.id)}
                          className="rounded border border-[#334155] px-2 py-0.5 text-[10px] font-semibold text-[#cbd5e1] transition hover:border-[#38bdf8] hover:text-[#38bdf8]"
                        >
                          View
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="mt-2 flex justify-center">
            <button
              onClick={() => setShowAll((v) => !v)}
              className="flex items-center gap-1 rounded-md px-3 py-1 text-[11px] font-semibold text-[#94a3b8] transition hover:text-[#38bdf8]"
            >
              {showAll ? (
                <>
                  Show Fewer Colleges <ChevronUp className="h-3.5 w-3.5" />
                </>
              ) : (
                <>
                  View All {standings.length} Colleges <ChevronDown className="h-3.5 w-3.5" />
                </>
              )}
            </button>
          </div>
        </section>

        {/* SECTION 2 (BELOW LEADERBOARD): GAME LAUNCH & COLLEGE REPRESENTATION */}
        <section className="grid grid-cols-1 items-end gap-5 pb-4 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="space-y-3">
            <div className="text-xs font-semibold uppercase tracking-widest text-[#38bdf8]">
              3D Arena Combat &middot; 8 Creator Archetypes + 2 Hidden Legends
            </div>
            <h1 className="max-w-2xl font-display text-4xl font-extrabold leading-[0.95] tracking-tight text-[#f8fafc] sm:text-6xl">
              Fight For Your <span className="text-[#facc15]">College Crown</span>
            </h1>
            <p className="max-w-xl text-xs leading-relaxed text-[#cbd5e1] sm:text-sm">
              Keep every signature move, voice line, duo combo, and 3D fighter—now competing in a live 5-round esports championship to send your college to #1.
            </p>
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <button
                onClick={onOpenTournament}
                className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#0ea5e9] via-[#6366f1] to-[#a855f7] px-5 py-3 font-display text-xl font-bold tracking-wider text-white shadow-[0_0_24px_rgba(99,102,241,0.4)] transition hover:brightness-110"
              >
                <Trophy className="h-5 w-5 text-[#facc15]" />
                Championship Bracket
              </button>
              <button
                onClick={onPlayQuick}
                className="flex items-center gap-2 rounded-xl border border-[#38bdf8]/60 bg-[#0b152a]/92 px-5 py-3 font-display text-xl font-bold tracking-wider text-[#f8fafc] transition hover:border-[#facc15] hover:bg-[#122242]"
              >
                <Swords className="h-5 w-5 text-[#38bdf8]" />
                Enter Battle
              </button>
              <button
                onClick={onOpenSecrets}
                className="flex items-center gap-1.5 rounded-xl border border-[#334155] bg-[#0b1020]/92 px-4 py-3 text-xs font-semibold text-[#cbd5e1] transition hover:border-[#a855f7]"
              >
                <Shield className="h-4 w-4 text-[#a855f7]" />
                Secrets &amp; Audio
              </button>
              <button
                onClick={onOpenCoach}
                className="flex items-center gap-1.5 rounded-xl border border-[#334155] bg-[#0b1020]/92 px-4 py-3 text-xs font-semibold text-[#cbd5e1] transition hover:border-[#38bdf8]"
              >
                Coach
              </button>
            </div>
            <div className="pt-1 text-[11px] font-mono-num text-[#94a3b8]">
              {wins} Personal Wins &middot; {championships} Titles &middot; {unlockedCount}/{totalRoster} Fighters Unlocked
            </div>
          </div>

          {/* REPRESENTING COLLEGE QUICK CARD */}
          <div className="rounded-2xl border border-[#a855f7]/35 bg-[#0a0e1c]/94 p-4 shadow-xl">
            <CollegePicker
              standings={standings}
              selectedId={selectedCollegeId}
              onSelect={onSelectCollege}
              label="Step 1 · Select Your College"
            />
            {selectedCollege && (
              <div className="mt-3 flex items-center justify-between gap-2 rounded-lg border border-white/10 bg-[#070a14] px-3 py-2 text-xs">
                <div>
                  <div className="text-[10px] uppercase tracking-wider text-[#94a3b8]">
                    Your College Standing
                  </div>
                  <div className="font-mono-num font-bold text-[#f8fafc]">
                    Rank #{selectedCollege.rank} &middot;{' '}
                    <span className="text-[#facc15]">{selectedCollege.totalPoints} pts</span>
                  </div>
                </div>
                <button
                  onClick={() => onOpenDashboard(selectedCollege.id)}
                  className="rounded-lg border border-[#38bdf8]/40 bg-[#0e1f38] px-3 py-1.5 text-[11px] font-semibold text-[#38bdf8] hover:border-[#38bdf8]"
                >
                  Open Dashboard
                </button>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
