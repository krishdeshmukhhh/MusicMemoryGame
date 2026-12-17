"use client";

import { useCallback, useEffect, useRef, useState } from 'react';
import { track } from '@vercel/analytics';
import { tapTempoReset, tempoFromTaps, tempoMarking } from '@/lib/bpm';
import { ClickScheduler } from '@/lib/metronome';

const TEMPO_MIN = 20;
const TEMPO_MAX = 300;
const clampTempo = (n: number) => Math.max(TEMPO_MIN, Math.min(TEMPO_MAX, Math.round(n)));

const METERS = [
  { label: '2/4', beats: 2 },
  { label: '3/4', beats: 3 },
  { label: '4/4', beats: 4 },
  { label: '5/4', beats: 5 },
  { label: '6/8', beats: 6 },
  { label: '7/8', beats: 7 },
];

const PRESETS = [60, 80, 100, 120, 140, 160];

// Online metronome for /tools/metronome: tempo, time signature with an accented downbeat,
// tap-to-set, and a visual beat display. Space starts/stops; arrow keys nudge the tempo.
export default function Metronome() {
  const [tempo, setTempo] = useState(100);
  const [beatsPerBar, setBeatsPerBar] = useState(4);
  const [accent, setAccent] = useState(true);
  const [playing, setPlaying] = useState(false);
  const [beat, setBeat] = useState<number | null>(null);

  const clicksRef = useRef<ClickScheduler | null>(null);
  const tempoRef = useRef(tempo);
  const barRef = useRef(beatsPerBar);
  const accentRef = useRef(accent);
  const tapsRef = useRef<number[]>([]);
  const trackedRef = useRef(false);

  useEffect(() => {
    tempoRef.current = tempo;
    barRef.current = beatsPerBar;
    accentRef.current = accent;
  }, [tempo, beatsPerBar, accent]);

  const stop = useCallback(() => {
    clicksRef.current?.stop();
    setPlaying(false);
    setBeat(null);
  }, []);

  const start = useCallback(() => {
    const clicks = (clicksRef.current ??= new ClickScheduler());
    clicks.start({
      getBpm: () => tempoRef.current,
      getBeatsPerBar: () => (accentRef.current ? barRef.current : 0),
      onBeat: b => setBeat(b % barRef.current),
    });
    setPlaying(true);
    if (!trackedRef.current) {
      trackedRef.current = true;
      track('tool_use', { tool: 'metronome' });
    }
  }, []);

  const toggle = useCallback(() => (clicksRef.current?.running ? stop() : start()), [start, stop]);

  const tap = useCallback(() => {
    const now = performance.now();
    const taps = tapTempoReset(tapsRef.current, now) ? [now] : [...tapsRef.current, now].slice(-8);
    tapsRef.current = taps;
    const t = tempoFromTaps(taps);
    if (t) setTempo(clampTempo(t));
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;
      if (e.code === 'Space') {
        if (e.target instanceof HTMLButtonElement) return; // Space already "clicks" a focused button
        e.preventDefault();
        toggle();
      }
      else if (e.key === 'ArrowUp' || e.key === 'ArrowRight') { e.preventDefault(); setTempo(t => clampTempo(t + (e.shiftKey ? 10 : 1))); }
      else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') { e.preventDefault(); setTempo(t => clampTempo(t - (e.shiftKey ? 10 : 1))); }
      else if (e.key.toLowerCase() === 't') tap();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [toggle, tap]);

  useEffect(() => () => clicksRef.current?.close(), []);

  return (
    <div className="flex flex-col items-center gap-8 w-full">
      {/* Beat display */}
      <div className="flex gap-2 sm:gap-3 h-6 items-center" aria-hidden="true">
        {Array.from({ length: beatsPerBar }, (_, i) => (
          <span
            key={i}
            className={`rounded-full transition-all duration-75 ${i === 0 && accent ? 'size-5' : 'size-4'} ${beat === i ? (i === 0 && accent ? 'bg-orange-400 shadow-[0_0_16px_rgba(251,146,60,0.8)]' : 'bg-white shadow-[0_0_12px_rgba(255,255,255,0.7)]') : 'bg-white/10'}`}
          />
        ))}
      </div>

      <div className="text-center">
        <span className="text-[6rem] sm:text-[7rem] leading-none font-display text-white tracking-tighter tabular-nums" aria-live="polite">{tempo}</span>
        <p className="text-[10px] uppercase tracking-[0.2em] text-orange-400 mt-1">BPM · {tempoMarking(tempo)}</p>
      </div>

      <div className="w-full max-w-md flex items-center gap-3">
        <button onClick={() => setTempo(t => clampTempo(t - 1))} aria-label="Slower by 1 BPM" className="size-10 shrink-0 rounded-full border border-border text-white hover:bg-white/10">−</button>
        <input
          type="range"
          min={TEMPO_MIN}
          max={TEMPO_MAX}
          value={tempo}
          onChange={e => setTempo(clampTempo(Number(e.target.value)))}
          aria-label="Tempo in BPM"
          className="flex-1 accent-orange-400 h-1 cursor-pointer"
        />
        <button onClick={() => setTempo(t => clampTempo(t + 1))} aria-label="Faster by 1 BPM" className="size-10 shrink-0 rounded-full border border-border text-white hover:bg-white/10">+</button>
      </div>

      <div className="flex flex-wrap justify-center gap-2" role="group" aria-label="Tempo presets">
        {PRESETS.map(p => (
          <button
            key={p}
            onClick={() => setTempo(p)}
            aria-pressed={tempo === p}
            className={`px-3 py-1.5 rounded-full text-xs tabular-nums border transition-colors ${tempo === p ? 'border-orange-400 text-orange-300 bg-orange-500/10' : 'border-white/10 text-text-muted hover:text-white hover:bg-white/5'}`}
          >{p}</button>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-center gap-3">
        <button
          onClick={toggle}
          className={`px-10 py-4 rounded-full text-sm font-semibold tracking-widest uppercase transition-colors min-w-40 ${playing ? 'bg-orange-500 text-black hover:bg-orange-400' : 'bg-white text-black hover:bg-neutral-200'}`}
        >
          {playing ? 'Stop' : 'Start'}
        </button>
        <button onClick={tap} className="px-6 py-4 rounded-full border border-white/20 text-white text-sm tracking-widest uppercase hover:bg-white/10 touch-manipulation">
          Tap
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-4 text-xs text-text-muted uppercase tracking-widest">
        <label className="flex items-center gap-2">
          Time
          <select
            value={beatsPerBar}
            onChange={e => setBeatsPerBar(Number(e.target.value))}
            className="bg-surface border border-border rounded-lg px-2 py-1.5 text-white normal-case tracking-normal"
          >
            {METERS.map(m => <option key={m.label} value={m.beats}>{m.label}</option>)}
          </select>
        </label>
        <label className="flex items-center gap-2 cursor-pointer">
          <input type="checkbox" checked={accent} onChange={e => setAccent(e.target.checked)} className="accent-orange-400 size-4" />
          Accent beat 1
        </label>
      </div>

      <p className="text-text-muted text-xs text-center">
        Keyboard: <kbd className="text-white">Space</kbd> start/stop · <kbd className="text-white">↑</kbd> <kbd className="text-white">↓</kbd> ±1 BPM (Shift for ±10) · <kbd className="text-white">T</kbd> tap
      </p>
    </div>
  );
}
