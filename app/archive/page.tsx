import type { Metadata } from 'next';
import Link from 'next/link';
import ArchiveList from '@/components/ArchiveList';

const URL = 'https://pitchd.net/archive';
const OG = 'https://pitchd.net/api/og?title=Every+Past+Daily+Puzzle&game=pitch&kicker=Archive';
const DESCRIPTION = 'Play every past pitchd daily puzzle. Missed a day? Each archive puzzle has the exact notes everyone heard that day. Free, no sign-up.';

export const metadata: Metadata = {
  title: 'Archive: Play Every Past Daily Ear Training Puzzle',
  description: DESCRIPTION,
  keywords: ['pitchd archive', 'past daily puzzles', 'ear training puzzles', 'daily music game archive', 'wordle archive for musicians'],
  alternates: { canonical: URL },
  openGraph: {
    title: 'pitchd. Archive: Every Past Daily Puzzle',
    description: 'Missed a day? Play every past daily puzzle.',
    url: URL,
    type: 'website',
    images: [{ url: OG, width: 1200, height: 630, alt: 'pitchd. archive' }],
  },
  twitter: { card: 'summary_large_image', title: 'pitchd. Archive', description: 'Missed a day? Play every past daily puzzle.', images: [OG] },
};

export default function ArchivePage() {
  return (
    <main className="min-h-screen w-full flex flex-col items-center px-4 py-8 sm:p-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'pitchd.', item: 'https://pitchd.net' },
              { '@type': 'ListItem', position: 2, name: 'Archive', item: URL },
            ],
          }),
        }}
      />
      <div className="w-full max-w-3xl mt-8 sm:mt-16 bg-surface-2 px-5 py-10 sm:p-14 rounded-3xl border border-border shadow-2xl">
        <nav aria-label="Breadcrumb" className="mb-10 text-text-muted text-xs uppercase tracking-widest">
          <Link href="/" className="hover:text-white transition-colors">pitchd.</Link>
          <span className="mx-2 text-text-faint">/</span>
          <span aria-current="page">Archive</span>
        </nav>
        <h1 className="text-4xl sm:text-5xl font-display text-white tracking-tighter leading-tight mb-4">Every past puzzle</h1>
        <p className="text-[#a0a0a0] mb-3 max-w-lg">
          Missed a day? Every pitchd daily is here, with the exact notes everyone heard that day. Hear 4 notes, play them back, 5 rounds.
        </p>
        <p className="text-text-muted text-sm mb-10 max-w-lg">
          Archive games don’t affect your streak or the leaderboard. Your best score on each puzzle is saved on this device.
        </p>

        <ArchiveList />

        <div className="mt-12 pt-8 border-t border-white/10 flex flex-wrap gap-4 justify-center">
          <Link href="/" className="px-6 py-3 rounded-full bg-white text-black font-semibold tracking-widest uppercase hover:bg-neutral-200 text-xs">Today’s puzzle</Link>
          <Link href="/bpm" className="px-6 py-3 rounded-full border border-white/20 text-white tracking-widest uppercase hover:bg-white/10 text-xs">Play BPM Guesser</Link>
          <Link href="/tools" className="px-6 py-3 rounded-full border border-white/20 text-white tracking-widest uppercase hover:bg-white/10 text-xs">Free tools</Link>
        </div>
      </div>
    </main>
  );
}
