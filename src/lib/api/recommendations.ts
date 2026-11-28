import type { ProductRecord } from "@/lib/api/products"
import { authHeaders, getApiBase, ensureOk } from "@/lib/api/http"

export interface RecommendationsPage {
  items: ProductRecord[]
  total: number
  offset: number
  limit: number
  has_more: boolean
  feed_session_id?: string | null
}

export async function fetchProductRecommendations(
  offset = 0,
  limit = 24,
  options?: {
    refreshSeed?: number
    feedSessionId?: string
    cityId?: number
  },
): Promise<RecommendationsPage> {
  const params = new URLSearchParams({
    offset: String(offset),
    limit: String(limit),
  })
  if (options?.refreshSeed != null) {
    params.set("refresh_seed", String(options.refreshSeed))
  }
  if (options?.feedSessionId) {
    params.set("feed_session_id", options.feedSessionId)
  }
  if (options?.cityId != null) {
    params.set("city_id", String(options.cityId))
  }
  const res = await fetch(
    `${getApiBase()}/api/products/recommendations?${params}`,
    {
      headers: authHeaders(),
      cache: "no-store",
    },
  )
  if (!res.ok) {
    await ensureOk(res)
  }
  return res.json()
}

export async function markProductNotInterested(productId: number): Promise<void> {
  const res = await fetch(
    `${getApiBase()}/api/products/${productId}/not-interested`,
    {
      method: "POST",
      headers: authHeaders(),
    },
  )
  if (!res.ok) {
    await ensureOk(res)
  }
}
