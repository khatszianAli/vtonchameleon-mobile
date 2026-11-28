import { apiHeaders, getApiBase, ensureOk } from "@/lib/api/http"

export interface StorefrontTierLimits {
  monthly_bookings: number
  featured_max_products: number
  hero_max_products: number
  show_duration_days: number
  featured_max_active: number
  hero_max_active: number
}

export interface StorefrontPlatformSettings {
  featured_parallel_lanes: number
  hero_parallel_lanes: number
  boost: StorefrontTierLimits
  premium: StorefrontTierLimits
}

export interface AdminStorefrontSellerBrief {
  id: number
  shop_name?: string | null
  name: string
  email: string
}

export interface SellerStorefrontLimits {
  seller_id: number
  shop_name?: string | null
  monthly_bookings_bonus: number
  featured_max_products_override: number | null
  hero_max_products_override: number | null
  featured_max_active_override: number | null
  hero_max_active_override: number | null
}

export async function fetchAdminStorefrontSettings(): Promise<StorefrontPlatformSettings> {
  const res = await fetch(`${getApiBase()}/api/admin/collections/settings`, {
    headers: apiHeaders(),
    cache: "no-store",
  })
  if (!res.ok) await ensureOk(res)
  return res.json()
}

export async function patchAdminStorefrontSettings(
  payload: StorefrontPlatformSettings,
): Promise<StorefrontPlatformSettings> {
  const res = await fetch(`${getApiBase()}/api/admin/collections/settings`, {
    method: "PATCH",
    headers: apiHeaders(true),
    body: JSON.stringify(payload),
  })
  if (!res.ok) await ensureOk(res)
  return res.json()
}

export async function searchAdminStorefrontSellers(
  query: string,
): Promise<AdminStorefrontSellerBrief[]> {
  const params = new URLSearchParams({ q: query.trim() })
  const res = await fetch(`${getApiBase()}/api/admin/collections/sellers/search?${params}`, {
    headers: apiHeaders(),
    cache: "no-store",
  })
  if (!res.ok) await ensureOk(res)
  return res.json()
}

export async function fetchAdminSellerStorefrontLimits(
  sellerId: number,
): Promise<SellerStorefrontLimits> {
  const res = await fetch(`${getApiBase()}/api/admin/collections/sellers/${sellerId}/limits`, {
    headers: apiHeaders(),
    cache: "no-store",
  })
  if (!res.ok) await ensureOk(res)
  return res.json()
}

export async function patchAdminSellerStorefrontLimits(
  sellerId: number,
  payload: Partial<SellerStorefrontLimits>,
): Promise<SellerStorefrontLimits> {
  const res = await fetch(`${getApiBase()}/api/admin/collections/sellers/${sellerId}/limits`, {
    method: "PATCH",
    headers: apiHeaders(true),
    body: JSON.stringify(payload),
  })
  if (!res.ok) await ensureOk(res)
  return res.json()
}
