// lib/pitch-test.ts: rules for the /tools/perfect-pitch-test page. A note plays with no
// reference tone and the player names it (pitch class only, any octave).

export const PITCH_CLASSES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'] as const;
export type PitchClass = (typeof PITCH_CLASSES)[number];

/** Display label: C, C♯/D♭, … */
export const PITCH_CLASS_LABEL: Record<PitchClass, string> = {
  C: 'C', Db: 'C♯/D♭', D: 'D', Eb: 'D♯/E♭', E: 'E', F: 'F',
  Gb: 'F♯/G♭', G: 'G', Ab: 'G♯/A♭', A: 'A', Bb: 'A♯/B♭', B: 'B',
};

/** Same home-row layout as the pitch game's piano shortcuts. */
export const PITCH_CLASS_KEYS: Record<string, PitchClass> = {
  a: 'C', w: 'Db', s: 'D', e: 'Eb', d: 'E', f: 'F', t: 'Gb', g: 'G', y: 'Ab', h: 'A', u: 'Bb', j: 'B',
};

export const TEST_LENGTH = 10;
/** C3 … B5: three octaves, wide enough that octave guessing doesn't help. */
export const MIDI_LOW = 48;
export const MIDI_HIGH = 83;

export const midiToFrequency = (midi: number) => 440 * Math.pow(2, (midi - 69) / 12);
export const midiToPitchClass = (midi: number): PitchClass => PITCH_CLASSES[((midi % 12) + 12) % 12];

/** Random test notes (MIDI). No pitch class repeats back to back. */
export function makeTestNotes(rand: () => number = Math.random, count = TEST_LENGTH): number[] {
  const notes: number[] = [];
  while (notes.length < count) {
    const midi = MIDI_LOW + Math.floor(rand() * (MIDI_HIGH - MIDI_LOW + 1));
    const prev = notes[notes.length - 1];
    if (prev !== undefined && midiToPitchClass(prev) === midiToPitchClass(midi)) continue;
    notes.push(midi);
  }
  return notes;
}

/** Shortest distance around the pitch-class circle, 0…6 semitones. */
export function pitchClassDistance(a: PitchClass, b: PitchClass): number {
  const d = Math.abs(PITCH_CLASSES.indexOf(a) - PITCH_CLASSES.indexOf(b));
  return Math.min(d, 12 - d);
}

export type TestGrade = 'exact' | 'close' | 'miss';

/** Exact = 1 point, one semitone off = 0.5, otherwise 0. */
export function gradeTestGuess(target: PitchClass, guess: PitchClass): { grade: TestGrade; points: number } {
  const d = pitchClassDistance(target, guess);
  if (d === 0) return { grade: 'exact', points: 1 };
  if (d === 1) return { grade: 'close', points: 0.5 };
  return { grade: 'miss', points: 0 };
}

/** Plain-language read of a result. Deliberately hedged: ten notes is a screen, not a diagnosis. */
export function testVerdict(exact: number, total = TEST_LENGTH): { title: string; body: string } {
  const r = exact / total;
  if (r >= 0.9) return {
    title: 'Perfect-pitch territory',
    body: 'Naming notes with no reference this reliably is rare. Take the test again to rule out lucky guesses: people with absolute pitch score like this every time.',
  };
  if (r >= 0.6) return {
    title: 'Strong pitch memory',
    body: 'Well above chance. You may have a partial or developing absolute pitch, or a very stable memory for a few reference notes.',
  };
  if (r >= 0.3) return {
    title: 'Some pitch anchoring',
    body: 'Better than guessing, but not consistent. Most musicians land here. Relative pitch, hearing the distance between notes, is the skill worth training.',
  };
  return {
    title: 'Relative-pitch listener',
    body: 'Random guessing scores about 1 in 12, so this is normal: almost everyone hears pitch relatively. That is what most musicianship relies on, and it is very trainable.',
  };
}
