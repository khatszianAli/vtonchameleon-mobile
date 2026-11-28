import type { Product } from "@/lib/types/vton"

/** Append catalog rows without duplicate primary keys (infinite-scroll safe). */
export function mergeUniqueProductsById(
  previous: Product[],
  incoming: Product[],
): Product[] {
  if (incoming.length === 0) return previous
  if (previous.length === 0) return incoming

  const seen = new Set(previous.map((item) => item.id))
  const fresh = incoming.filter((item) => {
    if (seen.has(item.id)) return false
    seen.add(item.id)
    return true
  })
  return fresh.length > 0 ? [...previous, ...fresh] : previous
}
