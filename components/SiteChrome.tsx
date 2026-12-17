"use client";

import type { MouseEvent as ReactMouseEvent } from 'react';
import { SegmentedToggle } from '@/components/ui';
import { isPlainClick } from '@/components/views/CardViews';
import type { HomeView } from '@/lib/views';

/** Pitch / BPM switch pinned to the top of the home screen. */
export function ModeSwitcher({ isBpm, switchView }: { isBpm: boolean; switchView: (v: HomeView) => void }) {
  return (
    <div className="absolute top-5 left-1/2 -translate-x-1/2 z-50 animate-in slide-in-from-top-4 duration-700">
      <SegmentedToggle
        label="Choose a game"
        size="md"
        value={isBpm ? 'bpm' : 'pitch'}
        onChange={v => switchView(v === 'bpm' ? 'bpm-home' : 'menu')}
        options={[{ value: 'pitch', label: 'Pitch' }, { value: 'bpm', label: 'BPM' }]}
      />
    </div>
  );
}

const LINK = 'text-text-muted hover:text-white transition-colors text-[10px] sm:text-xs tracking-widest uppercase';
const Divider = () => <div className="w-px h-3 bg-white/10" aria-hidden="true" />;

function SocialIcon({ href, label, children }: { href: string; label: string; children: React.ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="text-text-muted hover:text-white transition-colors" aria-label={label}>
      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="size-4" aria-hidden="true">
        {children}
      </svg>
    </a>
  );
}

/** Footer pill: in-card links (real hrefs, intercepted on plain click) plus tools and socials. */
export function FooterPill({ isBpm, switchView }: { isBpm: boolean; switchView: (v: HomeView) => void }) {
  const inCard = (target: HomeView) => (e: ReactMouseEvent) => {
    if (!isPlainClick(e)) return;
    e.preventDefault();
    switchView(target);
  };

  return (
    <footer className="absolute bottom-[max(1.5rem,env(safe-area-inset-bottom))] sm:bottom-8 z-50 flex items-center gap-4 sm:gap-6 px-6 py-3 rounded-full bg-white/5 border border-white/10 backdrop-blur-md animate-in slide-in-from-bottom-8 duration-1000 shadow-2xl">
      <nav aria-label="Site" className="flex items-center gap-4 sm:gap-6">
        <a href={isBpm ? '/bpm/articles' : '/articles'} onClick={inCard(isBpm ? 'bpm-articles' : 'articles')} className={LINK}>Articles</a>
        <Divider />
        <a href={isBpm ? '/bpm/scoring' : '/scoring'} onClick={inCard(isBpm ? 'bpm-scoring' : 'scoring')} className={LINK}>Scoring</a>
        <Divider />
        <a href="/tools" className={LINK}>Tools</a>
      </nav>
      <div className="w-px h-4 bg-white/10" aria-hidden="true" />
      <div className="flex items-center gap-3">
        <span className="text-text-muted text-[10px] sm:text-xs tracking-widest uppercase hidden sm:inline mr-2">By Krish</span>
        <SocialIcon href="https://github.com/krishdeshmukhhh" label="GitHub">
          <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.2c3-.3 6-1.5 6-6.8 0-1.4-.5-2.8-1.5-3.8.1-.4.6-2-1-4-1 0-3 1.5-3 1.5-1-.3-2-.3-3-.3s-2 .3-3 .3C6 3.5 3 2 3 2c-1.5 2-1 3.6-.9 4-1 1-1.5 2.4-1.5 3.8 0 5.3 3 6.5 6 6.8-.6.5-1 1.4-1 2.8V22" />
          <path d="M9 18c-4.51 2-5-2-7-2" />
        </SocialIcon>
        <SocialIcon href="https://linkedin.com/in/krish-deshmukh" label="LinkedIn">
          <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
          <rect x="2" y="9" width="4" height="12" />
          <circle cx="4" cy="4" r="2" />
        </SocialIcon>
        <SocialIcon href="https://instagram.com/krishdevlog" label="Instagram">
          <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
          <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
          <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
        </SocialIcon>
      </div>
    </footer>
  );
}
