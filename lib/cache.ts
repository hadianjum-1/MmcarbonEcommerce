/**
 * Tiny in-memory stale-while-revalidate cache for read-heavy, rarely-changing
 * data (categories, navigation). Protects pages from slow / failing DB
 * connections:
 *  - Fresh hit (< ttlMs): returned instantly.
 *  - Stale hit: returned instantly, refreshed in the background.
 *  - Concurrent misses share a single in-flight DB request.
 *  - If the DB call fails and stale data exists, stale data is served.
 */
interface CacheEntry<T> {
  value: T;
  at: number;
}

const store = globalThis as unknown as {
  __mmCache?: Map<string, CacheEntry<unknown>>;
  __mmInflight?: Map<string, Promise<unknown>>;
};

const cache = (store.__mmCache ??= new Map());
const inflight = (store.__mmInflight ??= new Map());

function load<T>(key: string, loader: () => Promise<T>): Promise<T> {
  const existing = inflight.get(key) as Promise<T> | undefined;
  if (existing) return existing;

  const p = loader()
    .then((value) => {
      cache.set(key, { value, at: Date.now() });
      return value;
    })
    .finally(() => inflight.delete(key));

  inflight.set(key, p);
  return p;
}

export async function cached<T>(
  key: string,
  loader: () => Promise<T>,
  ttlMs = 5 * 60_000
): Promise<T> {
  const hit = cache.get(key) as CacheEntry<T> | undefined;

  if (hit) {
    if (Date.now() - hit.at > ttlMs) {
      // Stale: serve immediately, refresh quietly in the background.
      load(key, loader).catch(() => {});
    }
    return hit.value;
  }

  return load(key, loader);
}

/** Clear cached entries whose key starts with the given prefix. */
export function invalidateCache(prefix: string): void {
  for (const key of cache.keys()) {
    if (key.startsWith(prefix)) cache.delete(key);
  }
}
