// Fixed-window in-memory rate limiter for API routes (single-instance deployment).
const hits = new Map<string, { count: number; reset: number }>();

export function rateLimit(key: string, limit: number, windowMs: number): { ok: boolean; retryAfter: number } {
  const now = Date.now();
  const h = hits.get(key);
  if (!h || h.reset < now) {
    hits.set(key, { count: 1, reset: now + windowMs });
    return { ok: true, retryAfter: 0 };
  }
  h.count++;
  if (hits.size > 10000) for (const [k, v] of hits) if (v.reset < now) hits.delete(k);
  return { ok: h.count <= limit, retryAfter: Math.ceil((h.reset - now) / 1000) };
}
