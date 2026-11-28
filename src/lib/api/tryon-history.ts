import type { GarmentCategory } from "@/lib/types/vton"
import type { ProductRecord } from "@/lib/api/products"
import { apiHeaders, getApiBase, ensureOk } from "@/lib/api/http"

export interface TryOnHistoryRecord {
  id: number
  product_id: number | null
  result_image_url: string
  size: string | null
  category: string | null
  created_at: string
  expires_at?: string | null
  product: ProductRecord | null
}

export async function fetchTryOnHistory(): Promise<TryOnHistoryRecord[]> {
  const res = await fetch(`${getApiBase()}/api/tryon-history`, {
    headers: apiHeaders(),
  })
  if (!res.ok) await ensureOk(res)
  return res.json()
}

export async function saveTryOnHistory(payload: {
  product_id?: number | null
  result_image_url: string
  size?: string
  category?: GarmentCategory
}): Promise<TryOnHistoryRecord> {
  const res = await fetch(`${getApiBase()}/api/tryon-history`, {
    method: "POST",
    headers: apiHeaders(true),
    body: JSON.stringify(payload),
  })
  if (!res.ok) await ensureOk(res)
  return res.json()
}

export async function deleteTryOnHistoryItem(id: number): Promise<{ message: string }> {
  const res = await fetch(`${getApiBase()}/api/tryon-history/${id}`, {
    method: "DELETE",
    headers: apiHeaders(),
  })
  if (!res.ok) await ensureOk(res)
  return res.json()
}

export async function clearTryOnHistory(): Promise<{ message: string; deleted_count?: number }> {
  const res = await fetch(`${getApiBase()}/api/tryon-history`, {
    method: "DELETE",
    headers: apiHeaders(),
  })
  if (!res.ok) await ensureOk(res)
  return res.json()
}
