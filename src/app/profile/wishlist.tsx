import { useQuery } from "@tanstack/react-query"
import { router } from "expo-router"
import { useEffect, useState } from "react"
import { View } from "react-native"

import { ProductGridSkeleton } from "@/components/motion/skeleton"
import { PageTitle } from "@/components/layout/dashboard-screen"
import { ProductGrid } from "@/components/product/product-grid"
import { ProfileShell } from "@/components/profile/profile-shell"
import { AppText } from "@/components/ui/text"
import { formatUserFacingApiError } from "@/lib/api/api-error"
import { fetchFavorites } from "@/lib/api/favorites"
import { mapProductRecordToCatalog } from "@/lib/api/products"
import { t } from "@/lib/i18n/strings"
import type { Product } from "@/lib/types/vton"
import { useColors } from "@/theme/theme-provider"

/** /profile/wishlist (site ProfileWishlistPage). */
export default function ProfileWishlistScreen() {
  const colors = useColors()
  const query = useQuery({ queryKey: ["favorites-page"], queryFn: async () => (await fetchFavorites()).map((f) => mapProductRecordToCatalog(f.product)) })
  const [products, setProducts] = useState<Product[]>([])
  useEffect(() => setProducts(query.data ?? []), [query.data])
  return (
    <ProfileShell refreshing={query.isRefetching} onRefresh={() => void query.refetch()}>
      <PageTitle title={t.wishlist} subtitle={t.savedItemsFromCatalog} />
      {query.isLoading ? <ProductGridSkeleton rows={2} horizontalPadding={0} /> : null}
      {query.error ? (
        <View style={{ borderRadius: 8, backgroundColor: "#fef2f2", paddingHorizontal: 16, paddingVertical: 12 }}>
          <AppText size={14} color="#b91c1c">
            {formatUserFacingApiError(query.error, t.failedLoadWishlist)}
          </AppText>
        </View>
      ) : null}
      {!query.isLoading && !query.error && products.length === 0 ? (
        <View style={{ borderRadius: 16, borderWidth: 1, borderStyle: "dashed", borderColor: colors.neutral300, backgroundColor: colors.card, padding: 40, alignItems: "center" }}>
          <AppText size={14} muted align="center">
            {t.noSavedProductsYet}
          </AppText>
          <AppText size={14} weight="semibold" color={colors.cyan700} style={{ marginTop: 16 }} onPress={() => router.push("/shop")}>
            {t.browseCatalog}
          </AppText>
        </View>
      ) : null}
      {products.length > 0 ? (
        <ProductGrid products={products} defaultWishlisted onWishlistChange={(id, on) => !on && setProducts((prev) => prev.filter((p) => p.id !== id))} />
      ) : null}
    </ProfileShell>
  )
}
