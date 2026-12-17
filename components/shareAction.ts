"use client";

import { track } from '@vercel/analytics';
import { buildShareText, shareResult, type ShareParams } from '@/lib/share';
import { showToast } from '@/components/Toast';

/** Share a result (native sheet on touch, clipboard elsewhere), toast the outcome, and track it. */
export async function shareWithToast(params: ShareParams | null, source: string) {
  if (!params) return;
  const outcome = await shareResult(buildShareText(params));
  if (outcome === 'copied') showToast(params.seed && !params.daily ? 'Challenge link copied. Send it to a friend!' : 'Result copied. Paste it anywhere!');
  if (outcome === 'failed') showToast('Couldn’t share. Try again.', 'error');
  if (outcome === 'shared' || outcome === 'copied') {
    track('share', { game: params.game, source, method: outcome, challenge: !params.daily && !!params.seed });
  }
}
