import { useState } from 'react';
import { ChevronDown, ChevronUp, Pause, Play, Volume2, VolumeX } from 'lucide-react';
import { CharacterDef, MatchHudSnapshot } from '../game/types';

interface FightHudProps {
  hud: MatchHudSnapshot;
  playerDef: CharacterDef;
  enemyDef: CharacterDef;
  muted: boolean;
  onToggleMute: () => void;
  onPauseToggle: () => void;
  onQuit: () => void;
  onAction: (
    action:
      | 'light'
      | 'heavy'
      | 'guard_on'
      | 'guard_off'
      | 'jump'
      | 'special1'
      | 'special2'
      | 'special3'
      | 'ultimate'
      | 'hidden_ultimate'
      | 'duo'
  ) => void;
}

export function FightHud({
  hud,
  playerDef,
  enemyDef,
  muted,
  onToggleMute,
  onPauseToggle,
  onQuit,
  onAction,
}: FightHudProps) {
  const [dockOpen, setDockOpen] = useState(true);
  const pPct = Math.max(0, Math.min(100, (hud.player.hp / Math.max(1, hud.player.maxHp)) * 100));
  const ePct = Math.max(0, Math.min(100, (hud.enemy.hp / Math.max(1, hud.enemy.maxHp)) * 100));

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-4">
      {/* Subtle hit flash */}
      {hud.hitFlash > 0.01 && (
        <div
          className="pointer-events-none fixed inset-0 bg-[#f59e0b]"
          style={{ opacity: hud.hitFlash * 0.25 }}
        />
      )}

      {/* TOP FIGHT BARS */}
      <div className="mx-auto flex w-full max-w-6xl items-start gap-3">
        {/* Player 1 Bar */}
        <div className="flex-1">
          <div className="mb-1 flex items-baseline justify-between gap-2">
            <div className="flex items-baseline gap-2 truncate">
              <span className="font-display text-xl font-bold tracking-wide text-[#f5f3ee]">
                {hud.player.name}
              </span>
              {hud.player.rageActive && (
                <span className="text-[11px] font-semibold text-[#fbbf24]">Rage</span>
              )}
            </div>
            <span className="font-mono-num text-xs text-[#d1d5db]">
              {hud.player.hp} / {hud.player.maxHp}
            </span>
          </div>
          <div className="h-4 w-full overflow-hidden rounded-sm border border-white/15 bg-[#0e1118]/90">
            <div
              className="h-full transition-[width] duration-100"
              style={{
                width: `${pPct}%`,
                backgroundColor: pPct < 30 ? '#ef4444' : playerDef.accentHex,
              }}
            />
          </div>
          {/* Energy + Duo sub-bars */}
          <div className="mt-1.5 flex items-center gap-3">
            <div className="flex flex-1 items-center gap-1.5">
              <span className="text-[10px] font-semibold text-[#9ca3af]">ENG</span>
              <div className="h-1.5 flex-1 overflow-hidden rounded-sm bg-[#161a24]">
                <div
                  className="h-full bg-[#f59e0b] transition-[width] duration-100"
                  style={{ width: `${hud.player.energy}%` }}
                />
              </div>
              <span className="font-mono-num w-7 text-right text-[10px] text-[#f5f3ee]">
                {hud.player.energy}
              </span>
            </div>
            <div className="flex w-28 items-center gap-1.5">
              <span className="text-[10px] font-semibold text-[#9ca3af]">DUO</span>
              <div className="h-1.5 flex-1 overflow-hidden rounded-sm bg-[#161a24]">
                <div
                  className="h-full bg-[#38bdf8] transition-[width] duration-100"
                  style={{ width: `${hud.player.duoGauge}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Center Timer */}
        <div className="flex shrink-0 flex-col items-center px-2">
          <div className="rounded-md border border-[#f59e0b]/50 bg-[#0d1016]/95 px-4 py-1 text-center">
            <div className="font-mono-num text-2xl font-bold leading-none text-[#f5f3ee]">
              {String(hud.timer).padStart(2, '0')}
            </div>
          </div>
          <span className="mt-1 whitespace-nowrap text-[10px] font-semibold text-[#d1d5db]">
            {hud.mode === 'survival' ? `Wave ${hud.survivalWave}` : hud.roundLabel}
          </span>
        </div>

        {/* Enemy Bar */}
        <div className="flex-1">
          <div className="mb-1 flex items-baseline justify-between gap-2">
            <span className="font-mono-num text-xs text-[#d1d5db]">
              {hud.enemy.hp} / {hud.enemy.maxHp}
            </span>
            <div className="flex items-baseline gap-2 truncate">
              {hud.enemy.rageActive && (
                <span className="text-[11px] font-semibold text-[#fbbf24]">Rage</span>
              )}
              <span className="font-display text-xl font-bold tracking-wide text-[#f5f3ee]">
                {hud.enemy.name}
              </span>
            </div>
          </div>
          <div className="flex h-4 w-full justify-end overflow-hidden rounded-sm border border-white/15 bg-[#0e1118]/90">
            <div
              className="h-full transition-[width] duration-100"
              style={{
                width: `${ePct}%`,
                backgroundColor: ePct < 30 ? '#ef4444' : enemyDef.accentHex,
              }}
            />
          </div>
          <div className="mt-1.5 flex items-center justify-end gap-2">
            <span className="font-mono-num text-[10px] text-[#9ca3af]">{hud.enemy.energy}</span>
            <div className="h-1.5 w-32 overflow-hidden rounded-sm bg-[#161a24]">
              <div
                className="ml-auto h-full bg-[#ef4444] transition-[width] duration-100"
                style={{ width: `${hud.enemy.energy}%` }}
              />
            </div>
            <span className="text-[10px] font-semibold text-[#9ca3af]">ENG</span>
          </div>
        </div>

        {/* Quick corner controls */}
        <div className="pointer-events-auto flex shrink-0 items-center gap-1.5 pl-1">
          <button
            onClick={onToggleMute}
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#2c313f] bg-[#12151d]/92 text-[#e5e7eb] hover:border-[#f59e0b]"
          >
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>
          <button
            onClick={onPauseToggle}
            aria-label={hud.phase === 'paused' ? 'Resume match' : 'Pause match'}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#2c313f] bg-[#12151d]/92 text-[#e5e7eb] hover:border-[#f59e0b]"
          >
            {hud.phase === 'paused' ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Combo / Dialogue callouts */}
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-2">
        <div className="min-h-[48px]">
          {hud.player.combo >= 2 && (
            <div className="font-display text-3xl font-extrabold italic tracking-wide text-[#fbbf24]">
              {hud.player.combo} Hits
            </div>
          )}
          {hud.player.activeDialogue && (
            <div className="mt-1 max-w-xs rounded-md border border-[#f59e0b]/40 bg-[#0d1016]/90 px-3 py-1 text-xs font-medium text-[#f5f3ee]">
              {hud.player.activeDialogue}
            </div>
          )}
        </div>
        <div className="min-h-[48px] text-right">
          {hud.enemy.combo >= 2 && (
            <div className="font-display text-3xl font-extrabold italic tracking-wide text-[#f87171]">
              {hud.enemy.combo} Hits
            </div>
          )}
          {hud.enemy.activeDialogue && (
            <div className="mt-1 ml-auto max-w-xs rounded-md border border-white/15 bg-[#0d1016]/90 px-3 py-1 text-xs font-medium text-[#f5f3ee]">
              {hud.enemy.activeDialogue}
            </div>
          )}
        </div>
      </div>

      {/* Center Announcement / Ultimate Banner */}
      <div className="pointer-events-none flex flex-col items-center justify-center">
        {hud.ultimateBanner && (
          <div
            className="mb-2 rounded-md border px-6 py-2 text-center shadow-2xl"
            style={{
              backgroundColor: 'rgba(11,13,18,0.94)',
              borderColor: hud.ultimateBanner.color,
            }}
          >
            <div className="text-[11px] font-semibold text-[#d1d5db]">
              {hud.ultimateBanner.fighter}
            </div>
            <div
              className="font-display text-3xl font-extrabold tracking-wide"
              style={{ color: hud.ultimateBanner.color }}
            >
              {hud.ultimateBanner.move}
            </div>
          </div>
        )}
        {hud.announcement && (
          <div className="font-display text-5xl font-extrabold tracking-wider text-[#f5f3ee] drop-shadow-[0_4px_18px_rgba(0,0,0,0.9)]">
            {hud.announcement}
          </div>
        )}
        {hud.phase === 'paused' && (
          <div className="pointer-events-auto mt-3 flex flex-col items-center gap-3 rounded-xl border border-[#2f3545] bg-[#11141c]/95 px-8 py-6">
            <h3 className="font-display text-3xl font-bold tracking-wide text-[#f5f3ee]">
              Match Paused
            </h3>
            <div className="flex gap-3">
              <button
                onClick={onPauseToggle}
                className="rounded-lg bg-[#f59e0b] px-5 py-2 text-sm font-semibold text-[#111318] hover:bg-[#fbbf24]"
              >
                Resume
              </button>
              <button
                onClick={onQuit}
                className="rounded-lg border border-[#374151] px-5 py-2 text-sm font-semibold text-[#e5e7eb] hover:bg-[#1f2430]"
              >
                Leave Arena
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Collapsible Bottom Action Dock */}
      <div className="mx-auto flex w-full max-w-[960px] flex-col items-center">
        <button
          onClick={() => setDockOpen((v) => !v)}
          className="pointer-events-auto mb-1 flex items-center gap-1 rounded-t-md border border-b-0 border-[#2d3240] bg-[#12151d]/92 px-3 py-0.5 text-[11px] font-medium text-[#d1d5db] hover:text-[#f59e0b]"
        >
          {dockOpen ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronUp className="h-3.5 w-3.5" />}
          {dockOpen ? 'Hide Controls' : 'Show Controls'}
        </button>

        {dockOpen && (
          <div className="pointer-events-auto flex w-full flex-wrap items-center justify-center gap-1.5 rounded-xl border border-[#2d3240] bg-[#10131a]/94 px-3 py-2 shadow-2xl">
            <button
              onClick={() => onAction('light')}
              className="rounded-lg border border-[#343a4a] bg-[#181c26] px-3 py-1.5 text-xs font-semibold text-[#f5f3ee] hover:border-[#f59e0b]"
            >
              Light <span className="ml-1 font-mono-num text-[10px] text-[#9ca3af]">J</span>
            </button>
            <button
              onClick={() => onAction('heavy')}
              className="rounded-lg border border-[#343a4a] bg-[#181c26] px-3 py-1.5 text-xs font-semibold text-[#f5f3ee] hover:border-[#f59e0b]"
            >
              Heavy <span className="ml-1 font-mono-num text-[10px] text-[#9ca3af]">K</span>
            </button>
            <button
              onMouseDown={() => onAction('guard_on')}
              onMouseUp={() => onAction('guard_off')}
              onMouseLeave={() => onAction('guard_off')}
              onTouchStart={() => onAction('guard_on')}
              onTouchEnd={() => onAction('guard_off')}
              className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                hud.player.guarding
                  ? 'border-[#38bdf8] bg-[#172b3d] text-[#7dd3fc]'
                  : 'border-[#343a4a] bg-[#181c26] text-[#f5f3ee] hover:border-[#f59e0b]'
              }`}
            >
              Guard <span className="ml-1 font-mono-num text-[10px] text-[#9ca3af]">L</span>
            </button>
            <button
              onClick={() => onAction('jump')}
              className="rounded-lg border border-[#343a4a] bg-[#181c26] px-3 py-1.5 text-xs font-semibold text-[#f5f3ee] hover:border-[#f59e0b]"
            >
              Jump <span className="ml-1 font-mono-num text-[10px] text-[#9ca3af]">Spc</span>
            </button>

            <span className="mx-1 h-5 w-px bg-[#2c313f]" />

            {playerDef.specials.map((sp, i) => {
              const cd = hud.player.cooldowns[i];
              const ready = cd <= 0 && hud.player.energy >= sp.energyCost;
              return (
                <button
                  key={sp.id}
                  disabled={!ready}
                  onClick={() => onAction(`special${i + 1}` as 'special1' | 'special2' | 'special3')}
                  className="rounded-lg border border-[#343a4a] bg-[#181c26] px-2.5 py-1.5 text-xs font-semibold text-[#f5f3ee] transition hover:border-[#f59e0b] disabled:opacity-40"
                >
                  {sp.name}{' '}
                  <span className="ml-1 font-mono-num text-[10px] text-[#fbbf24]">
                    {cd > 0 ? `${cd.toFixed(1)}s` : i + 1}
                  </span>
                </button>
              );
            })}

            <button
              disabled={hud.player.energy < 100}
              onClick={() => onAction('ultimate')}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                hud.player.energy >= 100
                  ? 'bg-[#f59e0b] text-[#111318] hover:bg-[#fbbf24]'
                  : 'border border-[#343a4a] bg-[#181c26] text-[#6b7280] opacity-55'
              }`}
            >
              Ult <span className="ml-1 font-mono-num text-[10px]">F</span>
            </button>

            {hud.player.hiddenUltReady && (
              <button
                onClick={() => onAction('hidden_ultimate')}
                className="rounded-lg border border-[#fde047] bg-[#451a03] px-3 py-1.5 text-xs font-bold text-[#fde047] hover:bg-[#78350f]"
              >
                Secret Ult <span className="ml-1 font-mono-num text-[10px]">H</span>
              </button>
            )}

            <button
              disabled={hud.player.duoGauge < 100}
              onClick={() => onAction('duo')}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                hud.player.duoGauge >= 100
                  ? 'bg-[#38bdf8] text-[#09121b] hover:bg-[#7dd3fc]'
                  : 'border border-[#343a4a] bg-[#181c26] text-[#6b7280] opacity-55'
              }`}
            >
              Duo <span className="ml-1 font-mono-num text-[10px]">U</span>
            </button>
          </div>
        )}
        <div className="mt-1 hidden text-[10px] text-[#9ca3af] sm:block">
          Move: WASD / Arrows &middot; Light: J &middot; Heavy: K &middot; Guard/Parry: L &middot; Specials: 1 2 3 &middot; Ultimate: F &middot; Duo: U
        </div>
      </div>
    </div>
  );
}
