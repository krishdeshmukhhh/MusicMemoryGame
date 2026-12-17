import { MetadataRoute } from 'next';
import { PITCH_ARTICLES } from '@/lib/pitch-articles';
import { BPM_ARTICLES } from '@/lib/bpm-articles';
import { articlePath, type ArticleKind } from '@/lib/articles';
import type { ArticleData } from '@/lib/pitch-articles';

const SITE = 'https://pitchd.net';
// Bump when the game pages, scoring guides or tools change meaningfully. A `lastmod` that is
// always "now" teaches Google to ignore it.
const PAGES_UPDATED = new Date('2026-12-16');

const newest = (all: Record<string, ArticleData>) =>
  new Date(Object.values(all).reduce((max, a) => (a.date > max ? a.date : max), ''));

export default function sitemap(): MetadataRoute.Sitemap {
  const staticRoutes: MetadataRoute.Sitemap = [
    { url: SITE,                        lastModified: PAGES_UPDATED,          changeFrequency: 'daily',   priority: 1   },
    { url: `${SITE}/bpm`,               lastModified: PAGES_UPDATED,          changeFrequency: 'daily',   priority: 0.9 },
    { url: `${SITE}/archive`,           lastModified: PAGES_UPDATED,          changeFrequency: 'daily',   priority: 0.7 },
    { url: `${SITE}/tools`,             lastModified: PAGES_UPDATED,          changeFrequency: 'monthly', priority: 0.6 },
    { url: `${SITE}/tools/perfect-pitch-test`, lastModified: PAGES_UPDATED,   changeFrequency: 'monthly', priority: 0.8 },
    { url: `${SITE}/tools/metronome`,   lastModified: PAGES_UPDATED,          changeFrequency: 'monthly', priority: 0.8 },
    { url: `${SITE}/tools/interval-trainer`, lastModified: PAGES_UPDATED,  changeFrequency: 'monthly', priority: 0.8 },
    { url: `${SITE}/tools/tone-generator`, lastModified: PAGES_UPDATED,    changeFrequency: 'monthly', priority: 0.8 },
    { url: `${SITE}/tools/tap-tempo`,   lastModified: PAGES_UPDATED,          changeFrequency: 'monthly', priority: 0.8 },
    { url: `${SITE}/articles`,          lastModified: newest(PITCH_ARTICLES), changeFrequency: 'weekly',  priority: 0.8 },
    { url: `${SITE}/bpm/articles`,      lastModified: newest(BPM_ARTICLES),   changeFrequency: 'weekly',  priority: 0.7 },
    { url: `${SITE}/scoring`,           lastModified: PAGES_UPDATED,          changeFrequency: 'monthly', priority: 0.7 },
    { url: `${SITE}/bpm/scoring`,       lastModified: PAGES_UPDATED,          changeFrequency: 'monthly', priority: 0.6 },
  ];

  const articles = (kind: ArticleKind, all: Record<string, ArticleData>, priority: number): MetadataRoute.Sitemap =>
    Object.entries(all).map(([slug, article]) => ({
      url: `${SITE}${articlePath(kind, slug)}`,
      lastModified: new Date(article.date),
      changeFrequency: 'monthly',
      priority,
    }));

  return [...staticRoutes, ...articles('pitch', PITCH_ARTICLES, 0.7), ...articles('bpm', BPM_ARTICLES, 0.6)];
}
