import type { Metadata } from 'next';
import IntervalTrainer from '@/components/IntervalTrainer';
import ToolPage, { type Faq } from '@/components/ToolPage';
import { articlePath } from '@/lib/articles';
import { PITCH_ARTICLES } from '@/lib/pitch-articles';
import { INTERVALS } from '@/lib/intervals';

const URL = 'https://pitchd.net/tools/interval-trainer';
const OG = 'https://pitchd.net/api/og?title=Interval+Ear+Trainer&game=pitch&kicker=Free+tool';
const DESCRIPTION = 'Free interval ear training online. Hear two notes, name the interval, and learn all 12 with reference songs. Ascending, descending and harmonic. No sign-up.';

export const metadata: Metadata = {
  title: 'Interval Ear Trainer: Learn to Recognise Intervals by Ear',
  description: DESCRIPTION,
  keywords: ['interval ear training', 'interval trainer', 'interval recognition', 'ear training intervals', 'interval quiz', 'musical intervals', 'interval reference songs', 'relative pitch training'],
  alternates: { canonical: URL },
  openGraph: {
    title: 'Interval Ear Trainer | pitchd.',
    description: 'Hear two notes, name the interval. Free online interval ear training.',
    url: URL,
    type: 'website',
    images: [{ url: OG, width: 1200, height: 630, alt: 'Interval ear trainer' }],
  },
  twitter: { card: 'summary_large_image', title: 'Interval Ear Trainer', description: 'Hear two notes, name the interval.', images: [OG] },
};

const FAQ: Faq[] = [
  {
    q: 'What is interval ear training?',
    a: 'An interval is the distance between two notes. Interval training teaches you to hear that distance and name it: a perfect 5th, a minor 3rd and so on. It is the foundation of relative pitch, and it is what lets musicians play melodies by ear, transcribe songs and sing in tune.',
  },
  {
    q: 'Which intervals should I learn first?',
    a: 'Start with the most distinct: the major 3rd, perfect 4th, perfect 5th and octave (the Easy level). Add the 2nds, the minor 3rd and the major 6th next. Leave the tritone, 6ths and 7ths for last. Once one direction is reliable, switch on Descending and Together.',
  },
  {
    q: 'How do reference songs help?',
    a: 'Linking each interval to the opening of a song you already know gives you something to compare against: if it sounds like "Twinkle Twinkle", it is a perfect 5th. After a few weeks you will recognise the interval itself and stop needing the song.',
  },
  {
    q: 'How long does it take to learn intervals by ear?',
    a: 'With 10 minutes a day, most people can name the Easy set reliably within one or two weeks and all twelve ascending intervals within a couple of months. Short daily sessions work much better than occasional long ones.',
  },
];

const RELATED = ['interval-recognition-training', 'relative-pitch-exercises', 'ear-training-exercises-for-beginners', 'solfege-ear-training'];

export default function IntervalTrainerPage() {
  return (
    <ToolPage
      name="Interval Trainer"
      url={URL}
      title="Interval Ear Trainer"
      intro="Hear two notes and name the interval between them. Start with four easy intervals and work up to all twelve."
      description={DESCRIPTION}
      accent="purple"
      cta={{
        title: 'Put your intervals to work',
        body: 'Recognising intervals is the key to remembering melodies. pitchd. plays four notes and you play them back on a piano. New daily puzzle every day.',
        href: '/',
        label: 'Play pitchd.',
      }}
      faq={FAQ}
      relatedTitle="Ear Training Guides"
      related={RELATED.filter(slug => PITCH_ARTICLES[slug]).map(slug => ({ href: articlePath('pitch', slug), title: PITCH_ARTICLES[slug].title }))}
    >
      <IntervalTrainer />
      {/* Crawlable, genuinely useful reference table (also visible to players). */}
      <section className="mt-14 font-sans">
        <h2 className="text-2xl font-display text-white mb-4">Interval reference songs</h2>
        <div className="overflow-x-auto rounded-2xl border border-white/10">
          <table className="w-full text-sm text-left">
            <thead className="bg-white/5 text-text-muted text-xs uppercase tracking-widest">
              <tr><th className="px-4 py-3">Interval</th><th className="px-4 py-3">Semitones</th><th className="px-4 py-3">Song (ascending)</th></tr>
            </thead>
            <tbody>
              {INTERVALS.map(i => (
                <tr key={i.short} className="border-t border-white/5 text-[#a0a0a0]">
                  <td className="px-4 py-2.5 text-white">{i.name} <span className="text-text-faint">({i.short})</span></td>
                  <td className="px-4 py-2.5 tabular-nums">{i.semitones}</td>
                  <td className="px-4 py-2.5">{i.song}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </ToolPage>
  );
}
