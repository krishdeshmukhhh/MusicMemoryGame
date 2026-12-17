// lib/leaderboard.ts: daily leaderboards for both games, used by the API routes.
// Each table keeps one row per device per puzzle date: the best verified score.

import type { SupabaseClient } from '@supabase/supabase-js';
import type { GameKind } from './share';

export const LEADERBOARD_TABLE: Record<GameKind, string> = { pitch: 'scores', bpm: 'bpm_scores' };

export const parseGameKind = (raw: unknown): GameKind => (raw === 'bpm' ? 'bpm' : 'pitch');

/**
 * "Top N%" for a score, given how many of today's players it beat. 1 is the best;
 * a lone player (or the only score so far) is top 1%.
 */
export function percentileFrom(total: number, beaten: number): number {
  if (total <= 1) return 1;
  return Math.max(1, Math.ceil(100 - (beaten / total) * 100));
}

type ScoreRow = { device_id: string; date_str: string; score: number; initials: string } & Record<string, unknown>;

/**
 * Upsert the row only if it beats this device's existing score for the day, then return
 * this run's percentile against everyone's best today.
 */
export async function saveDailyScore(supabase: SupabaseClient, game: GameKind, row: ScoreRow): Promise<number> {
  const table = LEADERBOARD_TABLE[game];
  const { data: existing, error: readError } = await supabase
    .from(table)
    .select('score')
    .eq('device_id', row.device_id)
    .eq('date_str', row.date_str)
    .maybeSingle();
  if (readError) throw readError;

  if (!existing || Number(existing.score) < row.score) {
    const { error } = await supabase.from(table).upsert(row, { onConflict: 'device_id,date_str' });
    if (error) throw error;
  }

  const [{ count: total }, { count: beaten }] = await Promise.all([
    supabase.from(table).select('*', { count: 'exact', head: true }).eq('date_str', row.date_str),
    supabase.from(table).select('*', { count: 'exact', head: true }).eq('date_str', row.date_str).lt('score', row.score),
  ]);
  return percentileFrom(total ?? 0, beaten ?? 0);
}
