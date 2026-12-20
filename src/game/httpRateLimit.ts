/**
 * HTTP admission control for the single-process Express server (RT-4 hardening).
 *
 * The paid LLM routes were reachable from every interface with no throttle, so
 * any LAN device could drain provider quota. This module is deliberately pure:
 * no express import, no timers, no RNG, an injected clock. `server.ts` mounts
 * the two tiers as middleware on `/api/*`; `httpRateLimit.test.ts` pins the
 * algorithm with a fake clock.
 *
 * Determinism matters: the same clock inputs always produce the same decision,
 * so a test can assert the exact 429 threshold instead of racing a real timer.
 */

export interface RateLimitConfig {
  /** Burst size; also the token ceiling. */
  capacity: number;
  /** Sustained rate. */
  refillPerSecond: number;
}

export interface RateLimitDecision {
  allowed: boolean;
  limit: number;
  /** floor(tokens after the take). */
  remaining: number;
  /** Seconds until one request would be admitted; 0 when a token is available. */
  resetSeconds: number;
  /** 0 when allowed; >= 1 when denied. */
  retryAfterSeconds: number;
}

export interface TokenBucket {
  take(key: string, cost?: number): RateLimitDecision;
  /** Live key count, for the idle-prune test and diagnostics. */
  size(): number;
}

/**
 * 60 requests per minute, burst 60: generous for a local single-player UI,
 * where the Codex and screen mounts can fire a handful of `/api` reads in a row.
 */
export const GENERAL_LIMIT: RateLimitConfig = { capacity: 60, refillPerSecond: 1 };

/**
 * 12 requests per minute, burst 12: these routes spend money and can fan out
 * into several provider calls (Architect = 1 drafter + 3 judges, Swarm = up to
 * 5 parallel turns). The red-team reproduction showed 10 rapid audience calls
 * all succeeding; this tier caps that at 12 in a burst and one every five
 * seconds sustained.
 */
export const LLM_LIMIT: RateLimitConfig = { capacity: 12, refillPerSecond: 0.2 };

/** A key with no traffic for this long is evicted, so the map stays bounded. */
export const RATE_LIMIT_IDLE_MS = 10 * 60 * 1000;

/** How often the housekeeping sweep may run at most. */
const SWEEP_INTERVAL_MS = 60 * 1000;

/**
 * Hard ceiling on tracked keys (SV-F2). A new key arriving at the cap first
 * sweeps every entry idle longer than `RATE_LIMIT_IDLE_MS` (regardless of the
 * minute timer); if the map is still full it evicts the least-recently-seen
 * entry (smallest `lastRefillMs`, ties broken by ascending lexicographic key
 * order) until there is room. The new key is inserted afterwards, so `size()`
 * never exceeds this value. Existing keys are never evicted by their own take.
 */
export const MAX_TRACKED_KEYS = 512;

/**
 * Exact, query-stripped paths that spend a provider call. `/api/llm-config` and
 * `/api/docs` are deliberately absent: neither calls an LLM (the registry route
 * returns metadata and redacted health only).
 */
export const LLM_ROUTES: ReadonlySet<string> = new Set<string>([
  '/api/chat',
  '/api/audience',
  '/api/architect-propose',
  '/api/swarm-deliberate',
  '/api/vetting-candidates',
  '/api/vetting-questions',
  '/api/geopolitics-news',
  '/api/geopolitics-news/auto',
  '/api/expand-doctrine',
  '/api/historical-search',
  '/api/agent-collaborate',
  '/api/explain-lore',
  '/api/courtship-chat',
  '/api/companion-chat',
  '/api/family-chat',
  '/api/companion-lore',
  '/api/maps-agent',
  '/api/torture-act',
]);

/**
 * Canonical form of a request path for tier classification. Mirrors how
 * Express's default router matches a route: case-insensitive, non-strict
 * (one optional trailing slash), query and fragment excluded. Duplicate
 * slashes are collapsed and trailing slashes removed as defence in depth:
 * Express does not route those spellings to a handler, but they must never
 * be charged to the cheaper bucket either. No percent-decoding, no dot
 * segment resolution, no timers, no RNG.
 *
 * An absolute-form request target (RFC 9112 §3.2.2, e.g.
 * `POST http://host/api/chat HTTP/1.1`) carries its scheme and authority in
 * `req.originalUrl`, while Express routes on the pathname those precede. The
 * optional `scheme://authority` prefix is therefore stripped before the
 * query/fragment cut so such requests are classified like the path Express
 * actually matched.
 */
export function canonicalRoutePath(path: string): string {
  if (typeof path !== 'string' || path.length === 0) return '';
  let out = path.replace(/^[a-z][a-z0-9+.-]*:\/\/[^/?#]*/i, '');
  const q = out.indexOf('?');
  if (q >= 0) out = out.slice(0, q);
  const h = out.indexOf('#');
  if (h >= 0) out = out.slice(0, h);
  out = out.toLowerCase().replace(/\/{2,}/g, '/');
  if (out.length > 1) out = out.replace(/\/+$/, '');
  return out;
}

/**
 * True when the path is one of the paid LLM routes after canonicalisation:
 * every spelling Express's default router would match (any case, one optional
 * trailing slash, query/fragment tolerated) is classified into the LLM tier.
 * Duplicate-slash spellings are classified defensively even though Express
 * routes them to its 404 handler.
 */
export function isLlmRoute(path: string): boolean {
  if (typeof path !== 'string' || path.length === 0) return false;
  return LLM_ROUTES.has(canonicalRoutePath(path));
}

function isLoopbackIpv4(value: string): boolean {
  const parts = value.split('.');
  if (parts.length !== 4) return false;
  if (!parts.every((part) => /^\d{1,3}$/.test(part) && Number(part) <= 255)) return false;
  return Number(parts[0]) === 127;
}

/**
 * Loopback in every form a peer address or a HOST value can take: `127.0.0.1`,
 * any `127.0.0.0/8` address, `::1`, an IPv4-mapped `::ffff:127.0.0.1`, optional
 * `[...]` brackets and a `%zone` suffix, plus the literal `localhost` (the bind
 * banner accepts a hostname; a peer socket address never is one).
 */
export function isLoopbackAddress(address: string | null | undefined): boolean {
  if (typeof address !== 'string') return false;
  let value = address.trim().toLowerCase();
  if (value.length === 0) return false;
  if (value.startsWith('[') && value.endsWith(']')) value = value.slice(1, -1);
  const zoneIndex = value.indexOf('%');
  if (zoneIndex >= 0) value = value.slice(0, zoneIndex);
  if (value === 'localhost') return true;
  if (value === '::1' || value === '0:0:0:0:0:0:0:1') return true;
  if (value.startsWith('::ffff:')) return isLoopbackIpv4(value.slice('::ffff:'.length));
  return isLoopbackIpv4(value);
}

/**
 * The real peer address. `req.socket.remoteAddress` wins over `req.ip` because
 * Express only fills `req.ip` from forwarding headers when `trust proxy` is
 * enabled — and this server never enables it. A spoofed `X-Forwarded-For`
 * therefore cannot mint a fresh bucket; behind a reverse proxy every request
 * keys to the proxy's socket address and shares one bucket (degraded
 * throughput, never a bypass).
 */
export function clientAddress(req: {
  ip?: string;
  socket?: { remoteAddress?: string };
}): string {
  const socketAddress = req.socket?.remoteAddress;
  if (typeof socketAddress === 'string' && socketAddress.length > 0) return socketAddress;
  if (typeof req.ip === 'string' && req.ip.length > 0) return req.ip;
  return 'unknown';
}

/**
 * Create a token bucket. `now` is injected so tests drive time explicitly; it
 * must return milliseconds.
 */
export function createTokenBucket(
  config: RateLimitConfig,
  now: () => number = Date.now,
): TokenBucket {
  const capacity = Math.max(1, config.capacity);
  const refillPerSecond = Math.max(0, config.refillPerSecond);
  interface BucketState {
    tokens: number;
    lastRefillMs: number;
  }
  const buckets = new Map<string, BucketState>();
  let lastSweepMs = now();

  const refillSecondsUntilOne = (tokens: number): number => {
    if (tokens >= 1) return 0;
    if (refillPerSecond <= 0) return Number.MAX_SAFE_INTEGER;
    return Math.ceil((1 - tokens) / refillPerSecond);
  };

  /** Housekeeping sweep: drop every entry idle longer than the idle window. */
  const sweepIdle = (nowMs: number): void => {
    lastSweepMs = nowMs;
    for (const [bucketKey, bucketState] of buckets) {
      if (nowMs - bucketState.lastRefillMs > RATE_LIMIT_IDLE_MS) buckets.delete(bucketKey);
    }
  };

  /**
   * Deterministic eviction for room-making at the hard cap: the entry with the
   * smallest `lastRefillMs` (least recently seen) goes first; equal timestamps
   * are broken by ascending lexicographic key order, never by Map insertion
   * order. Returns false only when the map is empty.
   */
  const evictLeastRecentlySeen = (): boolean => {
    let victimKey: string | null = null;
    let victimMs = Infinity;
    for (const [bucketKey, bucketState] of buckets) {
      if (
        bucketState.lastRefillMs < victimMs ||
        (bucketState.lastRefillMs === victimMs && (victimKey === null || bucketKey < victimKey))
      ) {
        victimKey = bucketKey;
        victimMs = bucketState.lastRefillMs;
      }
    }
    if (victimKey === null) return false;
    buckets.delete(victimKey);
    return true;
  };

  return {
    take(key: string, cost = 1): RateLimitDecision {
      const nowMs = now();
      const requestedCost = Math.max(1, cost);
      let state = buckets.get(key);
      if (!state) {
        if (buckets.size >= MAX_TRACKED_KEYS) {
          sweepIdle(nowMs); // idle entries go first, even off the minute timer
          while (buckets.size >= MAX_TRACKED_KEYS) {
            if (!evictLeastRecentlySeen()) break; // deterministic LRU, ties by ascending key
          }
        }
        state = { tokens: capacity, lastRefillMs: nowMs };
        buckets.set(key, state);
      } else {
        const elapsedSeconds = Math.max(0, nowMs - state.lastRefillMs) / 1000;
        state.tokens = Math.min(capacity, state.tokens + elapsedSeconds * refillPerSecond);
        state.lastRefillMs = nowMs;
      }

      let decision: RateLimitDecision;
      if (state.tokens >= requestedCost) {
        state.tokens -= requestedCost;
        decision = {
          allowed: true,
          limit: capacity,
          remaining: Math.floor(state.tokens),
          resetSeconds: refillSecondsUntilOne(state.tokens),
          retryAfterSeconds: 0,
        };
      } else {
        const waitSeconds =
          refillPerSecond <= 0
            ? Number.MAX_SAFE_INTEGER
            : Math.ceil((requestedCost - state.tokens) / refillPerSecond);
        decision = {
          allowed: false,
          limit: capacity,
          remaining: 0,
          resetSeconds: Math.max(1, waitSeconds),
          retryAfterSeconds: Math.max(1, waitSeconds),
        };
      }

      // Periodic housekeeping, unchanged cadence. The current key was just
      // touched (`lastRefillMs = nowMs`), so it is never idle and needs no skip.
      if (nowMs - lastSweepMs >= SWEEP_INTERVAL_MS) sweepIdle(nowMs);

      return decision;
    },

    size(): number {
      return buckets.size;
    },
  };
}
