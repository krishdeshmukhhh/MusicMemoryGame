import type { Metadata } from 'next';
import GameShell from '@/components/GameShell';
import HomeInfo from '@/components/HomeInfo';

export const metadata: Metadata = {
  alternates: { canonical: 'https://pitchd.net' },
};


export default function Page() {
  return (
    <>
      {/* JSON-LD Structured Data — rendered server-side for crawlers */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "VideoGame",
            "name": "pitchd.",
            "description": "Two free daily ear training games: a pitch memory game where you recreate 4-note sequences on a piano across 5 rounds (50 pts max), and a BPM Guesser where you match mystery tempos by tapping or using a slider (20 pts max). Daily challenges, global leaderboard, no sign-up needed.",
            "genre": ["Musical", "Puzzle", "Educational"],
            "playMode": "SinglePlayer",
            "applicationCategory": "Game",
            "operatingSystem": "WebBrowser",
            "url": "https://pitchd.net",
            "offers": { "@type": "Offer", "price": "0", "priceCurrency": "USD" }
          })
        }}
      />

      {/* Interactive Game — Client Component */}
      <GameShell />
      <HomeInfo game="pitch" />
    </>
  );
}
