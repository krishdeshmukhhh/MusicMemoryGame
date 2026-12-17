// lib/piano-tone.ts: a light piano-like tone on plain Web Audio, shared by the tool pages
// (perfect pitch test, interval trainer) so they don't pull in Tone.js.

export const midiToFrequency = (midi: number) => 440 * Math.pow(2, (midi - 69) / 12);

/** Lazily create/resume the AudioContext (call from a user gesture on iOS). */
export function getAudioContext(ref: { current: AudioContext | null }): AudioContext {
  const ctx = (ref.current ??= new AudioContext());
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

/** A soft piano-like tone: a few decaying harmonics. `at` is seconds from now. */
export function playPianoTone(ctx: AudioContext, midi: number, at = 0, length = 1.6, level = 0.35) {
  const f = midiToFrequency(midi);
  const now = ctx.currentTime + at;
  const out = ctx.createGain();
  out.gain.setValueAtTime(0.0001, now);
  out.gain.exponentialRampToValueAtTime(level, now + 0.015);
  out.gain.exponentialRampToValueAtTime(0.0001, now + length);
  out.connect(ctx.destination);
  [[1, 1], [2, 0.35], [3, 0.12], [4, 0.05]].forEach(([mult, amp]) => {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = f * mult;
    g.gain.value = amp;
    osc.connect(g);
    g.connect(out);
    osc.start(now);
    osc.stop(now + length + 0.1);
  });
}
