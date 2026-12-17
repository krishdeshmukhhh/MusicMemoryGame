"use client";

import { useState, useEffect, useCallback, useRef, type MouseEvent as ReactMouseEvent } from 'react';
import dynamic from 'next/dynamic';
import { usePathname } from 'next/navigation';
import { track } from '@vercel/analytics';
import BpmGame from '@/components/BpmGame';
import HowToPlay, { HELP_SEEN_KEY } from '@/components/HowToPlay';
import ToastContainer, { showToast } from '@/components/Toast';
import { FooterPill, ModeSwitcher } from '@/components/SiteChrome';
import {
  ArticleDetailView, ArticleListView, BPM_SCORING, LeaderboardView, PITCH_SCORING, ScoringView, StatsView,
  isPlainClick, type LeaderboardEntry,
} from '@/components/views/CardViews';
import { ListenStage, PitchMenu, PlayStage, ResultsStage, RevealStage } from '@/components/views/PitchViews';
import { engine } from '@/lib/audio';
import { getDailyDateString, getPreviousDateString, getPuzzleNumber } from '@/lib/daily';
import { isArchiveDate, parseArchiveQuery, type ArchiveInvite } from '@/lib/archive';
import type { NextAction } from '@/components/ui';
import { articlePath, loadArticle, type ArticleData, type ArticleKind, type ArticleMeta } from '@/lib/articles';
import { parseChallenge, type Challenge } from '@/lib/challenge';
import { BPM_MAX_SCORE } from '@/lib/bpm';
import { MAX_GAME_SCORE } from '@/lib/seed';
import { readString, writeString } from '@/lib/storage';
import { VIEW_META, VIEW_URL, isBpmView, isNarrowView, parsePath, type HomeView } from '@/lib/views';
import { useBpmGame } from '@/hooks/useBpmGame';
import { usePitchGame, type PlayMode } from '@/hooks/usePitchGame';

export type { HomeView };

// three.js is ~600 KB: load the decorative background after hydration, off the critical path.
const ParticleField = dynamic(() => import('@/components/ParticleField'), { ssr: false });

type ActiveArticle = { kind: ArticleKind; slug: string; data: ArticleData | null; failed: boolean };
type Props = { pitchArticles: ArticleMeta[]; bpmArticles: ArticleMeta[] };

export default function GameClient({ pitchArticles, bpmArticles }: Props) {
  const pitch = usePitchGame();
  const bpm = useBpmGame();
  const { gameState } = pitch;
  const { phase: bpmPhase, resetGame: resetBpmGame } = bpm;

  // usePathname is SSR-aware: seed the initial view from it so server and client agree.
  const pathname = usePathname();
  const [homeView, setHomeView] = useState<HomeView>(() => parsePath(pathname).view);
  const [activeArticle, setActiveArticle] = useState<ActiveArticle | null>(null);
  const [cardHeight, setCardHeight] = useState<number | undefined>(undefined);
  const cardInnerRef = useRef<HTMLDivElement>(null);
  const fadeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [selectedPitchMode, setSelectedPitchMode] = useState<PlayMode>('daily');
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[] | null>(null);
  const [globalStats, setGlobalStats] = useState<{ games: number; notes: number; bpmGames: number } | null>(null);
  const [pitchChallenge, setPitchChallenge] = useState<Challenge | null>(null);
  const [bpmChallenge, setBpmChallenge] = useState<Challenge | null>(null);
  const [pitchArchive, setPitchArchive] = useState<ArchiveInvite | null>(null);
  /** How-to-play dialog: which game, and whether its Start button should start that game. */
  const [help, setHelp] = useState<{ game: 'pitch' | 'bpm'; start: (() => void) | null } | null>(null);

  // ── View switching (crossfade + URL sync; never router.push) ─────────────
  const fadeTo = useCallback((apply: () => void) => {
    if (fadeTimerRef.current) clearTimeout(fadeTimerRef.current);
    fadeTimerRef.current = setTimeout(apply, 250);
  }, []);

  const switchView = useCallback((target: HomeView) => {
    if (target === homeView) return;
    const nextUrl = VIEW_URL[target];
    if (nextUrl && nextUrl !== window.location.pathname) history.pushState(null, '', nextUrl);
    fadeTo(() => setHomeView(target));
  }, [homeView, fadeTo]);

  const showArticle = useCallback((kind: ArticleKind, slug: string) => {
    setActiveArticle({ kind, slug, data: null, failed: false });
    fadeTo(() => setHomeView(kind === 'bpm' ? 'bpm-article' : 'article'));
    loadArticle(kind, slug)
      .then(data => setActiveArticle(curr => (curr && curr.slug === slug ? { ...curr, data, failed: !data } : curr)))
      .catch(() => setActiveArticle(curr => (curr && curr.slug === slug ? { ...curr, failed: true } : curr)));
  }, [fadeTo]);

  const openArticle = useCallback((e: ReactMouseEvent, kind: ArticleKind, slug: string) => {
    if (!isPlainClick(e)) return; // let new-tab / copy-link work natively
    e.preventDefault();
    history.pushState(null, '', articlePath(kind, slug));
    showArticle(kind, slug);
    track('article_open', { kind, slug });
  }, [showArticle]);

  // Re-measure the card on any content change (view switches, BPM phases, etc.).
  const isHome = gameState === 'home';
  useEffect(() => {
    const el = cardInnerRef.current;
    if (!isHome || !el) return;
    const measure = () => setCardHeight(el.scrollHeight);
    const raf = requestAnimationFrame(measure);
    const timer = setTimeout(measure, 350); // fonts/images
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(timer);
      ro.disconnect();
    };
  }, [isHome]);

  // On the menu the page scrolls to the "how it works" section below the card. During a
  // game the stage is pinned full-screen: jump to the top and stop the page scrolling.
  useEffect(() => {
    if (gameState === 'home') return;
    window.scrollTo(0, 0);
    const root = document.documentElement;
    root.style.overflow = 'hidden';
    return () => { root.style.overflow = ''; };
  }, [gameState]);

  // Global play counts, plus a challenge link (?challenge=<seed>&vs=<score>) if we arrived on one.
  useEffect(() => {
    fetch('/api/stats')
      .then(r => (r.ok ? r.json() : Promise.reject()))
      .then(data => setGlobalStats({ games: data.games, notes: data.notes, bpmGames: data.bpmGames }))
      .catch(() => {});

    const onBpm = window.location.pathname.startsWith('/bpm');
    const archive = onBpm ? null : parseArchiveQuery(window.location.search, getDailyDateString(), MAX_GAME_SCORE);
    if (archive) {
      setPitchArchive(archive); // eslint-disable-line react-hooks/set-state-in-effect
      track('archive_open', { puzzle: getPuzzleNumber(archive.date) });
      history.replaceState(null, '', window.location.pathname);
    }
    const challenge = parseChallenge(window.location.search, onBpm ? BPM_MAX_SCORE : MAX_GAME_SCORE);
    if (challenge) {
      if (onBpm) setBpmChallenge(challenge);
      else setPitchChallenge(challenge);
      track('challenge_open', { game: onBpm ? 'bpm' : 'pitch' });
      // Keep the address bar clean (and stop a refresh from re-offering the challenge).
      history.replaceState(null, '', window.location.pathname);
    }
  }, []);

  // Warm the Tone.js download during idle time once the player is on the pitch side.
  useEffect(() => {
    if (isBpmView(homeView)) return;
    const w = window as Window & { requestIdleCallback?: (cb: () => void) => number };
    const run = () => { engine.preload().catch(() => {}); };
    if (w.requestIdleCallback) w.requestIdleCallback(run);
    else setTimeout(run, 1500);
  }, [homeView]);

  // Sync card view when the user presses browser back/forward.
  useEffect(() => {
    const onPop = () => {
      const { view, slug } = parsePath(window.location.pathname);
      if (slug && (view === 'article' || view === 'bpm-article')) {
        showArticle(view === 'bpm-article' ? 'bpm' : 'pitch', slug);
      } else {
        fadeTo(() => setHomeView(view));
      }
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [fadeTo, showArticle]);

  // Sync document title and meta description with the active view.
  useEffect(() => {
    const isArticleView = homeView === 'article' || homeView === 'bpm-article';
    const meta = isArticleView && activeArticle?.data
      ? { title: `${activeArticle.data.title} | pitchd.`, description: activeArticle.data.description }
      : VIEW_META[homeView];
    document.title = meta?.title ?? 'pitchd. | Free Daily Ear Training Game';
    const descEl = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    if (descEl && meta?.description) descEl.setAttribute('content', meta.description);
  }, [homeView, activeArticle]);

  // Reset the BPM game when navigating away from the BPM view.
  useEffect(() => {
    if (homeView !== 'bpm-home') resetBpmGame();
  }, [homeView, resetBpmGame]);

  const fetchLeaderboard = async () => {
    switchView('rank');
    setLeaderboard(null);
    try {
      const res = await fetch(`/api/leaderboard?date=${getDailyDateString()}`);
      const data = await res.json();
      setLeaderboard(Array.isArray(data.top_scores) ? data.top_scores : []);
      if (!res.ok) showToast('Leaderboard unavailable', 'error');
    } catch {
      setLeaderboard([]);
      showToast('Leaderboard unavailable', 'error');
    }
  };

  // ── Starting games (first-timers see the 3-step intro first) ─────────────
  const withIntro = (game: 'pitch' | 'bpm', begin: () => void) => {
    if (readString(HELP_SEEN_KEY[game])) {
      begin();
      return;
    }
    writeString(HELP_SEEN_KEY[game], '1');
    setHelp({ game, start: begin });
  };

  const startPitch = (mode: PlayMode, seed?: string, archiveDate?: string) => withIntro('pitch', () => {
    setHelp(null);
    void pitch.start(mode, seed, archiveDate);
  });

  const startArchive = (date: string, vs: number | null = null) => {
    setPitchArchive({ date, vs });
    startPitch('archive', undefined, date);
  };

  const startBpm = (mode: 'daily' | 'practice', seed?: string) => withIntro('bpm', () => {
    setHelp(null);
    bpm.startGame(mode, seed);
  });

  const backToMenu = () => {
    if (pitch.playMode === 'archive') setPitchArchive(null);
    pitch.quit();
    if (homeView !== 'menu') switchView('menu');
  };

  const today = getDailyDateString();
  const yesterday = getPreviousDateString(today);

  // "Keep playing" suggestions: the other daily, yesterday's puzzle, the archive. They give a
  // player who just finished an obvious next step (a single-game visit counts as a bounce).
  const bpmNext: NextAction[] = bpm.bpmDailyPlayed ? [] : [{
    label: 'Today’s BPM Guesser', detail: 'Hear a tempo, guess the BPM · 1 min',
    onClick: () => { pitch.quit(); switchView('bpm-home'); },
  }];
  const yesterdayNext: NextAction[] =
    isArchiveDate(yesterday, today) && pitch.archiveScores[yesterday] === undefined && !(gameState === 'results' && pitch.playDate === yesterday)
      ? [{ label: `Yesterday’s puzzle · #${getPuzzleNumber(yesterday)}`, detail: 'Missed it? Play it now', onClick: () => startArchive(yesterday) }]
      : [];
  const archiveNext: NextAction = { label: 'All past puzzles', detail: `${Math.max(0, getPuzzleNumber(today) - 1)} dailies to catch up on`, href: '/archive' };
  const pitchMore = [...bpmNext, ...yesterdayNext, archiveNext];
  const bpmMore: NextAction[] = [
    ...(!pitch.dailyDone ? [{ label: 'Today’s pitchd puzzle', detail: 'Hear 4 notes, play them back · 2 min', onClick: () => switchView('menu') }] : []),
    { label: 'Past pitchd puzzles', detail: 'Play any daily you missed', href: '/archive' },
  ];
  const showChrome = gameState === 'home' && (homeView !== 'bpm-home' || bpmPhase === 'idle');
  const isArticle = homeView === 'article' || homeView === 'bpm-article';

  return (
    <main className={`${gameState === 'home' ? 'relative z-10 min-h-[100dvh]' : 'fixed inset-0 z-40 h-[100dvh] overflow-hidden'} flex w-full select-none flex-col items-center justify-center p-4 sm:p-8 bg-[#050505]`}>
      <ParticleField state={gameState} />

      {gameState !== 'home' && gameState !== 'results' && (
        <div className="absolute top-8 left-8 text-white font-display tracking-widest uppercase opacity-60" aria-live="polite">
          Round {pitch.currentRound} <span className="text-text-muted">/ 5</span>
        </div>
      )}

      <div className="relative z-10 w-full max-w-4xl flex flex-col items-center justify-center min-h-[60vh]">
        {gameState === 'home' && (
          <div className="flex flex-col items-center justify-center w-full px-0 sm:px-4 animate-in fade-in zoom-in-95 duration-1000">
            <div
              className={`w-full bg-[#050505] border border-white/10 rounded-3xl p-6 sm:p-8 shadow-2xl relative overflow-hidden transition-[max-width,height] duration-500 ease-in-out ${isNarrowView(homeView) ? 'max-w-[420px]' : 'max-w-[520px]'} ${isArticle ? 'select-text' : ''}`}
              style={cardHeight !== undefined ? { height: cardHeight + 64 } : undefined}
            >
              <div className="absolute top-0 right-0 w-64 h-64 bg-white/[0.03] rounded-full blur-3xl pointer-events-none transform translate-x-1/3 -translate-y-1/3" />

              {homeView === 'bpm-home' && bpmPhase === 'listening' && (
                <div className="absolute top-5 right-7 flex flex-col items-end z-20 pointer-events-none" aria-hidden="true">
                  <span className="text-4xl font-display text-white leading-none tracking-tighter">{bpm.countdown}</span>
                  <span className="text-[9px] uppercase tracking-[0.2em] text-text-muted mt-0.5">sec</span>
                </div>
              )}

              <div ref={cardInnerRef}>
                {homeView === 'menu' && (
                  <PitchMenu
                    game={pitch}
                    today={today}
                    mode={selectedPitchMode}
                    setMode={setSelectedPitchMode}
                    globalStats={globalStats}
                    challenge={pitchChallenge}
                    archive={pitchArchive}
                    more={[...bpmNext, archiveNext]}
                    onAcceptArchive={() => pitchArchive && startArchive(pitchArchive.date, pitchArchive.vs)}
                    onDismissArchive={() => setPitchArchive(null)}
                    onStart={(m) => startPitch(m)}
                    onAcceptChallenge={() => pitchChallenge && startPitch('endless', pitchChallenge.seed)}
                    onDismissChallenge={() => setPitchChallenge(null)}
                    onLeaderboard={fetchLeaderboard}
                    onStats={() => switchView('stats')}
                    onHelp={() => setHelp({ game: 'pitch', start: null })}
                  />
                )}

                {homeView === 'stats' && (
                  <StatsView
                    title="Your Stats"
                    accent="purple"
                    max={MAX_GAME_SCORE}
                    scores={pitch.localStats?.scoreHistory ?? []}
                    tiles={[
                      { value: pitch.localStats?.gamesPlayed ?? 0, label: 'Played' },
                      { value: pitch.streak, label: <>Current<br />Streak</> },
                      { value: pitch.localStats?.maxStreak ?? 0, label: <>Max<br />Streak</> },
                    ]}
                    onClose={() => switchView('menu')}
                    closeLabel="Back to menu"
                  />
                )}

                {homeView === 'rank' && (
                  <LeaderboardView
                    entries={leaderboard}
                    puzzleNumber={getPuzzleNumber(today)}
                    myScore={pitch.dailyResult?.total ?? null}
                    canPlayDaily={!pitch.dailyDone}
                    onPlayDaily={() => { setSelectedPitchMode('daily'); switchView('menu'); }}
                    onClose={() => switchView('menu')}
                  />
                )}

                {homeView === 'articles' && (
                  <ArticleListView
                    title="Ear Training Guides"
                    intro="Articles on music theory, pitch recognition, and auditory memory."
                    articles={pitchArticles}
                    kind="pitch"
                    onBack={() => switchView('menu')}
                    onOpen={openArticle}
                  />
                )}

                {homeView === 'scoring' && (
                  <ScoringView
                    title="How Scoring Works"
                    intro="pitchd. uses a harmonic scoring engine based on music theory. You're rewarded for identifying correct harmonic relationships."
                    rows={PITCH_SCORING}
                    maxText={<>A perfect 5-round game yields exactly <span className="text-white font-bold">50 points</span>.</>}
                    onBack={() => switchView('menu')}
                  />
                )}

                {homeView === 'bpm-home' && (
                  <BpmGame
                    game={bpm}
                    bpmGlobalGames={globalStats?.bpmGames ?? null}
                    challenge={bpmChallenge}
                    more={bpmMore}
                    onStart={startBpm}
                    onDismissChallenge={() => setBpmChallenge(null)}
                    onHelp={() => setHelp({ game: 'bpm', start: null })}
                    switchView={switchView}
                  />
                )}

                {homeView === 'bpm-articles' && (
                  <ArticleListView
                    title="Rhythm & BPM Guides"
                    intro="Articles on tempo training, beat recognition, and rhythmic ear development."
                    articles={bpmArticles}
                    kind="bpm"
                    onBack={() => switchView('bpm-home')}
                    onOpen={openArticle}
                  />
                )}

                {homeView === 'bpm-scoring' && (
                  <ScoringView
                    title="BPM Scoring"
                    intro="After listening to the metronome, tap along or drag the slider to your BPM guess. Your score depends on how close you get."
                    rows={BPM_SCORING}
                    maxText={<>A perfect 5-round BPM game yields exactly <span className="text-white font-bold">20 points</span>.</>}
                    onBack={() => switchView('bpm-home')}
                  />
                )}

                {homeView === 'bpm-stats' && (
                  <StatsView
                    title="BPM Stats"
                    accent="orange"
                    max={BPM_MAX_SCORE}
                    decimals={1}
                    scores={bpm.bpmScoreHistory}
                    tiles={[
                      { value: bpm.bpmGamesPlayed, label: 'Played' },
                      { value: bpm.bpmBest > 0 ? bpm.bpmBest.toFixed(1) : '—', label: 'Best' },
                      { value: bpm.bpmStreak, label: <>Daily<br />Streak</> },
                    ]}
                    onClose={() => switchView('bpm-home')}
                    closeLabel="Back to BPM"
                  />
                )}

                {isArticle && activeArticle && activeArticle.kind === (homeView === 'bpm-article' ? 'bpm' : 'pitch') && (
                  <ArticleDetailView
                    kind={activeArticle.kind}
                    slug={activeArticle.slug}
                    article={activeArticle.data}
                    failed={activeArticle.failed}
                    onBack={() => switchView(activeArticle.kind === 'bpm' ? 'bpm-articles' : 'articles')}
                    onPlay={() => switchView(activeArticle.kind === 'bpm' ? 'bpm-home' : 'menu')}
                  />
                )}
              </div>
            </div>
          </div>
        )}

        {gameState === 'listen' && <ListenStage activeNoteIdx={pitch.activeNoteIdx} />}
        {gameState === 'play' && <PlayStage game={pitch} />}
        {gameState === 'reveal' && <RevealStage game={pitch} />}
        {gameState === 'results' && (
          <ResultsStage
            game={pitch}
            challenge={pitchChallenge}
            archiveVs={pitch.playMode === 'archive' && pitchArchive?.date === pitch.playDate ? pitchArchive.vs : null}
            more={pitchMore}
            onPlayAgain={() => startPitch('endless')}
            onBackToMenu={backToMenu}
          />
        )}
      </div>

      {showChrome && <ModeSwitcher isBpm={isBpmView(homeView)} switchView={switchView} />}
      <ToastContainer />
      {showChrome && <FooterPill isBpm={isBpmView(homeView)} switchView={switchView} />}

      {help && (
        <HowToPlay
          game={help.game}
          open
          onClose={() => setHelp(null)}
          onStart={help.start ?? undefined}
        />
      )}
    </main>
  );
}
