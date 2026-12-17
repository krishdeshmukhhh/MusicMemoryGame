"use client";

import { useCallback, useEffect, useRef, useState } from 'react';
import { track } from '@vercel/analytics';
import {
  MAX_HZ, MIN_HZ, TONE_PRESETS, WAVEFORMS, clampHz, hzToSlider, nearestNote, parseToneQuery, roundHz, sliderToHz,
  type Waveform,
} from '@/lib/tone';

type Nodes = { ctx: AudioContext; osc: OscillatorNode; gain: GainNode };

const RAMP = 0.03; // seconds: short gain/frequency ramps so changes never click

// Online tone generator for /tools/tone-generator: one oscillator, log-scale slider,
// waveform choice, volume, and a shareable ?f=&w= URL. Plain Web Audio, no Tone.js.
export default function ToneGenerator() {
  const [hz, setHz] = useState(440);
  const [text, setText] = useState('440');
  const [wave, setWave] = useState<Waveform>('sine');
  const [volume, setVolume] = useState(0.25);
  const [playing, setPlaying] = useState(false);
  const nodes = useRef<Nodes | null>(null);
  const tracked = useRef(false);

  // Pick up a linked tone (?f=528&w=triangle) after hydration.
  useEffect(() => {
    const { hz: qHz, wave: qWave } = parseToneQuery(window.location.search);
    /* eslint-disable react-hooks/set-state-in-effect */
    if (qHz !== null) { setHz(qHz); setText(String(qHz)); }
    if (qWave) setWave(qWave);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  // Keep the URL in step so the current tone can be bookmarked or shared.
  useEffect(() => {
    const url = `${window.location.pathname}?f=${roundHz(hz)}${wave === 'sine' ? '' : `&w=${wave}`}`;
    history.replaceState(null, '', url);
  }, [hz, wave]);

  const stop = useCallback(() => {
    const n = nodes.current;
    if (!n) return;
    const t = n.ctx.currentTime;
    n.gain.gain.cancelScheduledValues(t);
    n.gain.gain.setTargetAtTime(0, t, RAMP / 3);
    n.osc.stop(t + RAMP * 3);
    nodes.current = null;
    setPlaying(false);
  }, []);

  const ctxRef = useRef<AudioContext | null>(null);
  const start = useCallback(() => {
    const ctx = (ctxRef.current ??= new AudioContext());
    if (ctx.state === 'suspended') void ctx.resume();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = wave;
    osc.frequency.value = hz;
    gain.gain.value = 0;
    gain.gain.setTargetAtTime(volume, ctx.currentTime, RAMP / 3);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    nodes.current = { ctx, osc, gain };
    setPlaying(true);
    if (!tracked.current) {
      tracked.current = true;
      track('tool_use', { tool: 'tone-generator' });
    }
  }, [hz, wave, volume]);

  const toggle = useCallback(() => (nodes.current ? stop() : start()), [start, stop]);

  // Live updates while playing.
  useEffect(() => {
    const n = nodes.current;
    if (n) n.osc.frequency.setTargetAtTime(hz, n.ctx.currentTime, RAMP / 3);
  }, [hz]);
  useEffect(() => {
    const n = nodes.current;
    if (n) n.osc.type = wave;
  }, [wave]);
  useEffect(() => {
    const n = nodes.current;
    if (n) n.gain.gain.setTargetAtTime(volume, n.ctx.currentTime, RAMP / 3);
  }, [volume]);

  // Space toggles; arrow keys nudge by 1 Hz (Shift: a semitone).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const el = e.target as HTMLElement;
      if (el instanceof HTMLInputElement || el instanceof HTMLButtonElement || el instanceof HTMLSelectElement) return;
      if (e.code === 'Space') { e.preventDefault(); toggle(); return; }
      const dir = e.key === 'ArrowUp' || e.key === 'ArrowRight' ? 1 : e.key === 'ArrowDown' || e.key === 'ArrowLeft' ? -1 : 0;
      if (!dir) return;
      e.preventDefault();
      const next = roundHz(e.shiftKey ? hz * Math.pow(2, dir / 12) : hz + dir);
      setHz(next);
      setText(String(next));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [toggle, hz]);

  // Stop when the tab is hidden (a forgotten 10 kHz tone is unpleasant) and on unmount.
  useEffect(() => {
    const onHide = () => { if (document.hidden) stop(); };
    document.addEventListener('visibilitychange', onHide);
    return () => document.removeEventListener('visibilitychange', onHide);
  }, [stop]);
  useEffect(() => () => { void ctxRef.current?.close(); }, []);

  const set = (next: number) => {
    const r = roundHz(next);
    setHz(r);
    setText(String(r));
  };

  const note = nearestNote(hz);
  const cents = note.cents === 0 ? 'in tune' : `${note.cents > 0 ? '+' : ''}${note.cents} cents`;

  return (
    <div className="flex flex-col items-center gap-8 w-full">
      <div className="text-center">
        <label htmlFor="tone-hz" className="sr-only">Frequency in hertz</label>
        <div className="flex items-baseline justify-center gap-2">
          <input
            id="tone-hz"
            inputMode="decimal"
            value={text}
            onChange={e => {
              setText(e.target.value);
              const n = Number(e.target.value);
              if (Number.isFinite(n) && n >= MIN_HZ && n <= MAX_HZ) setHz(n);
            }}
            onBlur={() => set(clampHz(Number(text)))}
            className="w-[6ch] bg-transparent text-center text-[4.5rem] sm:text-[6rem] leading-none font-display text-white tracking-tighter tabular-nums outline-none focus:text-orange-200"
          />
          <span className="text-3xl text-text-faint font-display">Hz</span>
        </div>
        <p className="mt-2 text-text-muted text-xs uppercase tracking-widest tabular-nums" aria-live="polite">
          Nearest note {note.name}{note.octave} · {cents}
        </p>
      </div>

      <div className="w-full max-w-xl flex items-center gap-3">
        <button onClick={() => set(hz / 2)} className="px-3 py-2 rounded-lg border border-white/10 text-xs text-text-muted hover:text-white hover:bg-white/10" aria-label="Down one octave">÷2</button>
        <button onClick={() => set(hz - 1)} className="px-3 py-2 rounded-lg border border-white/10 text-xs text-text-muted hover:text-white hover:bg-white/10" aria-label="Down 1 hertz">−1</button>
        <input
          type="range"
          min={0}
          max={1}
          step={0.0005}
          value={hzToSlider(hz)}
          onChange={e => set(sliderToHz(Number(e.target.value)))}
          aria-label="Frequency"
          aria-valuetext={`${roundHz(hz)} hertz`}
          className="flex-1 accent-orange-400"
        />
        <button onClick={() => set(hz + 1)} className="px-3 py-2 rounded-lg border border-white/10 text-xs text-text-muted hover:text-white hover:bg-white/10" aria-label="Up 1 hertz">+1</button>
        <button onClick={() => set(hz * 2)} className="px-3 py-2 rounded-lg border border-white/10 text-xs text-text-muted hover:text-white hover:bg-white/10" aria-label="Up one octave">×2</button>
      </div>

      <button
        onClick={toggle}
        aria-pressed={playing}
        className={`px-12 py-4 rounded-full font-semibold tracking-widest uppercase text-sm active:scale-[0.98] transition-all ${
          playing ? 'bg-orange-500 text-black hover:bg-orange-400' : 'bg-white text-black hover:bg-neutral-200'
        }`}
      >
        {playing ? 'Stop' : 'Play tone'}
      </button>

      <div className="flex flex-wrap justify-center gap-2" role="radiogroup" aria-label="Waveform">
        {WAVEFORMS.map(w => (
          <button
            key={w}
            role="radio"
            aria-checked={wave === w}
            onClick={() => setWave(w)}
            className={`px-4 py-2 rounded-full border text-xs uppercase tracking-widest transition-colors ${
              wave === w ? 'border-orange-400 bg-orange-500/15 text-white' : 'border-white/10 text-text-muted hover:text-white'
            }`}
          >
            {w}
          </button>
        ))}
      </div>

      <label className="w-full max-w-xs flex items-center gap-3 text-xs uppercase tracking-widest text-text-muted">
        Volume
        <input type="range" min={0} max={0.6} step={0.01} value={volume} onChange={e => setVolume(Number(e.target.value))} className="flex-1 accent-orange-400" />
      </label>

      <div className="flex flex-wrap justify-center gap-2 max-w-xl" aria-label="Presets">
        {TONE_PRESETS.map(p => (
          <button key={p.label} onClick={() => set(p.hz)} className="px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-xs text-[#a0a0a0] hover:text-white hover:bg-white/10">
            {p.label}
          </button>
        ))}
      </div>

      <p className="text-text-muted text-xs text-center hidden sm:block">
        Keyboard: <kbd className="text-white">Space</kbd> play/stop · <kbd className="text-white">← →</kbd> ±1 Hz · <kbd className="text-white">Shift</kbd> + arrows ±1 semitone.
        Start at low volume: high frequencies and square waves are loud.
      </p>
    </div>
  );
}
