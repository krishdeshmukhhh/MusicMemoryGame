import { describe, it, expect } from 'vitest';
import { beatsInWindow } from '@/lib/metronome';
import {
  MIDI_HIGH, MIDI_LOW, PITCH_CLASSES, PITCH_CLASS_KEYS, TEST_LENGTH,
  gradeTestGuess, makeTestNotes, midiToFrequency, midiToPitchClass, pitchClassDistance, testVerdict,
} from '@/lib/pitch-test';
import { createRateLimiter, clientKey } from '@/lib/rate-limit';
import { easeOutCubic } from '@/lib/anim';
import { parsePath, VIEW_URL } from '@/lib/views';

describe('beatsInWindow', () => {
  it('lists every beat inside the lookahead window', () => {
    expect(beatsInWindow(0, 1.5, 0.5)).toEqual([0, 0.5, 1]);
    expect(beatsInWindow(1, 1.1, 0.5)).toEqual([1]);
    expect(beatsInWindow(2, 1, 0.5)).toEqual([]);
  });

  it('never loops forever on a bad tempo', () => {
    expect(beatsInWindow(0, 1, 0)).toEqual([]);
    expect(beatsInWindow(0, 1, Number.NaN)).toEqual([]);
  });
});

describe('perfect pitch test', () => {
  it('maps MIDI to frequency and pitch class', () => {
    expect(midiToFrequency(69)).toBe(440);
    expect(midiToFrequency(81)).toBeCloseTo(880);
    expect(midiToPitchClass(60)).toBe('C');
    expect(midiToPitchClass(61)).toBe('Db');
    expect(midiToPitchClass(71)).toBe('B');
  });

  it('pitch-class distance wraps around the octave', () => {
    expect(pitchClassDistance('C', 'C')).toBe(0);
    expect(pitchClassDistance('C', 'B')).toBe(1);
    expect(pitchClassDistance('C', 'Gb')).toBe(6);
    expect(pitchClassDistance('A', 'C')).toBe(3);
  });

  it('grades exact, near and wrong answers', () => {
    expect(gradeTestGuess('A', 'A')).toEqual({ grade: 'exact', points: 1 });
    expect(gradeTestGuess('C', 'B')).toEqual({ grade: 'close', points: 0.5 });
    expect(gradeTestGuess('C', 'G')).toEqual({ grade: 'miss', points: 0 });
  });

  it('makes in-range notes with no back-to-back repeated pitch class', () => {
    for (let run = 0; run < 50; run++) {
      const notes = makeTestNotes();
      expect(notes).toHaveLength(TEST_LENGTH);
      notes.forEach((n, i) => {
        expect(n).toBeGreaterThanOrEqual(MIDI_LOW);
        expect(n).toBeLessThanOrEqual(MIDI_HIGH);
        if (i > 0) expect(midiToPitchClass(n)).not.toBe(midiToPitchClass(notes[i - 1]));
      });
    }
  });

  it('keyboard shortcuts cover all 12 pitch classes once', () => {
    expect(new Set(Object.values(PITCH_CLASS_KEYS))).toEqual(new Set(PITCH_CLASSES));
  });

  it('verdicts escalate with score', () => {
    expect(testVerdict(10).title).toBe('Perfect-pitch territory');
    expect(testVerdict(1).title).toBe('Relative-pitch listener');
  });
});

describe('rate limiter', () => {
  it('allows up to the limit per window, per key', () => {
    const allow = createRateLimiter({ limit: 2, windowMs: 1000 });
    expect(allow('a', 0)).toBe(true);
    expect(allow('a', 10)).toBe(true);
    expect(allow('a', 20)).toBe(false);
    expect(allow('b', 20)).toBe(true);
    expect(allow('a', 1000)).toBe(true); // new window
  });

  it('reads the first forwarded IP', () => {
    const req = new Request('https://x.test', { headers: { 'x-forwarded-for': '1.2.3.4, 10.0.0.1' } });
    expect(clientKey(req)).toBe('1.2.3.4');
    expect(clientKey(new Request('https://x.test'))).toBe('unknown');
  });
});

describe('views', () => {
  it('parses every in-card route', () => {
    expect(parsePath('/')).toEqual({ view: 'menu', slug: null });
    expect(parsePath('/bpm/')).toEqual({ view: 'bpm-home', slug: null });
    expect(parsePath('/articles/solfege-ear-training')).toEqual({ view: 'article', slug: 'solfege-ear-training' });
    expect(parsePath('/bpm/articles/science-of-groove')).toEqual({ view: 'bpm-article', slug: 'science-of-groove' });
    expect(parsePath('/nope')).toEqual({ view: 'menu', slug: null });
  });

  it('every pushed URL parses back to a view on the same game', () => {
    for (const [view, url] of Object.entries(VIEW_URL)) {
      expect(parsePath(url!).view.startsWith('bpm')).toBe(view.startsWith('bpm'));
    }
  });
});

describe('easeOutCubic', () => {
  it('starts at 0 and ends at 1', () => {
    expect(easeOutCubic(0)).toBe(0);
    expect(easeOutCubic(1)).toBe(1);
    expect(easeOutCubic(0.5)).toBeGreaterThan(0.5);
  });
});
