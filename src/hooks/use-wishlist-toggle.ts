import { router } from "expo-router"
import { useCallback, useEffect, useState } from "react"

import { useAuth } from "@/context/auth-provider"
import { useFavorites } from "@/context/favorites-provider"
import { addFavorite, removeFavorite } from "@/lib/api/favorites"
import { t } from "@/lib/i18n/strings"
import { notifyError } from "@/lib/notifications"

/** Optimistic wishlist toggle shared by grid items and the product page (same as the site). */
export function useWishlistToggle(
  productId: number,
  catalogFavorite = false,
  onChange?: (productId: number, wishlisted: boolean) => void,
) {
  const { isAuthenticated } = useAuth()
  const { isFavorite, isReady, markFavorite, unmarkFavorite } = useFavorites()
  const [override, setOverride] = useState<boolean | null>(null)
  const [loading, setLoading] = useState(false)
  const sessionFavorite = isAuthenticated && isReady ? isFavorite(productId) : catalogFavorite
  const isWishlisted = override ?? sessionFavorite

  useEffect(() => setOverride(null), [productId])

  const toggle = useCallback(async () => {
    if (!isAuthenticated) {
      router.push({ pathname: "/login", params: { next: `/product/${productId}` } })
      return
    }
    const next = !isWishlisted
    setOverride(next)
    if (next) markFavorite(productId)
    else unmarkFavorite(productId)
    setLoading(true)
    try {
      if (next) await addFavorite(productId)
      else await removeFavorite(productId)
      setOverride(null)
      onChange?.(productId, next)
    } catch (err) {
      if (next) unmarkFavorite(productId)
      else markFavorite(productId)
      setOverride(null)
      notifyError(err, t.couldNotUpdateWishlist)
    } finally {
      setLoading(false)
    }
  }, [isAuthenticated, isWishlisted, markFavorite, onChange, productId, unmarkFavorite])

  return { isWishlisted, loading, toggle }
}
