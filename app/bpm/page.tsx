import type { Metadata } from 'next';
import GameShell from '@/components/GameShell';
import HomeInfo from '@/components/HomeInfo';

export const metadata: Metadata = {
  title: 'BPM Guesser — Free Rhythm & Tempo Training Game',
  description: 'Test your sense of rhythm. Listen to a mystery tempo and guess the BPM — can you match it exactly? Free rhythm ear training game, no sign-up needed.',
  keywords: ['bpm game', 'bpm guesser', 'tempo training game', 'rhythm ear training', 'guess the bpm', 'metronome game', 'beat recognition', 'music rhythm game', 'free bpm test', 'pitchd'],
  alternates: { canonical: 'https://pitchd.net/bpm' },
  openGraph: {
    title: 'BPM Guesser | pitchd.',
    description: 'Listen to a mystery tempo and guess the BPM. Free rhythm ear training game — no sign-up needed.',
    url: 'https://pitchd.net/bpm',
    siteName: 'pitchd.',
    type: 'website',
    images: [{ url: 'https://pitchd.net/api/og?game=bpm', width: 1200, height: 630, alt: 'pitchd. BPM Guesser' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'BPM Guesser | pitchd.',
    description: 'Can you match the mystery tempo? Free rhythm training game.',
    images: ['https://pitchd.net/api/og?game=bpm'],
  },
};

export default function BpmPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "WebApplication",
            "name": "BPM Guesser — pitchd.",
            "description": "A 5-round rhythm game where you listen to a mystery metronome tempo and guess the BPM by tapping along or using a slider. Score is based on percentage accuracy.",
            "applicationCategory": "Game",
            "genre": ["Rhythm", "Music", "Educational"],
            "operatingSystem": "WebBrowser",
            "url": "https://pitchd.net/bpm",
            "offers": { "@type": "Offer", "price": "0", "priceCurrency": "USD" },
            "featureList": ["5-round tempo guessing game", "Real-time metronome feedback", "Percentage-based scoring", "No sign-up required"]
          })
        }}
      />
      <GameShell />
      <HomeInfo game="bpm" />
    </>
  );
}
