// lib/anim.ts: the few animations the app needs, without an animation library.
// (Replaced gsap, which cost ~25 KB gzipped for three tweens.)

export const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);

/** Tween a number with requestAnimationFrame. Returns a cancel function. */
export function animateNumber(
  from: number,
  to: number,
  durationMs: number,
  onUpdate: (value: number) => void,
  ease: (t: number) => number = easeOutCubic,
): () => void {
  if (typeof requestAnimationFrame === 'undefined' || durationMs <= 0) {
    onUpdate(to);
    return () => {};
  }
  const start = performance.now();
  let frame = requestAnimationFrame(function step(now) {
    const t = Math.min(1, (now - start) / durationMs);
    onUpdate(from + (to - from) * ease(t));
    if (t < 1) frame = requestAnimationFrame(step);
  });
  return () => cancelAnimationFrame(frame);
}

/** Springy "key press" squash used by the piano (Web Animations API). */
export function pressBounce(el: Element | null | undefined) {
  if (!el || typeof (el as HTMLElement).animate !== 'function') return;
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
  // The keys carry `origin-top`, so the squash anchors at the top edge.
  (el as HTMLElement).animate(
    [{ transform: 'scaleY(0.94)' }, { transform: 'scaleY(1)' }],
    { duration: 300, easing: 'cubic-bezier(0.34, 1.8, 0.64, 1)' },
  );
}
