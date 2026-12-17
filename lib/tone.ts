// lib/tone.ts: rules for the /tools/tone-generator page. Frequency <-> note maths and the
// logarithmic slider mapping (equal slider distance = equal musical distance).

export const MIN_HZ = 20;
export const MAX_HZ = 20000;
export const WAVEFORMS = ['sine', 'square', 'triangle', 'sawtooth'] as const;
export type Waveform = (typeof WAVEFORMS)[number];

const NOTE_NAMES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];

export const clampHz = (hz: number) =>
  Number.isFinite(hz) ? Math.min(MAX_HZ, Math.max(MIN_HZ, hz)) : 440;

/** Slider position 0…1 → frequency, on a log scale. */
export function sliderToHz(t: number): number {
  const x = Math.min(1, Math.max(0, t));
  return MIN_HZ * Math.pow(MAX_HZ / MIN_HZ, x);
}

/** Frequency → slider position 0…1 (inverse of sliderToHz). */
export function hzToSlider(hz: number): number {
  return Math.log(clampHz(hz) / MIN_HZ) / Math.log(MAX_HZ / MIN_HZ);
}

/** Nearest equal-tempered note (A4 = 440 Hz) and how far off it is, in cents. */
export function nearestNote(hz: number): { name: string; octave: number; midi: number; cents: number } {
  const exact = 69 + 12 * Math.log2(clampHz(hz) / 440);
  const midi = Math.round(exact);
  return {
    name: NOTE_NAMES[((midi % 12) + 12) % 12],
    octave: Math.floor(midi / 12) - 1,
    midi,
    cents: Math.round((exact - midi) * 100),
  };
}

/** Round to a sensible precision for display/URLs: 2 dp under 100 Hz, 1 dp under 1 kHz, else whole. */
export function roundHz(hz: number): number {
  const c = clampHz(hz);
  const dp = c < 100 ? 2 : c < 1000 ? 1 : 0;
  const f = Math.pow(10, dp);
  return Math.round(c * f) / f;
}

/** Read `?f=<hz>&w=<wave>` so a specific tone can be linked to. */
export function parseToneQuery(search: string): { hz: number | null; wave: Waveform | null } {
  const p = new URLSearchParams(search);
  const raw = p.get('f');
  const n = raw === null ? NaN : Number(raw);
  const w = p.get('w');
  return {
    hz: Number.isFinite(n) && n >= MIN_HZ && n <= MAX_HZ ? roundHz(n) : null,
    wave: (WAVEFORMS as readonly string[]).includes(w ?? '') ? (w as Waveform) : null,
  };
}

export const TONE_PRESETS: { hz: number; label: string }[] = [
  { hz: 440, label: 'A4 · 440' },
  { hz: 432, label: '432' },
  { hz: 261.6, label: 'Middle C' },
  { hz: 528, label: '528' },
  { hz: 60, label: '60 Hz hum' },
  { hz: 100, label: '100 Hz' },
  { hz: 1000, label: '1 kHz' },
  { hz: 10000, label: '10 kHz' },
];
