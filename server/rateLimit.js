/** Sliding-window limiter. Best effort: each warm server instance counts separately. */
export function createRateLimiter({ max, windowMs, now = Date.now }) {
  const hits = new Map()
  return function allow(key) {
    const time = now()
    const recent = (hits.get(key) ?? []).filter((t) => time - t < windowMs)
    if (recent.length >= max) {
      hits.set(key, recent)
      return false
    }
    recent.push(time)
    hits.set(key, recent)
    if (hits.size > 1000) {
      for (const [k, list] of hits) {
        if (list.every((t) => time - t >= windowMs)) hits.delete(k)
      }
    }
    return true
  }
}
