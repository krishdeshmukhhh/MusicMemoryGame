import { describe, it, expect } from 'vitest';
import { scoreGuess, getDifficulty, bpmFromTaps, tempoFromTaps, tapTempoReset, tempoMarking, noteLengthsMs, ALL_BPMS, SLIDER_MIN, SLIDER_MAX } from '@/lib/bpm';

describe('scoreGuess', () => {
  it('hits the clean tier boundaries at 100 BPM', () => {
    expect(scoreGuess(100, 100)).toMatchObject({ label: 'Perfect', points: 4 });
    expect(scoreGuess(100, 103)).toMatchObject({ label: 'Perfect', points: 3 });
    expect(scoreGuess(100, 108)).toMatchObject({ label: 'Great', points: 2 });
    expect(scoreGuess(100, 115)).toMatchObject({ label: 'Good', points: 1 });
    expect(scoreGuess(100, 125)).toMatchObject({ label: 'Close', points: 0 });
    expect(scoreGuess(100, 126)).toMatchObject({ label: 'Miss', points: 0 });
  });

  it('is symmetric around the target and scales by percentage', () => {
    expect(scoreGuess(100, 95).points).toBe(scoreGuess(100, 105).points);
    expect(scoreGuess(60, 63).points).toBe(scoreGuess(120, 126).points);
  });

  it('never increases as the guess moves away (monotone, continuous)', () => {
    let prev = scoreGuess(120, 120).points;
    for (let g = 121; g <= 200; g++) {
      const p = scoreGuess(120, g).points;
      expect(p).toBeLessThanOrEqual(prev);
      expect(prev - p).toBeLessThan(0.5); // no cliffs between tiers
      prev = p;
    }
  });
});

describe('getDifficulty', () => {
  it('classifies every pooled tempo', () => {
    expect(getDifficulty(60)).toBe('easy');
    expect(getDifficulty(72)).toBe('medium');
    expect(getDifficulty(152)).toBe('hard');
    ALL_BPMS.forEach(b => expect(['easy', 'medium', 'hard']).toContain(getDifficulty(b)));
  });
});

describe('bpmFromTaps', () => {
  it('needs two taps', () => {
    expect(bpmFromTaps([])).toBeNull();
    expect(bpmFromTaps([1000])).toBeNull();
  });
  it('averages the intervals', () => {
    expect(bpmFromTaps([0, 500, 1000, 1500])).toBe(120);
    expect(bpmFromTaps([0, 480, 1020])).toBe(118); // avg 510ms
  });
  it('clamps to the slider range', () => {
    expect(bpmFromTaps([0, 5000])).toBe(SLIDER_MIN);
    expect(bpmFromTaps([0, 50])).toBe(SLIDER_MAX);
  });
});

describe('tap tempo tool', () => {
  const taps = (bpm: number, n: number, start = 1000) => Array.from({ length: n }, (_, i) => start + (i * 60000) / bpm);

  it('measures tempo without clamping to the game slider', () => {
    expect(tempoFromTaps([0])).toBeNull();
    expect(tempoFromTaps(taps(120, 8))).toBe(120);
    expect(tempoFromTaps(taps(240, 8))).toBe(240);
    expect(tempoFromTaps(taps(30, 4))).toBe(30);
    expect(tempoFromTaps([0, 0])).toBeNull();
  });

  it('only averages the most recent taps, so tempo changes show up', () => {
    const t = [...taps(60, 10, 0), ...taps(120, 9, 9000 + 500).slice(0)];
    expect(tempoFromTaps(t, 8)).toBe(120);
  });

  it('starts a new measurement after a 2 second pause', () => {
    expect(tapTempoReset([], 5000)).toBe(false);
    expect(tapTempoReset([1000], 2999)).toBe(false);
    expect(tapTempoReset([1000], 3001)).toBe(true);
  });

  it('names tempo markings', () => {
    expect(tempoMarking(30)).toBe('Grave');
    expect(tempoMarking(72)).toBe('Adagio');
    expect(tempoMarking(120)).toBe('Allegro');
    expect(tempoMarking(220)).toBe('Prestissimo');
  });

  it('converts tempo to note lengths', () => {
    const l = Object.fromEntries(noteLengthsMs(120).map(n => [n.label, n.ms]));
    expect(l['1/4']).toBe(500);
    expect(l['1/8']).toBe(250);
    expect(l['1/4 dotted']).toBe(750);
    expect(l['1/8 triplet']).toBe(166.7);
  });
});
