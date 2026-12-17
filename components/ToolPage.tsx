// Server layout shared by the /tools/* pages: breadcrumb, header, the interactive tool,
// a "now play the game" CTA, an FAQ (with FAQPage JSON-LD) and related links.
import type { ReactNode } from 'react';
import Link from 'next/link';

export type Faq = { q: string; a: string };

type Props = {
  name: string;
  url: string;
  title: string;
  intro: string;
  description: string;
  accent: 'purple' | 'orange';
  children: ReactNode;
  cta: { title: string; body: string; href: string; label: string };
  faq: Faq[];
  related: { href: string; title: string }[];
  relatedTitle: string;
};

const ACCENT = {
  purple: { glow: 'bg-purple-500/10', border: 'border-purple-500/20', hover: 'group-hover:text-purple-400' },
  orange: { glow: 'bg-orange-500/10', border: 'border-orange-500/20', hover: 'group-hover:text-orange-400' },
};

const TOOLS = [
  { href: '/tools/perfect-pitch-test', label: 'Perfect Pitch Test' },
  { href: '/tools/metronome', label: 'Metronome' },
  { href: '/tools/tap-tempo', label: 'Tap Tempo' },
  { href: '/tools/interval-trainer', label: 'Interval Trainer' },
  { href: '/tools/tone-generator', label: 'Tone Generator' },
];

export default function ToolPage({ name, url, title, intro, description, accent, children, cta, faq, related, relatedTitle }: Props) {
  const a = ACCENT[accent];
  return (
    <main className="min-h-screen w-full flex flex-col items-center px-4 py-8 sm:p-8 z-10 relative">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify([
            {
              '@context': 'https://schema.org',
              '@type': 'WebApplication',
              name: `${name} | pitchd.`,
              description,
              applicationCategory: 'MultimediaApplication',
              operatingSystem: 'WebBrowser',
              url,
              offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
            },
            {
              '@context': 'https://schema.org',
              '@type': 'FAQPage',
              mainEntity: faq.map(f => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
            },
            {
              '@context': 'https://schema.org',
              '@type': 'BreadcrumbList',
              itemListElement: [
                { '@type': 'ListItem', position: 1, name: 'pitchd.', item: 'https://pitchd.net' },
                { '@type': 'ListItem', position: 2, name: 'Tools', item: 'https://pitchd.net/tools' },
                { '@type': 'ListItem', position: 3, name, item: url },
              ],
            },
          ]),
        }}
      />

      <div className="w-full max-w-3xl mt-8 sm:mt-16 bg-surface-2 px-5 py-10 sm:p-14 rounded-3xl border border-border shadow-2xl relative">
        <div className="absolute inset-0 rounded-3xl overflow-hidden pointer-events-none">
          <div className={`absolute top-0 right-0 w-64 h-64 ${a.glow} rounded-full blur-3xl transform translate-x-1/3 -translate-y-1/3`} />
        </div>

        <nav aria-label="Breadcrumb" className="relative z-10 mb-10 text-text-muted text-xs uppercase tracking-widest">
          <Link href="/" className="hover:text-white transition-colors">pitchd.</Link>
          <span className="mx-2 text-text-faint">/</span>
          <Link href="/tools" className="hover:text-white transition-colors">Tools</Link>
          <span className="mx-2 text-text-faint">/</span>
          <span aria-current="page">{name}</span>
        </nav>

        <header className="relative z-10 text-center mb-10">
          <h1 className="text-4xl sm:text-5xl font-display text-white tracking-tighter leading-tight mb-4">{title}</h1>
          <p className="text-[#a0a0a0] max-w-lg mx-auto">{intro}</p>
        </header>

        <div className="relative z-10">{children}</div>

        <div className={`relative z-10 mt-16 p-8 bg-black/40 rounded-2xl border ${a.border} text-center`}>
          <h2 className="text-2xl font-display text-white mb-3">{cta.title}</h2>
          <p className="mb-6 text-sm text-[#a0a0a0]">{cta.body}</p>
          <Link
            href={cta.href}
            className="inline-block px-8 py-4 rounded-full bg-white text-black font-semibold tracking-widest uppercase hover:bg-neutral-200 active:scale-[0.98] transition-all text-sm"
          >
            {cta.label}
          </Link>
        </div>

        <section className="relative z-10 mt-16 font-sans text-[#a0a0a0] leading-relaxed">
          <h2 className="text-2xl font-display text-white mb-6">Questions</h2>
          {faq.map(f => (
            <div key={f.q} className="mb-8">
              <h3 className="text-lg font-display text-white mb-2">{f.q}</h3>
              <p>{f.a}</p>
            </div>
          ))}
        </section>

        {related.length > 0 && (
          <nav aria-label={relatedTitle} className="relative z-10 mt-8 pt-8 border-t border-white/10">
            <h2 className="text-lg font-display text-white mb-6 tracking-tight">{relatedTitle}</h2>
            <div className="grid sm:grid-cols-2 gap-3">
              {related.map(r => (
                <Link key={r.href} href={r.href} className="group block p-4 rounded-2xl bg-white/5 border border-white/10 hover:bg-white/10 transition-colors">
                  <span className={`text-sm font-display text-white ${a.hover} transition-colors leading-tight`}>{r.title}</span>
                </Link>
              ))}
            </div>
          </nav>
        )}

        <nav aria-label="More tools" className="relative z-10 mt-8 pt-8 border-t border-white/10 flex flex-wrap gap-x-6 gap-y-2 justify-center text-xs uppercase tracking-widest">
          {TOOLS.filter(t => !url.endsWith(t.href)).map(t => (
            <Link key={t.href} href={t.href} className="text-text-muted hover:text-white transition-colors">{t.label}</Link>
          ))}
          <Link href="/" className="text-text-muted hover:text-white transition-colors">Play pitchd.</Link>
        </nav>
      </div>
    </main>
  );
}
