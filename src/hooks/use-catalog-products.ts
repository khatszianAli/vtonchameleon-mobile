import { useInfiniteQuery } from "@tanstack/react-query"
import { useMemo } from "react"

import { useCity } from "@/context/city-provider"
import { formatUserFacingApiError } from "@/lib/api/api-error"
import { fetchProducts, mapProductRecordToCatalog, type FetchProductsOptions } from "@/lib/api/products"
import { t } from "@/lib/i18n/strings"

const PAGE_SIZE = 48

/** Paginated catalog (48 per page, city-aware) — same contract as the site's useCatalogProducts. */
export function useCatalogProducts(options?: Omit<FetchProductsOptions, "page" | "pageSize" | "cityId"> & { enabled?: boolean }) {
  const { selectedCity, catalogRevision } = useCity()
  const { enabled = true, ...filters } = options ?? {}
  const query = useInfiniteQuery({
    queryKey: ["catalog", filters, selectedCity?.id ?? null, catalogRevision],
    enabled,
    initialPageParam: 1,
    queryFn: async ({ pageParam, signal }) =>
      (
        await fetchProducts({ ...filters, page: pageParam, pageSize: PAGE_SIZE, cityId: selectedCity?.id }, signal)
      ).map(mapProductRecordToCatalog),
    getNextPageParam: (last, all) => (last.length >= PAGE_SIZE ? all.length + 1 : undefined),
  })
  const products = useMemo(() => query.data?.pages.flat() ?? [], [query.data])
  return {
    products,
    loading: query.isLoading,
    loadingMore: query.isFetchingNextPage,
    refreshing: query.isRefetching && !query.isFetchingNextPage,
    error: query.error ? formatUserFacingApiError(query.error, t.failedLoadProducts) : null,
    hasMore: Boolean(query.hasNextPage),
    loadMore: () => {
      if (query.hasNextPage && !query.isFetchingNextPage) void query.fetchNextPage()
    },
    refresh: () => void query.refetch(),
  }
}
