import type { ProductRecord } from "@/lib/api/products"

function getServerApiBase(): string {
  return (
    process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ?? "http://127.0.0.1:8000"
  )
}

export interface ServerCatalogOptions {
  shopCategory?: string | null
  cityId?: number
  page?: number
  pageSize?: number
}

/** Server-side catalog fetch with ISR-friendly caching. */
export async function fetchCatalogServer(
  options?: ServerCatalogOptions,
): Promise<ProductRecord[]> {
  const params = new URLSearchParams()
  if (options?.shopCategory) {
    params.set("shop_category", options.shopCategory)
  }
  if (options?.cityId != null) {
    params.set("city_id", String(options.cityId))
  }
  params.set("page", String(options?.page ?? 1))
  params.set("page_size", String(options?.pageSize ?? 48))

  const qs = params.toString()
  const res = await fetch(`${getServerApiBase()}/api/products?${qs}`, {
    next: { revalidate: 60 },
  })
  if (!res.ok) {
    return []
  }
  return res.json()
}
