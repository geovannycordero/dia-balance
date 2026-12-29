// ponytail: in-memory, so limits are per process and reset on restart. Move to Postgres or Redis
// if the app ever runs more than one instance.
const hits = new Map<string, { count: number; resetAt: number }>();

/** Records a hit and returns whether it is within the limit. */
export function rateLimit(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();

  if (hits.size > 10_000) {
    for (const [k, v] of hits) if (v.resetAt <= now) hits.delete(k);
  }

  const entry = hits.get(key);
  if (!entry || entry.resetAt <= now) {
    hits.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }

  entry.count += 1;
  return entry.count <= limit;
}
