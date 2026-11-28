import type { AssistantWeeklyAction, SellerInsight } from "@/lib/api/seller-analytics"
import type { ProductWorkbenchFilter } from "@/lib/seller-products-workbench"

export type AssistantCtaTarget =
  | "products_needs_improvement"
  | "products_missing_sizes"
  | "products_missing_city"
  | "products_out_of_stock"
  | "products_hidden"
  | "products_active"
  | "products_all"
  | "edit_product"
  | "store_profile"
  | "store_contacts"
  | "store_cities"
  | "store_delivery"
  | "store_sizes"
  | "messages_unread"
  | "messages_awaiting_reply"

export type StoreSettingsSection =
  | "profile"
  | "contacts"
  | "cities"
  | "delivery"
  | "sizes"

const PRODUCT_FILTER_BY_TARGET: Partial<Record<AssistantCtaTarget, string>> = {
  products_needs_improvement: "needs_improvement",
  products_missing_sizes: "missing_sizes",
  products_missing_city: "missing_city",
  products_out_of_stock: "out_of_stock",
  products_hidden: "hidden",
  products_active: "active",
  products_all: "all",
}

export function storeSettingsSectionHref(section: StoreSettingsSection): string {
  return `/admin/settings?tab=shop&section=${section}`
}

export function productsFilterHref(filter: string): string {
  return `/admin/products?filter=${filter}`
}

export function editProductHref(productId: number, focus?: string): string {
  const params = new URLSearchParams({ edit: String(productId) })
  if (focus) params.set("focus", focus)
  return `/admin/products?${params.toString()}`
}

export function messagesFilterHref(filter: "unread" | "awaiting_reply"): string {
  return `/chats?filter=${filter}`
}

export function resolveAssistantCtaHref(action: {
  cta_target?: string | null
  cta_href?: string | null
  product_id?: number | null
}): string | null {
  const href = action.cta_href?.trim()
  if (href?.startsWith("/")) return href

  if (action.cta_target) {
    const target = action.cta_target as AssistantCtaTarget
    if (target === "edit_product" && action.product_id) {
      return editProductHref(action.product_id)
    }
    const productFilter = PRODUCT_FILTER_BY_TARGET[target]
    if (productFilter) {
      return productsFilterHref(productFilter)
    }
    if (target === "store_profile") return storeSettingsSectionHref("profile")
    if (target === "store_contacts") return storeSettingsSectionHref("contacts")
    if (target === "store_cities") return storeSettingsSectionHref("cities")
    if (target === "store_delivery") return storeSettingsSectionHref("delivery")
    if (target === "store_sizes") return storeSettingsSectionHref("sizes")
    if (target === "messages_unread") return messagesFilterHref("unread")
    if (target === "messages_awaiting_reply") {
      return messagesFilterHref("awaiting_reply")
    }
  }

  return null
}

export function resolveInsightCtaHref(insight: SellerInsight): string | null {
  return resolveAssistantCtaHref({
    cta_target: insight.cta_target,
    cta_href: insight.cta_href,
    product_id: insight.product_id,
  })
}

export function resolveWeeklyActionCtaHref(
  action: AssistantWeeklyAction,
): string | null {
  return resolveAssistantCtaHref({
    cta_target: action.cta_target,
    cta_href: action.cta_href,
    product_id: action.product_id,
  })
}

export function normalizeProductFilterParam(
  raw: string | null,
): ProductWorkbenchFilter | null {
  if (!raw) return null
  const aliases: Record<string, ProductWorkbenchFilter> = {
    all: "all",
    active: "active",
    hidden: "hidden",
    out_of_stock: "out_of_stock",
    needs_improvement: "needs_improvement",
    low_quality: "low_quality",
    missing_sizes: "no_sizes",
    no_sizes: "no_sizes",
    missing_city: "no_city",
    no_city: "no_city",
  }
  return aliases[raw] ?? null
}

export function productFilterToParam(filter: ProductWorkbenchFilter): string {
  const reverse: Record<ProductWorkbenchFilter, string> = {
    all: "all",
    active: "active",
    hidden: "hidden",
    out_of_stock: "out_of_stock",
    needs_improvement: "needs_improvement",
    low_quality: "low_quality",
    no_sizes: "missing_sizes",
    no_city: "missing_city",
  }
  return reverse[filter]
}

export function normalizeStoreSectionParam(
  raw: string | null,
): StoreSettingsSection | null {
  if (!raw) return null
  const allowed: StoreSettingsSection[] = [
    "profile",
    "contacts",
    "cities",
    "delivery",
    "sizes",
  ]
  return allowed.includes(raw as StoreSettingsSection)
    ? (raw as StoreSettingsSection)
    : null
}

export function storeSectionElementId(section: StoreSettingsSection): string {
  if (section === "delivery") return "store-delivery"
  return `store-${section}`
}
