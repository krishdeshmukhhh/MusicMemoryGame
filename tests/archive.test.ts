import { describe, expect, it } from 'vitest';
import { archiveDates, archivePath, formatPuzzleDate, isArchiveDate, parseArchiveQuery, recordArchiveScore } from '@/lib/archive';
import { PUZZLE_EPOCH, getPuzzleNumber } from '@/lib/daily';
import { buildShareText, buildShareUrl } from '@/lib/share';

const TODAY = '2026-12-16';

describe('archive', () => {
  it('lists every past puzzle, newest first, ending at puzzle #1', () => {
    const dates = archiveDates(TODAY);
    expect(dates[0]).toBe('2026-12-15');
    expect(dates[dates.length - 1]).toBe(PUZZLE_EPOCH);
    expect(dates).toHaveLength(getPuzzleNumber(TODAY) - 1);
    expect(new Set(dates).size).toBe(dates.length);
  });

  it('is empty on launch day', () => {
    expect(archiveDates(PUZZLE_EPOCH)).toEqual([]);
  });

  it('only accepts past puzzles from the epoch on', () => {
    expect(isArchiveDate('2026-12-15', TODAY)).toBe(true);
    expect(isArchiveDate(PUZZLE_EPOCH, TODAY)).toBe(true);
    expect(isArchiveDate(TODAY, TODAY)).toBe(false); // today is the Daily, not the archive
    expect(isArchiveDate('2026-12-17', TODAY)).toBe(false);
    expect(isArchiveDate('2026-03-28', TODAY)).toBe(false);
    expect(isArchiveDate('2026-02-30', TODAY)).toBe(false);
    expect(isArchiveDate(null, TODAY)).toBe(false);
  });

  it('parses ?puzzle= links and round-trips archivePath', () => {
    expect(parseArchiveQuery('?puzzle=2026-12-10&vs=38.5', TODAY, 50)).toEqual({ date: '2026-12-10', vs: 38.5 });
    expect(parseArchiveQuery('?puzzle=2026-12-10&vs=99', TODAY, 50)).toEqual({ date: '2026-12-10', vs: null });
    expect(parseArchiveQuery('?puzzle=2026-12-16', TODAY, 50)).toBeNull();
    expect(parseArchiveQuery('?challenge=abc123', TODAY, 50)).toBeNull();
    const path = archivePath('2026-12-10', 38.5);
    expect(path).toBe('/?puzzle=2026-12-10&vs=38.50');
    expect(parseArchiveQuery(path.slice(1), TODAY, 50)).toEqual({ date: '2026-12-10', vs: 38.5 });
  });

  it('keeps the best score per puzzle without mutating', () => {
    const a = {};
    const b = recordArchiveScore(a, '2026-12-10', 30);
    const c = recordArchiveScore(b, '2026-12-10', 25);
    const d = recordArchiveScore(c, '2026-12-10', 41.5);
    expect(a).toEqual({});
    expect(c['2026-12-10']).toBe(30);
    expect(d['2026-12-10']).toBe(41.5);
  });

  it('formats dates without a timezone shift', () => {
    expect(formatPuzzleDate('2026-03-29')).toBe('Mar 29, 2026');
  });

  it('shares an archive result as the same puzzle', () => {
    const p = { game: 'pitch' as const, score: 38.5, dateStr: '2026-12-10', daily: false, grid: 'gggg-gggg-gggg-gggg-gggg', streak: 9, archive: true };
    const url = new URL(buildShareUrl(p));
    expect(url.searchParams.get('puzzle')).toBe('2026-12-10');
    expect(url.searchParams.get('n')).toBe(String(getPuzzleNumber('2026-12-10')));
    expect(url.searchParams.get('streak')).toBeNull();
    const text = buildShareText(p);
    expect(text.startsWith(`pitchd #${getPuzzleNumber('2026-12-10')} (archive) — 38.50/50`)).toBe(true);
    expect(text).not.toContain('streak');
  });
});
