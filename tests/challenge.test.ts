import { describe, it, expect } from 'vitest';
import { challengeKey, challengePath, compareScores, isSeed, makeSeed, parseChallenge, verdictText } from '@/lib/challenge';
import { getDailySequenceForRound, getSequenceForRound, getDailyBpmSequence } from '@/lib/seed';
import { ALL_BPMS } from '@/lib/bpm';
import { buildShareText, buildShareUrl } from '@/lib/share';

describe('seeds', () => {
  it('makeSeed produces valid, varied seeds', () => {
    const seeds = new Set(Array.from({ length: 200 }, () => makeSeed()));
    seeds.forEach(s => expect(isSeed(s)).toBe(true));
    expect(seeds.size).toBe(200);
  });

  it('makeSeed is deterministic for a given RNG', () => {
    let i = 0;
    const rand = () => (i++ % 10) / 10;
    expect(makeSeed(rand)).toBe('adhkosvz');
  });

  it('rejects anything that is not a short lowercase alphanumeric string', () => {
    for (const bad of ['', 'abc', 'ABCDEFGH', 'abc-defg', 'a'.repeat(13), '2026-04-01', null, 42, undefined]) {
      expect(isSeed(bad)).toBe(false);
    }
  });
});

describe('seeded sequences', () => {
  it('the same seed gives the same game on every device', () => {
    const key = challengeKey('k3x9q2ab');
    expect(getSequenceForRound(key, 2)).toEqual(getSequenceForRound(key, 2));
    expect(getDailyBpmSequence(key, ALL_BPMS)).toEqual(getDailyBpmSequence(key, ALL_BPMS));
  });

  it('challenge keys never collide with the daily date namespace', () => {
    expect(challengeKey('k3x9q2ab')).not.toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('getDailySequenceForRound is unchanged by the refactor', () => {
    expect(getDailySequenceForRound('2026-04-01', 1)).toEqual(getSequenceForRound('2026-04-01', 1));
    expect(getDailySequenceForRound('2026-04-01', 1)).toEqual(['E4', 'G4', 'D4', 'F4']);
  });
});

describe('parseChallenge / challengePath', () => {
  it('round-trips', () => {
    const path = challengePath('pitch', 'abcdef12', 38.5);
    expect(path).toBe('/?challenge=abcdef12&vs=38.50');
    expect(parseChallenge(path.slice(1), 50)).toEqual({ seed: 'abcdef12', vs: 38.5 });
    expect(challengePath('bpm', 'abcdef12')).toBe('/bpm?challenge=abcdef12');
  });

  it('drops an out-of-range or missing score but keeps the seed', () => {
    expect(parseChallenge('?challenge=abcdef12&vs=99', 50)).toEqual({ seed: 'abcdef12', vs: null });
    expect(parseChallenge('?challenge=abcdef12&vs=-1', 20)).toEqual({ seed: 'abcdef12', vs: null });
    expect(parseChallenge('?challenge=abcdef12', 20)).toEqual({ seed: 'abcdef12', vs: null });
  });

  it('ignores invalid seeds', () => {
    expect(parseChallenge('?challenge=<script>', 50)).toBeNull();
    expect(parseChallenge('', 50)).toBeNull();
  });
});

describe('compareScores', () => {
  it('reports win / lose / tie with a rounded margin', () => {
    expect(compareScores(41.2, 38.5)).toEqual({ outcome: 'win', margin: 2.7 });
    expect(compareScores(10, 12.25)).toEqual({ outcome: 'lose', margin: 2.25 });
    expect(compareScores(20, 20)).toEqual({ outcome: 'tie', margin: 0 });
    expect(verdictText(compareScores(41.2, 38.5))).toBe('You won by 2.70');
  });
});

describe('challenge share links', () => {
  const base = { game: 'pitch' as const, score: 38.5, dateStr: '2026-11-09', grid: 'gggg-gggg-gggg-gggg-gggg' };

  it('non-daily shares carry the seed and invite a rematch', () => {
    expect(buildShareUrl({ ...base, daily: false, seed: 'abcdef12' })).toContain('seed=abcdef12');
    const text = buildShareText({ ...base, daily: false, seed: 'abcdef12' });
    expect(text).toContain('pitchd challenge — 38.50/50');
    expect(text).toContain('Can you beat me?');
  });

  it('daily shares never carry a seed', () => {
    expect(buildShareUrl({ ...base, daily: true, seed: 'abcdef12' })).not.toContain('seed=');
  });
});
