import { throwIfNotOk } from "@/lib/api/api-error"
import { apiHeaders, authHeaders, getApiBase } from "@/lib/api/http"
import type { RecommendationsPage } from "@/lib/api/recommendations"

export async function followStore(sellerId: number): Promise<void> {
  const res = await fetch(`${getApiBase()}/api/sellers/${sellerId}/follow`, {
    method: "POST",
    headers: apiHeaders(true),
  })
  await throwIfNotOk(res)
}

export async function unfollowStore(sellerId: number): Promise<void> {
  const res = await fetch(`${getApiBase()}/api/sellers/${sellerId}/follow`, {
    method: "DELETE",
    headers: apiHeaders(true),
  })
  await throwIfNotOk(res)
}

export async function fetchFollowingFeed(
  offset = 0,
  limit = 24,
  options?: { refreshSeed?: number },
): Promise<RecommendationsPage> {
  const params = new URLSearchParams({
    offset: String(offset),
    limit: String(limit),
  })
  if (options?.refreshSeed != null) {
    params.set("refresh_seed", String(options.refreshSeed))
  }
  const res = await fetch(
    `${getApiBase()}/api/products/following-feed?${params}`,
    {
      headers: authHeaders(),
      cache: "no-store",
    },
  )
  await throwIfNotOk(res)
  return res.json()
}
