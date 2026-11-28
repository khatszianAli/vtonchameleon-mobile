import type { Product } from "@/lib/types/vton"

interface CacheEntry {
  products: Product[]
  fetchedAt: number
}

const CACHE_TTL_MS = 30_000
const _cache = new Map<string, CacheEntry>()

export function catalogCacheKey(parts: Record<string, string | number | undefined>): string {
  return Object.entries(parts)
    .filter(([, v]) => v !== undefined && v !== "")
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([k, v]) => `${k}=${v}`)
    .join("&")
}

export function getCachedCatalog(key: string): Product[] | null {
  const entry = _cache.get(key)
  if (!entry) return null
  if (Date.now() - entry.fetchedAt > CACHE_TTL_MS) {
    _cache.delete(key)
    return null
  }
  return entry.products
}

export function setCachedCatalog(key: string, products: Product[]): void {
  _cache.set(key, { products, fetchedAt: Date.now() })
}

/** Drop all cached catalog pages (e.g. after login or wishlist toggle). */
export function invalidateCatalogCache(): void {
  _cache.clear()
}
