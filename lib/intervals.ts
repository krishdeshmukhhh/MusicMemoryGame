// lib/intervals.ts: rules for the /tools/interval-trainer page. Two notes play; the player
// names the interval between them.

export type Interval = { semitones: number; short: string; name: string; song: string };

/** Every simple interval, with a well-known reference melody to help memorise it. */
export const INTERVALS: Interval[] = [
  { semitones: 1, short: 'm2', name: 'Minor 2nd', song: 'Jaws theme' },
  { semitones: 2, short: 'M2', name: 'Major 2nd', song: 'Happy Birthday' },
  { semitones: 3, short: 'm3', name: 'Minor 3rd', song: 'Greensleeves' },
  { semitones: 4, short: 'M3', name: 'Major 3rd', song: 'When the Saints Go Marching In' },
  { semitones: 5, short: 'P4', name: 'Perfect 4th', song: 'Here Comes the Bride' },
  { semitones: 6, short: 'TT', name: 'Tritone', song: 'The Simpsons theme' },
  { semitones: 7, short: 'P5', name: 'Perfect 5th', song: 'Twinkle Twinkle Little Star' },
  { semitones: 8, short: 'm6', name: 'Minor 6th', song: 'The Entertainer (opening leap)' },
  { semitones: 9, short: 'M6', name: 'Major 6th', song: 'My Bonnie Lies Over the Ocean' },
  { semitones: 10, short: 'm7', name: 'Minor 7th', song: 'Somewhere (West Side Story)' },
  { semitones: 11, short: 'M7', name: 'Major 7th', song: 'Take On Me (chorus leap)' },
  { semitones: 12, short: 'P8', name: 'Octave', song: 'Somewhere Over the Rainbow' },
];

export type Direction = 'up' | 'down' | 'harmonic';
export type Level = 'easy' | 'medium' | 'hard';

/** Which intervals each level asks about. Easy = the most distinct-sounding set. */
export const LEVEL_INTERVALS: Record<Level, number[]> = {
  easy: [4, 5, 7, 12],
  medium: [2, 3, 4, 5, 7, 9, 12],
  hard: INTERVALS.map(i => i.semitones),
};

export const intervalBySemitones = (n: number) => INTERVALS.find(i => i.semitones === n);

export type Question = { root: number; semitones: number; direction: Direction };

/** Roots C3 … C5 so both notes stay in a comfortable range (top note ≤ C6). */
const ROOT_LOW = 48;
const ROOT_HIGH = 72;

/**
 * A random question from the allowed intervals. Never repeats the previous interval, so a
 * player can't score by pressing the same answer twice.
 */
export function makeQuestion(
  allowed: number[],
  directions: Direction[],
  prev: Question | null = null,
  rand: () => number = Math.random,
): Question {
  if (allowed.length === 0) throw new Error('No intervals selected');
  const dirs = directions.length ? directions : (['up'] as Direction[]);
  const pool = allowed.length > 1 && prev ? allowed.filter(s => s !== prev.semitones) : allowed;
  const semitones = pool[Math.floor(rand() * pool.length)];
  const direction = dirs[Math.floor(rand() * dirs.length)];
  // For a descending interval the root is the top note, so keep it high enough.
  const low = direction === 'down' ? ROOT_LOW + semitones : ROOT_LOW;
  const high = direction === 'down' ? ROOT_HIGH + semitones : ROOT_HIGH;
  const root = low + Math.floor(rand() * (high - low + 1));
  return { root, semitones, direction };
}

/** The two MIDI notes to play, in playing order. */
export function questionNotes(q: Question): [number, number] {
  return q.direction === 'down' ? [q.root, q.root - q.semitones] : [q.root, q.root + q.semitones];
}

/** Running accuracy, as a whole percentage (0 when nothing has been answered). */
export const accuracy = (correct: number, total: number) => (total === 0 ? 0 : Math.round((correct / total) * 100));
