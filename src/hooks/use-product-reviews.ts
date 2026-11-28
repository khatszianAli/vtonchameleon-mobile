
import { useCallback, useEffect, useRef, useState } from "react"
import {
  fetchProductReviews,
  type ProductReview,
  type ProductReviewsPage,
} from "@/lib/api/reviews"
import { formatUserFacingApiError } from "@/lib/api/api-error"
import { t } from "@/lib/i18n/strings"

export type ReviewFormSeed = {
  reviewId: number | null
  rating: number
  body: string
}

function formSeedFromPage(page: ProductReviewsPage): ReviewFormSeed {
  const mine = page.current_user_review_id
    ? page.items.find((r) => r.id === page.current_user_review_id)
    : undefined
  return {
    reviewId: page.current_user_review_id,
    rating: mine?.rating ?? 5,
    body: mine?.body ?? "",
  }
}

/**
 * Isolated review list + form seed fetching.
 * Silent refresh avoids wiping the submission form or flashing full-page loading.
 */
export function useProductReviews(productId: number) {
  const mountedRef = useRef(true)
  const initialDoneRef = useRef(false)

  const [items, setItems] = useState<ProductReview[]>([])
  const [average, setAverage] = useState(0)
  const [count, setCount] = useState(0)
  const [formSeed, setFormSeed] = useState<ReviewFormSeed>({
    reviewId: null,
    rating: 5,
    body: "",
  })
  const [initialLoading, setInitialLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)

  useEffect(() => {
    mountedRef.current = true
    initialDoneRef.current = false
    return () => {
      mountedRef.current = false
    }
  }, [productId])

  const applyPage = useCallback((page: ProductReviewsPage, options?: { syncForm?: boolean }) => {
    setItems(page.items)
    setAverage(page.average_rating)
    setCount(page.review_count)
    if (options?.syncForm !== false) {
      setFormSeed(formSeedFromPage(page))
    }
  }, [])

  const refresh = useCallback(
    async (options?: { silent?: boolean; syncForm?: boolean }) => {
      const silent = options?.silent ?? initialDoneRef.current
      if (!silent) {
        setInitialLoading(true)
      } else {
        setRefreshing(true)
      }
      try {
        const page = await fetchProductReviews(productId)
        if (!mountedRef.current) return page
        applyPage(page, { syncForm: options?.syncForm })
        initialDoneRef.current = true
        return page
      } catch (err) {
        if (mountedRef.current) {
          setLoadError(formatUserFacingApiError(err, t.couldNotLoadReviews))
        }
        return null
      } finally {
        if (mountedRef.current) {
          setInitialLoading(false)
          setRefreshing(false)
        }
      }
    },
    [applyPage, productId],
  )

  useEffect(() => {
    void refresh({ silent: false, syncForm: true })
  }, [refresh])

  return {
    items,
    average,
    count,
    formSeed,
    initialLoading,
    refreshing,
    loadError,
    refresh,
    setFormSeed,
  }
}
