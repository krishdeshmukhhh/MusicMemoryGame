// components/ui.tsx: small presentational pieces shared by the game views.
import type { ReactNode } from 'react';
import { ArrowLeft, X } from 'lucide-react';

export const BTN_PRIMARY =
  'rounded-full bg-white text-black font-semibold tracking-widest uppercase hover:bg-neutral-200 active:scale-[0.98] transition-all disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white';
export const BTN_SECONDARY =
  'rounded-full border border-white/20 text-white tracking-widest uppercase hover:bg-white/10 transition-all disabled:opacity-30 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white';
export const BTN_TEXT =
  'text-text-muted hover:text-white text-xs tracking-[0.2em] uppercase transition-colors';

/** Pill toggle with a sliding white thumb (Daily / Endless, Pitch / BPM, Slider / Tap). */
export function SegmentedToggle<T extends string>({
  options, value, onChange, label, fullWidth = false, size = 'sm',
}: {
  options: { value: T; label: ReactNode }[];
  value: T;
  onChange: (v: T) => void;
  label: string;
  fullWidth?: boolean;
  size?: 'sm' | 'md';
}) {
  const idx = Math.max(0, options.findIndex(o => o.value === value));
  const inset = size === 'md' ? 6 : 4;
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={`relative flex ${fullWidth ? 'w-full' : 'w-fit'} ${size === 'md' ? 'p-1.5 backdrop-blur-md shadow-lg' : 'p-1'} rounded-full bg-white/5 border border-white/10`}
    >
      <div
        aria-hidden="true"
        className="absolute rounded-full bg-white shadow-sm pointer-events-none transition-transform duration-200 ease-in-out"
        style={{
          top: inset, bottom: inset, left: inset,
          width: `calc(${100 / options.length}% - ${(inset * 2) / options.length}px)`,
          transform: `translateX(${idx * 100}%)`,
        }}
      />
      {options.map(o => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            role="radio"
            aria-checked={active}
            onClick={() => onChange(o.value)}
            className={`relative z-10 ${fullWidth ? 'flex-1' : size === 'md' ? 'w-[64px]' : 'min-w-[80px] px-3'} ${size === 'md' ? 'py-2 tracking-[0.2em]' : 'py-1.5 tracking-widest'} text-[10px] uppercase font-bold text-center transition-colors duration-150 ${active ? 'text-black' : 'text-text-muted hover:text-white'}`}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

export function CloseButton({ onClick, label }: { onClick: () => void; label: string }) {
  return (
    <button onClick={onClick} className="text-text-muted hover:text-white transition-colors" aria-label={label}>
      <X className="size-5" />
    </button>
  );
}

export function BackButton({ onClick, children = 'Back' }: { onClick: () => void; children?: ReactNode }) {
  return (
    <button onClick={onClick} className="flex items-center gap-2 text-text-muted hover:text-white transition-colors text-xs uppercase tracking-widest mb-8">
      <ArrowLeft className="size-3.5" /> {children}
    </button>
  );
}

export function StatTile({ value, label }: { value: ReactNode; label: ReactNode }) {
  return (
    <div className="flex flex-col items-center">
      <span className="text-4xl font-display text-white leading-none mb-1 tabular-nums">{value}</span>
      <span className="text-[10px] text-text-muted uppercase tracking-widest text-center">{label}</span>
    </div>
  );
}

/** Bar chart of the last 10 scores. */
export function ScoreHistory({ scores, max, accent, decimals = 0 }: {
  scores: number[];
  max: number;
  accent: 'purple' | 'orange';
  decimals?: number;
}) {
  const recent = scores.slice(-10);
  if (recent.length === 0) {
    return (
      <div className="flex items-center justify-center h-32 text-text-muted text-xs uppercase tracking-widest border-b border-white/10 pb-2 mt-auto">
        No games played yet
      </div>
    );
  }
  const hover = accent === 'orange' ? 'group-hover:bg-orange-500/80' : 'group-hover:bg-purple-500/80';
  const avg = recent.reduce((a, b) => a + b, 0) / recent.length;
  return (
    <figure className="w-full mt-auto">
      <div className="flex items-end justify-center gap-2 h-32 border-b border-white/10 pb-2 relative w-full" role="img"
        aria-label={`Last ${recent.length} scores: ${recent.map(s => s.toFixed(decimals)).join(', ')}`}>
        {recent.map((score, i) => (
          <div key={i} className="flex flex-col items-center justify-end w-8 h-full group relative">
            <div className="opacity-0 group-hover:opacity-100 transition-opacity text-[10px] text-white/60 absolute -top-4">{score.toFixed(decimals)}</div>
            <div className={`w-full bg-white/20 ${hover} transition-colors rounded-t-sm`} style={{ height: `${Math.max(10, (score / max) * 100)}%` }} />
          </div>
        ))}
      </div>
      <figcaption className="text-center text-[10px] text-text-muted uppercase tracking-widest mt-3">
        Average <span className="text-white tabular-nums">{avg.toFixed(decimals === 0 ? 1 : decimals)}</span> / {max}
      </figcaption>
    </figure>
  );
}

/** Pulsing dot + count, used for "N games played worldwide". */
export function LiveCount({ value, label, color }: { value: number; label: string; color: 'green' | 'orange' }) {
  const ping = color === 'orange' ? 'bg-orange-400' : 'bg-green-400';
  const dot = color === 'orange' ? 'bg-orange-500' : 'bg-green-500';
  return (
    <div className="flex items-center gap-3 mb-1.5">
      <span className="relative flex h-2 w-2" aria-hidden="true">
        <span className={`animate-ping motion-reduce:animate-none absolute inline-flex h-full w-full rounded-full ${ping} opacity-75`} />
        <span className={`relative inline-flex rounded-full h-2 w-2 ${dot}`} />
      </span>
      <span className="text-white font-sans text-xs tracking-wide tabular-nums">{value.toLocaleString()}</span>
      <span className="text-[#888] font-sans text-xs">{label}</span>
    </div>
  );
}

export function SecondaryStat({ value, label }: { value: string; label: string }) {
  return (
    <div className="flex items-center gap-3">
      <span className="relative flex h-2 w-2" aria-hidden="true" />
      <span className="text-white font-sans text-xs tracking-wide tabular-nums">{value}</span>
      <span className="text-[#888] font-sans text-xs">{label}</span>
    </div>
  );
}

/** Head-to-head banner shown when the player opened a friend's challenge link. */
export function ChallengeBanner({ vs, accent, onAccept, onDismiss }: {
  vs: number | null;
  accent: 'purple' | 'orange';
  onAccept: () => void;
  onDismiss: () => void;
}) {
  const border = accent === 'orange' ? 'border-orange-500/40 bg-orange-500/5' : 'border-purple-500/40 bg-purple-500/5';
  return (
    <div className={`w-full rounded-2xl border ${border} p-5 mb-6 flex flex-col gap-3`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <span className="text-[10px] uppercase tracking-[0.2em] text-text-muted block mb-1">You’ve been challenged</span>
          <p className="text-white text-sm leading-snug">
            {vs !== null
              ? <>A friend scored <span className="font-display text-lg tabular-nums">{vs.toFixed(2)}</span> on this exact game. Same {accent === 'orange' ? 'tempos' : 'notes'}, your turn.</>
              : <>Play the exact game your friend played.</>}
          </p>
        </div>
        <CloseButton onClick={onDismiss} label="Dismiss challenge" />
      </div>
      <button onClick={onAccept} className={`${BTN_PRIMARY} w-full py-3 text-xs`}>Accept challenge</button>
    </div>
  );
}

export type NextAction = { label: string; detail?: string; onClick?: () => void; href?: string };

/**
 * "Keep playing" block shown after a game: the other game's daily, a past puzzle, the
 * archive. Gives a finished player an obvious next step instead of leaving.
 */
export function KeepPlaying({ actions, accent }: { actions: NextAction[]; accent: 'purple' | 'orange' }) {
  if (actions.length === 0) return null;
  const hover = accent === 'orange' ? 'group-hover:text-orange-300' : 'group-hover:text-purple-300';
  const cls = 'group flex items-center justify-between gap-3 w-full px-4 py-3 rounded-2xl bg-white/5 border border-white/10 hover:bg-white/10 transition-colors text-left';
  const body = (a: NextAction) => (
    <>
      <span className="flex flex-col">
        <span className={`text-white text-sm font-display transition-colors ${hover}`}>{a.label}</span>
        {a.detail && <span className="text-text-muted text-[11px]">{a.detail}</span>}
      </span>
      <span className="text-text-muted group-hover:text-white transition-colors" aria-hidden="true">→</span>
    </>
  );
  return (
    <nav aria-label="Keep playing" className="w-full flex flex-col gap-2">
      <span className="text-[10px] uppercase tracking-[0.2em] text-text-muted">Keep playing</span>
      {actions.map(a => a.href
        ? <a key={a.label} href={a.href} className={cls}>{body(a)}</a>
        : <button key={a.label} type="button" onClick={a.onClick} className={cls}>{body(a)}</button>)}
    </nav>
  );
}
