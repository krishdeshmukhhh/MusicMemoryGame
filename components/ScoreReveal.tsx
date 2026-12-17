"use client";

import { useEffect, useRef, useState } from 'react';
import { gradeNote, scoreNote, scoreRound, NOTES_PER_ROUND } from '@/lib/seed';
import { engine } from '@/lib/audio';
import { animateNumber } from '@/lib/anim';
import Piano, { type KeyHighlight } from './Piano';

interface ScoreRevealProps {
  correctSequence: string[];
  playerSequence: string[];
  isLastRound?: boolean;
  onComplete: () => void;
}

const GRADE_LABEL = { perfect: 'Exact', octave: 'Octave', close: 'Close', miss: 'Miss' } as const;

const QUIPS = {
  perfect: [
    "Virtuoso.",
    "Flawless execution.",
    "Perfect pitch.",
    "Robot, is that you?",
    "Did you compose this?",
    "Absolute recall.",
    "Savant behavior.",
    "Your ears don't miss.",
    "Pitch perfect. Literally.",
    "Mozart is shaking.",
    "That was surgical.",
    "No notes. Literally.",
  ],

  great: [
    "Great ear.",
    "Almost perfect.",
    "Solid performance.",
    "Very well done.",
    "Just a hair off.",
    "You clearly practice.",
    "Strong musical memory.",
    "One semitone away from god.",
    "Close enough to hurt.",
    "Your ear is well-trained.",
    "Nearly untouchable.",
    "Room to be perfect.",
  ],

  good: [
    "Not bad at all.",
    "You're getting it.",
    "Above average.",
    "Fairly accurate.",
    "Decent relative pitch.",
    "Better than most.",
    "Your brain held on.",
    "Respectable.",
    "The melody stayed with you.",
    "Passing grade.",
    "More right than wrong.",
    "You've got something here.",
  ],

  poor: [
    "Needs practice.",
    "A bit off.",
    "Keep trying.",
    "Tough one.",
    "The notes had other plans.",
    "Close-ish.",
    "Your memory faded fast.",
    "Transposed to a different key... entirely.",
    "Room for improvement is an understatement.",
    "The spirit was there.",
    "You heard something.",
    "At least you finished.",
  ],

  terrible: [
    "Are your speakers on?",
    "Tone deaf?",
    "Ouch.",
    "Did you even try?",
    "That was a different song.",
    "The melody called. You didn't answer.",
    "You invented a new key.",
    "This one stays between us.",
    "Beethoven is crying. He can finally hear.",
    "That was... ambitious.",
    "Bold choices across the board.",
    "The notes were suggestions, apparently.",
    "Try turning it off and on again.",
    "We all start somewhere.",
  ],
};

const wait = (ms: number) => new Promise(r => setTimeout(r, ms));

export default function ScoreReveal({ correctSequence, playerSequence, isLastRound = false, onComplete }: ScoreRevealProps) {
  const [highlights, setHighlights] = useState<{ note: string; color: KeyHighlight }[]>([]);
  const [currentScore, setCurrentScore] = useState(0);
  const [revealed, setRevealed] = useState<string[]>([]);
  const [isRevealing, setIsRevealing] = useState(true);
  const [quip, setQuip] = useState('');
  const scoreRef = useRef(0);

  useEffect(() => {
    let alive = true;
    let cancelTween = () => {};

    const playReveal = async () => {
      let total = 0;
      await wait(1000);

      for (let i = 0; i < NOTES_PER_ROUND; i++) {
        if (!alive) return;
        const correct = correctSequence[i];
        const player = playerSequence[i];

        setHighlights([{ note: correct, color: 'target' }]);
        engine.playNote(correct, '8n');
        await wait(600);
        if (!alive) return;

        // Same grading as the results grid and share emoji, so colours always agree.
        const grade = gradeNote(player, correct);
        setHighlights(grade === 'perfect'
          ? [{ note: correct, color: 'perfect' }]
          : [{ note: correct, color: 'target' }, { note: player, color: grade }]);
        setRevealed(prev => [...prev, grade]);
        engine.playNote(player, '8n');

        total += scoreNote(player, correct);
        cancelTween();
        cancelTween = animateNumber(scoreRef.current, total, 800, v => {
          if (!alive) return;
          scoreRef.current = v;
          setCurrentScore(Math.round(v * 100) / 100);
        });

        await wait(1000);
        if (alive) setHighlights([]);
        await wait(200);
      }

      if (!alive) return;
      let category: keyof typeof QUIPS = 'terrible';
      if (total >= 9.5) category = 'perfect';
      else if (total >= 8.5) category = 'great';
      else if (total >= 7.0) category = 'good';
      else if (total >= 5.0) category = 'poor';
      const options = QUIPS[category];
      setQuip(options[Math.floor(Math.random() * options.length)]);
      setIsRevealing(false);
    };

    playReveal();
    return () => { alive = false; cancelTween(); };
    // Runs once per mounted round; the sequences never change while it is mounted.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const finalScore = scoreRound(playerSequence, correctSequence);

  return (
    <div className="flex flex-col items-center gap-8 w-full animate-in fade-in zoom-in duration-700">
      <div className="flex items-center justify-center flex-col">
        <h3 className="text-text-muted text-sm uppercase tracking-widest mb-2 font-display">Score</h3>
        <h2 className="text-6xl text-white font-display pb-2 tabular-nums">
          {(isRevealing ? currentScore : finalScore).toFixed(2)} <span className="text-2xl text-text-faint">/ 10</span>
        </h2>
        <div className="flex gap-1.5 h-4 mb-3" aria-hidden="true">
          {Array.from({ length: NOTES_PER_ROUND }, (_, i) => (
            <span
              key={i}
              className={`size-3 rounded-[3px] transition-colors duration-300 ${revealed[i] ? '' : 'bg-white/10'}`}
              style={revealed[i] ? { backgroundColor: `var(--grade-${revealed[i]})` } : undefined}
            />
          ))}
        </div>
        <div className="h-6 flex items-center justify-center">
          {!isRevealing && (
            <p className="text-text-muted uppercase tracking-[0.2em] text-xs animate-in fade-in slide-in-from-bottom-2">{quip}</p>
          )}
        </div>
        {/* One announcement per round for screen readers, not one per animation frame. */}
        <p className="sr-only" aria-live="polite">
          {!isRevealing && `Round score ${finalScore.toFixed(2)} out of 10. ${revealed.map((g, i) => `Note ${i + 1}: ${GRADE_LABEL[g as keyof typeof GRADE_LABEL]}`).join('. ')}`}
        </p>
      </div>

      <div className="w-full pointer-events-none scale-90 sm:scale-100">
        <Piano disabled highlightedNotes={highlights} />
      </div>

      <div className="mt-4 h-12 flex items-center justify-center">
        {!isRevealing && (
          <button
            autoFocus
            onClick={onComplete}
            className="px-10 py-3 rounded-full border border-border text-white hover:bg-white hover:text-black transition-colors text-sm font-semibold tracking-widest uppercase animate-in fade-in zoom-in-95 focus:outline-none focus:ring-2 focus:ring-white/50 focus:bg-white focus:text-black"
          >
            {isLastRound ? 'See Results' : 'Next Round'}
          </button>
        )}
      </div>
    </div>
  );
}
