"use client";

import { useState } from 'react';
import { BarChart2, CircleHelp, Music, Share2, Trophy } from 'lucide-react';
import Piano from '@/components/Piano';
import ScoreReveal from '@/components/ScoreReveal';
import NextPuzzleCountdown from '@/components/NextPuzzleCountdown';
import { shareWithToast } from '@/components/shareAction';
import {
  BTN_PRIMARY, BTN_SECONDARY, BTN_TEXT, ChallengeBanner, CloseButton, KeepPlaying, LiveCount, SecondaryStat, SegmentedToggle,
  type NextAction,
} from '@/components/ui';
import { formatPuzzleDate, type ArchiveInvite } from '@/lib/archive';
import { gradeNote, scoreRound, MAX_GAME_SCORE, NOTES_PER_ROUND, ROUNDS_PER_GAME } from '@/lib/seed';
import { getPuzzleNumber } from '@/lib/daily';
import { CELL_COLOR, PITCH_CODES } from '@/lib/share';
import { compareScores, verdictText, type Challenge } from '@/lib/challenge';
import type { PitchGameApi, PlayMode } from '@/hooks/usePitchGame';

const getFinalQuip = (score: number) => {
  if (score >= 48) return 'Virtuoso! Absolute perfection.';
  if (score >= 40) return 'Phenomenal ear. You belong in a symphony.';
  if (score >= 30) return 'Great job! A very solid performance.';
  if (score >= 20) return "Good, not great. Fine dining at Applebee's.";
  return 'Did you even turn your speakers on?';
};

// ── Menu ─────────────────────────────────────────────────────────────────
export function PitchMenu({ game, today, mode, setMode, globalStats, challenge, archive, more, onStart, onAcceptChallenge, onDismissChallenge, onAcceptArchive, onDismissArchive, onLeaderboard, onStats, onHelp }: {
  game: PitchGameApi;
  today: string;
  mode: PlayMode;
  setMode: (m: PlayMode) => void;
  globalStats: { games: number; notes: number } | null;
  challenge: Challenge | null;
  /** A past puzzle offered by a ?puzzle= link (archive page or a friend's share). */
  archive: ArchiveInvite | null;
  /** What to play next once today's daily is done. */
  more: NextAction[];
  onStart: (m: PlayMode) => void;
  onAcceptArchive: () => void;
  onDismissArchive: () => void;
  onAcceptChallenge: () => void;
  onDismissChallenge: () => void;
  onLeaderboard: () => void;
  onStats: () => void;
  onHelp: () => void;
}) {
  const { streak, dailyDone, dailyResult, localStats, refreshDailyState, dailyShare } = game;
  const best = localStats?.scoreHistory.length ? Math.max(...localStats.scoreHistory) : null;

  return (
    <div key="menu" className="card-view-enter relative z-10 w-full h-full">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-6xl sm:text-[5rem] font-display text-white tracking-tighter leading-none">pitchd.</h1>
        <div className="flex items-center gap-3">
          <button onClick={onHelp} className="text-text-muted hover:text-white transition-colors" aria-label="How to play">
            <CircleHelp className="size-4" />
          </button>
          <button onClick={onLeaderboard} className="text-text-muted hover:text-white transition-colors" aria-label="Leaderboard">
            <Trophy className="size-4" />
          </button>
          <button onClick={onStats} className="text-text-muted hover:text-white transition-colors" aria-label="Your stats">
            <BarChart2 className="size-4" />
          </button>
        </div>
      </div>

      {challenge && (
        <ChallengeBanner vs={challenge.vs} accent="purple" onAccept={onAcceptChallenge} onDismiss={onDismissChallenge} />
      )}

      {archive && !challenge && (
        <div className="w-full rounded-2xl border border-purple-500/40 bg-purple-500/5 p-5 mb-6 flex flex-col gap-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <span className="text-[10px] uppercase tracking-[0.2em] text-text-muted block mb-1">From the archive</span>
              <p className="text-white text-sm leading-snug">
                pitchd #{getPuzzleNumber(archive.date)} · {formatPuzzleDate(archive.date)}
                {archive.vs !== null && <> · a friend scored <span className="font-display text-lg tabular-nums">{archive.vs.toFixed(2)}</span></>}
              </p>
              {game.archiveScores[archive.date] !== undefined && (
                <p className="text-text-muted text-xs mt-1">Your best: {game.archiveScores[archive.date].toFixed(2)}</p>
              )}
            </div>
            <CloseButton onClick={onDismissArchive} label="Dismiss past puzzle" />
          </div>
          <button onClick={onAcceptArchive} className={`${BTN_PRIMARY} w-full py-3 text-xs`}>Play this puzzle</button>
        </div>
      )}

      <p className="text-[#a0a0a0] text-sm leading-relaxed mb-4 font-sans pr-6">
        Most humans don&apos;t possess perfect pitch. This is a 5-round acoustic memory game to see exactly how your ears measure up.
      </p>
      <p className="text-[#a0a0a0] text-sm leading-relaxed mb-6 font-sans pr-6">
        We&apos;ll play a randomized sequence of notes. Listen closely, then recreate the melody flawlessly.
      </p>

      <div className="mb-6">
        <SegmentedToggle
          label="Game mode"
          value={mode}
          onChange={setMode}
          options={[
            { value: 'daily', label: <>Daily{streak > 0 ? ` 🔥${streak}` : ''}</> },
            { value: 'endless', label: 'Endless' },
          ]}
        />
      </div>

      {mode === 'daily' && dailyDone ? (
        <div className="w-full rounded-2xl border border-white/10 p-5 flex flex-col items-center gap-3 text-center">
          <span className="text-[10px] uppercase tracking-[0.2em] text-text-muted">pitchd #{getPuzzleNumber(today)} complete</span>
          {dailyResult && (
            <span className="font-display text-white text-4xl leading-none tracking-tighter tabular-nums">
              {dailyResult.total.toFixed(2)} <span className="text-text-faint text-lg">/ 50</span>
            </span>
          )}
          {dailyResult?.percentile ? (
            <span className="text-[10px] uppercase tracking-[0.2em] text-text-muted">🏆 Top {dailyResult.percentile}% today</span>
          ) : null}
          <NextPuzzleCountdown onRollover={refreshDailyState} />
          <div className="flex gap-2 w-full mt-1">
            {dailyResult && (
              <button onClick={() => shareWithToast(dailyShare(), 'menu')} className={`${BTN_PRIMARY} flex-1 py-3 text-xs flex items-center justify-center gap-2`}>
                <Share2 className="size-3.5" /> Share
              </button>
            )}
            <button onClick={() => setMode('endless')} className={`${BTN_SECONDARY} flex-1 py-3 text-xs`}>Play Endless</button>
          </div>
        </div>
      ) : (
        <button onClick={() => onStart(mode)} className={`${BTN_PRIMARY} w-full py-4 text-sm`}>
          Start {mode === 'daily' ? 'Daily' : 'Game'}
        </button>
      )}

      {mode === 'daily' && dailyDone && more.length > 0 && (
        <div className="mt-4"><KeepPlaying actions={more} accent="purple" /></div>
      )}

      {(globalStats || best !== null) && (
        <div className="mt-8 pt-6 border-t border-white/5 flex flex-col items-start w-full stats-enter">
          {globalStats && <LiveCount value={globalStats.games} label="games played worldwide" color="green" />}
          {globalStats && <SecondaryStat value={globalStats.notes.toLocaleString()} label="notes played" />}
          {!globalStats && best !== null && <SecondaryStat value={best.toFixed(2)} label="your best daily" />}
        </div>
      )}
    </div>
  );
}

// ── Listen ───────────────────────────────────────────────────────────────
export function ListenStage({ activeNoteIdx }: { activeNoteIdx: number | null }) {
  return (
    <div className="flex flex-col items-center gap-12 animate-in fade-in zoom-in duration-700">
      <div className="relative flex flex-col items-center justify-center p-10 sm:p-16 rounded-[3rem] border border-white/[0.08] bg-black/40 backdrop-blur-md shadow-2xl">
        <p className="text-sm font-semibold tracking-[0.2em] text-white uppercase mb-16 animate-pulse" role="status">
          Listen carefully
        </p>
        <div className="flex gap-6 items-center justify-center h-40" aria-hidden="true">
          {Array.from({ length: NOTES_PER_ROUND }, (_, idx) => {
            const isActive = activeNoteIdx === idx;
            return (
              <div key={idx} className="relative flex items-center justify-center h-full w-12">
                <div className={`absolute bottom-0 w-2 rounded-full transition-all duration-[400ms] ${isActive ? 'h-full bg-white shadow-[0_0_15px_rgba(255,255,255,0.8)]' : 'h-2 bg-white/10'}`} />
                <div className={`absolute bottom-1/2 w-8 h-8 rounded-full bg-white blur-xl transition-opacity duration-300 ${isActive ? 'opacity-50' : 'opacity-0'}`} />
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ── Play ─────────────────────────────────────────────────────────────────
export function PlayStage({ game }: { game: PitchGameApi }) {
  const { playerSequence, playMode, handleNoteSelected, undoNote, quit } = game;
  const [showKeymap, setShowKeymap] = useState(false);
  const full = playerSequence.length === NOTES_PER_ROUND;

  return (
    <div className="flex flex-col items-center w-full animate-in slide-in-from-bottom-12 duration-700">
      <div className="flex items-center justify-between w-full max-w-md mb-12 px-4">
        <div className="flex gap-3" role="status" aria-label={`${playerSequence.length} of ${NOTES_PER_ROUND} notes entered`}>
          {Array.from({ length: NOTES_PER_ROUND }, (_, idx) => (
            <div
              key={idx}
              className={`size-4 rounded-full border border-border transition-colors duration-300 ${playerSequence[idx] ? 'bg-white shadow-[0_0_10px_rgba(255,255,255,0.6)] border-white' : 'bg-surface-2'}`}
            />
          ))}
        </div>
        <div className="flex items-center gap-3">
          <div className="relative hidden sm:block">
            <button
              onMouseEnter={() => setShowKeymap(true)}
              onMouseLeave={() => setShowKeymap(false)}
              onFocus={() => setShowKeymap(true)}
              onBlur={() => setShowKeymap(false)}
              className="text-text-muted hover:text-white transition-colors"
              aria-label="Keyboard shortcuts"
              aria-expanded={showKeymap}
            >
              <Music className="size-4" />
            </button>
            {showKeymap && (
              <div className="absolute bottom-8 right-0 bg-[#111] border border-white/10 rounded-xl p-3 text-[10px] text-text-muted font-mono whitespace-nowrap z-50 shadow-2xl">
                <div className="text-white/50 uppercase tracking-widest mb-2 text-[9px]">Keyboard</div>
                <div>a w s e d f t g y h u j k o l p ;</div>
                <div className="text-white/30 mt-1">C  D♭ D E♭ E F G♭ G A♭ A B♭ B C D♭ D E♭ E</div>
                <div className="text-white/30 mt-2">⌫ undo</div>
              </div>
            )}
          </div>
          <button
            onClick={undoNote}
            disabled={playerSequence.length === 0 || full}
            className="text-text-muted hover:text-white disabled:opacity-30 disabled:hover:text-text-muted text-sm tracking-widest uppercase"
          >
            Undo
          </button>
          {/* Endless and archive only: quitting a daily would let a player preview the puzzle and restart. */}
          {playMode !== 'daily' && (
            <button
              onClick={quit}
              disabled={full}
              className="text-text-muted hover:text-white disabled:opacity-30 disabled:hover:text-text-muted text-sm tracking-widest uppercase"
            >
              Quit
            </button>
          )}
        </div>
      </div>
      <div className="w-full">
        <Piano onNoteSelected={handleNoteSelected} />
      </div>
    </div>
  );
}

export function RevealStage({ game }: { game: PitchGameApi }) {
  return (
    <div className="w-full flex flex-col items-center gap-4">
      <ScoreReveal
        key={game.currentRound}
        correctSequence={game.correctSequence}
        playerSequence={game.playerSequence}
        isLastRound={game.currentRound === ROUNDS_PER_GAME}
        onComplete={game.handleRevealComplete}
      />
    </div>
  );
}

// ── Results ──────────────────────────────────────────────────────────────
export function ResultsStage({ game, challenge, archiveVs, more, onPlayAgain, onBackToMenu }: {
  game: PitchGameApi;
  /** The friend's challenge this game was played against, if any. */
  challenge: Challenge | null;
  /** A friend's score on this archive puzzle (from a shared ?puzzle= link), if any. */
  archiveVs: number | null;
  /** What to play next. */
  more: NextAction[];
  onPlayAgain: () => void;
  onBackToMenu: () => void;
}) {
  const {
    finalTotal, rounds, playMode, playDate, percentile, seed,
    initials, setInitials, isPosting, isPosted, showError, setShowError, postScore, currentShare,
  } = game;
  const friendScore = playMode === 'archive' ? archiveVs
    : challenge && seed === challenge.seed ? challenge.vs
    : null;
  const versus = friendScore !== null && finalTotal !== null ? compareScores(finalTotal, friendScore) : null;

  return (
    <div className="relative flex flex-col w-full max-w-lg animate-in fade-in slide-in-from-bottom-8 duration-1000">
      <div className="flex flex-col items-center text-center">
        <h2 className="text-text-muted text-sm tracking-[0.3em] uppercase mb-4 font-sans">
          {percentile ? `Top ${percentile}% Today` : playMode === 'daily' ? `pitchd #${getPuzzleNumber(playDate)}` : playMode === 'archive' ? `pitchd #${getPuzzleNumber(playDate)} · Archive` : challenge?.seed === seed ? 'Challenge' : 'Endless Practice'}
        </h2>
        <div className="flex items-baseline justify-center gap-2">
          <span className="text-[5.5rem] sm:text-[7rem] leading-none font-display text-white tracking-tighter tabular-nums">
            {finalTotal?.toFixed(2)}
          </span>
          <span className="text-3xl text-text-faint font-display">/ {MAX_GAME_SCORE}</span>
        </div>
        {versus ? (
          <p className={`tracking-widest uppercase text-xs mt-6 font-bold ${versus.outcome === 'win' ? 'text-green-400' : versus.outcome === 'lose' ? 'text-red-400' : 'text-white'}`}>
            {versus.outcome === 'win' ? '🏆 ' : ''}{verdictText(versus)} <span className="text-text-muted font-normal">· friend {friendScore!.toFixed(2)}</span>
          </p>
        ) : (
          <p className="text-text-muted tracking-widest uppercase text-xs mt-6">{finalTotal !== null ? getFinalQuip(finalTotal) : ''}</p>
        )}
      </div>

      {/* Per-round scores with per-note share-grid colours */}
      <div className="grid grid-cols-5 gap-px bg-border mt-12 p-px overflow-hidden rounded-sm">
        {rounds.map((r, idx) => (
          <div key={idx} className="flex flex-col items-center justify-center bg-bg py-6 hover:bg-surface transition-colors cursor-default">
            <span className="text-text-faint text-[10px] uppercase tracking-widest mb-2 font-sans">R{idx + 1}</span>
            <span className="text-white font-display text-xl tabular-nums">{scoreRound(r.player, r.correct).toFixed(2)}</span>
            <div className="flex gap-1 mt-2" aria-hidden="true">
              {r.correct.map((note, i) => (
                <span key={i} className="size-2 rounded-[2px]" style={{ backgroundColor: CELL_COLOR[PITCH_CODES[gradeNote(r.player[i], note)]] }} />
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Leaderboard submit: daily only; endless scores are practice */}
      {playMode === 'daily' ? (
        <div className={`flex flex-col sm:flex-row gap-2 w-full mt-10 bg-surface-2 border ${showError ? 'border-[var(--color-error)] animate-shake' : 'border-border'} p-2 rounded-3xl sm:rounded-full transition-all`}>
          <input
            type="text"
            placeholder="INT"
            maxLength={3}
            value={initials}
            disabled={isPosted}
            autoComplete="off"
            aria-label="Your initials for the leaderboard"
            aria-invalid={showError}
            onChange={(e) => { setInitials(e.target.value.toUpperCase().replace(/[^A-Za-z0-9]/g, '')); setShowError(false); }}
            onKeyDown={(e) => { if (e.key === 'Enter') postScore(); }}
            className="w-full sm:w-24 bg-transparent px-6 py-4 text-center text-white font-sans text-lg focus:outline-none placeholder-text-faint uppercase tracking-[0.2em] disabled:opacity-60"
          />
          <button onClick={postScore} disabled={isPosting || isPosted} className={`${BTN_PRIMARY} flex-1 py-4 text-xs sm:text-sm`}>
            {isPosting ? 'Posting…' : isPosted ? 'Score Posted' : 'Submit to Leaderboard'}
          </button>
        </div>
      ) : (
        <p className="mt-10 text-center text-text-muted text-xs tracking-widest uppercase">
          {playMode === 'archive' ? 'Past puzzles aren’t ranked. Today’s Daily is.' : 'Endless scores aren’t ranked. Play the Daily to get on the board.'}
        </p>
      )}

      <button
        onClick={() => shareWithToast(currentShare(), 'results')}
        className="mt-4 w-full py-4 rounded-full border border-white/20 text-white font-semibold tracking-widest uppercase hover:bg-white hover:text-black active:scale-[0.98] transition-all text-xs sm:text-sm flex items-center justify-center gap-2"
      >
        <Share2 className="size-4" /> {playMode === 'daily' ? 'Share Result' : versus ? 'Send it back' : 'Challenge a Friend'}
      </button>
      {playMode !== 'daily' && (
        <p className="mt-2 text-center text-text-muted text-[10px] tracking-widest uppercase">
          Your friend gets these exact notes
        </p>
      )}

      {playMode === 'daily' && <div className="mt-6 flex justify-center"><NextPuzzleCountdown /></div>}

      <div className="mt-8"><KeepPlaying actions={more} accent="purple" /></div>

      <div className="mt-6 flex flex-col gap-3">
        <button onClick={onPlayAgain} className={`${BTN_TEXT} text-center w-full`}>Play Endless Practice</button>
        <button onClick={onBackToMenu} className={`${BTN_TEXT} text-center w-full`}>Back to Menu</button>
      </div>
    </div>
  );
}
