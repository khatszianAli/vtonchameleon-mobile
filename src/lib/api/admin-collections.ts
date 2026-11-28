import { apiHeaders, getApiBase, ensureOk } from "@/lib/api/http"

export interface StorefrontCollectionAdminRecord {
  id: number
  slug: string
  title: string
  description: string
  seller_id: number | null
  slot: string
  is_sponsored: boolean
  min_tier: string | null
  sort_order: number
  is_active: boolean
  product_ids: number[]
  created_at?: string | null
}

export interface StorefrontCollectionCreatePayload {
  slug: string
  title: string
  description?: string
  seller_id?: number | null
  slot?: string
  is_sponsored?: boolean
  min_tier?: string | null
  sort_order?: number
  is_active?: boolean
  product_ids?: number[]
}

export interface StorefrontCollectionUpdatePayload {
  title?: string
  description?: string
  seller_id?: number | null
  slot?: string
  is_sponsored?: boolean
  min_tier?: string | null
  sort_order?: number
  is_active?: boolean
  product_ids?: number[]
}

export interface StorefrontCollectionRequestRecord {
  id: number
  seller_id: number
  slot: string
  title: string
  description: string
  product_ids: number[]
  status: string
  admin_notes?: string | null
  collection_id?: number | null
  created_at?: string | null
  reviewed_at?: string | null
}

export async function fetchAdminCollections(): Promise<StorefrontCollectionAdminRecord[]> {
  const res = await fetch(`${getApiBase()}/api/admin/collections`, {
    headers: apiHeaders(),
    cache: "no-store",
  })
  if (!res.ok) await ensureOk(res)
  return res.json()
}

export async function createAdminCollection(
  payload: StorefrontCollectionCreatePayload,
): Promise<StorefrontCollectionAdminRecord> {
  const res = await fetch(`${getApiBase()}/api/admin/collections`, {
    method: "POST",
    headers: apiHeaders(true),
    body: JSON.stringify(payload),
  })
  if (!res.ok) await ensureOk(res)
  return res.json()
}

export async function patchAdminCollection(
  id: number,
  payload: StorefrontCollectionUpdatePayload,
): Promise<StorefrontCollectionAdminRecord> {
  const res = await fetch(`${getApiBase()}/api/admin/collections/${id}`, {
    method: "PATCH",
    headers: apiHeaders(true),
    body: JSON.stringify(payload),
  })
  if (!res.ok) await ensureOk(res)
  return res.json()
}

export async function deleteAdminCollection(id: number): Promise<void> {
  const res = await fetch(`${getApiBase()}/api/admin/collections/${id}`, {
    method: "DELETE",
    headers: apiHeaders(true),
  })
  if (!res.ok) await ensureOk(res)
}

export async function fetchAdminCollectionRequests(
  status = "pending",
): Promise<StorefrontCollectionRequestRecord[]> {
  const params = new URLSearchParams({ status })
  const res = await fetch(`${getApiBase()}/api/admin/collections/requests?${params}`, {
    headers: apiHeaders(),
    cache: "no-store",
  })
  if (!res.ok) await ensureOk(res)
  return res.json()
}

export async function approveAdminCollectionRequest(
  requestId: number,
  adminNotes?: string,
): Promise<StorefrontCollectionRequestRecord> {
  const res = await fetch(`${getApiBase()}/api/admin/collections/requests/${requestId}/approve`, {
    method: "POST",
    headers: apiHeaders(true),
    body: JSON.stringify({ admin_notes: adminNotes ?? null }),
  })
  if (!res.ok) await ensureOk(res)
  return res.json()
}

export async function rejectAdminCollectionRequest(
  requestId: number,
  adminNotes?: string,
): Promise<StorefrontCollectionRequestRecord> {
  const res = await fetch(`${getApiBase()}/api/admin/collections/requests/${requestId}/reject`, {
    method: "POST",
    headers: apiHeaders(true),
    body: JSON.stringify({ admin_notes: adminNotes ?? null }),
  })
  if (!res.ok) await ensureOk(res)
  return res.json()
}
