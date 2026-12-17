"use client";

import { useEffect, useRef, useState } from 'react';
import { engine } from '@/lib/audio';
import { pressBounce } from '@/lib/anim';
import { NOTES } from '@/lib/seed';

/** Reveal highlight: `target` marks the right answer; the rest match the share-grid colours. */
export type KeyHighlight = 'target' | 'perfect' | 'octave' | 'close' | 'miss';

const KEYS = NOTES.map(note => ({ note, black: note.includes('b') }));

/** Keyboard shortcuts: home row = white keys, the row above = black keys. */
export const KEY_MAP: Record<string, string> = {
  a: 'C4', w: 'Db4', s: 'D4', e: 'Eb4', d: 'E4', f: 'F4', t: 'Gb4', g: 'G4', y: 'Ab4',
  h: 'A4', u: 'Bb4', j: 'B4', k: 'C5', o: 'Db5', l: 'D5', p: 'Eb5', ';': 'E5',
};

const HIGHLIGHT_CLASS: Record<KeyHighlight, string> = {
  target:  'ring-2 ring-white ring-inset shadow-[0_0_25px_rgba(255,255,255,0.6)] z-20 after:absolute after:inset-0 after:bg-white/40 after:content-[""]',
  perfect: 'ring-2 ring-green-500 ring-inset shadow-[0_0_20px_rgba(34,197,94,0.6)] z-20 after:absolute after:inset-0 after:bg-green-500/45 after:content-[""]',
  octave:  'ring-2 ring-blue-400 ring-inset shadow-[0_0_25px_rgba(96,165,250,0.6)] z-20 after:absolute after:inset-0 after:bg-blue-400/45 after:content-[""]',
  close:   'ring-2 ring-yellow-400 ring-inset shadow-[0_0_20px_rgba(250,204,21,0.6)] z-20 after:absolute after:inset-0 after:bg-yellow-400/45 after:content-[""]',
  miss:    'ring-2 ring-red-500 ring-inset shadow-[0_0_20px_rgba(239,68,68,0.6)] z-20 after:absolute after:inset-0 after:bg-red-500/45 after:content-[""]',
};

/** "Db4" → "D flat 4" for screen readers. */
const spokenNote = (note: string) => note.replace(/^([A-G])b/, '$1 flat ').replace(/([A-G])(\d)/, '$1 $2');
const displayName = (note: string) => note.replace(/\d/g, '').replace('b', '♭');

type Props = {
  onNoteSelected?: (note: string) => void;
  disabled?: boolean;
  highlightedNotes?: { note: string; color: KeyHighlight }[];
};

export default function Piano({ onNoteSelected, disabled = false, highlightedNotes = [] }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [pressedKeys, setPressedKeys] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (disabled) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore auto-repeat and shortcuts like Cmd+S / Ctrl+D, which would otherwise enter a note.
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
      const el = document.activeElement;
      if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) return;

      const note = KEY_MAP[e.key.toLowerCase()];
      if (!note) return;
      setPressedKeys(prev => new Set(prev).add(note));
      engine.playNote(note);
      onNoteSelected?.(note);
      pressBounce(containerRef.current?.querySelector(`[data-note="${note}"]`));
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const note = KEY_MAP[e.key.toLowerCase()];
      if (!note) return;
      setPressedKeys(prev => {
        const next = new Set(prev);
        next.delete(note);
        return next;
      });
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [disabled, onNoteSelected]);

  const press = (note: string, element: HTMLElement) => {
    if (disabled) return;
    engine.playNote(note);
    onNoteSelected?.(note);
    pressBounce(element);
  };

  return (
    <div
      ref={containerRef}
      role="group"
      aria-label="Piano keyboard, C4 to E5"
      className="relative flex justify-center w-full max-w-3xl mx-auto overflow-x-auto hide-scrollbar px-4 pb-12 pt-4 select-none"
    >
      <div className="relative flex">
        {KEYS.map(({ note, black }) => {
          const highlight = highlightedNotes.find(h => h.note === note);
          const highlightClass = highlight ? HIGHLIGHT_CLASS[highlight.color] : '';
          const isPressed = pressedKeys.has(note);

          if (!black) {
            return (
              <button
                key={note}
                data-note={note}
                disabled={disabled}
                onPointerDown={(e) => press(note, e.currentTarget)}
                // Keyboard users: Enter/Space on a focused key (pointerdown doesn't fire for those).
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); press(note, e.currentTarget); } }}
                style={{ width: 'min(56px, calc(10vw - 4px))', height: 'min(180px, 45vw)' }}
                className={`flex-shrink-0 ${isPressed ? 'bg-primary/30 scale-y-[0.98]' : 'bg-[#f2ece0] hover:bg-[#fffaf2]'} active:bg-primary/30 active:scale-y-[0.98] origin-top rounded-b-md mx-[1px] relative cursor-pointer disabled:cursor-default shadow-sm border border-black/10 transition-colors overflow-hidden flex flex-col justify-end items-center pb-2 sm:pb-3 touch-manipulation focus-visible:outline-2 focus-visible:outline-purple-400 ${highlightClass}`}
                aria-label={spokenNote(note)}
              >
                <span className="text-black/30 font-bold text-[10px] sm:text-xs font-sans pointer-events-none select-none">{displayName(note)}</span>
              </button>
            );
          }
          // Black keys sit in a zero-width wrapper, centred on the gap between white keys.
          return (
            <div key={note} className="w-0 z-10 relative">
              <button
                data-note={note}
                disabled={disabled}
                onPointerDown={(e) => press(note, e.currentTarget)}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); press(note, e.currentTarget); } }}
                style={{
                  width: 'min(32px, calc(6vw - 2px))',
                  height: 'min(110px, 28vw)',
                  left: 'calc(-0.5 * min(32px, calc(6vw - 2px)))',
                }}
                className={`absolute top-0 ${isPressed ? 'bg-[#3a3630] scale-y-[0.98]' : 'bg-[#1a1814] hover:bg-[#2a2620]'} active:scale-y-[0.98] origin-top rounded-b-sm shadow-md cursor-pointer disabled:cursor-default transition-colors overflow-hidden flex flex-col justify-end items-center pb-2 touch-manipulation focus-visible:outline-2 focus-visible:outline-purple-400 ${highlightClass}`}
                aria-label={spokenNote(note)}
              >
                <span className="text-white/30 font-bold text-[8px] sm:text-[10px] font-sans pointer-events-none select-none">{displayName(note)}</span>
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
