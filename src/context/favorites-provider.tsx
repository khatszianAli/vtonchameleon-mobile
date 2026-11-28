
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react"
import { useAuth } from "@/context/auth-provider"
import { fetchFavorites, invalidateFavoritesCache } from "@/lib/api/favorites"

interface FavoritesContextValue {
  favoriteIds: ReadonlySet<number>
  isReady: boolean
  isFavorite: (productId: number) => boolean
  markFavorite: (productId: number) => void
  unmarkFavorite: (productId: number) => void
  refreshFavorites: () => Promise<void>
}

const FavoritesContext = createContext<FavoritesContextValue | null>(null)

export function FavoritesProvider({ children }: { children: ReactNode }) {
  const { isAuthenticated, isLoading: authLoading } = useAuth()
  const [favoriteIds, setFavoriteIds] = useState<Set<number>>(new Set())
  const [isReady, setIsReady] = useState(false)

  const refreshFavorites = useCallback(async () => {
    if (!isAuthenticated) {
      setFavoriteIds(new Set())
      setIsReady(true)
      return
    }

    try {
      const records = await fetchFavorites(true)
      setFavoriteIds(new Set(records.map((record) => record.product_id)))
    } catch {
      setFavoriteIds(new Set())
    } finally {
      setIsReady(true)
    }
  }, [isAuthenticated])

  useEffect(() => {
    if (authLoading) {
      setIsReady(false)
      return
    }

    invalidateFavoritesCache()
    void refreshFavorites()
  }, [authLoading, isAuthenticated, refreshFavorites])

  const markFavorite = useCallback((productId: number) => {
    setFavoriteIds((prev) => {
      if (prev.has(productId)) return prev
      return new Set([...prev, productId])
    })
  }, [])

  const unmarkFavorite = useCallback((productId: number) => {
    setFavoriteIds((prev) => {
      if (!prev.has(productId)) return prev
      const next = new Set(prev)
      next.delete(productId)
      return next
    })
  }, [])

  const isFavorite = useCallback(
    (productId: number) => favoriteIds.has(productId),
    [favoriteIds],
  )

  const value = useMemo(
    () => ({
      favoriteIds,
      isReady,
      isFavorite,
      markFavorite,
      unmarkFavorite,
      refreshFavorites,
    }),
    [
      favoriteIds,
      isReady,
      isFavorite,
      markFavorite,
      unmarkFavorite,
      refreshFavorites,
    ],
  )

  return (
    <FavoritesContext.Provider value={value}>{children}</FavoritesContext.Provider>
  )
}

export function useFavorites() {
  const ctx = useContext(FavoritesContext)
  if (!ctx) {
    throw new Error("useFavorites must be used within FavoritesProvider")
  }
  return ctx
}
