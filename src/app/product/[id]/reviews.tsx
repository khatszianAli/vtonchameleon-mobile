import { useQuery } from "@tanstack/react-query"
import { router, useLocalSearchParams } from "expo-router"
import { ArrowLeft, Loader2, Star } from "lucide-react-native"
import { ActivityIndicator, View } from "react-native"

import { SiteScreen } from "@/components/layout/site-screen"
import { ProductReviewForm, ReviewCard } from "@/components/product/product-reviews"
import { Button } from "@/components/ui/button"
import { AppText } from "@/components/ui/text"
import { useProductReviews } from "@/hooks/use-product-reviews"
import { fetchProduct, mapProductRecordToCatalog } from "@/lib/api/products"
import { t } from "@/lib/i18n/strings"
import { useAppTheme } from "@/theme/theme-provider"

/** /product/[id]/reviews (site ProductReviewsPageContent). */
export default function ProductReviewsScreen() {
  const { colors, isDark } = useAppTheme()
  const { id } = useLocalSearchParams<{ id: string }>()
  const productId = Number.parseInt(id ?? "", 10)
  const product = useQuery({ queryKey: ["product", productId], enabled: !Number.isNaN(productId), queryFn: async () => mapProductRecordToCatalog(await fetchProduct(productId)) })
  const { items, average, count, formSeed, initialLoading, refreshing, loadError, refresh } = useProductReviews(productId)
  const surface = isDark ? "#09090b" : "#ffffff"
  return (
    <SiteScreen>
      <View style={{ backgroundColor: surface, minHeight: 700 }}>
        <View style={{ borderBottomWidth: 1, borderBottomColor: isDark ? "#27272a" : "#e4e4e7", paddingHorizontal: 16, paddingVertical: 16 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 12 }}>
            <ArrowLeft size={16} color={isDark ? "#22d3ee" : "#3f3f46"} />
            <AppText size={14} weight="medium" color={isDark ? "#22d3ee" : "#3f3f46"} onPress={() => router.push(`/product/${productId}`)}>
              {t.reviewsBackToProduct}
            </AppText>
          </View>
          <AppText size={20} weight="bold">
            {t.reviewsPageTitle}
          </AppText>
          <AppText size={14} muted numberOfLines={2} style={{ marginTop: 4 }}>
            {product.data?.name ?? ""}
          </AppText>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginTop: 12 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 4, borderRadius: 999, backgroundColor: isDark ? "#18181b" : "#f4f4f5", paddingHorizontal: 12, paddingVertical: 4 }}>
              <Star size={16} color={isDark ? "#22d3ee" : "#f59e0b"} fill={isDark ? "#22d3ee" : "#f59e0b"} />
              <AppText size={14} weight="semibold" color={isDark ? "#22d3ee" : "#18181b"}>
                {initialLoading ? "—" : average.toFixed(1)}
              </AppText>
            </View>
            <AppText size={14} muted>
              {initialLoading ? t.loading : t.reviewsCountLabel(count)}
            </AppText>
            {refreshing ? <Loader2 size={16} color="#0e7490" /> : null}
          </View>
        </View>
        <View style={{ paddingHorizontal: 16, paddingVertical: 32, gap: 32 }}>
          {loadError ? (
            <View style={{ borderRadius: 8, borderWidth: 1, borderColor: colors.destructive, padding: 12, gap: 8 }}>
              <AppText size={14} color={colors.destructive}>
                {loadError}
              </AppText>
              <Button size="sm" variant="outline" label={t.retry} onPress={() => void refresh({ silent: false, syncForm: true })} />
            </View>
          ) : null}
          {initialLoading ? (
            <ActivityIndicator style={{ paddingVertical: 48 }} color="#0e7490" />
          ) : (
            <>
              <ProductReviewForm productId={productId} seed={formSeed} onSaved={async () => { await refresh({ silent: true, syncForm: true }) }} />
              <View>
                <AppText size={14} weight="semibold" muted style={{ marginBottom: 16, textTransform: "uppercase", letterSpacing: 0.5 }}>
                  {t.reviewsAllHeading}
                </AppText>
                <View style={{ gap: 12 }}>
                  {items.length === 0 ? (
                    <View style={{ borderRadius: 12, borderWidth: 1, borderColor: isDark ? "#27272a" : "#e4e4e7", backgroundColor: isDark ? "#16161A" : "#ffffff", paddingHorizontal: 16, paddingVertical: 24 }}>
                      <AppText size={14} muted align="center">
                        {t.noReviewsYet}
                      </AppText>
                    </View>
                  ) : (
                    <AppText size={12} muted>
                      {t.mostHelpfulFirst}
                    </AppText>
                  )}
                  {items.map((review) => (
                    <ReviewCard key={review.id} productId={productId} review={review} onChanged={async (resync) => { await refresh({ silent: true, syncForm: resync ?? false }) }} />
                  ))}
                </View>
              </View>
            </>
          )}
          <AppText size={12} weight="medium" color={isDark ? "#22d3ee" : "#0e7490"} align="center" onPress={() => router.push(`/product/${productId}`)}>
            {t.reviewsBackToProductPage}
          </AppText>
        </View>
      </View>
    </SiteScreen>
  )
}
