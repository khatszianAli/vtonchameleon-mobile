import { appendUpload, type UploadFile } from "@/lib/upload-file"
import type { ProductRecord } from "@/lib/api/products"
import { apiHeaders, getApiBase, ensureOk } from "@/lib/api/http"
import { normalizeSearchQueryText } from "@/lib/search-query"

export interface SearchSuggestProduct {
  id: number
  name: string
  sku: string
  image_url: string
}

export interface SearchSuggestTag {
  name: string
  slug: string
}

export interface SearchSuggestResponse {
  products: SearchSuggestProduct[]
  tags: SearchSuggestTag[]
}

export async function fetchSearchSuggestions(
  query: string,
  options?: { cityId?: number; signal?: AbortSignal },
): Promise<SearchSuggestResponse> {
  const cleaned = normalizeSearchQueryText(query)
  if (!cleaned) {
    return { products: [], tags: [] }
  }
  const params = new URLSearchParams({ q: cleaned })
  if (options?.cityId != null && Number.isFinite(options.cityId)) {
    params.set("city_id", String(options.cityId))
  }
  const res = await fetch(`${getApiBase()}/api/search/suggest?${params}`, {
    headers: apiHeaders(),
    signal: options?.signal,
  })
  if (!res.ok) await ensureOk(res)
  return res.json()
}

export async function visualSearchByImage(file: UploadFile): Promise<ProductRecord[]> {
  const form = new FormData()
  await appendUpload(form, "file", file)
  const res = await fetch(`${getApiBase()}/api/search/visual`, {
    method: "POST",
    headers: apiHeaders(),
    body: form,
  })
  if (!res.ok) {
    await ensureOk(res)
  }
  return res.json()
}
