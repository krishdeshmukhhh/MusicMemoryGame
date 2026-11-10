import type { Metadata } from 'next';
import Metronome from '@/components/Metronome';
import ToolPage, { type Faq } from '@/components/ToolPage';
import { articlePath } from '@/lib/articles';
import { BPM_ARTICLES } from '@/lib/bpm-articles';

const URL = 'https://pitchd.net/tools/metronome';
const OG = 'https://pitchd.net/api/og?title=Free+Online+Metronome&game=bpm&kicker=Free+tool';
const DESCRIPTION = 'Free online metronome with a sample-accurate click, 20 to 300 BPM, time signatures from 2/4 to 7/8, an accented downbeat and tap tempo. No download, no sign-up.';

export const metadata: Metadata = {
  title: 'Online Metronome: Free, Accurate, With Time Signatures',
  description: DESCRIPTION,
  keywords: ['online metronome', 'metronome', 'free metronome', 'metronome online', 'bpm metronome', 'click track', 'metronome 3/4', 'metronome 6/8', 'practice metronome'],
  alternates: { canonical: URL },
  openGraph: {
    title: 'Free Online Metronome | pitchd.',
    description: 'Sample-accurate online metronome with time signatures, accents and tap tempo.',
    url: URL,
    type: 'website',
    images: [{ url: OG, width: 1200, height: 630, alt: 'Online metronome' }],
  },
  twitter: { card: 'summary_large_image', title: 'Free Online Metronome', description: 'Sample-accurate metronome with time signatures and tap tempo.', images: [OG] },
};

const FAQ: Faq[] = [
  {
    q: 'Is this online metronome accurate?',
    a: 'Yes. Clicks are scheduled on the Web Audio clock, which runs on your sound card rather than the browser’s main thread, so busy tabs and slow phones don’t make the beat drift. The timing error is well under a millisecond.',
  },
  {
    q: 'How do I use a metronome to practice?',
    a: 'Start slower than you think you need: the tempo where you can play a passage cleanly every time. Play it three times perfectly, then raise the tempo by 4 to 8 BPM. If it falls apart, drop back. Small steps build speed faster than repeated sloppy attempts.',
  },
  {
    q: 'What time signature should I choose?',
    a: 'Most pop, rock and hip-hop is in 4/4. Waltzes and many folk songs are in 3/4. 6/8 has a lilting two-pulse feel (count 1-2-3 4-5-6). The accent on beat 1 helps you keep your place in the bar; turn it off for a plain click.',
  },
  {
    q: 'What BPM is a normal tempo?',
    a: 'Around 60 BPM is slow (a resting heartbeat), 100 to 120 BPM is a comfortable medium tempo for most pop, and 160 BPM and above is fast. The tempo marking under the number (Adagio, Moderato, Allegro and so on) gives the classical name for each range.',
  },
];

const RELATED = ['metronome-practice-internal-clock', 'how-to-improve-rhythm', 'how-to-train-your-tempo-ear', 'what-is-bpm-in-music'];

export default function MetronomePage() {
  return (
    <ToolPage
      name="Metronome"
      url={URL}
      title="Online Metronome"
      intro="A sample-accurate click from 20 to 300 BPM, with time signatures, an accented downbeat and tap tempo."
      description={DESCRIPTION}
      accent="orange"
      cta={{
        title: 'How good is your internal clock?',
        body: 'Practicing with a click builds a steady sense of tempo. Test it: BPM Guesser plays a mystery tempo and you guess the BPM. New daily puzzle every day.',
        href: '/bpm',
        label: 'Play BPM Guesser',
      }}
      faq={FAQ}
      relatedTitle="Rhythm Guides"
      related={RELATED.filter(slug => BPM_ARTICLES[slug]).map(slug => ({ href: articlePath('bpm', slug), title: BPM_ARTICLES[slug].title }))}
    >
      <Metronome />
    </ToolPage>
  );
}
