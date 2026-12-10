/**
 * A small single-flight + bounded cache for server-side, LLM-backed results.
 *
 * Two problems it solves, both observed in `server.ts`'s news auto-ingest:
 *  - a cache miss on two concurrent requests fired the (paid) LLM twice; now
 *    both callers await one shared request;
 *  - a `Map` keyed by a time window grew for the life of the process; now only
 *    the newest `limit` successful entries are retained (oldest evicted first).
 *
 * Failures are never cached, so a transient provider error can be retried on
 * the next request. The helper is timer-free and dependency-free so it can be
 * unit-tested with `node:test`.
 */
export interface SingleFlightCache<K, V> {
  get(key: K): V | undefined;
  delete(key: K): boolean;
  readonly size: number;
  /**
   * Return the cached value, join an in-flight load for the same key, or start
   * one. `shouldCache` can veto caching a resolved value (e.g. a 503 payload
   * that should be retried once credentials are configured).
   */
  run(key: K, load: () => Promise<V>, shouldCache?: (value: V) => boolean): Promise<V>;
}

export function createSingleFlightCache<K, V>(limit = 32): SingleFlightCache<K, V> {
  const values = new Map<K, V>();
  const inFlight = new Map<K, Promise<V>>();
  const maxEntries = Math.max(1, Math.floor(limit));

  return {
    get: (key) => values.get(key),
    delete: (key) => values.delete(key),
    get size() {
      return values.size;
    },
    run(key, load, shouldCache) {
      // `has` (not a value comparison) so a legitimately cached `undefined`
      // value is still a hit rather than re-billing the upstream call.
      if (values.has(key)) return Promise.resolve(values.get(key) as V);

      const pending = inFlight.get(key);
      if (pending) return pending;

      const started = (async () => {
        try {
          const value = await load();
          if (!shouldCache || shouldCache(value)) {
            values.set(key, value);
            while (values.size > maxEntries) {
              const oldest = values.keys().next().value as K | undefined;
              if (oldest === undefined) break;
              values.delete(oldest);
            }
          }
          return value;
        } finally {
          // Whether the load resolved or rejected, the next caller may retry.
          inFlight.delete(key);
        }
      })();

      inFlight.set(key, started);
      return started;
    },
  };
}
