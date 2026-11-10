"use client";

import { useCallback, useEffect, useRef, useState } from 'react';
import { track } from '@vercel/analytics';
import { getDailyBpmSequence } from '@/lib/seed';
import { getDailyDateString, liveStreak, nextStreak } from '@/lib/daily';
import {
  ALL_BPMS, BPM_ROUNDS, LISTEN_SECONDS, SLIDER_MIN, SLIDER_MAX, SLIDER_DEFAULT,
  getDifficulty, scoreGuess, type BpmTier, type Difficulty,
} from '@/lib/bpm';
import { encodeBpmGrid } from '@/lib/share';
import { ClickScheduler } from '@/lib/metronome';
import { challengeKey, makeSeed } from '@/lib/challenge';
import { getDeviceId, readJSON, readNumber, readString, writeJSON, writeString } from '@/lib/storage';

export type RoundResult = {
  targetBpm: number;
  guessedBpm: number;
  label: BpmTier;
  emoji: string;
  points: number;
  pct: number;
  difficulty: Difficulty;
};

export type BpmPhase = 'idle' | 'listening' | 'guessing' | 'result' | 'final';
export type BpmMode  = 'practice' | 'daily';
export type BpmDailyResult = { date: string; total: number; grid: string };

/** Lazily create the shared click scheduler (stable helper, so hooks need no extra deps). */
const scheduler = (ref: { current: ClickScheduler | null }) => (ref.current ??= new ClickScheduler());

const sumPoints = (all: RoundResult[]) => Math.round(all.reduce((s, r) => s + r.points, 0) * 100) / 100;

export function useBpmGame() {
  const [phase, setPhase]                     = useState<BpmPhase>('idle');
  const [mode, setMode]                       = useState<BpmMode>('practice');
  const [seed, setSeed]                       = useState<string | null>(null);
  const [playDate, setPlayDate]               = useState('');
  const [round, setRound]                     = useState(1);
  const [targetBpm, setTargetBpm]             = useState(0);
  const [countdown, setCountdown]             = useState(LISTEN_SECONDS);
  const [sliderBpm, setSliderBpm]             = useState(SLIDER_DEFAULT);
  const [results, setResults]                 = useState<RoundResult[]>([]);
  const [pulseKey, setPulseKey]               = useState(0);
  const [bpmGamesPlayed, setBpmGamesPlayed]   = useState(0);
  const [bpmBest, setBpmBest]                 = useState(0);
  const [bpmScoreHistory, setBpmScoreHistory] = useState<number[]>([]);
  const [bpmStreak, setBpmStreak]             = useState(0);
  const [bpmDailyResult, setBpmDailyResult]   = useState<BpmDailyResult | null>(null);
  const [bpmDailyPlayed, setBpmDailyPlayed]   = useState(false);
  const [hasReplayed, setHasReplayed]         = useState(false);
  const [isReplaying, setIsReplaying]         = useState(false);
  const [isNewBpmBest, setIsNewBpmBest]       = useState(false);
  const [isPlaying, setIsPlaying]             = useState(false);

  const clickRef       = useRef<ClickScheduler | null>(null);
  const countdownRef   = useRef<ReturnType<typeof setInterval> | null>(null);
  const replayTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const sequenceRef    = useRef<number[]>([]);
  const modeRef        = useRef<BpmMode>('practice');
  const playDateRef    = useRef('');
  const resultsRef     = useRef<RoundResult[]>([]);

  // Latest-value refs for timers/listeners. Synced after commit (never during render).
  const phaseRef     = useRef<BpmPhase>('idle');
  const sliderBpmRef = useRef(SLIDER_DEFAULT);
  const targetBpmRef = useRef(0);
  const roundRef     = useRef(1);
  const isPlayingRef = useRef(false);
  useEffect(() => {
    phaseRef.current     = phase;
    sliderBpmRef.current = sliderBpm;
    targetBpmRef.current = targetBpm;
    roundRef.current     = round;
    isPlayingRef.current = isPlaying;
  });

  // ── Audio ──────────────────────────────────────────────────────────────────
  const pulse = useCallback(() => setPulseKey(k => k + 1), []);

  const stopMetronome = useCallback(() => clickRef.current?.stop(), []);

  /** Click at a tempo read on every beat, so slider moves apply without restarting. */
  const startMetronome = useCallback((getBpm: () => number) => {
    scheduler(clickRef).start({ getBpm, onBeat: pulse });
  }, [pulse]);

  const stopCountdown = useCallback(() => {
    if (countdownRef.current) clearInterval(countdownRef.current);
    countdownRef.current = null;
  }, []);

  // ── Round lifecycle ────────────────────────────────────────────────────────
  const startNewRound = useCallback((bpm: number) => {
    stopCountdown();
    targetBpmRef.current = bpm;
    setTargetBpm(bpm);
    setSliderBpm(SLIDER_DEFAULT);
    setCountdown(LISTEN_SECONDS);
    setPulseKey(0);
    setHasReplayed(false);
    setIsReplaying(false);
    setIsPlaying(false);
    setPhase('listening');
    startMetronome(() => bpm);

    let remaining = LISTEN_SECONDS;
    countdownRef.current = setInterval(() => {
      remaining -= 1;
      setCountdown(remaining);
      if (remaining <= 0) {
        stopCountdown();
        stopMetronome();
        setPhase('guessing');
      }
    }, 1000);
  }, [startMetronome, stopMetronome, stopCountdown]);

  const replayTempo = useCallback(() => {
    if (hasReplayed) return;
    setHasReplayed(true);
    setIsReplaying(true);
    startMetronome(() => targetBpmRef.current);
    replayTimerRef.current = setTimeout(() => {
      setIsReplaying(false);
      stopMetronome();
      if (phaseRef.current === 'guessing' && isPlayingRef.current) startMetronome(() => sliderBpmRef.current);
    }, 2000);
  }, [hasReplayed, startMetronome, stopMetronome]);

  /**
   * Daily: today's shared sequence (date locked now, so a game crossing midnight is
   * recorded against the puzzle it started on). Practice: a seeded sequence, either a
   * friend's challenge seed or a fresh one, so every practice game can be shared and replayed.
   */
  const startGame = useCallback((gameMode: BpmMode = 'practice', challengeSeed?: string) => {
    // Create/resume the AudioContext inside the user gesture (iOS).
    scheduler(clickRef).context();
    const date = getDailyDateString();
    const gameSeed = gameMode === 'daily' ? null : (challengeSeed ?? makeSeed());
    modeRef.current = gameMode;
    playDateRef.current = date;
    sequenceRef.current = getDailyBpmSequence(gameSeed ? challengeKey(gameSeed) : date, ALL_BPMS);
    setMode(gameMode);
    setSeed(gameSeed);
    setPlayDate(date);
    setRound(1);
    resultsRef.current = [];
    setResults([]);
    setIsNewBpmBest(false);
    track('game_start', { game: 'bpm', mode: gameMode, challenge: !!challengeSeed });
    startNewRound(sequenceRef.current[0]);
  }, [startNewRound]);

  // Slider preview: click at the slider tempo while guessing (not during a target replay).
  useEffect(() => {
    if (phase !== 'guessing' || isReplaying) return;
    if (isPlaying) startMetronome(() => sliderBpmRef.current);
    else stopMetronome();
  }, [phase, startMetronome, stopMetronome, isReplaying, isPlaying]);

  const recordFinishedGame = useCallback((all: RoundResult[]) => {
    const total = sumPoints(all);

    if (total > readNumber('bpm_best')) {
      writeString('bpm_best', String(total));
      setBpmBest(total);
      setIsNewBpmBest(true);
    }

    const played = readNumber('bpm_games_played') + 1;
    writeString('bpm_games_played', String(played));
    setBpmGamesPlayed(played);

    const history = [...readJSON<number[]>('bpm_score_history', []), total].slice(-100);
    writeJSON('bpm_score_history', history);
    setBpmScoreHistory(history);

    if (modeRef.current === 'daily') {
      const date = playDateRef.current;
      const lastDailyDate = readString('bpm_last_daily_date');
      if (lastDailyDate !== date) {
        const newStreak = nextStreak(lastDailyDate, date, readNumber('bpm_daily_streak'));
        writeString('bpm_daily_streak', String(newStreak));
        writeString('bpm_last_daily_date', date);
        setBpmStreak(newStreak);

        const dailyResult: BpmDailyResult = { date, total, grid: encodeBpmGrid(all) };
        writeJSON('bpm_daily_result', dailyResult);
        setBpmDailyResult(dailyResult);
        setBpmDailyPlayed(true);
      }
    }

    track('game_complete', { game: 'bpm', mode: modeRef.current, score: total });
    fetch('/api/bpm-sessions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ device_id: getDeviceId(), total_score: total }),
    }).catch(() => {});
  }, []);

  const submitGuess = useCallback((guessedBpm: number) => {
    if (phaseRef.current !== 'guessing') return; // ignore double-taps on Lock In
    phaseRef.current = 'result';
    stopMetronome();
    const currentTarget = targetBpmRef.current;
    const result: RoundResult = {
      targetBpm: currentTarget,
      guessedBpm,
      ...scoreGuess(currentTarget, guessedBpm),
      difficulty: getDifficulty(currentTarget),
    };
    const next = [...resultsRef.current, result];
    resultsRef.current = next;
    setResults(next);
    if (next.length >= BPM_ROUNDS) {
      setPhase('final');
      recordFinishedGame(next);
    } else {
      setPhase('result');
    }
  }, [stopMetronome, recordFinishedGame]);

  const nextRound = useCallback(() => {
    const nextRoundNum = roundRef.current + 1;
    setRound(nextRoundNum);
    startNewRound(sequenceRef.current[nextRoundNum - 1] ?? ALL_BPMS[0]);
  }, [startNewRound]);

  const resetGame = useCallback(() => {
    stopMetronome();
    stopCountdown();
    if (replayTimerRef.current) clearTimeout(replayTimerRef.current);
    setPhase('idle');
    setRound(1);
    resultsRef.current = [];
    setResults([]);
    setSliderBpm(SLIDER_DEFAULT);
    setIsNewBpmBest(false);
    setHasReplayed(false);
    setIsReplaying(false);
    setIsPlaying(false);
  }, [stopMetronome, stopCountdown]);

  // ── localStorage hydration ─────────────────────────────────────────────────
  // Runs after mount on purpose: reading localStorage during render would make the
  // server and client HTML differ and break hydration.
  const refreshDaily = useCallback(() => {
    const today = getDailyDateString();
    const lastDaily = readString('bpm_last_daily_date');
    const stored = readJSON<BpmDailyResult | null>('bpm_daily_result', null);
    setBpmStreak(liveStreak(lastDaily, today, readNumber('bpm_daily_streak')));
    setBpmDailyPlayed(lastDaily === today);
    setBpmDailyResult(stored && stored.date === today ? stored : null);
  }, []);

  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect */
    setBpmGamesPlayed(readNumber('bpm_games_played'));
    setBpmBest(readNumber('bpm_best'));
    setBpmScoreHistory(readJSON<number[]>('bpm_score_history', []));
    refreshDaily();
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [refreshDaily]);

  // ── Tab-switch: mute audio, skip to guessing if mid-listen ──────────────
  useEffect(() => {
    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') {
        stopMetronome();
        stopCountdown();
        if (phaseRef.current === 'listening') setPhase('guessing');
      } else if (phaseRef.current === 'guessing' && isPlayingRef.current) {
        startMetronome(() => sliderBpmRef.current);
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, [stopMetronome, stopCountdown, startMetronome]);

  useEffect(() => () => {
    clickRef.current?.close();
    stopCountdown();
    if (replayTimerRef.current) clearTimeout(replayTimerRef.current);
  }, [stopCountdown]);

  return {
    phase, mode, seed, playDate, round, targetBpm, countdown, sliderBpm, setSliderBpm,
    results, total: sumPoints(results), pulseKey, sliderMin: SLIDER_MIN, sliderMax: SLIDER_MAX,
    bpmGamesPlayed, bpmBest, bpmScoreHistory, bpmStreak, bpmDailyPlayed, bpmDailyResult,
    hasReplayed, isReplaying, isNewBpmBest,
    isPlaying, setIsPlaying,
    replayTempo, refreshDaily,
    startGame, submitGuess, nextRound, resetGame,
  };
}

export type BpmGameApi = ReturnType<typeof useBpmGame>;
