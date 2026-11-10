// lib/challenge.ts: "challenge a friend" seeded games.
// Every non-daily game is driven by a short random seed, so it can be replayed exactly.
// A share link carries the seed (and the sharer's score); the friend who opens it
// plays the identical sequence and sees a head-to-head result.

import type { GameKind } from './share';

const SEED_RE = /^[a-z0-9]{6,12}$/;
const SEED_LENGTH = 8;
const ALPHABET = 'abcdefghijklmnopqrstuvwxyz0123456789';

export function makeSeed(rand: () => number = Math.random): string {
  let s = '';
  for (let i = 0; i < SEED_LENGTH; i++) s += ALPHABET[Math.floor(rand() * ALPHABET.length)];
  return s;
}

export function isSeed(s: unknown): s is string {
  return typeof s === 'string' && SEED_RE.test(s);
}

/**
 * Key passed to the deterministic sequence generators. The `c-` prefix keeps challenge
 * games in a separate namespace from the daily puzzle (whose key is a YYYY-MM-DD date).
 */
export const challengeKey = (seed: string) => `c-${seed}`;

export type Challenge = { seed: string; vs: number | null };

/** Read `?challenge=<seed>&vs=<score>` from a query string. Returns null if absent/invalid. */
export function parseChallenge(search: string, max: number): Challenge | null {
  const q = new URLSearchParams(search);
  const seed = q.get('challenge');
  if (!isSeed(seed)) return null;
  const raw = q.get('vs');
  const n = raw === null ? Number.NaN : Number(raw);
  const vs = Number.isFinite(n) && n >= 0 && n <= max ? Math.round(n * 100) / 100 : null;
  return { seed, vs };
}

/** In-app path that starts a challenge game for `seed`. */
export function challengePath(game: GameKind, seed: string, vs?: number | null): string {
  const q = new URLSearchParams({ challenge: seed });
  if (vs !== null && vs !== undefined) q.set('vs', vs.toFixed(2));
  return `${game === 'bpm' ? '/bpm' : '/'}?${q.toString()}`;
}

export type Verdict = { outcome: 'win' | 'lose' | 'tie'; margin: number };

export function compareScores(mine: number, theirs: number): Verdict {
  const margin = Math.round(Math.abs(mine - theirs) * 100) / 100;
  if (margin === 0) return { outcome: 'tie', margin };
  return { outcome: mine > theirs ? 'win' : 'lose', margin };
}

export function verdictText(v: Verdict): string {
  if (v.outcome === 'tie') return 'Dead heat. A perfect tie.';
  return v.outcome === 'win' ? `You won by ${v.margin.toFixed(2)}` : `You lost by ${v.margin.toFixed(2)}`;
}
