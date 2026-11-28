/** Apparel departments compatible with AI virtual try-on (FASHN). */
export const VTON_SHOP_CATEGORIES = ["Women", "Men", "Kids"] as const

export type VtonShopCategory = (typeof VTON_SHOP_CATEGORIES)[number]

/** Nav-only filters (e.g. Sale) — not assignable when creating a product. */
export const STOREFRONT_NAV_EXTRA = ["Sale"] as const

/** Top navigation chips on the storefront. */
export const SHOP_CATEGORY_NAV = [
  ...VTON_SHOP_CATEGORIES,
  ...STOREFRONT_NAV_EXTRA,
] as const

export type ShopCategoryNavItem = (typeof SHOP_CATEGORY_NAV)[number]

export function isVtonShopCategory(value: string): value is VtonShopCategory {
  return (VTON_SHOP_CATEGORIES as readonly string[]).includes(value)
}
