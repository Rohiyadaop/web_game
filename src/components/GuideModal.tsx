import { useState } from 'react';
import {
  ArrowUp,
  Flame,
  Gamepad2,
  Keyboard,
  Shield,
  Sparkles,
  Swords,
  Trophy,
  Users,
  Wind,
  X,
  Zap,
} from 'lucide-react';

interface GuideModalProps {
  open: boolean;
  onClose: () => void;
}

type GuideTab = 'mobile' | 'combat' | 'keyboard' | 'unlocks';

export function GuideModal({ open, onClose }: GuideModalProps) {
  const [tab, setTab] = useState<GuideTab>('mobile');

  if (!open) return null;

  const tabs: { id: GuideTab; label: string; icon: React.ReactNode }[] = [
    { id: 'mobile', label: 'Mobile Pad', icon: <Gamepad2 className="h-3.5 w-3.5" /> },
    { id: 'combat', label: 'Combat Style', icon: <Swords className="h-3.5 w-3.5" /> },
    { id: 'keyboard', label: 'Keyboard', icon: <Keyboard className="h-3.5 w-3.5" /> },
    { id: 'unlocks', label: 'Unlocks', icon: <Trophy className="h-3.5 w-3.5" /> },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
      <div className="flex max-h-[88vh] w-full max-w-2xl flex-col rounded-xl border border-[#2d3240] bg-[#11141c] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#232734] px-5 py-4">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-wide text-[#f5f3ee]">
              Controls &amp; Combat Guide
            </h2>
            <p className="text-xs text-[#9ca3af]">
              Free Fire–style mobile thumb layout &middot; God of War–style parry, evade, runic &amp; rage combat
            </p>
          </div>
          <button
            onClick={onClose}
            aria-label="Close Guide"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#2d3240] text-[#d1d5db] hover:border-[#f59e0b]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Segmented Tabs */}
        <div className="flex gap-1 border-b border-[#232734] px-5 py-2.5">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition whitespace-nowrap ${
                tab === t.id
                  ? 'bg-[#f59e0b] text-[#111318]'
                  : 'text-[#d1d5db] hover:bg-[#1a1f2b]'
              }`}
            >
              {t.icon}
              {t.label}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="custom-scroll flex-1 overflow-y-auto p-5 text-sm text-[#e5e7eb]">
          {tab === 'mobile' && (
            <div className="space-y-4">
              <p className="text-xs leading-relaxed text-[#9ca3af]">
                Mobile pad automatically activates on touchscreens and tablets. On desktop, tap the controller icon in the top-right corner during a fight to switch between the Free Fire pad and compact key bar.
              </p>

              {/* Visual Thumb-Zone Diagram */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-[#262b38] bg-[#0d1016] p-4">
                  <div className="mb-3 font-display text-lg font-bold text-[#fbbf24]">
                    Left Thumb Zone
                  </div>
                  <div className="space-y-2.5 text-xs">
                    <div className="flex items-start gap-2.5">
                      <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-white/30 bg-[#181d28] font-mono-num text-[10px] font-bold">
                        360
                      </span>
                      <div>
                        <div className="font-semibold text-[#f5f3ee]">Analog Joystick</div>
                        <p className="text-[#9ca3af]">
                          Drag anywhere in the ring for smooth arena movement. Push past the outer rim to Sprint.
                        </p>
                      </div>
                    </div>
                    <div className="flex items-start gap-2.5">
                      <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-white/30 bg-[#181d28]">
                        <Shield className="h-3.5 w-3.5 text-[#38bdf8]" />
                      </span>
                      <div>
                        <div className="font-semibold text-[#f5f3ee]">Parry / Block</div>
                        <p className="text-[#9ca3af]">
                          Hold to block incoming hits. Tap right before impact to trigger a perfect Parry stun!
                        </p>
                      </div>
                    </div>
                    <div className="flex items-start gap-2.5">
                      <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#38bdf8]/60 bg-[#0d1824]">
                        <Wind className="h-3.5 w-3.5 text-[#7dd3fc]" />
                      </span>
                      <div>
                        <div className="font-semibold text-[#f5f3ee]">Evade Roll</div>
                        <p className="text-[#9ca3af]">
                          Quick God of War dash with invulnerability frames. Grants +10 Rage when dodging an attack.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="rounded-xl border border-[#262b38] bg-[#0d1016] p-4">
                  <div className="mb-3 font-display text-lg font-bold text-[#fbbf24]">
                    Right Thumb Zone (Arc)
                  </div>
                  <div className="space-y-2.5 text-xs">
                    <div className="flex items-start gap-2.5">
                      <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#fbbf24] bg-[#b45309]">
                        <Swords className="h-3.5 w-3.5 text-white" />
                      </span>
                      <div>
                        <div className="font-semibold text-[#f5f3ee]">Strike (Primary) &amp; Heavy</div>
                        <p className="text-[#9ca3af]">
                          Oversized orange button chains fast 3-hit combos. Heavy button delivers high-knockback cleave hits.
                        </p>
                      </div>
                    </div>
                    <div className="flex items-start gap-2.5">
                      <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-white/30 bg-[#181d28]">
                        <Zap className="h-3.5 w-3.5 text-[#fbbf24]" />
                      </span>
                      <div>
                        <div className="font-semibold text-[#f5f3ee]">Runic Arc (R1 / R2 / R3)</div>
                        <p className="text-[#9ca3af]">
                          Three circular special buttons along the top curve. Radial rings show exact cooldown refill progress.
                        </p>
                      </div>
                    </div>
                    <div className="flex items-start gap-2.5">
                      <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#fbbf24] bg-[#f59e0b] text-[#111318]">
                        <Flame className="h-3.5 w-3.5" />
                      </span>
                      <div>
                        <div className="font-semibold text-[#f5f3ee]">Rage / Secret &amp; Duo</div>
                        <p className="text-[#9ca3af]">
                          Trigger Ultimate at 100 Rage (turns into SECRET under 45% HP if unlocked), Duo when partner bar fills.
                        </p>
                      </div>
                    </div>
                    <div className="flex items-start gap-2.5">
                      <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-white/30 bg-[#181d28]">
                        <ArrowUp className="h-3.5 w-3.5 text-white" />
                      </span>
                      <div>
                        <div className="font-semibold text-[#f5f3ee]">Jump</div>
                        <p className="text-[#9ca3af]">
                          Quick right-edge hop to clear low sweeps and reposition over shockwaves.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === 'combat' && (
            <div className="space-y-3 text-xs leading-relaxed">
              <div className="rounded-lg border border-[#262b38] bg-[#0d1016] p-3.5">
                <div className="font-semibold text-[#fbbf24]">01. Build Flow with Strike &rarr; Strike &rarr; Heavy</div>
                <p className="mt-1 text-[#d1d5db]">
                  Tap <strong>Strike</strong> to start a fast combo and finish with <strong>Heavy</strong> to launch opponents, build Rage meter faster, and push them back into your Runic range.
                </p>
              </div>
              <div className="rounded-lg border border-[#262b38] bg-[#0d1016] p-3.5">
                <div className="font-semibold text-[#38bdf8]">02. Time Parries &amp; Evade Rolls</div>
                <p className="mt-1 text-[#d1d5db]">
                  Tap <strong>Parry</strong> just before a strike lands to stagger the attacker and earn +16 Rage &amp; +14 Duo energy. Use <strong>Evade</strong> to roll through beams or heavy slams completely unharmed.
                </p>
              </div>
              <div className="rounded-lg border border-[#262b38] bg-[#0d1016] p-3.5">
                <div className="font-semibold text-[#f5f3ee]">03. Runic Specials (R1 / R2 / R3)</div>
                <p className="mt-1 text-[#d1d5db]">
                  Every creator has 3 signature specials (projectiles, dash strikes, beams, shockwaves, traps, or counter stances). Watch the radial cooldown ring around each circular button to weave them mid-combo.
                </p>
              </div>
              <div className="rounded-lg border border-[#262b38] bg-[#0d1016] p-3.5">
                <div className="font-semibold text-[#f59e0b]">04. Spartan-Style Rage &amp; Duo Finishers</div>
                <p className="mt-1 text-[#d1d5db]">
                  Firing your <strong>Rage Ultimate</strong> activates a 6-second damage &amp; speed boost. When the sky-blue <strong>Duo</strong> bar hits 100%, summon your partner for a cinematic collaborative finisher!
                </p>
              </div>
              <div className="rounded-lg border border-[#262b38] bg-[#0d1016] p-3.5">
                <div className="flex items-center gap-1.5 font-semibold text-[#fde047]">
                  <Sparkles className="h-3.5 w-3.5" />
                  05. Hidden Ultimate Comeback
                </div>
                <p className="mt-1 text-[#d1d5db]">
                  Once unlocked (3 total wins or winning the Championship), dropping below 45% HP with full Rage upgrades your Ultimate button to your fighter&apos;s secret comeback move!
                </p>
              </div>
            </div>
          )}

          {tab === 'keyboard' && (
            <div className="divide-y divide-[#232734] rounded-lg border border-[#262b38] bg-[#0d1016] text-xs">
              {[
                ['WASD / Arrows', 'Move 360° across the circular arena'],
                ['J / Z', 'Light Strike (3-hit combo)'],
                ['K / X', 'Heavy Cleave (knockback & guard pressure)'],
                ['L / Shift', 'Hold to Block · Tap right before hit to Parry'],
                ['C', 'God of War Evade Dodge Roll (with i-frames)'],
                ['Space', 'Jump'],
                ['1 / 2 / 3 (or Q / E / R)', 'Runic Specials R1, R2, R3'],
                ['F', 'Rage Ultimate (100 Rage)'],
                ['H', 'Hidden Ultimate (unlocked, HP <= 45%, 100 Rage)'],
                ['U', 'Duo Collaboration Attack (100 Duo Gauge)'],
              ].map(([keys, desc]) => (
                <div key={keys} className="flex items-center justify-between gap-4 px-4 py-2.5">
                  <span className="font-mono-num shrink-0 font-bold text-[#fbbf24]">{keys}</span>
                  <span className="text-right text-[#d1d5db]">{desc}</span>
                </div>
              ))}
            </div>
          )}

          {tab === 'unlocks' && (
            <div className="space-y-3 text-xs leading-relaxed">
              <div className="rounded-lg border border-[#262b38] bg-[#0d1016] p-3.5">
                <div className="flex items-center gap-1.5 font-semibold text-[#fbbf24]">
                  <Users className="h-3.5 w-3.5" />
                  Secret Characters
                </div>
                <p className="mt-1 text-[#d1d5db]">
                  <strong>KalaShadow:</strong> Survive 3 waves in Survival Mode OR beat the Boss Fight.<br />
                  <strong>Apex Legend:</strong> Win all 4 stages of the Final Championship tournament.
                </p>
              </div>
              <div className="rounded-lg border border-[#262b38] bg-[#0d1016] p-3.5">
                <div className="font-semibold text-[#f5f3ee]">Legendary Skins &amp; Hidden Ultimates</div>
                <p className="mt-1 text-[#d1d5db]">
                  Win 2 matches with any creator to unlock their rare <strong>Legendary Skin</strong>. Reach 3 total wins (or win the Championship) to unlock their <strong>Hidden Ultimate</strong>.
                </p>
              </div>
              <div className="rounded-lg border border-[#262b38] bg-[#0d1016] p-3.5">
                <div className="font-semibold text-[#38bdf8]">Vault Codes</div>
                <p className="mt-1 text-[#d1d5db]">
                  Open <strong>Secrets Vault</strong> from the main menu to redeem codes like{' '}
                  <span className="font-mono-num text-[#fbbf24]">SHADOW</span>,{' '}
                  <span className="font-mono-num text-[#fbbf24]">DRIP</span>, or{' '}
                  <span className="font-mono-num text-[#fbbf24]">LEGENDS2026</span>.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex justify-end border-t border-[#232734] px-5 py-3">
          <button
            onClick={onClose}
            className="rounded-lg bg-[#f59e0b] px-5 py-2 text-xs font-bold text-[#111318] hover:bg-[#fbbf24]"
          >
            Got It
          </button>
        </div>
      </div>
    </div>
  );
}
