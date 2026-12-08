// HTTP client for connectors: per-source token-bucket rate limiting, timeouts,
// and retries with exponential backoff + jitter (honours Retry-After).
import { logger } from "./logger";

export const USER_AGENT = process.env.CONNECTOR_USER_AGENT || "AnalystRadar/1.0 (personal job discovery; respects source rate limits)";

export class HttpError extends Error {
  constructor(public status: number, public url: string, message: string, public retryable: boolean) {
    super(message);
  }
}

class TokenBucket {
  private tokens: number;
  private last = Date.now();
  constructor(private perMinute: number) { this.tokens = Math.max(1, perMinute / 6); }
  async take(): Promise<void> {
    for (;;) {
      const now = Date.now();
      this.tokens = Math.min(this.perMinute / 6, this.tokens + ((now - this.last) / 60000) * this.perMinute);
      this.last = now;
      if (this.tokens >= 1) { this.tokens -= 1; return; }
      await sleep(Math.ceil(((1 - this.tokens) / this.perMinute) * 60000));
    }
  }
}

const buckets = new Map<string, TokenBucket>();
export function limiterFor(key: string, perMinute: number): TokenBucket {
  let b = buckets.get(key);
  if (!b) { b = new TokenBucket(perMinute); buckets.set(key, b); }
  return b;
}

export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function backoffDelay(attempt: number, baseMs = 500, maxMs = 30000, retryAfter?: string | null): number {
  if (retryAfter) {
    const s = Number(retryAfter);
    if (!isNaN(s)) return Math.min(s * 1000, maxMs);
    const d = Date.parse(retryAfter);
    if (!isNaN(d)) return Math.min(Math.max(0, d - Date.now()), maxMs);
  }
  const exp = Math.min(maxMs, baseMs * 2 ** (attempt - 1));
  return Math.round(exp / 2 + Math.random() * (exp / 2));
}

export interface FetchOpts {
  sourceKey: string;
  rateLimitPerMin: number;
  headers?: Record<string, string>;
  retries?: number;
  timeoutMs?: number;
  fetchImpl?: typeof fetch;
}

export async function fetchJson<T = unknown>(url: string, opts: FetchOpts): Promise<T> {
  const retries = opts.retries ?? 4;
  const f = opts.fetchImpl ?? fetch;
  const bucket = limiterFor(opts.sourceKey, opts.rateLimitPerMin);
  let lastErr: unknown;
  for (let attempt = 1; attempt <= retries + 1; attempt++) {
    await bucket.take();
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), opts.timeoutMs ?? 20000);
    try {
      const res = await f(url, { headers: { "User-Agent": USER_AGENT, Accept: "application/json", ...opts.headers }, signal: ctrl.signal });
      if (res.ok) return (await res.json()) as T;
      const retryable = res.status === 429 || res.status >= 500;
      const err = new HttpError(res.status, url, `HTTP ${res.status} from ${new URL(url).host}`, retryable);
      if (!retryable || attempt > retries) throw err;
      lastErr = err;
      const delay = backoffDelay(attempt, 500, 30000, res.headers.get("retry-after"));
      logger.warn({ source: opts.sourceKey, status: res.status, attempt, delay }, "retrying request");
      await sleep(delay);
    } catch (e) {
      if (e instanceof HttpError && !e.retryable) throw e;
      if (e instanceof HttpError && attempt > retries) throw e;
      lastErr = e;
      if (attempt > retries) break;
      const delay = backoffDelay(attempt);
      logger.warn({ source: opts.sourceKey, err: String(e), attempt, delay }, "network error, retrying");
      await sleep(delay);
    } finally {
      clearTimeout(timer);
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error(String(lastErr));
}
