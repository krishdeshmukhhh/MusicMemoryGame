import type { Metadata } from 'next';
import TapTempo from '@/components/TapTempo';
import ToolPage, { type Faq } from '@/components/ToolPage';
import { articlePath } from '@/lib/articles';
import { BPM_ARTICLES } from '@/lib/bpm-articles';

const URL = 'https://pitchd.net/tools/tap-tempo';
const OG = 'https://pitchd.net/api/og?title=Tap+Tempo+%26+BPM+Counter&game=bpm&kicker=Free+tool';
const DESCRIPTION = 'Tap along to any song to find its BPM instantly. Free tap tempo tool with a built-in metronome, tempo markings and BPM-to-milliseconds delay times.';

export const metadata: Metadata = {
  title: 'Tap Tempo: Free Online BPM Counter & Metronome',
  description: DESCRIPTION,
  keywords: ['tap tempo', 'bpm counter', 'bpm tapper', 'find bpm of a song', 'online metronome', 'bpm to ms', 'delay time calculator', 'tempo finder'],
  alternates: { canonical: URL },
  openGraph: {
    title: 'Tap Tempo: Free BPM Counter | pitchd.',
    description: 'Tap along to any song to find its BPM. Built-in metronome and BPM-to-ms delay times.',
    url: URL,
    type: 'website',
    images: [{ url: OG, width: 1200, height: 630, alt: 'Tap Tempo BPM counter' }],
  },
  twitter: { card: 'summary_large_image', title: 'Tap Tempo: Free BPM Counter', description: 'Tap along to any song to find its BPM.', images: [OG] },
};

const FAQ: Faq[] = [
  {
    q: 'How do I find the BPM of a song?',
    a: 'Play the song and tap the big button (or press Space) on every beat. After four taps the counter shows the tempo, and it gets more accurate the longer you tap. Tap on the kick drum or the snare backbeat, wherever the pulse feels strongest.',
  },
  {
    q: 'How accurate is tap tempo?',
    a: 'The counter averages your last 16 taps, so small timing slips cancel out. Tapping steadily for 8 to 10 seconds usually lands within 1 BPM of the true tempo. If the number keeps drifting, the song may have a live drummer whose tempo actually moves.',
  },
  {
    q: 'Why does the counter show half or double the tempo I expected?',
    a: 'You are probably tapping every other beat, or tapping eighth notes. A song at 140 BPM tapped on beats 2 and 4 reads 70. Both are valid; genres such as hip-hop and drum and bass are often felt at half time.',
  },
  {
    q: 'How do I convert BPM to milliseconds?',
    a: 'One beat (a quarter note) lasts 60,000 ÷ BPM milliseconds, so at 120 BPM a quarter note is 500 ms and an eighth note is 250 ms. The table under the counter lists straight, dotted and triplet lengths for setting delay and reverb times.',
  },
];

const RELATED = ['how-to-find-bpm-of-a-song', 'how-to-count-bpm-by-ear', 'common-bpm-ranges-by-genre', 'how-djs-count-bpm'];

export default function TapTempoPage() {
  return (
    <ToolPage
      name="Tap Tempo"
      url={URL}
      title="Tap Tempo"
      intro="Tap along to any song to find its BPM. Then check the tempo with the metronome, or copy delay times for your mix."
      description={DESCRIPTION}
      accent="orange"
      cta={{
        title: 'Can you hear a tempo without tapping?',
        body: 'BPM Guesser plays a mystery tempo for four seconds. Guess it within 3% for a perfect score. There’s a new daily puzzle every day.',
        href: '/bpm',
        label: 'Play BPM Guesser',
      }}
      faq={FAQ}
      relatedTitle="BPM Guides"
      related={RELATED.filter(slug => BPM_ARTICLES[slug]).map(slug => ({ href: articlePath('bpm', slug), title: BPM_ARTICLES[slug].title }))}
    >
      <TapTempo />
    </ToolPage>
  );
}
