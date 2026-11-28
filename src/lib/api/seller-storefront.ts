import { apiHeaders, getApiBase, ensureOk } from "@/lib/api/http"

export interface StorefrontSlotAccess {
  slot: string
  available: boolean
  max_active: number
  active_count: number
  can_request_more: boolean
  min_tier?: string | null
  max_products: number
  show_duration_days: number
  monthly_bookings_limit: number
  monthly_bookings_used: number
  monthly_bookings_remaining: number
}

export interface StorefrontAccess {
  tier: string
  can_request: boolean
  upgrade_required_for?: string | null
  slots: StorefrontSlotAccess[]
  max_products: number
  monthly_bookings_limit: number
  monthly_bookings_used: number
  monthly_bookings_remaining: number
}

export interface StorefrontCollectionRequest {
  id: number
  seller_id: number
  slot: string
  title: string
  description: string
  product_ids: number[]
  status: string
  admin_notes?: string | null
  collection_id?: number | null
  scheduled_show_at?: string | null
  scheduled_end_at?: string | null
  stats_impressions?: number
  stats_clicks?: number
  is_editable: boolean
  created_at?: string | null
  reviewed_at?: string | null
}

export interface ActiveStorefrontCollection {
  id: number
  slug: string
  title: string
  slot: string
  product_count: number
}

export interface SellerStorefrontSummary {
  access: StorefrontAccess
  requests: StorefrontCollectionRequest[]
  active_collections: ActiveStorefrontCollection[]
}

export interface CollectionRequestPayload {
  slot: string
  title: string
  description?: string
  product_ids: number[]
}

export async function fetchSellerStorefront(): Promise<SellerStorefrontSummary> {
  const res = await fetch(`${getApiBase()}/api/seller/storefront`, {
    headers: apiHeaders(),
    cache: "no-store",
  })
  if (!res.ok) await ensureOk(res)
  return res.json()
}

export async function submitCollectionRequest(
  payload: CollectionRequestPayload,
): Promise<StorefrontCollectionRequest> {
  const res = await fetch(`${getApiBase()}/api/seller/storefront/requests`, {
    method: "POST",
    headers: apiHeaders(true),
    body: JSON.stringify(payload),
  })
  if (!res.ok) await ensureOk(res)
  return res.json()
}

export async function updateCollectionRequest(
  requestId: number,
  payload: Partial<CollectionRequestPayload>,
): Promise<StorefrontCollectionRequest> {
  const res = await fetch(`${getApiBase()}/api/seller/storefront/requests/${requestId}`, {
    method: "PATCH",
    headers: apiHeaders(true),
    body: JSON.stringify(payload),
  })
  if (!res.ok) await ensureOk(res)
  return res.json()
}

export async function submitStorefrontSupport(
  requestId: number,
  message: string,
): Promise<{ id: number }> {
  const res = await fetch(`${getApiBase()}/api/seller/storefront/requests/${requestId}/support`, {
    method: "POST",
    headers: apiHeaders(true),
    body: JSON.stringify({ message }),
  })
  if (!res.ok) await ensureOk(res)
  return res.json()
}
