"use client";

import { useCallback, useEffect, useRef, useState } from 'react';
import { track } from '@vercel/analytics';
import { engine } from '@/lib/audio';
import { getSequenceForRound, scoreRound, totalScore, ROUNDS_PER_GAME, NOTES_PER_ROUND } from '@/lib/seed';
import { getDailyDateString, liveStreak, nextStreak } from '@/lib/daily';
import { encodePitchGrid, type ShareParams } from '@/lib/share';
import { challengeKey, makeSeed } from '@/lib/challenge';
import { ARCHIVE_KEY, isArchiveDate, recordArchiveScore, type ArchiveScores } from '@/lib/archive';
import { getDeviceId, readJSON, readNumber, readString, writeJSON, writeString } from '@/lib/storage';
import { showToast } from '@/components/Toast';

export type GameState = 'home' | 'listen' | 'play' | 'reveal' | 'results';
/** archive = a past daily replayed (lib/archive.ts): no streak, no leaderboard. */
export type PlayMode = 'daily' | 'endless' | 'archive';
export type RoundRecord = { correct: string[]; player: string[] };
export type PitchDailyResult = { date: string; total: number; grid: string; percentile?: number | null };
export type LocalStats = { gamesPlayed: number; maxStreak: number; scoreHistory: number[] };

const EMPTY_STATS: LocalStats = { gamesPlayed: 0, maxStreak: 0, scoreHistory: [] };

/**
 * The pitch game: 5 rounds of listen → play → reveal, then results.
 * Daily games use today's shared sequence; endless games use a random seed, so any
 * endless game can be shared as a challenge and replayed note-for-note by a friend.
 * Archive games replay a past daily from its date key.
 */
export function usePitchGame() {
  const [gameState, setGameState] = useState<GameState>('home');
  const [playMode, setPlayMode] = useState<PlayMode | null>(null);
  const [playDate, setPlayDate] = useState('');
  const [seed, setSeed] = useState<string | null>(null);

  const [currentRound, setCurrentRound] = useState(1);
  const [rounds, setRounds] = useState<RoundRecord[]>([]);
  const [finalTotal, setFinalTotal] = useState<number | null>(null);
  const [correctSequence, setCorrectSequence] = useState<string[]>([]);
  const [playerSequence, setPlayerSequence] = useState<string[]>([]);
  const [activeNoteIdx, setActiveNoteIdx] = useState<number | null>(null);

  const [streak, setStreak] = useState(0);
  const [dailyDone, setDailyDone] = useState(false);
  const [dailyResult, setDailyResult] = useState<PitchDailyResult | null>(null);
  const [localStats, setLocalStats] = useState<LocalStats | null>(null);
  const [archiveScores, setArchiveScores] = useState<ArchiveScores>({});

  const [initials, setInitials] = useState('');
  const [isPosting, setIsPosting] = useState(false);
  const [isPosted, setIsPosted] = useState(false);
  const [showError, setShowError] = useState(false);
  const [percentile, setPercentile] = useState<number | null>(null);

  // Refs read by event handlers and timers.
  const gameStateRef = useRef<GameState>('home');
  const playerRef = useRef<string[]>([]);
  const timersRef = useRef(new Set<ReturnType<typeof setTimeout>>());
  const cancelSequenceRef = useRef<() => void>(() => {});
  // Guards the reveal's "Next" button: a double-click used to record the round twice
  // (6 rounds on the last one, inflating the score and logging the game twice).
  const advancedRef = useRef(false);
  useEffect(() => { gameStateRef.current = gameState; }, [gameState]);

  /** setTimeout that is cancelled when the player quits or the component unmounts. */
  const later = useCallback((fn: () => void, ms: number) => {
    const id = setTimeout(() => {
      timersRef.current.delete(id);
      fn();
    }, ms);
    timersRef.current.add(id);
  }, []);

  const clearTimers = useCallback(() => {
    timersRef.current.forEach(clearTimeout);
    timersRef.current.clear();
    cancelSequenceRef.current();
    cancelSequenceRef.current = () => {};
  }, []);

  useEffect(() => clearTimers, [clearTimers]);

  const refreshDailyState = useCallback(() => {
    const today = getDailyDateString();
    const lastPlayed = readString('pitchd_last_played');
    setStreak(liveStreak(lastPlayed, today, readNumber('pitchd_streak')));
    setDailyDone(lastPlayed === today);
    const result = readJSON<PitchDailyResult | null>('pitchd_daily_result', null);
    setDailyResult(result && result.date === today ? result : null);
  }, []);

  // Hydrate from localStorage after mount (reading during render would break hydration).
  useEffect(() => {
    setInitials(readString('pitchd_initials') ?? '');
    setLocalStats(readJSON('pitchd_stats', EMPTY_STATS));
    setArchiveScores(readJSON<ArchiveScores>(ARCHIVE_KEY, {}));
    refreshDailyState();
  }, [refreshDailyState]);

  // ── Round flow ──────────────────────────────────────────────────────────
  const startRound = useCallback((roundNum: number, key: string) => {
    const sequence = getSequenceForRound(key, roundNum);
    advancedRef.current = false;
    playerRef.current = [];
    setPlayerSequence([]);
    setCorrectSequence(sequence);
    setGameState('listen');
    later(() => {
      cancelSequenceRef.current = engine.playSequence(
        sequence,
        idx => setActiveNoteIdx(idx),
        () => {
          setActiveNoteIdx(null);
          later(() => setGameState('play'), 1000);
        },
      );
    }, 600);
  }, [later]);

  // The sequence key for the game in progress: the puzzle date, or the challenge seed.
  const keyRef = useRef('');

  /** Start a game. Returns false if it couldn't start (daily already played, audio blocked). */
  const start = useCallback(async (mode: PlayMode, challengeSeed?: string, archiveDate?: string): Promise<boolean> => {
    const today = getDailyDateString();
    if (mode === 'archive' && !isArchiveDate(archiveDate, today)) return false;
    const date = mode === 'archive' ? archiveDate! : today;
    if (mode === 'daily' && readString('pitchd_last_played') === date) {
      refreshDailyState();
      setGameState('home');
      return false;
    }
    try {
      await engine.init();
    } catch {
      showToast('Audio couldn’t start. Tap again.', 'error');
      return false;
    }
    clearTimers();
    const gameSeed = mode === 'endless' ? (challengeSeed ?? makeSeed()) : null;
    keyRef.current = gameSeed ? challengeKey(gameSeed) : date;
    track('game_start', { game: 'pitch', mode, challenge: !!challengeSeed });
    // Lock the puzzle date at start so a game that crosses midnight stays on one puzzle.
    // For an archive game it is the past puzzle's date.
    setPlayDate(date);
    setPlayMode(mode);
    setSeed(gameSeed);
    setCurrentRound(1);
    setRounds([]);
    setFinalTotal(null);
    setPercentile(null);
    setIsPosting(false);
    setIsPosted(false);
    startRound(1, keyRef.current);
    return true;
  }, [clearTimers, refreshDailyState, startRound]);

  const handleNoteSelected = useCallback((note: string) => {
    if (gameStateRef.current !== 'play') return;
    const prev = playerRef.current;
    if (prev.length >= NOTES_PER_ROUND) return;
    const next = [...prev, note];
    playerRef.current = next;
    setPlayerSequence(next);
    if (next.length === NOTES_PER_ROUND) later(() => setGameState('reveal'), 800);
  }, [later]);

  const undoNote = useCallback(() => {
    const prev = playerRef.current;
    if (prev.length === 0 || prev.length >= NOTES_PER_ROUND) return;
    playerRef.current = prev.slice(0, -1);
    setPlayerSequence(playerRef.current);
  }, []);

  // Backspace = undo during play
  useEffect(() => {
    if (gameState !== 'play') return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Backspace') undoNote(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [gameState, undoNote]);

  const finishGame = (allRounds: RoundRecord[]) => {
    const exactTotal = totalScore(allRounds.map(r => scoreRound(r.player, r.correct)));
    setFinalTotal(exactTotal);

    if (playMode === 'daily' && readString('pitchd_last_played') !== playDate) {
      const lastPlayed = readString('pitchd_last_played');
      const currentStreak = nextStreak(lastPlayed, playDate, readNumber('pitchd_streak'));
      setStreak(currentStreak);
      writeString('pitchd_streak', String(currentStreak));
      writeString('pitchd_last_played', playDate);

      const stats = readJSON('pitchd_stats', EMPTY_STATS);
      const updated: LocalStats = {
        gamesPlayed: stats.gamesPlayed + 1,
        maxStreak: Math.max(stats.maxStreak, currentStreak),
        scoreHistory: [...stats.scoreHistory, exactTotal].slice(-100),
      };
      writeJSON('pitchd_stats', updated);
      setLocalStats(updated);

      const result: PitchDailyResult = { date: playDate, total: exactTotal, grid: encodePitchGrid(allRounds) };
      writeJSON('pitchd_daily_result', result);
      setDailyResult(result);
      setDailyDone(true);
    }

    if (playMode === 'archive') {
      const updated = recordArchiveScore(readJSON<ArchiveScores>(ARCHIVE_KEY, {}), playDate, exactTotal);
      writeJSON(ARCHIVE_KEY, updated);
      setArchiveScores(updated);
    }

    track('game_complete', { game: 'pitch', mode: playMode ?? 'endless', score: exactTotal });
    fetch('/api/game-sessions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ device_id: getDeviceId(), score: exactTotal }),
    }).catch(() => {});

    later(() => setGameState('results'), 1000);
  };

  const handleRevealComplete = () => {
    if (advancedRef.current || gameStateRef.current !== 'reveal') return;
    advancedRef.current = true;
    const newRounds = [...rounds, { correct: correctSequence, player: playerSequence }];
    setRounds(newRounds);
    if (currentRound < ROUNDS_PER_GAME) {
      setCurrentRound(currentRound + 1);
      startRound(currentRound + 1, keyRef.current);
    } else {
      finishGame(newRounds);
    }
  };

  const postScore = async () => {
    if (isPosting || isPosted || finalTotal === null || playMode !== 'daily') return;

    const clean = initials.toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (clean.length === 0) {
      setShowError(true);
      later(() => setShowError(false), 500);
      return;
    }

    setIsPosting(true);
    writeString('pitchd_initials', clean);

    try {
      const res = await fetch('/api/scores', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          device_id: getDeviceId(),
          date_str: playDate,
          rounds: rounds.map(r => r.player),
          initials: clean,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 429) throw new Error('Too many submissions. Wait a minute.');
      if (!res.ok) throw new Error(data.error || 'Submission failed. Try again.');

      if (data.percentile) {
        setPercentile(data.percentile);
        const stored = readJSON<PitchDailyResult | null>('pitchd_daily_result', null);
        if (stored && stored.date === playDate) {
          const updated = { ...stored, percentile: data.percentile };
          writeJSON('pitchd_daily_result', updated);
          setDailyResult(updated);
        }
      }
      setIsPosted(true);
      track('score_submit', { game: 'pitch', score: finalTotal });
      showToast(data.percentile ? `Posted. Top ${data.percentile}% today!` : 'Score posted!');
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Submission failed. Try again.', 'error');
    } finally {
      setIsPosting(false);
    }
  };

  /** Leave the game in progress (or the results screen) and return to the card. */
  const quit = useCallback(() => {
    clearTimers();
    setActiveNoteIdx(null);
    setGameState('home');
  }, [clearTimers]);

  const currentShare = (): ShareParams | null => finalTotal === null ? null : {
    game: 'pitch',
    score: finalTotal,
    dateStr: playDate,
    daily: playMode === 'daily',
    grid: encodePitchGrid(rounds),
    percentile: playMode === 'daily' ? percentile : null,
    streak,
    seed,
    archive: playMode === 'archive',
  };

  const dailyShare = (): ShareParams | null => !dailyResult ? null : {
    game: 'pitch',
    score: dailyResult.total,
    dateStr: dailyResult.date,
    daily: true,
    grid: dailyResult.grid,
    percentile: dailyResult.percentile,
    streak,
  };

  return {
    gameState, playMode, playDate, seed,
    currentRound, rounds, finalTotal, correctSequence, playerSequence, activeNoteIdx,
    streak, dailyDone, dailyResult, localStats, archiveScores,
    initials, setInitials, isPosting, isPosted, showError, setShowError, percentile,
    start, handleNoteSelected, undoNote, handleRevealComplete, postScore, quit,
    refreshDailyState, currentShare, dailyShare,
  };
}

export type PitchGameApi = ReturnType<typeof usePitchGame>;
