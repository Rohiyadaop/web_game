import { useMemo, useState } from 'react';
import { Check, Search, Trophy, X } from 'lucide-react';
import { CollegeStanding } from '../game/colleges';

interface CollegePickerProps {
  standings: CollegeStanding[];
  selectedId: string;
  onSelect: (collegeId: string) => void;
  label?: string;
  placeholder?: string;
  compact?: boolean;
}

export function CollegePicker({
  standings,
  selectedId,
  onSelect,
  label = 'Your College',
  placeholder = 'Search college or city...',
  compact = false,
}: CollegePickerProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');

  const selected = useMemo(
    () => standings.find((c) => c.id === selectedId) || null,
    [standings, selectedId]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return standings;
    return standings.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.shortCode.toLowerCase().includes(q) ||
        c.city.toLowerCase().includes(q)
    );
  }, [standings, query]);

  return (
    <div className="relative w-full">
      {label && (
        <div className="mb-1 flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-[#94a3b8]">
          <span>{label}</span>
          {selected && (
            <span className="font-mono-num text-[#38bdf8]">
              #{selected.rank} &middot; {selected.totalPoints} pts
            </span>
          )}
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={`flex w-full items-center justify-between gap-2 rounded-lg border text-left transition ${
          compact ? 'px-2.5 py-2 text-xs' : 'px-3 py-2.5 text-sm'
        } ${
          selected
            ? 'border-[#38bdf8]/50 bg-[#0d1324] text-[#f8fafc] hover:border-[#a855f7]'
            : 'border-[#a855f7]/70 bg-[#140e24] text-[#e2e8f0] hover:border-[#38bdf8]'
        }`}
      >
        <div className="flex min-w-0 items-center gap-2">
          {selected ? (
            <>
              <span
                className="flex h-6 w-11 shrink-0 items-center justify-center rounded font-mono-num text-[10px] font-bold text-[#070910]"
                style={{ backgroundColor: selected.accentHex }}
              >
                {selected.shortCode}
              </span>
              <div className="min-w-0">
                <div className="truncate font-semibold leading-tight text-[#f8fafc]">
                  {selected.name}
                </div>
                {!compact && (
                  <div className="truncate text-[10px] text-[#94a3b8]">
                    {selected.city} &middot; {selected.totalWins}W / {selected.totalLosses}L
                  </div>
                )}
              </div>
            </>
          ) : (
            <span className="flex items-center gap-1.5 font-medium text-[#c084fc]">
              <Search className="h-3.5 w-3.5" />
              Select your college...
            </span>
          )}
        </div>
        <span className="shrink-0 text-[10px] font-semibold text-[#38bdf8]">
          {open ? 'Close' : 'Change'}
        </span>
      </button>

      {open && (
        <div className="absolute left-0 right-0 z-50 mt-1.5 overflow-hidden rounded-xl border border-[#38bdf8]/40 bg-[#0a0e1a] shadow-[0_18px_50px_rgba(0,0,0,0.85)]">
          <div className="flex items-center gap-2 border-b border-[#1e293b] px-3 py-2">
            <Search className="h-3.5 w-3.5 shrink-0 text-[#38bdf8]" />
            <input
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={placeholder}
              className="w-full bg-transparent text-xs text-[#f8fafc] placeholder-[#64748b] focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="text-[#64748b] hover:text-[#f8fafc]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
          <div className="custom-scroll max-h-56 overflow-y-auto p-1.5">
            {filtered.length === 0 ? (
              <div className="px-3 py-4 text-center text-xs text-[#64748b]">
                No colleges match &ldquo;{query}&rdquo;
              </div>
            ) : (
              filtered.map((c) => {
                const isSelected = c.id === selectedId;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      onSelect(c.id);
                      setOpen(false);
                      setQuery('');
                    }}
                    className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition ${
                      isSelected
                        ? 'bg-[#172554]/80 text-[#f8fafc]'
                        : 'text-[#cbd5e1] hover:bg-[#161e36]'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <span
                        className="flex h-5 w-10 shrink-0 items-center justify-center rounded font-mono-num text-[9px] font-bold text-[#070910]"
                        style={{ backgroundColor: c.accentHex }}
                      >
                        {c.shortCode}
                      </span>
                      <div className="min-w-0">
                        <div className="truncate font-semibold">{c.name}</div>
                        <div className="truncate text-[10px] text-[#94a3b8]">
                          {c.city} &middot; {c.playerCount} players
                        </div>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <span className="flex items-center gap-0.5 font-mono-num text-[10px] text-[#facc15]">
                        <Trophy className="h-2.5 w-2.5" />
                        {c.totalPoints}
                      </span>
                      {isSelected && <Check className="h-3.5 w-3.5 text-[#38bdf8]" />}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
