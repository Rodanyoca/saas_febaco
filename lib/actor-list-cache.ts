const ACTOR_LIST_CACHE_TTL_MS = 60_000

type CacheEntry = {
  value: unknown
  expiresAt: number
}

const cache = new Map<string, CacheEntry>()

export function readActorListCache<T>(key: string, now = Date.now()): T | undefined {
  const entry = cache.get(key)
  if (!entry) return undefined
  if (entry.expiresAt <= now) {
    cache.delete(key)
    return undefined
  }
  return entry.value as T
}

export function writeActorListCache<T>(key: string, value: T, now = Date.now()): void {
  cache.set(key, { value, expiresAt: now + ACTOR_LIST_CACHE_TTL_MS })
}

export function clearActorListCache(key?: string): void {
  if (key) cache.delete(key)
  else cache.clear()
}
