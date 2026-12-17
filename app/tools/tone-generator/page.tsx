import type { Metadata } from 'next';
import ToneGenerator from '@/components/ToneGenerator';
import ToolPage, { type Faq } from '@/components/ToolPage';
import { articlePath } from '@/lib/articles';
import { PITCH_ARTICLES } from '@/lib/pitch-articles';

const URL = 'https://pitchd.net/tools/tone-generator';
const OG = 'https://pitchd.net/api/og?title=Online+Tone+Generator&game=pitch&kicker=Free+tool';
const DESCRIPTION = 'Free online tone generator: play any frequency from 20 Hz to 20,000 Hz as a sine, square, triangle or sawtooth wave. Shows the nearest musical note. No download, no sign-up.';

export const metadata: Metadata = {
  title: 'Online Tone Generator: Play Any Frequency (20 Hz to 20 kHz)',
  description: DESCRIPTION,
  keywords: ['tone generator', 'online tone generator', 'frequency generator', 'hz generator', 'sine wave generator', '440 hz tone', '432 hz tone', 'test tone', 'audio frequency generator'],
  alternates: { canonical: URL },
  openGraph: {
    title: 'Online Tone Generator | pitchd.',
    description: 'Play any frequency from 20 Hz to 20 kHz in your browser.',
    url: URL,
    type: 'website',
    images: [{ url: OG, width: 1200, height: 630, alt: 'Online tone generator' }],
  },
  twitter: { card: 'summary_large_image', title: 'Online Tone Generator', description: 'Play any frequency from 20 Hz to 20 kHz in your browser.', images: [OG] },
};

const FAQ: Faq[] = [
  {
    q: 'How do I use this tone generator?',
    a: 'Type a frequency or drag the slider, choose a waveform and press Play. The slider is logarithmic, so each octave takes up the same width. Use ÷2 and ×2 to jump an octave, or the arrow keys to nudge by 1 Hz (Shift + arrow moves a semitone). The address bar updates as you go, so you can bookmark or share an exact tone.',
  },
  {
    q: 'What frequency is the note A4?',
    a: 'A4 is 440 Hz, the standard tuning reference. Middle C (C4) is about 261.63 Hz. Each octave doubles the frequency, so A5 is 880 Hz and A3 is 220 Hz, and each semitone multiplies it by about 1.0595. The readout under the frequency shows the nearest note and how many cents sharp or flat the tone is.',
  },
  {
    q: 'What is the difference between sine, square, triangle and sawtooth waves?',
    a: 'A sine wave is a pure tone with no overtones, the best choice for hearing tests and tuning. Triangle adds a few soft odd harmonics. Square has strong odd harmonics and sounds hollow and buzzy. Sawtooth contains every harmonic and is the brightest; it is the classic starting point for synth sounds. Square and sawtooth sound much louder at the same volume.',
  },
  {
    q: 'What range of frequencies can humans hear?',
    a: 'Roughly 20 Hz to 20,000 Hz for young listeners. The top end falls with age: many adults stop hearing above 14 to 16 kHz. Your headphones or speakers also limit what you can hear; most laptop speakers reproduce little below 100 Hz.',
  },
  {
    q: 'Is it safe to listen to test tones?',
    a: 'Keep the volume low and raise it slowly, especially with headphones. Pure tones at high frequencies can be uncomfortable and loud ones can damage hearing. The tone stops automatically if you switch tabs.',
  },
];

const RELATED = ['perfect-pitch-vs-relative-pitch', 'interval-recognition-training', 'how-to-train-your-ears', 'why-cant-i-sing-in-tune'];

export default function ToneGeneratorPage() {
  return (
    <ToolPage
      name="Tone Generator"
      url={URL}
      title="Online Tone Generator"
      intro="Play any frequency from 20 Hz to 20,000 Hz as a sine, square, triangle or sawtooth wave, and see the nearest musical note."
      description={DESCRIPTION}
      accent="orange"
      cta={{
        title: 'Can you remember a pitch?',
        body: 'Hearing one tone is easy. Holding four in your head is the real test. pitchd. plays a short melody and you play it back on a piano. New daily puzzle every day.',
        href: '/',
        label: 'Play pitchd.',
      }}
      faq={FAQ}
      relatedTitle="Ear Training Guides"
      related={RELATED.filter(slug => PITCH_ARTICLES[slug]).map(slug => ({ href: articlePath('pitch', slug), title: PITCH_ARTICLES[slug].title }))}
    >
      <ToneGenerator />
    </ToolPage>
  );
}
