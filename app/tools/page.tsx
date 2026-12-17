import type { Metadata } from 'next';
import Link from 'next/link';

const URL = 'https://pitchd.net/tools';

export const metadata: Metadata = {
  title: 'Free Music Tools: Perfect Pitch Test, Interval Trainer, Metronome, Tone Generator',
  description: 'Free browser-based music tools: a perfect pitch test, an interval ear trainer, a sample-accurate online metronome, a tap tempo BPM counter and a tone generator. No download, no sign-up.',
  alternates: { canonical: URL },
};

const TOOLS = [
  {
    href: '/tools/perfect-pitch-test',
    name: 'Perfect Pitch Test',
    body: 'Ten notes, no reference tone. Find out whether you have absolute pitch.',
    accent: 'group-hover:text-purple-400',
  },
  {
    href: '/tools/interval-trainer',
    name: 'Interval Ear Trainer',
    body: 'Hear two notes, name the interval. All 12 intervals, with a reference song for each.',
    accent: 'group-hover:text-purple-400',
  },
  {
    href: '/tools/metronome',
    name: 'Online Metronome',
    body: 'Sample-accurate click from 20 to 300 BPM with time signatures, accents and tap tempo.',
    accent: 'group-hover:text-orange-400',
  },
  {
    href: '/tools/tap-tempo',
    name: 'Tap Tempo',
    body: 'Tap along to any song to find its BPM, plus BPM-to-milliseconds delay times.',
    accent: 'group-hover:text-orange-400',
  },
  {
    href: '/tools/tone-generator',
    name: 'Tone Generator',
    body: 'Play any frequency from 20 Hz to 20 kHz as a sine, square, triangle or sawtooth wave.',
    accent: 'group-hover:text-orange-400',
  },
];

export default function ToolsPage() {
  return (
    <main className="min-h-screen w-full flex flex-col items-center px-4 py-8 sm:p-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'ItemList',
            itemListElement: TOOLS.map((t, i) => ({ '@type': 'ListItem', position: i + 1, url: `https://pitchd.net${t.href}`, name: t.name })),
          }),
        }}
      />
      <div className="w-full max-w-3xl mt-8 sm:mt-16 bg-surface-2 px-5 py-10 sm:p-14 rounded-3xl border border-border shadow-2xl">
        <nav aria-label="Breadcrumb" className="mb-10 text-text-muted text-xs uppercase tracking-widest">
          <Link href="/" className="hover:text-white transition-colors">pitchd.</Link>
          <span className="mx-2 text-text-faint">/</span>
          <span aria-current="page">Tools</span>
        </nav>
        <h1 className="text-4xl sm:text-5xl font-display text-white tracking-tighter leading-tight mb-4">Free music tools</h1>
        <p className="text-[#a0a0a0] mb-10 max-w-lg">Small, fast tools for musicians. They all run in your browser with no download or sign-up.</p>
        <div className="grid gap-4">
          {TOOLS.map(t => (
            <Link key={t.href} href={t.href} className="group block p-6 rounded-2xl bg-white/5 border border-white/10 hover:bg-white/10 transition-colors">
              <h2 className={`text-xl font-display text-white ${t.accent} transition-colors mb-1`}>{t.name}</h2>
              <p className="text-[#a0a0a0] text-sm">{t.body}</p>
            </Link>
          ))}
        </div>
        <div className="mt-12 pt-8 border-t border-white/10 flex flex-wrap gap-4 justify-center">
          <Link href="/" className="px-6 py-3 rounded-full bg-white text-black font-semibold tracking-widest uppercase hover:bg-neutral-200 text-xs">Play pitchd.</Link>
          <Link href="/bpm" className="px-6 py-3 rounded-full border border-white/20 text-white tracking-widest uppercase hover:bg-white/10 text-xs">Play BPM Guesser</Link>
        </div>
      </div>
    </main>
  );
}
