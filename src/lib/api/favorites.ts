import type { ProductRecord } from "@/lib/api/products"
import { apiHeaders, getApiBase, ensureOk } from "@/lib/api/http"
import { invalidateCatalogCache } from "@/lib/catalog-cache"

export interface FavoriteRecord {
  id: number
  product_id: number
  created_at: string
  product: ProductRecord
}

const FAVORITES_CACHE_TTL_MS = 30_000
let favoritesCache: { data: FavoriteRecord[]; fetchedAt: number } | null = null

export function invalidateFavoritesCache(): void {
  favoritesCache = null
}

export async function fetchFavorites(force = false): Promise<FavoriteRecord[]> {
  if (
    !force &&
    favoritesCache &&
    Date.now() - favoritesCache.fetchedAt < FAVORITES_CACHE_TTL_MS
  ) {
    return favoritesCache.data
  }

  const res = await fetch(`${getApiBase()}/api/favorites`, {
    headers: apiHeaders(),
  })
  if (!res.ok) await ensureOk(res)
  const data = (await res.json()) as FavoriteRecord[]
  favoritesCache = { data, fetchedAt: Date.now() }
  return data
}

export async function addFavorite(productId: number): Promise<FavoriteRecord> {
  const res = await fetch(`${getApiBase()}/api/favorites/${productId}`, {
    method: "POST",
    headers: apiHeaders(),
  })
  if (!res.ok) await ensureOk(res)
  invalidateFavoritesCache()
  invalidateCatalogCache()
  return res.json()
}

export async function removeFavorite(productId: number): Promise<void> {
  const res = await fetch(`${getApiBase()}/api/favorites/${productId}`, {
    method: "DELETE",
    headers: apiHeaders(),
  })
  if (!res.ok) await ensureOk(res)
  invalidateFavoritesCache()
  invalidateCatalogCache()
}
