// lib/rate-limit.ts: fixed-window, in-memory rate limiter for the write endpoints.
// Best effort: each serverless instance has its own memory, so this stops a single
// client hammering one instance (counter inflation, brute-force submissions) but is not a
// global guarantee. For that, use Vercel Firewall rate rules or Upstash Ratelimit.

type Window = { start: number; count: number };

export function createRateLimiter({ limit, windowMs }: { limit: number; windowMs: number }) {
  const hits = new Map<string, Window>();

  return function allow(key: string, now: number = Date.now()): boolean {
    // Prune expired windows occasionally so memory stays bounded.
    if (hits.size > 5000) {
      for (const [k, w] of hits) if (now - w.start >= windowMs) hits.delete(k);
    }
    const w = hits.get(key);
    if (!w || now - w.start >= windowMs) {
      hits.set(key, { start: now, count: 1 });
      return true;
    }
    if (w.count >= limit) return false;
    w.count += 1;
    return true;
  };
}

/** Client IP from the proxy headers Vercel sets; falls back to a shared bucket. */
export function clientKey(req: Request): string {
  const fwd = req.headers.get('x-forwarded-for');
  return fwd?.split(',')[0]?.trim() || req.headers.get('x-real-ip') || 'unknown';
}
