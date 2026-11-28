import { apiHeaders, getApiBase, ensureOk } from "@/lib/api/http"
import type { ProductRecord } from "@/lib/api/products"

export type IntentSignalType = "search" | "filter" | "category_browse" | "tag_search" | "tag_click"

export interface SearchIntentFilters {
  colors?: string[]
  sizes?: string[]
  categories?: string[]
  materials?: string[]
  minPrice?: number
  maxPrice?: number
  shopCategory?: string
}

export interface LogSearchIntentPayload {
  signalType: IntentSignalType
  queryText?: string
  tagSlug?: string
  filters?: SearchIntentFilters
  source?: string
}

/** Record a product card / detail view for the recommendation engine. */
export async function logProductView(productId: number): Promise<void> {
  const res = await fetch(`${getApiBase()}/api/products/${productId}/view`, {
    method: "POST",
    headers: apiHeaders(true),
  })
  if (!res.ok) {
    await ensureOk(res)
  }
}

export interface LogProductDwellOptions {
  keepalive?: boolean
  source?: string
}

/** Record product detail dwell time for personalized recommendations. */
export async function logProductDwell(
  productId: number,
  durationMs: number,
  options?: LogProductDwellOptions,
): Promise<void> {
  const clamped = Math.max(0, Math.min(durationMs, 120_000))
  if (clamped < 1_500) {
    return
  }

  const url = `${getApiBase()}/api/products/${productId}/dwell`
  const body = JSON.stringify({
    duration_ms: clamped,
    source: options?.source ?? "product_detail",
  })
  const headers = apiHeaders(true)

  if (options?.keepalive && typeof fetch !== "undefined") {
    try {
      await fetch(url, {
        method: "POST",
        headers,
        body,
        keepalive: true,
      })
      return
    } catch {
      // fall through to beacon/fetch retry
    }
  }

  if (
    options?.keepalive &&
    typeof navigator !== "undefined" &&
    typeof navigator.sendBeacon === "function"
  ) {
    const blob = new Blob([body], { type: "application/json" })
    if (navigator.sendBeacon(url, blob)) {
      return
    }
  }

  const res = await fetch(url, {
    method: "POST",
    headers,
    body,
  })
  if (!res.ok) {
    await ensureOk(res)
  }
}

function toIntentApiFilters(
  filters?: SearchIntentFilters,
): Record<string, unknown> | undefined {
  if (!filters) return undefined
  const payload: Record<string, unknown> = {}
  if (filters.colors?.length) payload.colors = filters.colors
  if (filters.sizes?.length) payload.sizes = filters.sizes
  if (filters.categories?.length) payload.categories = filters.categories
  if (filters.materials?.length) payload.materials = filters.materials
  if (filters.minPrice != null) payload.min_price = filters.minPrice
  if (filters.maxPrice != null) payload.max_price = filters.maxPrice
  if (filters.shopCategory) payload.shop_category = filters.shopCategory
  return Object.keys(payload).length > 0 ? payload : undefined
}

/** Record search/filter intent for personalized For You recommendations. */
export async function logSearchIntent(payload: LogSearchIntentPayload): Promise<void> {
  const body = {
    signal_type: payload.signalType,
    query_text: payload.queryText ?? null,
    tag_slug: payload.tagSlug ?? null,
    filters: toIntentApiFilters(payload.filters) ?? null,
    source: payload.source ?? null,
  }

  const res = await fetch(`${getApiBase()}/api/activities/intent`, {
    method: "POST",
    headers: apiHeaders(true),
    body: JSON.stringify(body),
  })
  if (!res.ok) {
    await ensureOk(res)
  }
}

/** Recently viewed products for the signed-in user (homepage block). */
export async function fetchRecentViews(limit = 8): Promise<ProductRecord[]> {
  const res = await fetch(
    `${getApiBase()}/api/activities/recent-views?limit=${limit}`,
    {
      headers: apiHeaders(true),
      cache: "no-store",
    },
  )
  if (res.status === 401) {
    return []
  }
  if (!res.ok) {
    await ensureOk(res)
  }
  return res.json()
}
