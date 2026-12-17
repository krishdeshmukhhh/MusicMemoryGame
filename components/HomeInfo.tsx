// Visible "how it works / FAQ" section below the game on / and /bpm. It replaces the old
// visually hidden (sr-only) block: Google wants FAQ structured data to match content users
// can see, so the FAQPage JSON-LD is generated from the same list rendered here.
import Link from 'next/link';
import { articlePath, toArticleIndex } from '@/lib/articles';
import { PITCH_ARTICLES } from '@/lib/pitch-articles';
import { BPM_ARTICLES } from '@/lib/bpm-articles';

type Faq = { q: string; a: string };

const PITCH_FAQ: Faq[] = [
  {
    q: 'What is pitchd.?',
    a: 'pitchd. is a free daily ear training game. You hear a 4-note melody, then play it back on an on-screen piano, over 5 rounds. Everyone gets the same puzzle each day, ranked on a global leaderboard. There is also a BPM Guesser rhythm game, where you hear a mystery tempo and guess the BPM.',
  },
  {
    q: 'Do I need perfect pitch to play?',
    a: 'No. The scoring rewards relative pitch too: landing an octave, a perfect fifth or a fourth away from the target still earns partial credit. It works as ear training for beginners and advanced musicians alike.',
  },
  {
    q: 'Is pitchd. free?',
    a: 'Yes. It is completely free, with no sign-up or account. Open the site and play.',
  },
  {
    q: 'What is the difference between Daily and Endless?',
    a: 'Daily gives every player the same 5 rounds once per day, ranked on the leaderboard, and builds your streak. Endless is unlimited practice with a fresh random game each time; you can send any Endless game to a friend so they play the exact same notes.',
  },
  {
    q: 'Can I play past daily puzzles?',
    a: 'Yes. The archive has every past daily with the exact notes everyone heard that day. Archive games don’t affect your streak or the leaderboard.',
  },
  {
    q: 'How is the score calculated?',
    a: 'Each round is worth up to 10 points: 2.5 per note for an exact match. Near misses earn partial credit: an octave scores 2.0, a perfect fifth 1.5, a perfect fourth 1.25 and one semitone off 1.0. A flawless game totals 50 points.',
  },
  {
    q: 'Can ear training improve my pitch recognition?',
    a: 'Yes. True absolute pitch mostly develops in early childhood, but daily practice builds strong relative pitch and pitch memory at any age, and those are the skills most musicians rely on.',
  },
];

const BPM_FAQ: Faq[] = [
  {
    q: 'How does the BPM Guesser work?',
    a: 'A metronome plays a mystery tempo for a few seconds, then stops. Tap along to the beat or drag the slider to set your guess; the slider plays a live click at your guess so you can compare. Five rounds, about a minute.',
  },
  {
    q: 'How is the BPM Guesser scored?',
    a: 'By how far off you are, as a percentage of the target. Perfect (within 3%) earns 3 to 4 points, Great (within 8%) 2 to 3, Good (within 15%) 1 to 2, Close (within 25%) up to 1, and a Miss 0. The maximum over 5 rounds is 20 points.',
  },
  {
    q: 'What tempos does the game use?',
    a: 'Tempos range from 60 to 152 BPM across easy, medium and hard pools. You won’t know the difficulty in advance; that is part of the challenge.',
  },
  {
    q: 'How can I get better at guessing BPM?',
    a: 'Learn a few anchors (60 BPM is one beat per second, 120 is two), tap along to songs you know and check them with a tap tempo tool, and practise with a metronome. Active guessing improves tempo memory much faster than passive listening.',
  },
];

const TOOLS = [
  { href: '/tools/perfect-pitch-test', label: 'Perfect Pitch Test' },
  { href: '/tools/interval-trainer', label: 'Interval Ear Trainer' },
  { href: '/tools/tone-generator', label: 'Tone Generator' },
  { href: '/tools/metronome', label: 'Online Metronome' },
  { href: '/tools/tap-tempo', label: 'Tap Tempo BPM Counter' },
];

const PITCH_INDEX = toArticleIndex(PITCH_ARTICLES);
const BPM_INDEX = toArticleIndex(BPM_ARTICLES);

const H2 = 'text-2xl font-display text-white mb-4 tracking-tight';
const P = 'text-[#a0a0a0] leading-relaxed mb-4';
const LINK = 'block py-1.5 text-[#a0a0a0] hover:text-white transition-colors text-sm';

export default function HomeInfo({ game }: { game: 'pitch' | 'bpm' }) {
  const isBpm = game === 'bpm';
  const faq = isBpm ? BPM_FAQ : PITCH_FAQ;

  return (
    <section
      aria-label={isBpm ? 'About the BPM Guesser' : 'About pitchd.'}
      className="relative z-10 w-full bg-[#050505] border-t border-white/5 px-5 pt-16 pb-40 select-text"
    >
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'FAQPage',
            mainEntity: faq.map(f => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
          }),
        }}
      />
      <div className="max-w-2xl mx-auto font-sans">
        {isBpm ? (
          <>
            <h1 className="text-4xl sm:text-5xl font-display text-white tracking-tighter leading-tight mb-6">BPM Guesser: a free rhythm and tempo game</h1>
            <p className={P}>
              How good is your internal clock? A metronome plays a mystery tempo for a few seconds. Then it stops, and you tap
              the beat or slide to the BPM you heard. Five rounds, one new daily puzzle, and a streak to keep.
            </p>
            <h2 className={H2}>How to play</h2>
            <ol className="list-decimal pl-5 mb-8 space-y-1.5 text-[#a0a0a0]">
              <li>Press Start. A metronome clicks at a mystery tempo with a countdown.</li>
              <li>When it stops, tap along or drag the slider. The slider plays your guess live.</li>
              <li>Submit and see how close you were. Five rounds make a game, up to 20 points.</li>
            </ol>
          </>
        ) : (
          <>
            <h1 className="text-4xl sm:text-5xl font-display text-white tracking-tighter leading-tight mb-6">A daily ear training game for your pitch memory</h1>
            <p className={P}>
              Most people don’t have perfect pitch, but everyone has pitch memory, and it can be trained. Every day pitchd. plays
              the same short melodies to every player. Listen, play them back on the piano, and see how your ears compare.
            </p>
            <h2 className={H2}>How to play</h2>
            <ol className="list-decimal pl-5 mb-4 space-y-1.5 text-[#a0a0a0]">
              <li>Listen to 4 notes played on a piano.</li>
              <li>Play them back in order (click, tap, or use your keyboard: A W S E D F…).</li>
              <li>See what you got right. Five rounds make a game, up to 50 points.</li>
            </ol>
            <p className={`${P} mb-8`}>
              Scoring follows music theory: an exact note is worth 2.5 points, and an octave, fifth, fourth or a semitone off
              still earn partial credit. <Link href="/scoring" className="text-white underline underline-offset-4 decoration-white/30 hover:decoration-white">Full scoring details</Link>.
            </p>
          </>
        )}

        <h2 className={H2}>Questions</h2>
        <div className="mb-12">
          {faq.map(f => (
            <details key={f.q} className="group border-b border-white/10 py-4">
              <summary className="cursor-pointer list-none flex items-center justify-between gap-4 text-white font-display text-lg">
                {f.q}
                <span className="text-text-muted transition-transform group-open:rotate-45" aria-hidden="true">+</span>
              </summary>
              <p className="mt-3 text-[#a0a0a0] leading-relaxed">{f.a}</p>
            </details>
          ))}
        </div>

        <div className="grid sm:grid-cols-2 gap-x-10 gap-y-10">
          <nav aria-label="Play">
            <h2 className="text-lg font-display text-white mb-3">Play</h2>
            <Link href="/" className={LINK}>Today’s pitch puzzle</Link>
            <Link href="/bpm" className={LINK}>BPM Guesser</Link>
            <Link href="/archive" className={LINK}>Past puzzles (archive)</Link>
            <Link href={isBpm ? '/bpm/scoring' : '/scoring'} className={LINK}>How scoring works</Link>
          </nav>
          <nav aria-label="Free tools">
            <h2 className="text-lg font-display text-white mb-3">Free tools</h2>
            {TOOLS.map(t => <Link key={t.href} href={t.href} className={LINK}>{t.label}</Link>)}
          </nav>
          <nav aria-label={isBpm ? 'Rhythm and BPM guides' : 'Ear training guides'}>
            <h2 className="text-lg font-display text-white mb-3">{isBpm ? 'Rhythm & BPM guides' : 'Ear training guides'}</h2>
            {(isBpm ? BPM_INDEX : PITCH_INDEX).map(a => (
              <Link key={a.slug} href={articlePath(game, a.slug)} className={LINK}>{a.title}</Link>
            ))}
          </nav>
          <nav aria-label={isBpm ? 'Ear training guides' : 'Rhythm and BPM guides'}>
            <h2 className="text-lg font-display text-white mb-3">{isBpm ? 'Ear training guides' : 'Rhythm & BPM guides'}</h2>
            {(isBpm ? PITCH_INDEX : BPM_INDEX).map(a => (
              <Link key={a.slug} href={articlePath(isBpm ? 'pitch' : 'bpm', a.slug)} className={LINK}>{a.title}</Link>
            ))}
          </nav>
        </div>
      </div>
    </section>
  );
}
