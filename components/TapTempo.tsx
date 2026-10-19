"use client";

import { useCallback, useEffect, useRef, useState } from 'react';
import { track } from '@vercel/analytics';
import { noteLengthsMs, tapTempoReset, tempoFromTaps, tempoMarking } from '@/lib/bpm';

const TEMPO_MIN = 20;
const TEMPO_MAX = 300;
const clampTempo = (n: number) => Math.max(TEMPO_MIN, Math.min(TEMPO_MAX, Math.round(n)));

// Tap tempo + metronome for /tools/tap-tempo. Same Web Audio click and lookahead scheduler as
// hooks/useBpmGame.ts, kept separate so the tool page doesn't pull in the game.
export default function TapTempo() {
  const [taps, setTaps] = useState<number[]>([]);
  const [tempo, setTempo] = useState(120);
  const [playing, setPlaying] = useState(false);
  const [pulseKey, setPulseKey] = useState(0);

  const tapsRef     = useRef<number[]>([]);
  const tempoRef    = useRef(120);
  const ctxRef      = useRef<AudioContext | null>(null);
  const timerRef    = useRef<ReturnType<typeof setInterval> | null>(null);
  const nextBeatRef = useRef(0);
  const trackedRef  = useRef(false);

  useEffect(() => { tempoRef.current = tempo; }, [tempo]);

  const measured = tempoFromTaps(taps);

  const tap = useCallback(() => {
    const now = performance.now();
    const next = tapTempoReset(tapsRef.current, now) ? [now] : [...tapsRef.current, now].slice(-32);
    tapsRef.current = next;
    setTaps(next);
    setPulseKey(k => k + 1);
    const t = tempoFromTaps(next);
    if (t) setTempo(clampTempo(t));
    if (next.length === 4 && !trackedRef.current) {
      trackedRef.current = true;
      track('tool_use', { tool: 'tap-tempo' });
    }
  }, []);

  const reset = () => {
    tapsRef.current = [];
    setTaps([]);
  };

  const stop = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = null;
    setPlaying(false);
  }, []);

  const start = async () => {
    const ctx = ctxRef.current ?? new AudioContext();
    ctxRef.current = ctx;
    await ctx.resume();
    nextBeatRef.current = ctx.currentTime + 0.05;
    timerRef.current = setInterval(() => {
      while (nextBeatRef.current < ctx.currentTime + 0.15) {
        const time = nextBeatRef.current;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.frequency.value = 1000;
        gain.gain.setValueAtTime(1, time);
        gain.gain.exponentialRampToValueAtTime(0.001, time + 0.05);
        osc.start(time);
        osc.stop(time + 0.05);
        setTimeout(() => setPulseKey(k => k + 1), Math.max(0, (time - ctx.currentTime) * 1000));
        nextBeatRef.current += 60 / tempoRef.current;
      }
    }, 25);
    setPlaying(true);
  };

  // Keyboard: space / enter / T taps, unless the tempo input has focus.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLButtonElement) return;
      if (e.code === 'Space' || e.key === 'Enter' || e.key.toLowerCase() === 't') {
        e.preventDefault();
        tap();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [tap]);

  useEffect(() => () => {
    if (timerRef.current) clearInterval(timerRef.current);
    ctxRef.current?.close();
  }, []);

  return (
    <div className="flex flex-col items-center gap-8 w-full">
      <button
        onPointerDown={(e) => { e.preventDefault(); tap(); }}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tap(); } }}
        aria-label="Tap the beat"
        className="relative flex flex-col items-center justify-center size-56 sm:size-64 rounded-full border border-orange-500/30 bg-black/40 select-none touch-manipulation active:scale-[0.97] transition-transform focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-400/60"
      >
        {pulseKey > 0 && (
          <span
            key={pulseKey}
            className="absolute inset-0 rounded-full border border-orange-400/40 pointer-events-none"
            style={{ animation: 'bpm-ring 0.55s ease-out both' }}
          />
        )}
        <span className="text-[10px] uppercase tracking-[0.2em] text-text-muted mb-2">
          {taps.length === 0 ? 'Tap here' : `${taps.length} tap${taps.length === 1 ? '' : 's'}`}
        </span>
        <span className="text-[5.5rem] leading-none font-display text-white tracking-tighter tabular-nums" aria-live="polite">
          {measured ? Math.round(measured) : '—'}
        </span>
        <span className="text-[10px] uppercase tracking-[0.2em] text-orange-400 mt-2">
          {measured ? `${measured.toFixed(1)} BPM · ${tempoMarking(measured)}` : 'BPM'}
        </span>
      </button>

      <p className="text-text-muted text-xs text-center">
        Tap at least 4 times. Keyboard: <kbd className="text-white">Space</kbd>, <kbd className="text-white">Enter</kbd> or <kbd className="text-white">T</kbd>.
        Pause for 2 seconds to start over.
      </p>

      <div className="flex flex-wrap items-center justify-center gap-3">
        <button onClick={() => setTempo(t => clampTempo(t - 1))} aria-label="Slower" className="size-10 rounded-full border border-border text-white hover:bg-white/10">−</button>
        <label className="flex items-center gap-2 text-text-muted text-xs uppercase tracking-widest">
          <input
            type="number"
            min={TEMPO_MIN}
            max={TEMPO_MAX}
            value={tempo}
            onChange={(e) => { const n = Number(e.target.value); if (Number.isFinite(n) && n > 0) setTempo(clampTempo(n)); }}
            className="w-20 bg-surface border border-border rounded-xl px-3 py-2 text-white text-center text-lg tabular-nums"
            aria-label="Metronome tempo in BPM"
          />
          BPM
        </label>
        <button onClick={() => setTempo(t => clampTempo(t + 1))} aria-label="Faster" className="size-10 rounded-full border border-border text-white hover:bg-white/10">+</button>
        <button
          onClick={() => (playing ? stop() : start())}
          className={`px-6 py-2.5 rounded-full text-sm font-semibold tracking-widest uppercase transition-colors ${playing ? 'bg-orange-500 text-black hover:bg-orange-400' : 'bg-white text-black hover:bg-neutral-200'}`}
        >
          {playing ? 'Stop' : 'Metronome'}
        </button>
        <button onClick={reset} disabled={taps.length === 0} className="text-text-muted hover:text-white disabled:opacity-30 text-xs tracking-widest uppercase px-2">
          Reset
        </button>
      </div>

      <div className="w-full max-w-md">
        <h2 className="text-[10px] uppercase tracking-[0.2em] text-text-muted mb-3 text-center">Note lengths at {tempo} BPM</h2>
        <div className="grid grid-cols-3 gap-2">
          {noteLengthsMs(tempo).map(n => (
            <div key={n.label} className="rounded-xl bg-white/5 border border-white/10 px-3 py-2 text-center">
              <div className="text-[10px] text-text-muted uppercase tracking-wider">{n.label}</div>
              <div className="text-white tabular-nums text-sm">{n.ms} ms</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
