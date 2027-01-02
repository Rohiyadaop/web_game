import { useState } from 'react';
import { ArrowLeft, KeyRound, Lock, Sparkles, Unlock, Volume2 } from 'lucide-react';
import { CharacterId, SavedProgress } from '../game/types';
import { DUO_COLLABORATIONS, ROSTER, ROSTER_BY_ID, SECRET_CODES } from '../game/roster';

interface SecretsVaultProps {
  progress: SavedProgress;
  onBack: () => void;
  onRedeemCode: (code: string) => { ok: boolean; message: string };
  onUpdateAudio: (music: number, sfx: number, voice: boolean) => void;
  onPreviewSkin: (charId: CharacterId, legendary: boolean) => void;
}

export function SecretsVault({
  progress,
  onBack,
  onRedeemCode,
  onUpdateAudio,
  onPreviewSkin,
}: SecretsVaultProps) {
  const [code, setCode] = useState('');
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(null);

  const handleRedeem = () => {
    const res = onRedeemCode(code.trim().toUpperCase());
    setFeedback(res);
    if (res.ok) setCode('');
  };

  const secretChars = ROSTER.filter((c) => c.isSecret);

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
            Secrets, Duos &amp; Audio
          </h1>
        </div>
        <div className="text-[11px] text-[#9ca3af] tabular-nums sm:text-xs">
          {progress.wins} Wins &middot; {progress.tournamentChampionships} Championships &middot; Best Wave {progress.bestSurvivalStreak}
        </div>
      </div>

      <div className="custom-scroll mx-auto grid w-full max-w-6xl flex-1 grid-cols-1 gap-4 overflow-y-auto p-4 sm:gap-6 sm:p-6 lg:grid-cols-3">
        {/* Column 1: Hidden Fighters + Secret Code */}
        <div className="space-y-6">
          <section className="rounded-xl border border-[#262b38] bg-[#12151d] p-5">
            <h2 className="font-display text-xl font-bold tracking-wide text-[#f5f3ee]">
              Hidden Fighters
            </h2>
            <div className="mt-3 space-y-3">
              {secretChars.map((c) => {
                const unlocked = progress.unlockedCharacters.includes(c.id);
                return (
                  <div
                    key={c.id}
                    className="flex items-start justify-between gap-3 rounded-lg border border-[#232734] bg-[#0e1118] p-3"
                  >
                    <div>
                      <div className="flex items-center gap-1.5 text-sm font-semibold text-[#f5f3ee]">
                        {unlocked ? (
                          <Unlock className="h-3.5 w-3.5 text-[#f59e0b]" />
                        ) : (
                          <Lock className="h-3.5 w-3.5 text-[#6b7280]" />
                        )}
                        {c.name}
                      </div>
                      <p className="mt-0.5 text-xs text-[#9ca3af]">
                        {unlocked ? c.bio : c.secretHint}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="rounded-xl border border-[#262b38] bg-[#12151d] p-5">
            <div className="flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-[#f59e0b]" />
              <h2 className="font-display text-xl font-bold tracking-wide text-[#f5f3ee]">
                Secret Vault Code
              </h2>
            </div>
            <p className="mt-1 text-xs text-[#9ca3af]">
              Try hints: <span className="font-mono-num text-[#d1d5db]">{SECRET_CODES.UNLOCK_KALA}</span>,{' '}
              <span className="font-mono-num text-[#d1d5db]">{SECRET_CODES.UNLOCK_SKINS}</span>, or{' '}
              <span className="font-mono-num text-[#d1d5db]">{SECRET_CODES.UNLOCK_ALL}</span>
            </p>
            <div className="mt-3 flex gap-2">
              <input
                value={code}
                onChange={(e) => setCode(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleRedeem()}
                placeholder="Enter code..."
                className="min-w-0 flex-1 rounded-lg border border-[#2d3240] bg-[#0d1016] px-3 py-2 text-sm text-[#f5f3ee] focus:border-[#f59e0b] focus:outline-none"
              />
              <button
                onClick={handleRedeem}
                className="rounded-lg bg-[#f59e0b] px-4 py-2 text-xs font-semibold text-[#111318] hover:bg-[#fbbf24]"
              >
                Unlock
              </button>
            </div>
            {feedback && (
              <p className={`mt-2 text-xs ${feedback.ok ? 'text-[#34d399]' : 'text-[#f87171]'}`}>
                {feedback.message}
              </p>
            )}
          </section>

          <section className="rounded-xl border border-[#262b38] bg-[#12151d] p-5">
            <div className="flex items-center gap-2">
              <Volume2 className="h-4 w-4 text-[#f59e0b]" />
              <h2 className="font-display text-xl font-bold tracking-wide text-[#f5f3ee]">
                Audio &amp; Voice Acting
              </h2>
            </div>
            <div className="mt-3 space-y-3 text-xs text-[#d1d5db]">
              <label className="block">
                <div className="mb-1 flex justify-between">
                  <span>Character Music</span>
                  <span className="font-mono-num">{Math.round(progress.musicVolume * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={progress.musicVolume}
                  onChange={(e) =>
                    onUpdateAudio(parseFloat(e.target.value), progress.sfxVolume, progress.voiceEnabled)
                  }
                  className="w-full accent-[#f59e0b]"
                />
              </label>
              <label className="block">
                <div className="mb-1 flex justify-between">
                  <span>Combat SFX</span>
                  <span className="font-mono-num">{Math.round(progress.sfxVolume * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={progress.sfxVolume}
                  onChange={(e) =>
                    onUpdateAudio(progress.musicVolume, parseFloat(e.target.value), progress.voiceEnabled)
                  }
                  className="w-full accent-[#f59e0b]"
                />
              </label>
              <label className="flex items-center justify-between pt-1">
                <span>Original Voice Callouts</span>
                <input
                  type="checkbox"
                  checked={progress.voiceEnabled}
                  onChange={(e) =>
                    onUpdateAudio(progress.musicVolume, progress.sfxVolume, e.target.checked)
                  }
                  className="h-4 w-4 accent-[#f59e0b]"
                />
              </label>
            </div>
          </section>
        </div>

        {/* Column 2: Legendary Skins & Hidden Ultimates */}
        <section className="rounded-xl border border-[#262b38] bg-[#12151d] p-5">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[#f59e0b]" />
            <h2 className="font-display text-xl font-bold tracking-wide text-[#f5f3ee]">
              Legendary Skins &amp; Hidden Ultimates
            </h2>
          </div>
          <div className="mt-3 space-y-2.5">
            {ROSTER.map((c) => {
              const skinUnlocked = progress.unlockedSkins.includes(c.legendarySkin.id);
              const hultUnlocked = progress.unlockedHiddenUltimates.includes(c.id);
              return (
                <div
                  key={c.id}
                  className="flex items-center justify-between gap-2 rounded-lg border border-[#232734] bg-[#0e1118] px-3 py-2.5"
                >
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold text-[#f5f3ee]">
                      {c.name} &mdash; <span className="text-[#fbbf24]">{c.legendarySkin.name}</span>
                    </div>
                    <div className="truncate text-[11px] text-[#9ca3af]">
                      Skin: {skinUnlocked ? 'Unlocked' : c.legendarySkin.unlockRequirement} &middot; Hidden Ult:{' '}
                      {hultUnlocked ? c.hiddenUltimate.name : 'Win 1 Championship or 3 Wins'}
                    </div>
                  </div>
                  <button
                    onClick={() => onPreviewSkin(c.id, true)}
                    className="shrink-0 rounded-md border border-[#343a4a] px-2.5 py-1 text-[11px] font-medium text-[#e5e7eb] hover:border-[#f59e0b]"
                  >
                    View
                  </button>
                </div>
              );
            })}
          </div>
        </section>

        {/* Column 3: Duo Collaborations */}
        <section className="rounded-xl border border-[#262b38] bg-[#12151d] p-5">
          <h2 className="font-display text-xl font-bold tracking-wide text-[#f5f3ee]">
            Duo Collaborations
          </h2>
          <p className="mt-1 text-xs text-[#9ca3af]">
            Pair these creators in Character Select to unlock signature Duo Attacks and bonus starting energy.
          </p>
          <div className="mt-3 space-y-2.5">
            {DUO_COLLABORATIONS.map((duo) => {
              const a = ROSTER_BY_ID[duo.pair[0]];
              const b = ROSTER_BY_ID[duo.pair[1]];
              return (
                <div
                  key={duo.name}
                  className="rounded-lg border border-[#232734] bg-[#0e1118] p-3"
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-sm font-bold" style={{ color: duo.color }}>
                      {duo.name}
                    </span>
                    <span className="text-[11px] font-mono-num text-[#9ca3af]">
                      +{duo.energyBonus} ENG
                    </span>
                  </div>
                  <div className="text-xs font-medium text-[#e5e7eb]">
                    {a.name} &times; {b.name}
                  </div>
                  <p className="mt-0.5 text-[11px] text-[#9ca3af]">{duo.description}</p>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
