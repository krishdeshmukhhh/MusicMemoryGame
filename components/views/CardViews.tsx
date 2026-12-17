"use client";

// The read-only card views: stats, leaderboard, scoring guides and articles.
// Each one renders inside GameClient's animated card.

import type { MouseEvent as ReactMouseEvent } from 'react';
import { articlePath, type ArticleData, type ArticleKind, type ArticleMeta } from '@/lib/articles';
import { BackButton, BTN_PRIMARY, CloseButton, ScoreHistory, StatTile } from '@/components/ui';

const VIEW = 'card-view-enter relative z-10 w-full';

/** Plain left-click → handle in-app; modified/middle clicks keep native link behaviour. */
export const isPlainClick = (e: ReactMouseEvent) => !(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0);

// ── Stats ────────────────────────────────────────────────────────────────
export function StatsView({ title, tiles, scores, max, accent, decimals, onClose, closeLabel }: {
  title: string;
  tiles: { value: React.ReactNode; label: React.ReactNode }[];
  scores: number[];
  max: number;
  accent: 'purple' | 'orange';
  decimals?: number;
  onClose: () => void;
  closeLabel: string;
}) {
  return (
    <div className={`${VIEW} flex flex-col`}>
      <div className="flex items-center justify-between mb-8">
        <h2 className="text-2xl font-display text-white tracking-tighter uppercase">{title}</h2>
        <CloseButton onClick={onClose} label={closeLabel} />
      </div>
      <div className="grid grid-cols-3 gap-2 mb-10">
        {tiles.map((t, i) => <StatTile key={i} value={t.value} label={t.label} />)}
      </div>
      <h3 className="text-[10px] text-text-muted uppercase tracking-[0.2em] mb-6 text-center">Score History (Last 10)</h3>
      <ScoreHistory scores={scores} max={max} accent={accent} decimals={decimals} />
    </div>
  );
}

// ── Leaderboard ──────────────────────────────────────────────────────────
export type LeaderboardEntry = { initials: string | null; score: number };

export function LeaderboardView({ entries, puzzleNumber, myScore, canPlayDaily, onPlayDaily, onClose }: {
  entries: LeaderboardEntry[] | null;
  puzzleNumber: number;
  myScore: number | null;
  canPlayDaily: boolean;
  onPlayDaily: () => void;
  onClose: () => void;
}) {
  return (
    <div className={VIEW}>
      <div className="flex items-center justify-between mb-2">
        <h2 className="text-2xl font-display text-white tracking-tighter uppercase">Today&apos;s Top 10</h2>
        <CloseButton onClick={onClose} label="Back to menu" />
      </div>
      <p className="text-text-muted text-[10px] uppercase tracking-[0.2em] mb-6">pitchd #{puzzleNumber}</p>
      <ol className="flex flex-col gap-3 max-h-[50vh] overflow-y-auto hide-scrollbar" aria-busy={entries === null}>
        {entries === null ? (
          Array.from({ length: 5 }, (_, i) => (
            <li key={i} className="h-[62px] rounded-xl bg-white/5 border border-white/5 animate-pulse" aria-hidden="true" />
          ))
        ) : entries.length === 0 ? (
          <li className="text-center py-8 flex flex-col items-center gap-4">
            <p className="text-text-muted text-sm">No scores yet today. Be the first.</p>
            {canPlayDaily && (
              <button onClick={onPlayDaily} className={`${BTN_PRIMARY} px-6 py-3 text-xs`}>Play the Daily</button>
            )}
          </li>
        ) : (
          entries.map((entry, idx) => (
            <li key={idx} className="flex justify-between items-center p-4 rounded-xl bg-white/5 border border-white/5 hover:bg-white/10 transition-colors">
              <div className="flex items-center gap-4">
                <span className="text-white/50 font-display w-6 text-xl">{idx + 1}</span>
                <span className="text-white font-bold tracking-widest">{entry.initials || 'ANON'}</span>
              </div>
              <span className="text-white font-display text-2xl tabular-nums">{Number(entry.score).toFixed(2)}</span>
            </li>
          ))
        )}
      </ol>
      {myScore !== null && entries && entries.length > 0 && (
        <p className="mt-6 pt-4 border-t border-white/5 text-center text-text-muted text-xs tracking-widest uppercase">
          Your score today <span className="text-white font-display text-base normal-case tracking-normal tabular-nums ml-1">{myScore.toFixed(2)}</span>
        </p>
      )}
    </div>
  );
}

// ── Scoring guides ───────────────────────────────────────────────────────
type ScoringRow = { name: string; desc: string; pts: string; badge: string };

export const PITCH_SCORING: ScoringRow[] = [
  { name: 'Perfect Match', desc: 'You correctly identified the exact note and octave.', pts: '2.50', badge: 'bg-green-500/20 text-green-400' },
  { name: 'Perfect Octave', desc: 'Correct note, wrong octave. A huge music theory win.', pts: '2.00', badge: 'bg-blue-500/20 text-blue-400' },
  { name: 'Perfect 5th', desc: 'The dominant 5th, the most consonant interval.', pts: '1.50', badge: 'bg-purple-500/20 text-purple-400' },
  { name: 'Perfect 4th', desc: 'You hit the subdominant interval.', pts: '1.25', badge: 'bg-teal-500/20 text-teal-400' },
  { name: 'Adjacent Note', desc: '1 semitone off. Fat finger or slightly flat/sharp.', pts: '1.00', badge: 'bg-yellow-500/20 text-yellow-400' },
  { name: 'Anything else', desc: 'Points halve with every semitone of distance (2 off = 0.63, 3 off = 0.31).', pts: '< 1', badge: 'bg-red-500/20 text-red-400' },
];

export const BPM_SCORING: ScoringRow[] = [
  { name: 'Perfect', desc: '≤ 3% off. Scores 4.00 → 3.00. Dead on: your internal clock is elite.', pts: '4.00', badge: 'bg-green-500/20 text-green-400' },
  { name: 'Great', desc: '≤ 8% off. Scores 3.00 → 2.00. Very close, a trained ear.', pts: '3.00', badge: 'bg-yellow-500/20 text-yellow-400' },
  { name: 'Good', desc: '≤ 15% off. Scores 2.00 → 1.00. In the ballpark. Keep practicing.', pts: '2.00', badge: 'bg-orange-500/20 text-orange-400' },
  { name: 'Close', desc: '≤ 25% off. Scores 1.00 → 0.00. Audible difference, but you felt the groove.', pts: '1.00', badge: 'bg-stone-500/20 text-stone-400' },
  { name: 'Miss', desc: '> 25% off. Scores 0.00. Too far off. Listen for the pulse.', pts: '0.00', badge: 'bg-red-500/20 text-red-400' },
];

export function ScoringView({ title, intro, rows, maxText, onBack }: {
  title: string;
  intro: string;
  rows: ScoringRow[];
  maxText: React.ReactNode;
  onBack: () => void;
}) {
  return (
    <div className={VIEW}>
      <BackButton onClick={onBack} />
      <h2 className="text-3xl sm:text-4xl font-display text-white mb-2 tracking-tighter leading-tight">{title}</h2>
      <p className="text-[#a0a0a0] text-sm leading-relaxed mb-8">{intro}</p>
      <div className="flex flex-col gap-3 max-h-[50vh] overflow-y-auto hide-scrollbar">
        {rows.map(item => (
          <div key={item.name} className="bg-white/5 border border-white/10 rounded-xl p-5 flex items-center justify-between gap-4">
            <div>
              <h3 className="text-white font-display text-base mb-0.5">{item.name}</h3>
              <p className="text-[11px] text-text-muted leading-relaxed">{item.desc}</p>
            </div>
            <div className={`px-3 py-1.5 ${item.badge} font-bold font-mono text-sm rounded-lg shrink-0`}>{item.pts}</div>
          </div>
        ))}
      </div>
      <div className="mt-8 pt-6 border-t border-white/5">
        <p className="text-[#888] text-xs text-center">{maxText}</p>
      </div>
    </div>
  );
}

// ── Articles ─────────────────────────────────────────────────────────────
export function ArticleListView({ title, intro, articles, kind, onBack, onOpen }: {
  title: string;
  intro: string;
  articles: ArticleMeta[];
  kind: ArticleKind;
  onBack: () => void;
  onOpen: (e: ReactMouseEvent, kind: ArticleKind, slug: string) => void;
}) {
  const hover = kind === 'bpm' ? 'group-hover:text-orange-400' : 'group-hover:text-purple-400';
  return (
    <div className={VIEW}>
      <BackButton onClick={onBack} />
      <h2 className="text-3xl sm:text-4xl font-display text-white mb-2 tracking-tighter leading-tight">{title}</h2>
      <p className="text-text-muted text-sm mb-8">{intro}</p>
      <div className="flex flex-col gap-4 max-h-[50vh] overflow-y-auto hide-scrollbar">
        {articles.map(article => (
          <a
            key={article.slug}
            href={articlePath(kind, article.slug)}
            onClick={(e) => onOpen(e, kind, article.slug)}
            className="block p-6 rounded-2xl bg-white/5 border border-white/10 hover:bg-white/10 transition-colors group text-left w-full"
          >
            <span className="text-text-muted text-[10px] font-sans tracking-[0.2em] uppercase">{article.date}</span>
            <h3 className={`text-lg font-display text-white ${hover} transition-colors leading-tight mt-1.5 mb-2`}>{article.title}</h3>
            <p className="text-[#a0a0a0] text-sm leading-relaxed">{article.description}</p>
          </a>
        ))}
      </div>
    </div>
  );
}

export function ArticleDetailView({ kind, slug, article, failed, onBack, onPlay }: {
  kind: ArticleKind;
  slug: string;
  article: ArticleData | null;
  failed: boolean;
  onBack: () => void;
  onPlay: () => void;
}) {
  const isBpm = kind === 'bpm';
  return (
    <div key={`${kind}-article-${slug}`} className={VIEW}>
      <BackButton onClick={onBack}>{isBpm ? 'Back to BPM Guides' : 'Back to Articles'}</BackButton>
      {!article ? (
        failed ? (
          <p className="text-text-muted text-sm py-12 text-center">
            Couldn&apos;t load this article. <a href={articlePath(kind, slug)} className="text-white underline">Open the full page</a>.
          </p>
        ) : (
          <div className="flex flex-col gap-3 py-4" aria-busy="true" aria-label="Loading article">
            <div className="h-3 w-24 rounded bg-white/10 animate-pulse" />
            <div className="h-8 w-4/5 rounded bg-white/10 animate-pulse" />
            <div className="h-4 w-full rounded bg-white/5 animate-pulse mt-4" />
            <div className="h-4 w-11/12 rounded bg-white/5 animate-pulse" />
            <div className="h-4 w-3/4 rounded bg-white/5 animate-pulse" />
          </div>
        )
      ) : (
        <article>
          <span className="text-text-muted text-[10px] font-sans tracking-[0.2em] uppercase mb-3 block">{article.date}</span>
          <h2 className="text-2xl sm:text-3xl font-display text-white mb-6 tracking-tighter leading-tight">{article.title}</h2>
          <div className="max-h-[52vh] overflow-y-auto hide-scrollbar pr-1">
            <p className="text-white/70 text-sm leading-relaxed mb-6">{article.description}</p>
            {article.sections.map((section, i) => (
              <section key={i} className="mb-5">
                <h3 className="text-base font-display text-white mb-2">{section.heading}</h3>
                <p className="text-[#a0a0a0] text-sm leading-relaxed">{section.body}</p>
              </section>
            ))}
            <div className={`mt-8 mb-2 p-6 bg-black/40 rounded-2xl border ${isBpm ? 'border-orange-500/20' : 'border-purple-500/20'} text-center`}>
              <p className="text-sm text-white/70 mb-4">{article.cta}</p>
              <button onClick={onPlay} className={`${BTN_PRIMARY} px-6 py-3 text-xs`}>
                {isBpm ? 'Play BPM Guesser' : 'Play pitchd.'}
              </button>
            </div>
          </div>
        </article>
      )}
    </div>
  );
}
