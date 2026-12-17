"use client";

import { useCallback, useEffect, useRef, useState } from 'react';
import { track } from '@vercel/analytics';
import {
  LEVEL_INTERVALS, accuracy, intervalBySemitones, makeQuestion, questionNotes,
  type Direction, type Level, type Question,
} from '@/lib/intervals';
import { getAudioContext, playPianoTone } from '@/lib/piano-tone';

const LEVELS: { id: Level; label: string }[] = [
  { id: 'easy', label: 'Easy' },
  { id: 'medium', label: 'Medium' },
  { id: 'hard', label: 'All 12' },
];
const DIRECTIONS: { id: Direction; label: string }[] = [
  { id: 'up', label: 'Ascending' },
  { id: 'down', label: 'Descending' },
  { id: 'harmonic', label: 'Together' },
];

type Feedback = { guess: number; correct: boolean } | null;

// Interval ear trainer for /tools/interval-trainer. Endless questions; rules in lib/intervals.ts.
export default function IntervalTrainer() {
  const [level, setLevel] = useState<Level>('easy');
  const [dirs, setDirs] = useState<Direction[]>(['up']);
  const [q, setQ] = useState<Question | null>(null);
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [correct, setCorrect] = useState(0);
  const [total, setTotal] = useState(0);
  const [streak, setStreak] = useState(0);
  const [best, setBest] = useState(0);
  const ctxRef = useRef<AudioContext | null>(null);
  const tracked = useRef(false);

  const play = useCallback((question: Question | null) => {
    if (!question) return;
    const ctx = getAudioContext(ctxRef);
    const [a, b] = questionNotes(question);
    if (question.direction === 'harmonic') {
      playPianoTone(ctx, a, 0.05, 1.8, 0.25);
      playPianoTone(ctx, b, 0.05, 1.8, 0.25);
    } else {
      playPianoTone(ctx, a, 0.05, 1.1);
      playPianoTone(ctx, b, 0.75, 1.4);
    }
  }, []);

  const next = useCallback((prev: Question | null, lvl = level, d = dirs) => {
    const fresh = makeQuestion(LEVEL_INTERVALS[lvl], d, prev);
    setQ(fresh);
    setFeedback(null);
    play(fresh);
  }, [level, dirs, play]);

  const begin = () => {
    getAudioContext(ctxRef);
    next(null);
    if (!tracked.current) {
      tracked.current = true;
      track('tool_use', { tool: 'interval-trainer' });
    }
  };

  const answer = useCallback((semitones: number) => {
    if (!q || feedback) return;
    const ok = semitones === q.semitones;
    setFeedback({ guess: semitones, correct: ok });
    setTotal(t => t + 1);
    if (ok) {
      setCorrect(c => c + 1);
      const s = streak + 1;
      setStreak(s);
      setBest(b => Math.max(b, s));
    } else {
      setStreak(0);
    }
  }, [q, feedback, streak]);

  // Changing the settings restarts the question pool but keeps the score.
  const changeLevel = (l: Level) => {
    setLevel(l);
    if (q) next(null, l, dirs);
  };
  const toggleDir = (d: Direction) => {
    const nextDirs = dirs.includes(d) ? dirs.filter(x => x !== d) : [...dirs, d];
    if (nextDirs.length === 0) return;
    setDirs(nextDirs);
    if (q) next(null, level, nextDirs);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey || !q) return;
      if (e.key.toLowerCase() === 'r') play(q);
      else if (feedback && (e.key === 'Enter' || e.code === 'Space')) {
        if (e.target instanceof HTMLButtonElement) return;
        e.preventDefault();
        next(q);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [q, feedback, play, next]);

  useEffect(() => () => { void ctxRef.current?.close(); }, []);

  const target = q ? intervalBySemitones(q.semitones) : undefined;
  const chip = (active: boolean) =>
    `px-4 py-2 rounded-full border text-xs uppercase tracking-widest transition-colors ${
      active ? 'border-purple-400 bg-purple-500/15 text-white' : 'border-white/10 text-text-muted hover:text-white'
    }`;

  return (
    <div className="flex flex-col items-center gap-8 w-full">
      <div className="flex flex-col items-center gap-3">
        <div className="flex flex-wrap justify-center gap-2" role="radiogroup" aria-label="Difficulty">
          {LEVELS.map(l => (
            <button key={l.id} role="radio" aria-checked={level === l.id} onClick={() => changeLevel(l.id)} className={chip(level === l.id)}>
              {l.label}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap justify-center gap-2" role="group" aria-label="Direction">
          {DIRECTIONS.map(d => (
            <button key={d.id} aria-pressed={dirs.includes(d.id)} onClick={() => toggleDir(d.id)} className={chip(dirs.includes(d.id))}>
              {d.label}
            </button>
          ))}
        </div>
      </div>

      {!q ? (
        <button onClick={begin} className="px-10 py-4 rounded-full bg-white text-black font-semibold tracking-widest uppercase hover:bg-neutral-200 active:scale-[0.98] transition-all text-sm">
          Start training
        </button>
      ) : (
        <>
          <div className="flex items-center gap-6 text-[10px] uppercase tracking-[0.2em] text-text-muted tabular-nums">
            <span>{correct}/{total} · {accuracy(correct, total)}%</span>
            <span>Streak {streak}</span>
            <span>Best {best}</span>
            <button onClick={() => play(q)} className="text-purple-300 hover:text-white uppercase tracking-[0.2em]">↻ Replay (R)</button>
          </div>

          <div className="min-h-16 flex items-center text-center" aria-live="polite">
            {feedback && target ? (
              <p className={`px-4 py-2 rounded-2xl border text-sm ${feedback.correct ? 'bg-green-500/20 text-green-200 border-green-500/40' : 'bg-red-500/15 text-red-200 border-red-500/40'}`}>
                {feedback.correct ? 'Correct: ' : 'It was a '}<strong>{target.name}</strong>
                <span className="block text-xs opacity-80 mt-0.5">Think: {target.song}</span>
              </p>
            ) : (
              <p className="text-white font-display text-2xl">Which interval is this?</p>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 w-full max-w-xl" role="group" aria-label="Intervals">
            {LEVEL_INTERVALS[level].map(s => {
              const iv = intervalBySemitones(s)!;
              const isAnswer = feedback && s === q.semitones;
              const isWrong = feedback && !feedback.correct && feedback.guess === s;
              return (
                <button
                  key={s}
                  onClick={() => answer(s)}
                  disabled={!!feedback}
                  className={`py-3 rounded-xl border text-sm transition-colors disabled:cursor-default ${
                    isAnswer ? 'border-green-400 bg-green-500/20 text-white'
                    : isWrong ? 'border-red-400 bg-red-500/15 text-white'
                    : 'border-white/10 bg-white/5 text-white hover:bg-white/15'
                  }`}
                >
                  <span className="block font-display">{iv.short}</span>
                  <span className="block text-[11px] text-text-muted">{iv.name}</span>
                </button>
              );
            })}
          </div>

          {feedback && (
            <button autoFocus onClick={() => next(q)} className="px-10 py-3 rounded-full bg-white text-black font-semibold tracking-widest uppercase hover:bg-neutral-200 text-xs">
              Next interval
            </button>
          )}
        </>
      )}
    </div>
  );
}
