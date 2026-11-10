"use client";

import { useCallback, useEffect, useRef, useState } from 'react';
import { track } from '@vercel/analytics';
import {
  PITCH_CLASSES, PITCH_CLASS_KEYS, PITCH_CLASS_LABEL, TEST_LENGTH,
  gradeTestGuess, makeTestNotes, midiToFrequency, midiToPitchClass, testVerdict,
  type PitchClass, type TestGrade,
} from '@/lib/pitch-test';

type Answer = { midi: number; guess: PitchClass; grade: TestGrade; points: number };
type Phase = 'intro' | 'question' | 'feedback' | 'done';

const GRADE_STYLE: Record<TestGrade, string> = {
  exact: 'bg-green-500/20 text-green-300 border-green-500/40',
  close: 'bg-yellow-500/20 text-yellow-300 border-yellow-500/40',
  miss: 'bg-red-500/20 text-red-300 border-red-500/40',
};

/** Lazily create/resume the AudioContext (call from a user gesture on iOS). */
function getContext(ref: { current: AudioContext | null }) {
  const ctx = (ref.current ??= new AudioContext());
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

/** A soft piano-like tone: a few decaying harmonics, no external audio library. */
function playTone(ctx: AudioContext, midi: number) {
  const f = midiToFrequency(midi);
  const now = ctx.currentTime;
  const out = ctx.createGain();
  out.gain.setValueAtTime(0.0001, now);
  out.gain.exponentialRampToValueAtTime(0.35, now + 0.015);
  out.gain.exponentialRampToValueAtTime(0.0001, now + 1.6);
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
    osc.stop(now + 1.7);
  });
}

// Absolute pitch screener for /tools/perfect-pitch-test. Ten notes, no reference tone;
// the player names each note's pitch class. Rules live in lib/pitch-test.ts.
export default function PerfectPitchTest() {
  const [phase, setPhase] = useState<Phase>('intro');
  const [notes, setNotes] = useState<number[]>([]);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const ctxRef = useRef<AudioContext | null>(null);

  const audio = () => getContext(ctxRef);

  const play = useCallback((midi: number | undefined) => {
    if (midi === undefined) return;
    playTone(getContext(ctxRef), midi);
  }, []);

  const begin = () => {
    const fresh = makeTestNotes();
    setNotes(fresh);
    setAnswers([]);
    setIndex(0);
    setPhase('question');
    // A short delay so the click and the first note don't overlap.
    audio();
    setTimeout(() => play(fresh[0]), 250);
    track('tool_use', { tool: 'perfect-pitch-test' });
  };

  const answer = useCallback((guess: PitchClass) => {
    if (phase !== 'question') return;
    const midi = notes[index];
    const { grade, points } = gradeTestGuess(midiToPitchClass(midi), guess);
    setAnswers(prev => [...prev, { midi, guess, grade, points }]);
    setPhase('feedback');
  }, [phase, notes, index]);

  const next = useCallback(() => {
    if (index + 1 >= TEST_LENGTH) {
      setPhase('done');
      return;
    }
    setIndex(index + 1);
    setPhase('question');
    setTimeout(() => play(notes[index + 1]), 150);
  }, [index, notes, play]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
      if (phase === 'question') {
        const pc = PITCH_CLASS_KEYS[e.key.toLowerCase()];
        if (pc) answer(pc);
        else if (e.key.toLowerCase() === 'r') play(notes[index]);
      } else if (phase === 'feedback' && (e.key === 'Enter' || e.code === 'Space')) {
        if (e.target instanceof HTMLButtonElement) return;
        e.preventDefault();
        next();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, answer, next, play, notes, index]);

  useEffect(() => () => { void ctxRef.current?.close(); }, []);

  const exact = answers.filter(a => a.grade === 'exact').length;
  const points = answers.reduce((s, a) => s + a.points, 0);
  const last = answers[answers.length - 1];

  if (phase === 'intro') {
    return (
      <div className="flex flex-col items-center gap-6 text-center">
        <p className="text-[#a0a0a0] max-w-md">
          You&apos;ll hear {TEST_LENGTH} single notes from three octaves, with no reference tone. Name each one.
          Use headphones and a quiet room. It takes about two minutes.
        </p>
        <button onClick={begin} className="px-10 py-4 rounded-full bg-white text-black font-semibold tracking-widest uppercase hover:bg-neutral-200 active:scale-[0.98] transition-all text-sm">
          Start the test
        </button>
      </div>
    );
  }

  if (phase === 'done') {
    const verdict = testVerdict(exact);
    return (
      <div className="flex flex-col items-center gap-6 text-center" aria-live="polite">
        <span className="text-[10px] uppercase tracking-[0.2em] text-text-muted">Your result</span>
        <div className="flex items-baseline gap-2">
          <span className="text-[6rem] leading-none font-display text-white tracking-tighter tabular-nums">{exact}</span>
          <span className="text-3xl text-text-faint font-display">/ {TEST_LENGTH}</span>
        </div>
        <p className="text-text-muted text-xs uppercase tracking-widest">exact · {points.toFixed(1)} points with near misses</p>
        <h2 className="text-2xl font-display text-white">{verdict.title}</h2>
        <p className="text-[#a0a0a0] max-w-md text-sm leading-relaxed">{verdict.body}</p>
        <div className="flex flex-wrap justify-center gap-2 max-w-md" aria-label="Your answers">
          {answers.map((a, i) => (
            <span key={i} className={`px-2.5 py-1 rounded-lg border text-xs ${GRADE_STYLE[a.grade]}`}>
              {PITCH_CLASS_LABEL[midiToPitchClass(a.midi)]}{a.grade !== 'exact' ? ` (you: ${PITCH_CLASS_LABEL[a.guess]})` : ''}
            </span>
          ))}
        </div>
        <button onClick={begin} className="px-8 py-3 rounded-full border border-white/20 text-white text-xs tracking-widest uppercase hover:bg-white/10">
          Take it again
        </button>
      </div>
    );
  }

  const current = notes[index];
  return (
    <div className="flex flex-col items-center gap-8 w-full">
      <div className="flex items-center gap-4">
        <span className="text-[10px] uppercase tracking-[0.2em] text-text-muted tabular-nums">Note {index + 1} of {TEST_LENGTH}</span>
        <button onClick={() => play(current)} className="text-[10px] uppercase tracking-[0.2em] text-purple-300 hover:text-white">
          ↻ Replay (R)
        </button>
      </div>

      <div className="h-16 flex items-center" aria-live="polite">
        {phase === 'feedback' && last ? (
          <div className="text-center">
            <p className={`inline-block px-4 py-1.5 rounded-full border text-sm ${GRADE_STYLE[last.grade]}`}>
              {last.grade === 'exact' ? 'Correct' : last.grade === 'close' ? 'One semitone off' : 'Not quite'}
              {' · '}it was <strong>{PITCH_CLASS_LABEL[midiToPitchClass(last.midi)]}</strong>
            </p>
          </div>
        ) : (
          <p className="text-white font-display text-2xl">Which note is this?</p>
        )}
      </div>

      <div className="grid grid-cols-4 sm:grid-cols-6 gap-2 w-full max-w-xl" role="group" aria-label="Note names">
        {PITCH_CLASSES.map(pc => {
          const black = pc.includes('b');
          const isAnswer = phase === 'feedback' && last && midiToPitchClass(last.midi) === pc;
          const isWrongGuess = phase === 'feedback' && last && last.guess === pc && last.grade !== 'exact';
          return (
            <button
              key={pc}
              onClick={() => answer(pc)}
              disabled={phase !== 'question'}
              className={`py-4 rounded-xl border text-sm transition-colors disabled:cursor-default ${
                isAnswer ? 'border-green-400 bg-green-500/20 text-white'
                : isWrongGuess ? 'border-red-400 bg-red-500/15 text-white'
                : black ? 'border-white/10 bg-black text-white/80 hover:bg-white/10' : 'border-white/10 bg-white/5 text-white hover:bg-white/15'
              }`}
            >
              {PITCH_CLASS_LABEL[pc]}
            </button>
          );
        })}
      </div>

      {phase === 'feedback' ? (
        <button autoFocus onClick={next} className="px-10 py-3 rounded-full bg-white text-black font-semibold tracking-widest uppercase hover:bg-neutral-200 text-xs">
          {index + 1 >= TEST_LENGTH ? 'See result' : 'Next note'}
        </button>
      ) : (
        <p className="text-text-muted text-xs text-center hidden sm:block">
          Keyboard: <kbd className="text-white">a w s e d f t g y h u j</kbd> = C to B, <kbd className="text-white">R</kbd> replay
        </p>
      )}
    </div>
  );
}
