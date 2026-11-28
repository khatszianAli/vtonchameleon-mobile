/** Build and classify search/filter intent payloads for the recommendation API. */

import {
  countActiveSearchFilters,
  hasAnySearchFilters,
  type SearchFilters,
} from "@/lib/search/filter-options"
import type { IntentSignalType, SearchIntentFilters } from "@/lib/api/activities"

export function searchFiltersToIntentFilters(
  filters: SearchFilters,
): SearchIntentFilters | undefined {
  const min = filters.minPrice.trim() ? Number(filters.minPrice) : undefined
  const max = filters.maxPrice.trim() ? Number(filters.maxPrice) : undefined
  const payload: SearchIntentFilters = {}

  if (filters.colors.length) payload.colors = filters.colors
  if (filters.sizes.length) payload.sizes = filters.sizes
  if (filters.categories.length) payload.categories = filters.categories
  if (filters.materials.length) payload.materials = filters.materials
  if (min != null && !Number.isNaN(min)) payload.minPrice = min
  if (max != null && !Number.isNaN(max)) payload.maxPrice = max

  return Object.keys(payload).length > 0 ? payload : undefined
}

export function resolveSearchIntentType(filters: SearchFilters): IntentSignalType {
  if (filters.tag) return "tag_search"
  if (filters.q.trim()) return "search"
  return "filter"
}

export function buildSearchIntentPayload(
  filters: SearchFilters,
  source: string,
): {
  signalType: IntentSignalType
  queryText?: string
  tagSlug?: string
  filters?: SearchIntentFilters
  source: string
} | null {
  if (!hasAnySearchFilters(filters)) {
    return null
  }

  const intentFilters = searchFiltersToIntentFilters(filters)
  return {
    signalType: resolveSearchIntentType(filters),
    queryText: filters.q.trim() || undefined,
    tagSlug: filters.tag.trim() || undefined,
    filters: intentFilters,
    source,
  }
}

export function buildCategoryBrowseIntentPayload(
  shopCategory: string,
  source = "homepage",
): {
  signalType: IntentSignalType
  filters: SearchIntentFilters
  source: string
} | null {
  const normalized = shopCategory.trim()
  if (!normalized) return null
  return {
    signalType: "category_browse",
    filters: { shopCategory: normalized },
    source,
  }
}

export function hasStructuredSearchFilters(filters: SearchFilters): boolean {
  return countActiveSearchFilters(filters) > 0
}
