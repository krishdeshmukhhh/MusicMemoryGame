import type { Metadata } from 'next';
import PerfectPitchTest from '@/components/PerfectPitchTest';
import ToolPage, { type Faq } from '@/components/ToolPage';
import { articlePath } from '@/lib/articles';
import { PITCH_ARTICLES } from '@/lib/pitch-articles';

const URL = 'https://pitchd.net/tools/perfect-pitch-test';
const OG = 'https://pitchd.net/api/og?title=Do+You+Have+Perfect+Pitch%3F&game=pitch&kicker=Free+test';
const DESCRIPTION = 'Free online perfect pitch test. Hear 10 notes with no reference tone and name each one. Find out in two minutes whether you have absolute pitch.';

export const metadata: Metadata = {
  title: 'Perfect Pitch Test: Do You Have Absolute Pitch?',
  description: DESCRIPTION,
  keywords: ['perfect pitch test', 'absolute pitch test', 'do i have perfect pitch', 'perfect pitch quiz', 'pitch test online', 'note identification test', 'ear test'],
  alternates: { canonical: URL },
  openGraph: {
    title: 'Perfect Pitch Test | pitchd.',
    description: 'Ten notes, no reference tone. Can you name them?',
    url: URL,
    type: 'website',
    images: [{ url: OG, width: 1200, height: 630, alt: 'Perfect pitch test' }],
  },
  twitter: { card: 'summary_large_image', title: 'Perfect Pitch Test', description: 'Ten notes, no reference tone. Can you name them?', images: [OG] },
};

const FAQ: Faq[] = [
  {
    q: 'How does this perfect pitch test work?',
    a: 'You hear one note at a time from a three-octave range, with no reference note beforehand, and name it. Only the note name counts, not the octave. Because there is no reference, you can’t work it out from the previous note, which is what separates absolute pitch from relative pitch.',
  },
  {
    q: 'What score means I have perfect pitch?',
    a: 'Random guessing gets about 1 in 12 right. People with absolute pitch typically name 9 or 10 out of 10, quickly and consistently, every time they take it. A single high score could be luck or a strong memory for one note, so take the test a few times.',
  },
  {
    q: 'How rare is perfect pitch?',
    a: 'Estimates are around 1 in 10,000 people in the general population, higher among musicians who started training before age six and among speakers of tonal languages such as Mandarin and Cantonese.',
  },
  {
    q: 'Can I learn perfect pitch as an adult?',
    a: 'True absolute pitch is very hard to acquire as an adult, though some training studies show real gains. Relative pitch, recognising intervals and melodies, is fully trainable at any age and is what most professional musicians rely on.',
  },
];

const RELATED = ['perfect-pitch-vs-relative-pitch', 'how-to-get-perfect-pitch-as-an-adult', 'relative-pitch-exercises', 'interval-recognition-training'];

export default function PerfectPitchTestPage() {
  return (
    <ToolPage
      name="Perfect Pitch Test"
      url={URL}
      title="Perfect Pitch Test"
      intro="Ten notes, no reference tone. Name each one to find out whether you have absolute pitch."
      description={DESCRIPTION}
      accent="purple"
      cta={{
        title: 'Now test your pitch memory',
        body: 'Most people don’t have perfect pitch, but everyone has pitch memory, and you can train it. pitchd. plays four notes; you play them back. New daily puzzle every day.',
        href: '/',
        label: 'Play pitchd.',
      }}
      faq={FAQ}
      relatedTitle="Ear Training Guides"
      related={RELATED.filter(slug => PITCH_ARTICLES[slug]).map(slug => ({ href: articlePath('pitch', slug), title: PITCH_ARTICLES[slug].title }))}
    >
      <PerfectPitchTest />
    </ToolPage>
  );
}
