import { apiHeaders, getApiBase, ensureOk } from "@/lib/api/http"

export type ClothingCategory = "women" | "men" | "kids"

export interface SellerOnboardingStatus {
  required: boolean
  completed: boolean
  redirect_path: string | null
}

export interface SellerOnboardingPayload {
  shop_name: string
  phone: string
  instagram?: string | null
  clothing_category: ClothingCategory
}

export async function fetchOnboardingStatus(): Promise<SellerOnboardingStatus> {
  const res = await fetch(`${getApiBase()}/api/seller/onboarding/status`, {
    headers: apiHeaders(),
    cache: "no-store",
  })
  if (!res.ok) await ensureOk(res)
  return res.json()
}

export async function submitSellerOnboarding(
  payload: SellerOnboardingPayload,
): Promise<SellerOnboardingStatus> {
  const res = await fetch(`${getApiBase()}/api/seller/onboarding`, {
    method: "POST",
    headers: apiHeaders(true),
    body: JSON.stringify(payload),
  })
  if (!res.ok) await ensureOk(res)
  return res.json()
}

export const CLOTHING_CATEGORY_OPTIONS: { value: ClothingCategory; label: string }[] = [
  { value: "women", label: "Women's" },
  { value: "men", label: "Men's" },
  { value: "kids", label: "Kids'" },
]
