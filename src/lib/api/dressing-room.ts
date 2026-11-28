import type { ProductRecord } from "@/lib/api/products"
import { authHeaders, getApiBase, ensureOk } from "@/lib/api/http"

export type DressingRoomGarmentCategory = "tops" | "bottoms" | "one-pieces"
export type DressingRoomSize = "S" | "M" | "L" | "XL"

export interface DressingRoomProductsPage {
  items: ProductRecord[]
  total: number
  offset: number
  limit: number
  has_more: boolean
}

export interface DressingRoomRecommendedSection {
  items: ProductRecord[]
  total: number
}

export interface DressingRoomFeed {
  recommended: DressingRoomRecommendedSection
  catalog: DressingRoomProductsPage
  city_empty?: boolean
  fallback_used?: boolean
  demo_product_id?: number | null
}

export interface FetchDressingRoomProductsOptions {
  offset?: number
  limit?: number
  cityId?: number
  category?: DressingRoomGarmentCategory
  size?: DressingRoomSize
  tryOnOnly?: boolean
  section?: "recommended" | "all"
  excludeIds?: number[]
}

export interface FetchDressingRoomFeedOptions {
  cityId?: number
  category?: DressingRoomGarmentCategory
  size?: DressingRoomSize
  tryOnOnly?: boolean
  recommendedLimit?: number
  catalogOffset?: number
  catalogLimit?: number
}

const RECOMMENDED_LIMIT = 12
const CATALOG_PAGE_SIZE = 48

function appendSharedParams(
  params: URLSearchParams,
  options: {
    cityId?: number
    category?: DressingRoomGarmentCategory
    size?: DressingRoomSize
    tryOnOnly?: boolean
  },
) {
  if (options.cityId != null) {
    params.set("city_id", String(options.cityId))
  }
  if (options.category) {
    params.set("category", options.category)
  }
  if (options.size) {
    params.set("size", options.size)
  }
  if (options.tryOnOnly) {
    params.set("try_on_only", "true")
  }
}

export async function fetchDressingRoomFeed(
  options: FetchDressingRoomFeedOptions = {},
): Promise<DressingRoomFeed> {
  const params = new URLSearchParams({
    recommended_limit: String(options.recommendedLimit ?? RECOMMENDED_LIMIT),
    catalog_offset: String(options.catalogOffset ?? 0),
    catalog_limit: String(options.catalogLimit ?? CATALOG_PAGE_SIZE),
  })
  appendSharedParams(params, options)

  const res = await fetch(`${getApiBase()}/api/dressing-room/feed?${params}`, {
    headers: authHeaders(),
    cache: "no-store",
  })
  if (!res.ok) {
    await ensureOk(res)
  }
  return res.json()
}

export async function fetchDressingRoomProducts(
  options: FetchDressingRoomProductsOptions = {},
): Promise<DressingRoomProductsPage> {
  const params = new URLSearchParams({
    offset: String(options.offset ?? 0),
    limit: String(options.limit ?? CATALOG_PAGE_SIZE),
  })
  appendSharedParams(params, options)
  if (options.section) {
    params.set("section", options.section)
  }
  if (options.excludeIds?.length) {
    params.set("exclude_ids", options.excludeIds.join(","))
  }

  const res = await fetch(
    `${getApiBase()}/api/dressing-room/products?${params}`,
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

export { CATALOG_PAGE_SIZE, RECOMMENDED_LIMIT }
