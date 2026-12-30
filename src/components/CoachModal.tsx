import { useState } from 'react';
import { X, Send, Loader2, ShieldAlert } from 'lucide-react';
import { CharacterDef } from '../game/types';

interface CoachModalProps {
  open: boolean;
  onClose: () => void;
  player: CharacterDef;
  partner: CharacterDef;
  opponent: CharacterDef;
  duoName: string;
}

export function CoachModal({
  open,
  onClose,
  player,
  partner,
  opponent,
  duoName,
}: CoachModalProps) {
  const [question, setQuestion] = useState('');
  const [advice, setAdvice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  if (!open) return null;

  const askCoach = async (customQ?: string) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/coach', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          playerName: player.name,
          partnerName: partner.name,
          opponentName: opponent.name,
          duoName,
          question: customQ ?? question,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not reach the Fight Coach.');
        setAdvice(null);
      } else {
        setAdvice(data.advice);
      }
    } catch {
      setError('Network error while contacting the Fight Coach.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
      <div className="w-full max-w-lg rounded-xl border border-[#2d313d] bg-[#12151c] p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#232734] pb-4">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-wide text-[#f5f3ee]">
              Fight Coach
            </h2>
            <p className="text-xs text-[#9ca3af]">
              {player.name} &times; {partner.name} vs {opponent.name}
            </p>
          </div>
          <button
            onClick={onClose}
            aria-label="Close Fight Coach"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#2d313d] text-[#d1d5db] transition hover:bg-[#1f2430]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <button
            onClick={() => askCoach('Best combo starter and safe pressure against this opponent?')}
            className="rounded-lg border border-[#2d313d] bg-[#191d27] px-3 py-1.5 text-xs font-medium text-[#e5e7eb] transition hover:border-[#f59e0b]"
          >
            Best openers
          </button>
          <button
            onClick={() => askCoach(`How do I counter ${opponent.name}'s specials and ultimate?`)}
            className="rounded-lg border border-[#2d313d] bg-[#191d27] px-3 py-1.5 text-xs font-medium text-[#e5e7eb] transition hover:border-[#f59e0b]"
          >
            Counter plan
          </button>
          <button
            onClick={() => askCoach(`When should I fire the ${duoName} duo attack?`)}
            className="rounded-lg border border-[#2d313d] bg-[#191d27] px-3 py-1.5 text-xs font-medium text-[#e5e7eb] transition hover:border-[#f59e0b]"
          >
            Duo timing
          </button>
        </div>

        <div className="mt-4 flex gap-2">
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && askCoach()}
            placeholder="Ask about timing, spacing, or counters..."
            className="min-w-0 flex-1 rounded-lg border border-[#2d313d] bg-[#0d1016] px-3 py-2 text-sm text-[#f5f3ee] placeholder:text-[#6b7280] focus:border-[#f59e0b] focus:outline-none"
          />
          <button
            disabled={loading}
            onClick={() => askCoach()}
            className="flex shrink-0 items-center gap-1.5 rounded-lg bg-[#f59e0b] px-4 py-2 text-xs font-semibold text-[#111318] transition hover:bg-[#fbbf24] disabled:opacity-60"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
            Ask
          </button>
        </div>

        <div className="custom-scroll mt-4 max-h-60 overflow-y-auto rounded-lg border border-[#232734] bg-[#0d1016] p-4 text-sm leading-relaxed text-[#e5e7eb]">
          {loading && (
            <div className="flex items-center gap-2 text-[#f59e0b]">
              <Loader2 className="h-4 w-4 animate-spin" />
              Analyzing matchup frames and tactics...
            </div>
          )}
          {!loading && error && (
            <div className="flex items-start gap-2 text-[#f87171]">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}
          {!loading && !error && advice && (
            <div className="whitespace-pre-line">{advice}</div>
          )}
          {!loading && !error && !advice && (
            <p className="text-[#9ca3af]">
              Pick a quick prompt above or type a question to receive a matchup game plan from the Fight Coach.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
