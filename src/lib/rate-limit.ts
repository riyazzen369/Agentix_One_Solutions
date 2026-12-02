import "server-only";

/*
  Dependency-free sliding-window rate limiter.
  Honest limits: state lives in this server instance's memory. On Vercel each warm function instance keeps its own
  counters and a cold start resets them, so a determined attacker spread across many instances can exceed the
  numbers below. It still stops casual floods and bot loops from one source. For a hard global limit, add a shared
  store (e.g. Upstash Redis) later.
*/
type Bucket = Map<string, number[]>;
const buckets = new Map<string, Bucket>();
const MAX_KEYS = 10_000;

export type Limit = { name: string; max: number; windowMs: number };

/** Records one hit for `key` and returns how many seconds to wait if the limit is exceeded, else 0. */
export function hit(limit: Limit, key: string, now = Date.now()): number {
  let b = buckets.get(limit.name);
  if (!b) buckets.set(limit.name, (b = new Map()));
  const recent = (b.get(key) ?? []).filter((t) => now - t < limit.windowMs);
  if (recent.length >= limit.max) {
    b.delete(key); // re-insert to keep the most recently active keys at the end (cheap LRU)
    b.set(key, recent);
    return Math.max(1, Math.ceil((recent[0] + limit.windowMs - now) / 1000));
  }
  recent.push(now);
  b.delete(key);
  b.set(key, recent);
  // Bounded memory: drop the least recently active keys instead of wiping everyone's counters.
  while (b.size > MAX_KEYS) b.delete(b.keys().next().value as string);
  return 0;
}

/** Checks several limits; returns the longest wait (0 when all pass). Every limit records the hit. */
export function hitAll(checks: [Limit, string][]): number {
  return checks.reduce((wait, [l, k]) => Math.max(wait, hit(l, k)), 0);
}

/** Test helper. */
export function resetRateLimits() {
  buckets.clear();
}
