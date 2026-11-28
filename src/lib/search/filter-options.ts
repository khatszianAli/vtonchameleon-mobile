export const STYLE_FILTERS = [
  { slug: "streetwear", label: "Streetwear" },
  { slug: "casualwear", label: "Casualwear" },
  { slug: "formal", label: "Formal" },
  { slug: "sportswear", label: "Sportswear" },
  { slug: "evening-dress", label: "Evening Dress" },
  { slug: "modest-fashion", label: "Modest Fashion" },
  { slug: "denim", label: "Denim" },
  { slug: "knitwear", label: "Knitwear" },
  { slug: "outerwear", label: "Outerwear" },
] as const

export const SIZE_FILTERS = ["XS", "S", "M", "L", "XL", "XXL"] as const
export const COLOR_FILTERS = ["Black", "White", "Beige", "Gray", "Navy", "Emerald"] as const
export const MATERIAL_FILTERS = [
  "100% Cotton",
  "Premium Wool",
  "Organic Linen",
  "Heavyweight Fleece",
] as const

export type SortKey = "newest" | "price_asc" | "price_desc"

export type SearchFilters = {
  q: string
  tag: string
  minPrice: string
  maxPrice: string
  sort: SortKey
  categories: string[]
  sizes: string[]
  colors: string[]
  materials: string[]
}

export function countActiveSearchFilters(filters: SearchFilters): number {
  let count = 0
  if (filters.minPrice.trim()) count += 1
  if (filters.maxPrice.trim()) count += 1
  if (filters.sort !== "newest") count += 1
  count +=
    filters.categories.length +
    filters.sizes.length +
    filters.colors.length +
    filters.materials.length
  return count
}

export function hasAnySearchFilters(filters: SearchFilters): boolean {
  return (
    Boolean(filters.q) ||
    Boolean(filters.tag) ||
    countActiveSearchFilters(filters) > 0
  )
}

export function toggleListValue(
  values: string[],
  value: string,
  checked: boolean,
): string[] {
  if (checked) {
    return values.includes(value) ? values : [...values, value]
  }
  return values.filter((entry) => entry !== value)
}
