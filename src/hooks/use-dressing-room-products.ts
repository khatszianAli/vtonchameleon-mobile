
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { useCity } from "@/context/city-provider"
import {
  CATALOG_PAGE_SIZE,
  fetchDressingRoomFeed,
  fetchDressingRoomProducts,
} from "@/lib/api/dressing-room"
import { mapProductRecordToCatalog } from "@/lib/api/products"
import type {
  DressingRoomGarmentCategory,
  DressingRoomSize,
} from "@/lib/api/dressing-room"
import type { Product } from "@/lib/types/vton"
import { formatUserFacingApiError } from "@/lib/api/api-error"
import { t } from "@/lib/i18n/strings"

export type DressingRoomCategoryFilter = "all" | DressingRoomGarmentCategory
export type DressingRoomSizeFilter = "all" | DressingRoomSize

export function useDressingRoomProducts(options: {
  enabled: boolean
  category: DressingRoomCategoryFilter
  size: DressingRoomSizeFilter
  tryOnOnly: boolean
}) {
  const { enabled, category, size, tryOnOnly } = options
  const { selectedCity, isHydrated } = useCity()
  const cityId = selectedCity?.id

  const [recommendedProducts, setRecommendedProducts] = useState<Product[]>([])
  const [catalogProducts, setCatalogProducts] = useState<Product[]>([])
  const [recommendedIds, setRecommendedIds] = useState<number[]>([])
  const [demoProductId, setDemoProductId] = useState<number | undefined>()
  const [catalogOffset, setCatalogOffset] = useState(0)
  const [hasMore, setHasMore] = useState(false)
  const [loadingRecommended, setLoadingRecommended] = useState(false)
  const [loadingCatalog, setLoadingCatalog] = useState(false)
  const [loadingMore, setLoadingMore] = useState(false)
  const [recommendedError, setRecommendedError] = useState<string | null>(null)
  const [catalogError, setCatalogError] = useState<string | null>(null)
  const [cityEmpty, setCityEmpty] = useState(false)
  const [fallbackUsed, setFallbackUsed] = useState(false)

  const requestIdRef = useRef(0)
  const preservedProductIdRef = useRef<number | null>(null)

  const garmentCategory =
    category === "all" ? undefined : (category as DressingRoomGarmentCategory)
  const garmentSize = size === "all" ? undefined : (size as DressingRoomSize)

  const sharedFetchOptions = {
    cityId,
    category: garmentCategory,
    size: garmentSize,
    tryOnOnly,
  }

  const loadCatalogOnly = useCallback(async () => {
    const page = await fetchDressingRoomProducts({
      ...sharedFetchOptions,
      section: "all",
      offset: 0,
      limit: CATALOG_PAGE_SIZE,
    })
    const catalog = page.items.map(mapProductRecordToCatalog)
    setCatalogProducts(catalog)
    setCatalogOffset(page.offset + catalog.length)
    setHasMore(page.has_more)
    setCatalogError(null)
    return catalog
  }, [cityId, garmentCategory, garmentSize, tryOnOnly])

  const loadFeed = useCallback(async () => {
    if (!enabled || !isHydrated) return

    const requestId = ++requestIdRef.current
    setLoadingRecommended(true)
    setLoadingCatalog(true)
    setRecommendedError(null)
    setCatalogError(null)

    try {
      const feed = await fetchDressingRoomFeed(sharedFetchOptions)
      if (requestId !== requestIdRef.current) return

      const recommended = feed.recommended.items.map(mapProductRecordToCatalog)
      const catalog = feed.catalog.items.map(mapProductRecordToCatalog)
      const ids = recommended.map((product) => product.id)

      setRecommendedProducts(recommended)
      setCatalogProducts(catalog)
      setRecommendedIds(ids)
      setCatalogOffset(feed.catalog.offset + catalog.length)
      setHasMore(feed.catalog.has_more)
      setCityEmpty(Boolean(feed.city_empty))
      setFallbackUsed(Boolean(feed.fallback_used))
      setDemoProductId(feed.demo_product_id ?? catalog[0]?.id ?? undefined)
      setRecommendedError(null)
      setCatalogError(null)
    } catch (err) {
      if (requestId !== requestIdRef.current) return
      const message = formatUserFacingApiError(err, t.couldNotLoadRecommendations)

      setRecommendedProducts([])
      setRecommendedIds([])
      setRecommendedError(message)

      try {
        const catalog = await loadCatalogOnly()
        if (requestId !== requestIdRef.current) return
        setDemoProductId(catalog[0]?.id)
        setCatalogError(null)
      } catch (catalogErr) {
        if (requestId !== requestIdRef.current) return
        setCatalogProducts([])
        setCatalogOffset(0)
        setHasMore(false)
        setCatalogError(formatUserFacingApiError(catalogErr, t.failedLoadProducts))
      }
    } finally {
      if (requestId === requestIdRef.current) {
        setLoadingRecommended(false)
        setLoadingCatalog(false)
      }
    }
  }, [enabled, isHydrated, cityId, garmentCategory, garmentSize, tryOnOnly, loadCatalogOnly])

  useEffect(() => {
    if (!enabled || !isHydrated) {
      setRecommendedProducts([])
      setCatalogProducts([])
      setRecommendedIds([])
      setCatalogOffset(0)
      setHasMore(false)
      setLoadingRecommended(false)
      setLoadingCatalog(false)
      setLoadingMore(false)
      setRecommendedError(null)
      setCatalogError(null)
      setCityEmpty(false)
      setFallbackUsed(false)
      setDemoProductId(undefined)
      return
    }

    void loadFeed()
  }, [enabled, isHydrated, cityId, category, size, tryOnOnly, loadFeed])

  const loadMore = useCallback(async () => {
    if (!enabled || !isHydrated || loadingMore || !hasMore) return

    const requestId = ++requestIdRef.current
    setLoadingMore(true)

    try {
      const page = await fetchDressingRoomProducts({
        ...sharedFetchOptions,
        section: "all",
        excludeIds: recommendedIds,
        offset: catalogOffset,
        limit: CATALOG_PAGE_SIZE,
      })
      if (requestId !== requestIdRef.current) return

      const mapped = page.items.map(mapProductRecordToCatalog)
      setCatalogProducts((prev) => [...prev, ...mapped])
      setCatalogOffset(catalogOffset + mapped.length)
      setHasMore(page.has_more)
      setCatalogError(null)
    } catch (err) {
      if (requestId !== requestIdRef.current) return
      setCatalogError(formatUserFacingApiError(err, t.failedLoadProducts))
    } finally {
      if (requestId === requestIdRef.current) {
        setLoadingMore(false)
      }
    }
  }, [
    enabled,
    isHydrated,
    loadingMore,
    hasMore,
    catalogOffset,
    recommendedIds,
    cityId,
    garmentCategory,
    garmentSize,
    tryOnOnly,
  ])

  const retryCatalog = useCallback(() => {
    void loadFeed()
  }, [loadFeed])

  const rememberSelectedProduct = useCallback((productId: number | null) => {
    preservedProductIdRef.current = productId
  }, [])

  const getPreservedProductId = useCallback(() => preservedProductIdRef.current, [])

  const allProducts = useMemo(() => {
    const seen = new Set<number>()
    const merged: Product[] = []
    for (const product of recommendedProducts) {
      if (seen.has(product.id)) continue
      seen.add(product.id)
      merged.push(product)
    }
    for (const product of catalogProducts) {
      if (seen.has(product.id)) continue
      seen.add(product.id)
      merged.push(product)
    }
    return merged
  }, [recommendedProducts, catalogProducts])
  const loading = loadingRecommended || loadingCatalog

  return {
    recommendedProducts,
    catalogProducts,
    allProducts,
    demoProductId,
    loading,
    loadingRecommended,
    loadingCatalog,
    loadingMore,
    hasMore,
    recommendedError,
    catalogError,
    cityEmpty,
    fallbackUsed,
    loadMore,
    retryCatalog,
    rememberSelectedProduct,
    getPreservedProductId,
  }
}
