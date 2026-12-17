"use client";

import { useEffect, useState } from 'react';
import { ARCHIVE_KEY, archiveDates, archivePath, formatPuzzleDate, type ArchiveScores } from '@/lib/archive';
import { getDailyDateString, getPuzzleNumber } from '@/lib/daily';
import { readJSON } from '@/lib/storage';

const PAGE = 60;

// Client half of /archive. The list depends on the player's local date and their saved
// scores, so it renders after mount (the server HTML shows a skeleton).
export default function ArchiveList() {
  const [state, setState] = useState<{ dates: string[]; scores: ArchiveScores } | null>(null);
  const [shown, setShown] = useState(PAGE);
  const [filter, setFilter] = useState<'all' | 'unplayed'>('all');

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setState({ dates: archiveDates(getDailyDateString()), scores: readJSON<ArchiveScores>(ARCHIVE_KEY, {}) });
  }, []);

  if (!state) {
    return (
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2" aria-hidden="true">
        {Array.from({ length: 12 }, (_, i) => <div key={i} className="h-[72px] rounded-2xl bg-white/5 animate-pulse" />)}
      </div>
    );
  }

  const { dates, scores } = state;
  const played = dates.filter(d => scores[d] !== undefined).length;
  const list = filter === 'unplayed' ? dates.filter(d => scores[d] === undefined) : dates;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <p className="text-text-muted text-xs uppercase tracking-widest tabular-nums">
          {played} of {dates.length} played
        </p>
        <div className="flex gap-2" role="radiogroup" aria-label="Filter puzzles">
          {(['all', 'unplayed'] as const).map(f => (
            <button
              key={f}
              role="radio"
              aria-checked={filter === f}
              onClick={() => setFilter(f)}
              className={`px-3 py-1.5 rounded-full border text-[10px] uppercase tracking-widest transition-colors ${
                filter === f ? 'border-purple-400 bg-purple-500/15 text-white' : 'border-white/10 text-text-muted hover:text-white'
              }`}
            >
              {f === 'all' ? 'All' : 'Not played'}
            </button>
          ))}
        </div>
      </div>

      {list.length === 0 ? (
        <p className="text-[#a0a0a0] text-sm py-8 text-center">You’ve played every past puzzle. Come back tomorrow.</p>
      ) : (
        <ul className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {list.slice(0, shown).map(d => {
            const score = scores[d];
            return (
              <li key={d}>
                <a
                  href={archivePath(d)}
                  className="group flex flex-col gap-0.5 p-3.5 rounded-2xl bg-white/5 border border-white/10 hover:bg-white/10 transition-colors"
                >
                  <span className="flex items-baseline justify-between gap-2">
                    <span className="text-white font-display group-hover:text-purple-300 transition-colors">#{getPuzzleNumber(d)}</span>
                    {score !== undefined
                      ? <span className="text-[11px] text-green-300 tabular-nums">{score.toFixed(2)}</span>
                      : <span className="text-[10px] text-text-faint uppercase tracking-widest">Play</span>}
                  </span>
                  <span className="text-[11px] text-text-muted">{formatPuzzleDate(d)}</span>
                </a>
              </li>
            );
          })}
        </ul>
      )}

      {list.length > shown && (
        <button
          onClick={() => setShown(n => n + PAGE)}
          className="mt-4 w-full py-3 rounded-full border border-white/20 text-white text-xs tracking-widest uppercase hover:bg-white/10"
        >
          Show more
        </button>
      )}
    </div>
  );
}
