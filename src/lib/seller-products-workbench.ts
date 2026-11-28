import type { ProductRecord } from "@/lib/api/products"
import {
  isLowQualityProduct,
  productAttentionScore as computeAttentionScore,
  productNeedsQualityImprovement,
} from "@/lib/product-quality"

export type ProductWorkbenchFilter =
  | "all"
  | "active"
  | "hidden"
  | "out_of_stock"
  | "needs_improvement"
  | "low_quality"
  | "no_sizes"
  | "no_city"

export type ProductWorkbenchSort =
  | "newest"
  | "needs_attention"
  | "price_asc"
  | "price_desc"

export type ProductWorkbenchStatus =
  | "active"
  | "hidden"
  | "out_of_stock"
  | "needs_improvement"

export function hasProductSizeInfo(product: ProductRecord): boolean {
  if (product.is_custom_size && product.custom_size_text?.trim()) return true
  if (product.listing_size?.trim()) return true
  if (product.sizes?.length) return true
  return (
    (product.length_cm ?? 0) > 0 ||
    (product.chest_cm ?? 0) > 0 ||
    (product.waist_cm ?? 0) > 0 ||
    (product.insole_cm ?? 0) > 0
  )
}

export function hasProductCity(product: ProductRecord): boolean {
  return Boolean(product.city_id || product.city_ids?.length || product.cities?.length)
}

export function productNeedsImprovement(product: ProductRecord): boolean {
  return productNeedsQualityImprovement(product)
}

export function productWorkbenchStatuses(
  product: ProductRecord,
): ProductWorkbenchStatus[] {
  const statuses: ProductWorkbenchStatus[] = []
  if (product.is_active === false) {
    statuses.push("hidden")
  } else {
    statuses.push("active")
  }
  if (product.stock <= 0) {
    statuses.push("out_of_stock")
  }
  if (productNeedsImprovement(product)) {
    statuses.push("needs_improvement")
  }
  return statuses
}

export function matchesProductFilter(
  product: ProductRecord,
  filter: ProductWorkbenchFilter,
): boolean {
  switch (filter) {
    case "all":
      return true
    case "active":
      return product.is_active !== false && product.stock > 0
    case "hidden":
      return product.is_active === false
    case "out_of_stock":
      return product.stock <= 0
    case "needs_improvement":
      return productNeedsImprovement(product)
    case "low_quality":
      return isLowQualityProduct(product)
    case "no_sizes":
      return !hasProductSizeInfo(product)
    case "no_city":
      return !hasProductCity(product)
    default:
      return true
  }
}

export function matchesProductSearch(
  product: ProductRecord,
  query: string,
): boolean {
  const term = query.trim().toLowerCase()
  if (!term) return true
  const haystack = [
    product.name,
    product.description,
    product.brand,
    product.sku,
    product.category,
    product.shop_category,
  ]
  return haystack.some((value) => value?.toLowerCase().includes(term))
}

export function sortWorkbenchProducts(
  products: ProductRecord[],
  sort: ProductWorkbenchSort,
): ProductRecord[] {
  const items = [...products]
  switch (sort) {
    case "price_asc":
      return items.sort(
        (a, b) => Number(a.price) - Number(b.price) || b.id - a.id,
      )
    case "price_desc":
      return items.sort(
        (a, b) => Number(b.price) - Number(a.price) || b.id - a.id,
      )
    case "needs_attention":
      return items.sort((a, b) => {
        const scoreDiff = computeAttentionScore(b) - computeAttentionScore(a)
        if (scoreDiff !== 0) return scoreDiff
        const qualityA = a.quality_score ?? 100
        const qualityB = b.quality_score ?? 100
        return qualityA - qualityB || b.id - a.id
      })
    case "newest":
    default:
      return items.sort(
        (a, b) =>
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime() ||
          b.id - a.id,
      )
  }
}

export function filterAndSortWorkbenchProducts(
  products: ProductRecord[],
  {
    filter,
    sort,
    search,
  }: {
    filter: ProductWorkbenchFilter
    sort: ProductWorkbenchSort
    search: string
  },
): ProductRecord[] {
  return sortWorkbenchProducts(
    products.filter(
      (product) =>
        matchesProductFilter(product, filter) &&
        matchesProductSearch(product, search),
    ),
    sort,
  )
}
