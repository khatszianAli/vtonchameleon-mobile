import type { Product } from "@/lib/types/vton"

/** Order: try-on history → wishlist → remaining catalog (no duplicates). */
export function sortDressingRoomProducts(
  catalogProducts: Product[],
  tryOnProductIds: number[],
  wishlistProductIds: number[],
  extraProducts: Product[] = [],
): Product[] {
  const byId = new Map<number, Product>()
  for (const product of [...catalogProducts, ...extraProducts]) {
    byId.set(product.id, product)
  }

  const seen = new Set<number>()
  const ordered: Product[] = []

  for (const id of tryOnProductIds) {
    if (seen.has(id)) continue
    const product = byId.get(id)
    if (!product) continue
    ordered.push(product)
    seen.add(id)
  }

  for (const id of wishlistProductIds) {
    if (seen.has(id)) continue
    const product = byId.get(id)
    if (!product) continue
    ordered.push(product)
    seen.add(id)
  }

  for (const product of catalogProducts) {
    if (seen.has(product.id)) continue
    ordered.push(product)
    seen.add(product.id)
  }

  return ordered
}
