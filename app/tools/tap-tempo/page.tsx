import type { Metadata } from 'next';
import Link from 'next/link';
import TapTempo from '@/components/TapTempo';
import { articlePath } from '@/lib/articles';
import { BPM_ARTICLES } from '@/lib/bpm-articles';

const URL = 'https://pitchd.net/tools/tap-tempo';
const OG = 'https://pitchd.net/api/og?title=Tap+Tempo+%26+BPM+Counter&game=bpm&kicker=Free+tool';

export const metadata: Metadata = {
  title: 'Tap Tempo — Free Online BPM Counter & Metronome',
  description: 'Tap along to any song to find its BPM instantly. Free tap tempo tool with a built-in metronome, tempo markings and BPM-to-milliseconds delay times.',
  keywords: ['tap tempo', 'bpm counter', 'bpm tapper', 'find bpm of a song', 'online metronome', 'bpm to ms', 'delay time calculator', 'tempo finder'],
  alternates: { canonical: URL },
  openGraph: {
    title: 'Tap Tempo — Free BPM Counter | pitchd.',
    description: 'Tap along to any song to find its BPM. Built-in metronome and BPM-to-ms delay times.',
    url: URL,
    type: 'website',
    images: [{ url: OG, width: 1200, height: 630, alt: 'Tap Tempo BPM counter' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Tap Tempo — Free BPM Counter',
    description: 'Tap along to any song to find its BPM.',
    images: [OG],
  },
};

const FAQ = [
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
    <main className="min-h-screen w-full flex flex-col items-center px-4 py-8 sm:p-8 z-10 relative">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "WebApplication",
            "name": "Tap Tempo — pitchd.",
            "description": "Free online tap tempo BPM counter with a metronome and BPM-to-milliseconds table.",
            "applicationCategory": "MultimediaApplication",
            "operatingSystem": "WebBrowser",
            "url": URL,
            "offers": { "@type": "Offer", "price": "0", "priceCurrency": "USD" },
          })
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "FAQPage",
            "mainEntity": FAQ.map(f => ({
              "@type": "Question",
              "name": f.q,
              "acceptedAnswer": { "@type": "Answer", "text": f.a },
            })),
          })
        }}
      />

      <div className="w-full max-w-3xl mt-8 sm:mt-16 bg-surface-2 px-5 py-10 sm:p-14 rounded-3xl border border-border shadow-2xl relative">
        <div className="absolute inset-0 rounded-3xl overflow-hidden pointer-events-none">
          <div className="absolute top-0 right-0 w-64 h-64 bg-orange-500/10 rounded-full blur-3xl transform translate-x-1/3 -translate-y-1/3" />
        </div>

        <nav className="relative z-10 mb-10 text-text-muted text-xs uppercase tracking-widest">
          <Link href="/" className="hover:text-white transition-colors">pitchd.</Link>
          <span className="mx-2 text-text-faint">/</span>
          <Link href="/bpm" className="hover:text-white transition-colors">BPM Guesser</Link>
          <span className="mx-2 text-text-faint">/</span>
          <span>Tap Tempo</span>
        </nav>

        <header className="relative z-10 text-center mb-10">
          <h1 className="text-4xl sm:text-5xl font-display text-white tracking-tighter leading-tight mb-4">Tap Tempo</h1>
          <p className="text-[#a0a0a0] max-w-lg mx-auto">
            Tap along to any song to find its BPM. Then check the tempo with the metronome, or copy delay times for your mix.
          </p>
        </header>

        <div className="relative z-10">
          <TapTempo />
        </div>

        <div className="relative z-10 mt-16 p-8 bg-black/40 rounded-2xl border border-orange-500/20 text-center">
          <h2 className="text-2xl font-display text-white mb-3">Can you hear a tempo without tapping?</h2>
          <p className="mb-6 text-sm text-[#a0a0a0]">BPM Guesser plays a mystery tempo for four seconds. Guess it within 3% for a perfect score. There&apos;s a new daily puzzle every day.</p>
          <Link
            href="/bpm"
            className="inline-block px-8 py-4 rounded-full bg-white text-black font-semibold tracking-widest uppercase hover:bg-neutral-200 active:scale-[0.98] transition-all text-sm"
          >
            Play BPM Guesser
          </Link>
        </div>

        <section className="relative z-10 mt-16 font-sans text-[#a0a0a0] leading-relaxed">
          <h2 className="text-2xl font-display text-white mb-6">Questions</h2>
          {FAQ.map(f => (
            <div key={f.q} className="mb-8">
              <h3 className="text-lg font-display text-white mb-2">{f.q}</h3>
              <p>{f.a}</p>
            </div>
          ))}
        </section>

        <nav aria-label="BPM guides" className="relative z-10 mt-8 pt-8 border-t border-white/10">
          <h2 className="text-lg font-display text-white mb-6 tracking-tight">BPM Guides</h2>
          <div className="grid sm:grid-cols-2 gap-3">
            {RELATED.filter(slug => BPM_ARTICLES[slug]).map(slug => (
              <Link
                key={slug}
                href={articlePath('bpm', slug)}
                className="group block p-4 rounded-2xl bg-white/5 border border-white/10 hover:bg-white/10 transition-colors"
              >
                <span className="text-sm font-display text-white group-hover:text-orange-400 transition-colors leading-tight">{BPM_ARTICLES[slug].title}</span>
              </Link>
            ))}
          </div>
        </nav>
      </div>
    </main>
  );
}
