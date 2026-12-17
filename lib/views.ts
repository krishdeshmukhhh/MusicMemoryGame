// lib/views.ts: the in-card views of the single game shell, and their URLs.
// GameClient swaps `homeView` and syncs the URL with history.pushState (never router.push).

export type HomeView =
  | 'menu' | 'stats' | 'articles' | 'scoring' | 'rank'
  | 'bpm-home' | 'bpm-articles' | 'bpm-scoring' | 'bpm-stats'
  | 'article' | 'bpm-article';

export const VIEW_META: Partial<Record<HomeView, { title: string; description: string }>> = {
  menu:          { title: 'pitchd. | Free Daily Pitch Memory Game & Ear Training', description: 'Two free daily ear training games: recreate 4-note sequences on a piano to test your pitch memory, or match mystery tempos in the BPM Guesser. Rank globally. No sign-up needed.' },
  articles:      { title: 'Ear Training & Perfect Pitch Guides | pitchd.', description: 'Guides on perfect pitch, interval recognition, relative pitch, and daily ear training routines, for musicians of all levels.' },
  scoring:       { title: 'How Scoring Works: Harmonic Scoring Explained | pitchd.', description: 'How the pitchd. harmonic scoring engine awards points, from exact pitch matches to interval near-misses. Max 50 points across 5 rounds.' },
  rank:          { title: 'Daily Leaderboard | pitchd.', description: 'See today’s top pitch memory scores from players worldwide. Where do you rank?' },
  'bpm-home':    { title: 'BPM Guesser: Free Rhythm & Tempo Training Game | pitchd.', description: 'Listen to a mystery tempo and guess the BPM. Free daily rhythm ear training game. No sign-up needed.' },
  'bpm-articles':{ title: 'Rhythm & BPM Training Guides | pitchd.', description: 'Articles on tempo training, beat recognition, BPM ranges by genre, and rhythmic ear development.' },
  'bpm-scoring': { title: 'BPM Scoring Guide: How Scoring Works | pitchd.', description: 'How the BPM Guesser scoring tiers work, from Perfect (≤3% off) to Miss (>25% off). Max 20 points across 5 rounds.' },
  'bpm-stats':   { title: 'Your BPM Stats | pitchd.', description: 'Track your BPM Guesser performance, best score, and daily streak.' },
  stats:         { title: 'Your Pitch Stats | pitchd.', description: 'Track your pitch game performance, score history, and daily streak.' },
};

/** URL each view pushes to history. Article views push their own /articles/<slug> URL. */
export const VIEW_URL: Partial<Record<HomeView, string>> = {
  menu: '/', articles: '/articles', scoring: '/scoring', stats: '/', rank: '/',
  'bpm-home': '/bpm', 'bpm-articles': '/bpm/articles', 'bpm-scoring': '/bpm/scoring', 'bpm-stats': '/bpm',
};

export const isBpmView = (v: HomeView) => v.startsWith('bpm');

/** Narrow card for the game/menu views, wider for reading views. */
export const isNarrowView = (v: HomeView) => v === 'menu' || v === 'stats' || v === 'rank' || v === 'bpm-home';

export function parsePath(p: string): { view: HomeView; slug: string | null } {
  const path = p.length > 1 ? p.replace(/\/$/, '') : p;
  if (path === '/bpm')          return { view: 'bpm-home', slug: null };
  if (path === '/bpm/articles') return { view: 'bpm-articles', slug: null };
  if (path === '/bpm/scoring')  return { view: 'bpm-scoring', slug: null };
  if (path === '/articles')     return { view: 'articles', slug: null };
  if (path === '/scoring')      return { view: 'scoring', slug: null };
  const bpmArticle = path.match(/^\/bpm\/articles\/([\w-]+)$/);
  if (bpmArticle) return { view: 'bpm-article', slug: bpmArticle[1] };
  const article = path.match(/^\/articles\/([\w-]+)$/);
  if (article) return { view: 'article', slug: article[1] };
  return { view: 'menu', slug: null };
}
