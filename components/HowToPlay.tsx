"use client";

import { useEffect, useRef } from 'react';
import { Ear, Hand, Trophy } from 'lucide-react';
import { BTN_PRIMARY, BTN_TEXT } from '@/components/ui';

type Game = 'pitch' | 'bpm';

const STEPS: Record<Game, { icon: typeof Ear; title: string; body: string }[]> = {
  pitch: [
    { icon: Ear, title: 'Listen', body: 'Four piano notes play once. No replays, so listen closely.' },
    { icon: Hand, title: 'Play it back', body: 'Tap the notes in order on the piano, or use your keyboard (A to ;). Made a mistake? Undo or Backspace.' },
    { icon: Trophy, title: 'Score', body: 'Exact notes earn 2.5 points. Octaves, 5ths, 4ths and near misses earn partial credit. 5 rounds, 50 points max.' },
  ],
  bpm: [
    { icon: Ear, title: 'Listen', body: 'A metronome clicks at a mystery tempo for 4 seconds.' },
    { icon: Hand, title: 'Match it', body: 'Tap along to the beat or drag the slider. You can preview your guess, and replay the original once.' },
    { icon: Trophy, title: 'Score', body: 'Within 3% is Perfect (4 points). Further off scores less. 5 rounds, 20 points max.' },
  ],
};

/** Storage key that records a player has seen the intro for a game. */
export const HELP_SEEN_KEY: Record<Game, string> = { pitch: 'pitchd_seen_help', bpm: 'bpm_seen_help' };

/**
 * Three-step intro. Shown automatically the first time a player presses Start (so returning
 * players never see it), and on demand from the "?" button. Its Start button is a user
 * gesture, so audio can initialise from it.
 */
export default function HowToPlay({ game, open, onClose, onStart }: {
  game: Game;
  open: boolean;
  onClose: () => void;
  onStart?: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  const accent = game === 'bpm' ? 'text-orange-400 bg-orange-500/10' : 'text-purple-300 bg-purple-500/10';

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
      aria-labelledby="how-to-play-title"
      className="m-auto w-[min(92vw,400px)] rounded-3xl border border-white/10 bg-[#0a0a0a] p-0 text-text shadow-2xl backdrop:bg-black/70 backdrop:backdrop-blur-sm open:animate-in open:fade-in open:zoom-in-95"
    >
      <div className="p-8">
        <h2 id="how-to-play-title" className="text-3xl font-display text-white tracking-tighter mb-6">
          How to play {game === 'bpm' ? 'bpm.' : 'pitchd.'}
        </h2>
        <ol className="flex flex-col gap-5 mb-8">
          {STEPS[game].map(({ icon: Icon, title, body }, i) => (
            <li key={title} className="flex gap-4">
              <span className={`shrink-0 size-10 rounded-full flex items-center justify-center ${accent}`} aria-hidden="true">
                <Icon className="size-4" />
              </span>
              <div>
                <h3 className="text-white font-display text-base leading-tight mb-1">
                  <span className="text-text-muted mr-1.5">{i + 1}.</span>{title}
                </h3>
                <p className="text-[#a0a0a0] text-sm leading-relaxed">{body}</p>
              </div>
            </li>
          ))}
        </ol>
        <p className="text-text-muted text-xs leading-relaxed mb-6">
          The <span className="text-white">Daily</span> is the same puzzle for everyone and can be played once a day.
          {game === 'bpm' ? ' Practice' : ' Endless'} is unlimited, and any game can be sent to a friend as a challenge.
        </p>
        {onStart ? (
          <div className="flex flex-col gap-3">
            <button autoFocus onClick={onStart} className={`${BTN_PRIMARY} w-full py-4 text-sm`}>Start</button>
            <button onClick={onClose} className={`${BTN_TEXT} text-center`}>Not now</button>
          </div>
        ) : (
          <button autoFocus onClick={onClose} className={`${BTN_PRIMARY} w-full py-4 text-sm`}>Got it</button>
        )}
      </div>
    </dialog>
  );
}
