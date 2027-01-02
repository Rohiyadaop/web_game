import { useEffect, useRef, useState } from 'react';
import {
  ArrowUp,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Flame,
  Gamepad2,
  Keyboard,
  Maximize,
  Minimize,
  Pause,
  Play,
  Shield,
  Sparkles,
  Swords,
  Users,
  Volume2,
  VolumeX,
  Wind,
  Zap,
} from 'lucide-react';
import { CharacterDef, MatchHudSnapshot } from '../game/types';
import { FighterPortrait } from './FighterPortrait';

export type CombatAction =
  | 'light'
  | 'heavy'
  | 'guard_on'
  | 'guard_off'
  | 'jump'
  | 'dodge'
  | 'special1'
  | 'special2'
  | 'special3'
  | 'ultimate'
  | 'hidden_ultimate'
  | 'duo';

interface FightHudProps {
  hud: MatchHudSnapshot;
  playerDef: CharacterDef;
  enemyDef: CharacterDef;
  playerCollegeName: string;
  playerCollegeCode: string;
  opponentCollegeName: string;
  opponentCollegeCode: string;
  muted: boolean;
  isFullscreen: boolean;
  onToggleMute: () => void;
  onToggleFullscreen: () => void;
  onPauseToggle: () => void;
  onOpenGuide: () => void;
  onQuit: () => void;
  onVirtualMove: (x: number, z: number) => void;
  onAction: (action: CombatAction) => void;
}

function RadialCooldownRing({ ratio, color }: { ratio: number; color: string }) {
  const r = 22;
  const c = 2 * Math.PI * r;
  const clamped = Math.max(0, Math.min(1, ratio));
  return (
    <svg className="pointer-events-none absolute inset-0 h-full w-full -rotate-90" viewBox="0 0 52 52">
      <circle cx="26" cy="26" r={r} fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="2.5" />
      {clamped > 0 && (
        <circle
          cx="26"
          cy="26"
          r={r}
          fill="none"
          stroke={color}
          strokeWidth="2.8"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - clamped)}
        />
      )}
    </svg>
  );
}

export function FightHud({
  hud,
  playerDef,
  enemyDef,
  playerCollegeName,
  playerCollegeCode,
  opponentCollegeName,
  opponentCollegeCode,
  muted,
  isFullscreen,
  onToggleMute,
  onToggleFullscreen,
  onPauseToggle,
  onOpenGuide,
  onQuit,
  onVirtualMove,
  onAction,
}: FightHudProps) {
  const [layoutMode, setLayoutMode] = useState<'touch' | 'bar'>(() => {
    if (typeof window === 'undefined') return 'touch';
    const isTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    return isTouch || window.innerWidth <= 1024 ? 'touch' : 'bar';
  });
  const [barOpen, setBarOpen] = useState(true);

  // Multi-touch Free Fire virtual joystick state
  const joyBaseRef = useRef<HTMLDivElement | null>(null);
  const joyPointerId = useRef<number | null>(null);
  const [joyKnob, setJoyKnob] = useState<{ x: number; y: number; active: boolean; sprint: boolean }>({
    x: 0,
    y: 0,
    active: false,
    sprint: false,
  });

  useEffect(() => {
    return () => {
      onVirtualMove(0, 0);
    };
  }, [onVirtualMove]);

  const updateJoystick = (clientX: number, clientY: number) => {
    const el = joyBaseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.36;
    const dx = clientX - cx;
    const dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(dist, maxR);
    const nx = dist > 0 ? dx / dist : 0;
    const ny = dist > 0 ? dy / dist : 0;
    const kx = nx * clamped;
    const ky = ny * clamped;
    const mag = clamped / maxR;
    setJoyKnob({ x: kx, y: ky, active: true, sprint: mag > 0.8 });
    onVirtualMove(nx * mag, ny * mag);
  };

  const resetJoystick = () => {
    joyPointerId.current = null;
    setJoyKnob({ x: 0, y: 0, active: false, sprint: false });
    onVirtualMove(0, 0);
  };

  const pPct = Math.max(0, Math.min(100, (hud.player.hp / Math.max(1, hud.player.maxHp)) * 100));
  const ePct = Math.max(0, Math.min(100, (hud.enemy.hp / Math.max(1, hud.enemy.maxHp)) * 100));

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-3 sm:p-4">
      {/* Subtle hit flash */}
      {hud.hitFlash > 0.01 && (
        <div
          className="pointer-events-none fixed inset-0 bg-[#f59e0b]"
          style={{ opacity: hud.hitFlash * 0.25 }}
        />
      )}

      {/* TOP FIGHT BARS */}
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-1.5 sm:flex-row sm:items-start sm:gap-3">
        {/* Compact utility bar on narrow mobile portrait */}
        <div className="pointer-events-auto flex items-center justify-end gap-1 sm:hidden">
          <button
            onClick={() => setLayoutMode((m) => (m === 'touch' ? 'bar' : 'touch'))}
            aria-label={layoutMode === 'touch' ? 'Switch to key bar' : 'Switch to Free Fire touch pad'}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#2c313f] bg-[#12151d]/92 text-[#f59e0b]"
          >
            {layoutMode === 'touch' ? <Keyboard className="h-3.5 w-3.5" /> : <Gamepad2 className="h-3.5 w-3.5" />}
          </button>
          <button
            onClick={onToggleFullscreen}
            aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#2c313f] bg-[#12151d]/92 text-[#e5e7eb]"
          >
            {isFullscreen ? <Minimize className="h-3.5 w-3.5" /> : <Maximize className="h-3.5 w-3.5" />}
          </button>
          <button
            onClick={onOpenGuide}
            aria-label="Open Combat Guide"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#2c313f] bg-[#12151d]/92 text-[#e5e7eb]"
          >
            <BookOpen className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={onToggleMute}
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#2c313f] bg-[#12151d]/92 text-[#e5e7eb]"
          >
            {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
          </button>
          <button
            onClick={onPauseToggle}
            aria-label={hud.phase === 'paused' ? 'Resume match' : 'Pause match'}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#2c313f] bg-[#12151d]/92 text-[#e5e7eb]"
          >
            {hud.phase === 'paused' ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
          </button>
        </div>

        <div className="flex w-full items-start gap-1.5 sm:flex-1 sm:gap-3">
          {/* Player 1 Portrait + Bar */}
          <div className="flex min-w-0 flex-1 items-start gap-1.5 sm:gap-2">
            <div
              className="mt-0.5 h-9 w-9 shrink-0 overflow-hidden rounded-md border bg-[#0e1118] sm:h-11 sm:w-11"
              style={{ borderColor: playerDef.accentHex }}
            >
              <FighterPortrait
                charId={playerDef.id}
                className="h-full w-full"
                imgClassName="h-full w-full object-cover object-top"
              />
            </div>
            <div className="min-w-0 flex-1">
              <div className="mb-0.5 flex items-center gap-1 truncate">
                <span className="shrink-0 rounded bg-[#38bdf8]/20 px-1 py-0.5 font-mono-num text-[8px] font-bold text-[#38bdf8] sm:text-[9px]">
                  {playerCollegeCode}
                </span>
                <span className="truncate text-[9px] font-semibold text-[#cbd5e1] sm:text-[11px]">
                  {playerCollegeName}
                </span>
              </div>
              <div className="mb-1 flex items-baseline justify-between gap-2">
                <div className="flex items-baseline gap-1.5 truncate">
                  <span className="truncate font-display text-sm font-bold tracking-wide text-[#f5f3ee] sm:text-xl">
                    {hud.player.name}
                  </span>
                  {hud.player.rageActive && (
                    <span className="text-[9px] font-semibold text-[#fbbf24] sm:text-[10px]">Rage</span>
                  )}
                </div>
                <span className="hidden font-mono-num text-xs text-[#d1d5db] sm:inline">
                  {hud.player.hp} / {hud.player.maxHp}
                </span>
              </div>
              <div className="h-3 w-full overflow-hidden rounded-sm border border-white/15 bg-[#0e1118]/92 sm:h-4">
                <div
                  className="h-full transition-[width] duration-100"
                  style={{
                    width: `${pPct}%`,
                    backgroundColor: pPct < 30 ? '#ef4444' : playerDef.accentHex,
                  }}
                />
              </div>
              <div className="mt-1 flex items-center gap-2 sm:gap-3">
                <div className="flex flex-1 items-center gap-1">
                  <span className="text-[8px] font-semibold text-[#9ca3af] sm:text-[10px]">RAGE</span>
                  <div className="h-1.5 flex-1 overflow-hidden rounded-sm bg-[#161a24]">
                    <div
                      className="h-full bg-[#f59e0b] transition-[width] duration-100"
                      style={{ width: `${hud.player.energy}%` }}
                    />
                  </div>
                  <span className="font-mono-num w-5 text-right text-[8px] text-[#f5f3ee] sm:w-6 sm:text-[10px]">
                    {hud.player.energy}
                  </span>
                </div>
                <div className="hidden w-24 items-center gap-1 sm:flex">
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
          </div>

          {/* Center Timer */}
          <div className="flex shrink-0 flex-col items-center px-0.5 sm:px-2">
            <div className="rounded-md border border-[#f59e0b]/50 bg-[#0d1016]/95 px-2 py-1 text-center sm:px-4">
              <div className="font-mono-num text-lg font-bold leading-none text-[#f5f3ee] sm:text-2xl">
                {String(hud.timer).padStart(2, '0')}
              </div>
            </div>
            <span className="mt-0.5 max-w-[68px] truncate whitespace-nowrap text-[8px] font-semibold text-[#d1d5db] sm:mt-1 sm:max-w-none sm:text-[10px]">
              {hud.mode === 'survival' ? `Wave ${hud.survivalWave}` : hud.roundLabel}
            </span>
          </div>

          {/* Enemy Bar + Portrait */}
          <div className="flex min-w-0 flex-1 items-start gap-1.5 sm:gap-2">
            <div className="min-w-0 flex-1">
              <div className="mb-0.5 flex items-center justify-end gap-1 truncate">
                <span className="truncate text-[9px] font-semibold text-[#cbd5e1] sm:text-[11px]">
                  {opponentCollegeName}
                </span>
                <span className="shrink-0 rounded bg-[#a855f7]/25 px-1 py-0.5 font-mono-num text-[8px] font-bold text-[#c084fc] sm:text-[9px]">
                  {opponentCollegeCode}
                </span>
              </div>
              <div className="mb-1 flex items-baseline justify-between gap-2">
                <span className="hidden font-mono-num text-xs text-[#d1d5db] sm:inline">
                  {hud.enemy.hp} / {hud.enemy.maxHp}
                </span>
                <div className="ml-auto flex items-baseline gap-1.5 truncate">
                  {hud.enemy.rageActive && (
                    <span className="text-[9px] font-semibold text-[#fbbf24] sm:text-[10px]">Rage</span>
                  )}
                  <span className="truncate font-display text-sm font-bold tracking-wide text-[#f5f3ee] sm:text-xl">
                    {hud.enemy.name}
                  </span>
                </div>
              </div>
              <div className="flex h-3 w-full justify-end overflow-hidden rounded-sm border border-white/15 bg-[#0e1118]/92 sm:h-4">
                <div
                  className="h-full transition-[width] duration-100"
                  style={{
                    width: `${ePct}%`,
                    backgroundColor: ePct < 30 ? '#ef4444' : enemyDef.accentHex,
                  }}
                />
              </div>
              <div className="mt-1 flex items-center justify-end gap-1">
                <span className="font-mono-num text-[8px] text-[#9ca3af] sm:text-[10px]">{hud.enemy.energy}</span>
                <div className="h-1.5 w-14 overflow-hidden rounded-sm bg-[#161a24] sm:w-28">
                  <div
                    className="ml-auto h-full bg-[#ef4444] transition-[width] duration-100"
                    style={{ width: `${hud.enemy.energy}%` }}
                  />
                </div>
                <span className="text-[8px] font-semibold text-[#9ca3af] sm:text-[10px]">RAGE</span>
              </div>
            </div>
            <div
              className="mt-0.5 h-9 w-9 shrink-0 overflow-hidden rounded-md border bg-[#0e1118] sm:h-11 sm:w-11"
              style={{ borderColor: enemyDef.accentHex }}
            >
              <FighterPortrait
                charId={enemyDef.id}
                className="h-full w-full"
                imgClassName="h-full w-full object-cover object-top"
              />
            </div>
          </div>
        </div>

        {/* Desktop / tablet utility cluster */}
        <div className="pointer-events-auto hidden shrink-0 items-center gap-1.5 pl-0.5 sm:flex">
          <button
            onClick={() => setLayoutMode((m) => (m === 'touch' ? 'bar' : 'touch'))}
            aria-label={layoutMode === 'touch' ? 'Switch to key bar' : 'Switch to Free Fire touch pad'}
            title={layoutMode === 'touch' ? 'Switch to Key Bar' : 'Switch to Mobile Pad'}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#2c313f] bg-[#12151d]/92 text-[#f59e0b] hover:border-[#fbbf24]"
          >
            {layoutMode === 'touch' ? <Keyboard className="h-4 w-4" /> : <Gamepad2 className="h-4 w-4" />}
          </button>
          <button
            onClick={onToggleFullscreen}
            aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
            title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#2c313f] bg-[#12151d]/92 text-[#e5e7eb] hover:border-[#f59e0b]"
          >
            {isFullscreen ? <Minimize className="h-4 w-4" /> : <Maximize className="h-4 w-4" />}
          </button>
          <button
            onClick={onOpenGuide}
            aria-label="Open Combat Guide"
            title="Combat & Mobile Guide"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#2c313f] bg-[#12151d]/92 text-[#e5e7eb] hover:border-[#f59e0b]"
          >
            <BookOpen className="h-4 w-4" />
          </button>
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
        <div className="min-h-[40px]">
          {hud.player.combo >= 2 && (
            <div className="font-display text-2xl font-extrabold italic tracking-wide text-[#fbbf24] sm:text-3xl">
              {hud.player.combo} Hits
            </div>
          )}
          {hud.player.activeDialogue && (
            <div className="mt-1 max-w-[210px] rounded-md border border-[#f59e0b]/40 bg-[#0d1016]/90 px-2.5 py-1 text-[11px] font-medium text-[#f5f3ee] sm:max-w-xs sm:text-xs">
              {hud.player.activeDialogue}
            </div>
          )}
        </div>
        <div className="min-h-[40px] text-right">
          {hud.enemy.combo >= 2 && (
            <div className="font-display text-2xl font-extrabold italic tracking-wide text-[#f87171] sm:text-3xl">
              {hud.enemy.combo} Hits
            </div>
          )}
          {hud.enemy.activeDialogue && (
            <div className="mt-1 ml-auto max-w-[210px] rounded-md border border-white/15 bg-[#0d1016]/90 px-2.5 py-1 text-[11px] font-medium text-[#f5f3ee] sm:max-w-xs sm:text-xs">
              {hud.enemy.activeDialogue}
            </div>
          )}
        </div>
      </div>

      {/* Center Announcement / Ultimate Banner / Pause */}
      <div className="pointer-events-none flex flex-col items-center justify-center">
        {hud.ultimateBanner && (
          <div
            className="mb-2 rounded-md border px-5 py-1.5 text-center shadow-2xl"
            style={{
              backgroundColor: 'rgba(11,13,18,0.94)',
              borderColor: hud.ultimateBanner.color,
            }}
          >
            <div className="text-[10px] font-semibold text-[#d1d5db]">
              {hud.ultimateBanner.fighter}
            </div>
            <div
              className="font-display text-2xl font-extrabold tracking-wide sm:text-3xl"
              style={{ color: hud.ultimateBanner.color }}
            >
              {hud.ultimateBanner.move}
            </div>
          </div>
        )}
        {hud.announcement && (
          <div className="font-display text-4xl font-extrabold tracking-wider text-[#f5f3ee] drop-shadow-[0_4px_18px_rgba(0,0,0,0.9)] sm:text-5xl">
            {hud.announcement}
          </div>
        )}
        {hud.phase === 'paused' && (
          <div className="pointer-events-auto mt-3 flex flex-col items-center gap-3 rounded-xl border border-[#2f3545] bg-[#11141c]/95 px-8 py-6">
            <h3 className="font-display text-3xl font-bold tracking-wide text-[#f5f3ee]">
              Match Paused
            </h3>
            <div className="flex flex-wrap justify-center gap-2.5">
              <button
                onClick={onPauseToggle}
                className="rounded-lg bg-[#f59e0b] px-5 py-2 text-sm font-semibold text-[#111318] hover:bg-[#fbbf24]"
              >
                Resume
              </button>
              <button
                onClick={onOpenGuide}
                className="rounded-lg border border-[#374151] px-4 py-2 text-sm font-semibold text-[#f5f3ee] hover:border-[#f59e0b]"
              >
                Guide
              </button>
              <button
                onClick={onQuit}
                className="rounded-lg border border-[#374151] px-4 py-2 text-sm font-semibold text-[#e5e7eb] hover:bg-[#1f2430]"
              >
                Leave Arena
              </button>
            </div>
          </div>
        )}
      </div>

      {/* BOTTOM CONTROLS: Free Fire × God of War Mobile Pad OR Compact Desktop Bar */}
      {layoutMode === 'touch' ? (
        <div className="pointer-events-none flex w-full items-end justify-between gap-2 pb-1 sm:px-4 sm:pb-2">
          {/* LEFT THUMB ZONE: Free Fire Floating Analog Joystick + Evade/Shield Arc */}
          <div className="pointer-events-auto flex flex-col-reverse items-start gap-2 sm:flex-row sm:items-end sm:gap-4">
            <div
              ref={joyBaseRef}
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                joyPointerId.current = e.pointerId;
                updateJoystick(e.clientX, e.clientY);
              }}
              onPointerMove={(e) => {
                if (joyPointerId.current === e.pointerId) {
                  updateJoystick(e.clientX, e.clientY);
                }
              }}
              onPointerUp={(e) => {
                if (joyPointerId.current === e.pointerId) resetJoystick();
              }}
              onPointerCancel={(e) => {
                if (joyPointerId.current === e.pointerId) resetJoystick();
              }}
              style={{ touchAction: 'none' }}
              className={`relative flex h-[112px] w-[112px] items-center justify-center rounded-full border-2 bg-[#0d1016]/55 sm:h-[144px] sm:w-[144px] ${
                joyKnob.sprint ? 'border-[#f59e0b]' : 'border-white/25'
              }`}
            >
              {/* Compass tick marks (Free Fire joystick ring feel) */}
              <span className="absolute top-1.5 text-[8px] font-bold text-white/40">N</span>
              <span className="absolute bottom-1.5 text-[8px] font-bold text-white/40">S</span>
              <span className="absolute left-2 text-[8px] font-bold text-white/40">W</span>
              <span className="absolute right-2 text-[8px] font-bold text-white/40">E</span>
              <div className="h-[62px] w-[62px] rounded-full border border-white/15 sm:h-[72px] sm:w-[72px]" />
              {/* Draggable inner thumb puck */}
              <div
                style={{
                  transform: `translate(${joyKnob.x}px, ${joyKnob.y}px)`,
                }}
                className={`absolute flex h-11 w-11 items-center justify-center rounded-full border-2 shadow-lg transition-colors sm:h-12 sm:w-12 ${
                  joyKnob.active
                    ? 'border-[#fbbf24] bg-[#f59e0b]/85 text-[#111318]'
                    : 'border-white/50 bg-[#1a1f2c]/85 text-white/80'
                }`}
              >
                <div className="h-3.5 w-3.5 rounded-full border border-current sm:h-4 sm:w-4" />
              </div>
              {joyKnob.sprint && (
                <span className="pointer-events-none absolute -top-5 whitespace-nowrap text-[10px] font-bold text-[#fbbf24]">
                  Sprint
                </span>
              )}
            </div>

            {/* Secondary left-thumb God of War Defense / Evade stack */}
            <div className="flex flex-row gap-2 sm:flex-col sm:pb-1">
              <button
                onPointerDown={(e) => {
                  e.preventDefault();
                  onAction('guard_on');
                }}
                onPointerUp={(e) => {
                  e.preventDefault();
                  onAction('guard_off');
                }}
                onPointerLeave={() => onAction('guard_off')}
                onPointerCancel={() => onAction('guard_off')}
                style={{ touchAction: 'none' }}
                className={`flex h-[48px] w-[48px] flex-col items-center justify-center rounded-full border-2 transition active:scale-95 sm:h-[54px] sm:w-[54px] ${
                  hud.player.guarding
                    ? 'border-[#38bdf8] bg-[#0c4a6e]/90 text-[#bae6fd]'
                    : 'border-white/30 bg-[#11141d]/82 text-[#e5e7eb]'
                }`}
              >
                <Shield className="h-4 w-4 sm:h-5 sm:w-5" />
                <span className="text-[8px] font-bold sm:text-[9px]">Parry</span>
              </button>

              <button
                onPointerDown={(e) => {
                  e.preventDefault();
                  onAction('dodge');
                }}
                style={{ touchAction: 'none' }}
                className="flex h-[48px] w-[48px] flex-col items-center justify-center rounded-full border-2 border-[#38bdf8]/60 bg-[#0d1824]/85 text-[#7dd3fc] transition active:scale-95 sm:h-[54px] sm:w-[54px]"
              >
                <Wind className="h-4 w-4 sm:h-5 sm:w-5" />
                <span className="text-[8px] font-bold sm:text-[9px]">Evade</span>
              </button>
            </div>
          </div>

          {/* RIGHT THUMB ZONE: Free Fire Radial Arc + God of War Combat Cluster */}
          <div className="pointer-events-auto relative h-[182px] w-[204px] shrink-0 sm:h-[214px] sm:w-[260px]">
            {/* Duo Collaboration Button */}
            <button
              disabled={hud.player.duoGauge < 100}
              onPointerDown={(e) => {
                e.preventDefault();
                onAction('duo');
              }}
              style={{ touchAction: 'none' }}
              className={`absolute left-0 top-[68px] flex h-[44px] w-[44px] flex-col items-center justify-center rounded-full border-2 transition active:scale-95 sm:top-[76px] sm:h-[50px] sm:w-[50px] ${
                hud.player.duoGauge >= 100
                  ? 'border-[#7dd3fc] bg-[#0284c7]/95 text-white shadow-lg'
                  : 'border-white/20 bg-[#11141d]/75 text-[#9ca3af] opacity-65'
              }`}
            >
              <RadialCooldownRing ratio={hud.player.duoGauge / 100} color="#38bdf8" />
              <Users className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              <span className="text-[7px] font-bold sm:text-[8px]">Duo</span>
            </button>

            {/* Runic Special 1 */}
            <button
              disabled={hud.player.cooldowns[0] > 0 || hud.player.energy < playerDef.specials[0].energyCost}
              onPointerDown={(e) => {
                e.preventDefault();
                onAction('special1');
              }}
              style={{ touchAction: 'none' }}
              className="absolute left-[10px] top-[14px] flex h-[44px] w-[44px] flex-col items-center justify-center rounded-full border border-white/30 bg-[#121622]/85 text-[#f5f3ee] transition active:scale-95 disabled:opacity-50 sm:left-[14px] sm:h-[52px] sm:w-[52px]"
            >
              <RadialCooldownRing
                ratio={hud.player.cooldowns[0] > 0 ? 1 - hud.player.cooldowns[0] / Math.max(0.1, playerDef.specials[0].cooldown) : 1}
                color={playerDef.specials[0].color}
              />
              <Zap className="h-3.5 w-3.5 sm:h-4 sm:w-4" style={{ color: playerDef.specials[0].color }} />
              <span className="text-[7px] font-bold sm:text-[8px]">
                {hud.player.cooldowns[0] > 0 ? hud.player.cooldowns[0].toFixed(1) : 'R1'}
              </span>
            </button>

            {/* Runic Special 2 */}
            <button
              disabled={hud.player.cooldowns[1] > 0 || hud.player.energy < playerDef.specials[1].energyCost}
              onPointerDown={(e) => {
                e.preventDefault();
                onAction('special2');
              }}
              style={{ touchAction: 'none' }}
              className="absolute left-[60px] top-0 flex h-[44px] w-[44px] flex-col items-center justify-center rounded-full border border-white/30 bg-[#121622]/85 text-[#f5f3ee] transition active:scale-95 disabled:opacity-50 sm:left-[76px] sm:h-[52px] sm:w-[52px]"
            >
              <RadialCooldownRing
                ratio={hud.player.cooldowns[1] > 0 ? 1 - hud.player.cooldowns[1] / Math.max(0.1, playerDef.specials[1].cooldown) : 1}
                color={playerDef.specials[1].color}
              />
              <Sparkles className="h-3.5 w-3.5 sm:h-4 sm:w-4" style={{ color: playerDef.specials[1].color }} />
              <span className="text-[7px] font-bold sm:text-[8px]">
                {hud.player.cooldowns[1] > 0 ? hud.player.cooldowns[1].toFixed(1) : 'R2'}
              </span>
            </button>

            {/* Runic Special 3 */}
            <button
              disabled={hud.player.cooldowns[2] > 0 || hud.player.energy < playerDef.specials[2].energyCost}
              onPointerDown={(e) => {
                e.preventDefault();
                onAction('special3');
              }}
              style={{ touchAction: 'none' }}
              className="absolute right-[42px] top-[12px] flex h-[44px] w-[44px] flex-col items-center justify-center rounded-full border border-white/30 bg-[#121622]/85 text-[#f5f3ee] transition active:scale-95 disabled:opacity-50 sm:right-[44px] sm:top-[14px] sm:h-[52px] sm:w-[52px]"
            >
              <RadialCooldownRing
                ratio={hud.player.cooldowns[2] > 0 ? 1 - hud.player.cooldowns[2] / Math.max(0.1, playerDef.specials[2].cooldown) : 1}
                color={playerDef.specials[2].color}
              />
              <Flame className="h-3.5 w-3.5 sm:h-4 sm:w-4" style={{ color: playerDef.specials[2].color }} />
              <span className="text-[7px] font-bold sm:text-[8px]">
                {hud.player.cooldowns[2] > 0 ? hud.player.cooldowns[2].toFixed(1) : 'R3'}
              </span>
            </button>

            {/* Jump (Free Fire right edge button) */}
            <button
              onPointerDown={(e) => {
                e.preventDefault();
                onAction('jump');
              }}
              style={{ touchAction: 'none' }}
              className="absolute right-0 top-[56px] flex h-[42px] w-[42px] flex-col items-center justify-center rounded-full border border-white/35 bg-[#121622]/85 text-[#f5f3ee] transition active:scale-95 sm:top-[62px] sm:h-[48px] sm:w-[48px]"
            >
              <ArrowUp className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              <span className="text-[7px] font-bold sm:text-[8px]">Jump</span>
            </button>

            {/* Spartan Rage Ultimate Button */}
            <button
              disabled={hud.player.energy < 100}
              onPointerDown={(e) => {
                e.preventDefault();
                onAction(hud.player.hiddenUltReady ? 'hidden_ultimate' : 'ultimate');
              }}
              style={{ touchAction: 'none' }}
              className={`absolute bottom-[4px] left-[22px] flex h-[50px] w-[50px] flex-col items-center justify-center rounded-full border-2 transition active:scale-95 sm:bottom-[6px] sm:left-[28px] sm:h-[58px] sm:w-[58px] ${
                hud.player.hiddenUltReady
                  ? 'border-[#fde047] bg-[#78350f] text-[#fef08a] shadow-xl'
                  : hud.player.energy >= 100
                  ? 'border-[#fbbf24] bg-[#f59e0b] text-[#111318] shadow-xl'
                  : 'border-white/25 bg-[#11141d]/80 text-[#9ca3af] opacity-65'
              }`}
            >
              <RadialCooldownRing ratio={hud.player.energy / 100} color="#fbbf24" />
              <Flame className="h-4 w-4 sm:h-5 sm:w-5" />
              <span className="text-[7px] font-extrabold sm:text-[8px]">
                {hud.player.hiddenUltReady ? 'SECRET' : 'RAGE'}
              </span>
            </button>

            {/* Heavy Cleave Button (God of War Heavy Attack) */}
            <button
              onPointerDown={(e) => {
                e.preventDefault();
                onAction('heavy');
              }}
              style={{ touchAction: 'none' }}
              className="absolute bottom-[56px] right-[54px] flex h-[50px] w-[50px] flex-col items-center justify-center rounded-full border-2 border-[#f59e0b]/80 bg-[#2a1808]/90 text-[#fde68a] shadow-lg transition active:scale-95 sm:bottom-[64px] sm:right-[62px] sm:h-[58px] sm:w-[58px]"
            >
              <Swords className="h-4 w-4 sm:h-5 sm:w-5" />
              <span className="text-[8px] font-bold sm:text-[9px]">Heavy</span>
            </button>

            {/* Primary Oversized Light Strike Button (Free Fire fire-button anchor) */}
            <button
              onPointerDown={(e) => {
                e.preventDefault();
                onAction('light');
              }}
              style={{ touchAction: 'none' }}
              className="absolute bottom-0 right-0 flex h-[70px] w-[70px] flex-col items-center justify-center rounded-full border-[3px] border-[#fbbf24] bg-[#b45309]/88 text-[#fffbeb] shadow-2xl transition active:scale-95 sm:h-[80px] sm:w-[80px]"
            >
              <Swords className="h-6 w-6 sm:h-7 sm:w-7" />
              <span className="text-[9px] font-extrabold tracking-wide sm:text-[10px]">STRIKE</span>
            </button>
          </div>
        </div>
      ) : (
        /* Collapsible Desktop Keyboard Action Dock */
        <div className="mx-auto flex w-full max-w-[980px] flex-col items-center">
          <button
            onClick={() => setBarOpen((v) => !v)}
            className="pointer-events-auto mb-1 flex items-center gap-1 rounded-t-md border border-b-0 border-[#2d3240] bg-[#12151d]/92 px-3 py-0.5 text-[11px] font-medium text-[#d1d5db] hover:text-[#f59e0b]"
          >
            {barOpen ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronUp className="h-3.5 w-3.5" />}
            {barOpen ? 'Hide Controls' : 'Show Controls'}
          </button>

          {barOpen && (
            <div className="pointer-events-auto flex w-full flex-wrap items-center justify-center gap-1.5 rounded-xl border border-[#2d3240] bg-[#10131a]/94 px-3 py-2 shadow-2xl">
              <button
                onClick={() => onAction('light')}
                className="rounded-lg border border-[#343a4a] bg-[#181c26] px-3 py-1.5 text-xs font-semibold text-[#f5f3ee] hover:border-[#f59e0b]"
              >
                Strike <span className="ml-1 font-mono-num text-[10px] text-[#9ca3af]">J</span>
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
                className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                  hud.player.guarding
                    ? 'border-[#38bdf8] bg-[#172b3d] text-[#7dd3fc]'
                    : 'border-[#343a4a] bg-[#181c26] text-[#f5f3ee] hover:border-[#f59e0b]'
                }`}
              >
                Parry <span className="ml-1 font-mono-num text-[10px] text-[#9ca3af]">L</span>
              </button>
              <button
                onClick={() => onAction('dodge')}
                className="rounded-lg border border-[#38bdf8]/40 bg-[#12202e] px-3 py-1.5 text-xs font-semibold text-[#7dd3fc] hover:border-[#38bdf8]"
              >
                Evade <span className="ml-1 font-mono-num text-[10px] text-[#9ca3af]">C</span>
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
                      {cd > 0 ? `${cd.toFixed(1)}s` : `R${i + 1}/${i + 1}`}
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
                Rage <span className="ml-1 font-mono-num text-[10px]">F</span>
              </button>

              {hud.player.hiddenUltReady && (
                <button
                  onClick={() => onAction('hidden_ultimate')}
                  className="rounded-lg border border-[#fde047] bg-[#451a03] px-3 py-1.5 text-xs font-bold text-[#fde047] hover:bg-[#78350f]"
                >
                  Secret <span className="ml-1 font-mono-num text-[10px]">H</span>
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
            Move: WASD &middot; Strike: J &middot; Heavy: K &middot; Parry: L &middot; Evade: C &middot; Runic: 1 2 3 &middot; Rage: F &middot; Duo: U
          </div>
        </div>
      )}
    </div>
  );
}
