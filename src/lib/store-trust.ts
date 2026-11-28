import type { SellerSettings } from "@/lib/api/seller-settings"
import { buildSellerProfileCompleteness } from "@/lib/seller-profile-completeness"

export interface StoreTrustHintItem {
  id: string
  label: string
  href: string
}

const TRUST_HINT_IDS = ["logo", "contacts", "cities", "delivery", "products"] as const

export function buildStoreTrustHints(
  settings: SellerSettings,
  productCount: number,
): StoreTrustHintItem[] {
  const { items } = buildSellerProfileCompleteness(settings, productCount)
  return items
    .filter(
      (item) =>
        TRUST_HINT_IDS.includes(item.id as (typeof TRUST_HINT_IDS)[number]) &&
        !item.completed,
    )
    .map((item) => ({
      id: item.id,
      label: item.label,
      href: trustHintHref(item.id),
    }))
}

function trustHintHref(id: string): string {
  switch (id) {
    case "logo":
    case "description":
    case "name":
      return "/admin/settings?tab=shop#store-profile"
    case "contacts":
      return "/admin/settings?tab=shop#store-contacts"
    case "cities":
    case "delivery":
      return "/admin/settings?tab=shop#store-cities"
    case "products":
      return "/admin/products"
    default:
      return "/admin/settings?tab=shop"
  }
}
