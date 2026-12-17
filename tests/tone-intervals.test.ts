import { describe, expect, it } from 'vitest';
import { MAX_HZ, MIN_HZ, hzToSlider, nearestNote, parseToneQuery, roundHz, sliderToHz } from '@/lib/tone';
import { INTERVALS, LEVEL_INTERVALS, accuracy, makeQuestion, questionNotes } from '@/lib/intervals';
import { mulberry32 } from '@/lib/seed';

describe('tone generator', () => {
  it('maps the slider ends to the audible range and round-trips', () => {
    expect(sliderToHz(0)).toBeCloseTo(MIN_HZ);
    expect(sliderToHz(1)).toBeCloseTo(MAX_HZ);
    for (const hz of [20, 55, 440, 1000, 12345]) expect(sliderToHz(hzToSlider(hz))).toBeCloseTo(hz, 6);
  });

  it('is logarithmic: every octave takes equal slider width', () => {
    const a = hzToSlider(220), b = hzToSlider(440), c = hzToSlider(880);
    expect(b - a).toBeCloseTo(c - b, 10);
  });

  it('names the nearest note and the cents offset', () => {
    expect(nearestNote(440)).toMatchObject({ name: 'A', octave: 4, cents: 0 });
    expect(nearestNote(261.63)).toMatchObject({ name: 'C', octave: 4, cents: 0 });
    expect(nearestNote(432)).toMatchObject({ name: 'A', octave: 4, cents: -32 });
    expect(nearestNote(27.5)).toMatchObject({ name: 'A', octave: 0 });
  });

  it('rounds to a sensible precision', () => {
    expect(roundHz(55.555)).toBe(55.56);
    expect(roundHz(261.63)).toBe(261.6);
    expect(roundHz(1234.5)).toBe(1235);
    expect(roundHz(5)).toBe(MIN_HZ);
  });

  it('parses only valid ?f= and ?w= values', () => {
    expect(parseToneQuery('?f=528&w=triangle')).toEqual({ hz: 528, wave: 'triangle' });
    expect(parseToneQuery('?f=abc&w=noise')).toEqual({ hz: null, wave: null });
    expect(parseToneQuery('?f=99999')).toEqual({ hz: null, wave: null });
    expect(parseToneQuery('')).toEqual({ hz: null, wave: null });
  });
});

describe('interval trainer', () => {
  it('lists the 12 simple intervals in order', () => {
    expect(INTERVALS.map(i => i.semitones)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
    expect(LEVEL_INTERVALS.hard).toHaveLength(12);
  });

  it('only asks allowed intervals and never repeats one back to back', () => {
    const rand = mulberry32(42);
    let prev = null;
    for (let i = 0; i < 500; i++) {
      const q = makeQuestion(LEVEL_INTERVALS.easy, ['up', 'down', 'harmonic'], prev, rand);
      expect(LEVEL_INTERVALS.easy).toContain(q.semitones);
      if (prev) expect(q.semitones).not.toBe(prev.semitones);
      prev = q;
    }
  });

  it('keeps both notes between C3 and C6', () => {
    const rand = mulberry32(7);
    for (let i = 0; i < 500; i++) {
      const q = makeQuestion(LEVEL_INTERVALS.hard, ['up', 'down'], null, rand);
      const [a, b] = questionNotes(q);
      expect(Math.abs(a - b)).toBe(q.semitones);
      for (const n of [a, b]) {
        expect(n).toBeGreaterThanOrEqual(48);
        expect(n).toBeLessThanOrEqual(84);
      }
      if (q.direction === 'down') expect(b).toBeLessThan(a);
    }
  });

  it('allows a single-interval pool and rejects an empty one', () => {
    expect(makeQuestion([7], ['up'], { root: 60, semitones: 7, direction: 'up' }).semitones).toBe(7);
    expect(() => makeQuestion([], ['up'])).toThrow();
  });

  it('computes accuracy', () => {
    expect(accuracy(0, 0)).toBe(0);
    expect(accuracy(2, 3)).toBe(67);
  });
});
