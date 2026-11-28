import type { ProductRecord, SellerProfileRecord } from "@/lib/api/products"
import { throwIfNotOk } from "@/lib/api/api-error"
import { apiHeaders, authHeaders, getApiBase } from "@/lib/api/http"

export type { SellerProfileRecord }

export async function fetchSeller(id: number): Promise<SellerProfileRecord> {
  const res = await fetch(`${getApiBase()}/api/sellers/${id}`, {
    headers: authHeaders(),
    cache: "no-store",
  })
  await throwIfNotOk(res)
  return res.json()
}

export async function fetchSellerProducts(id: number): Promise<ProductRecord[]> {
  const res = await fetch(`${getApiBase()}/api/sellers/${id}/products`, {
    headers: apiHeaders(),
    cache: "no-store",
  })
  await throwIfNotOk(res)
  return res.json()
}
