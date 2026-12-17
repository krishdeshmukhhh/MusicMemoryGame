// lib/archive.ts: replaying past pitch dailies. Every daily is deterministic from its date,
// so puzzle #N can be replayed exactly. Archive games never touch streaks, today's result
// or the leaderboard; the best score per puzzle is kept in `pitchd_archive`.

import { PUZZLE_EPOCH, getPreviousDateString, isDateString } from './daily';

export const ARCHIVE_KEY = 'pitchd_archive';
export type ArchiveScores = Record<string, number>;

/** A puzzle is in the archive once it is strictly before the player's local today. */
export const isArchiveDate = (date: unknown, today: string): date is string =>
  isDateString(date) && date >= PUZZLE_EPOCH && date < today;

/** Every past puzzle, newest first (yesterday … puzzle #1). */
export function archiveDates(today: string): string[] {
  const out: string[] = [];
  let d = getPreviousDateString(today);
  while (d >= PUZZLE_EPOCH) {
    out.push(d);
    d = getPreviousDateString(d);
  }
  return out;
}

export type ArchiveInvite = { date: string; vs: number | null };

/** Read `?puzzle=YYYY-MM-DD[&vs=<score>]`. Null if absent, invalid, today or in the future. */
export function parseArchiveQuery(search: string, today: string, max: number): ArchiveInvite | null {
  const q = new URLSearchParams(search);
  const date = q.get('puzzle');
  if (!isArchiveDate(date, today)) return null;
  const raw = q.get('vs');
  const n = raw === null ? Number.NaN : Number(raw);
  const vs = Number.isFinite(n) && n >= 0 && n <= max ? Math.round(n * 100) / 100 : null;
  return { date, vs };
}

/** In-app path that offers past puzzle `date`. */
export function archivePath(date: string, vs?: number | null): string {
  const q = new URLSearchParams({ puzzle: date });
  if (vs !== null && vs !== undefined) q.set('vs', vs.toFixed(2));
  return `/?${q.toString()}`;
}

/** Keep the best score per puzzle. Returns a new object. */
export function recordArchiveScore(scores: ArchiveScores, date: string, score: number): ArchiveScores {
  const prev = scores[date];
  return { ...scores, [date]: prev === undefined ? score : Math.max(prev, score) };
}

/** "Dec 10" style label for a puzzle date (formatted in UTC so it never shifts a day). */
export function formatPuzzleDate(date: string): string {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
}
