import { LinearGradient } from "expo-linear-gradient"
import { router } from "expo-router"
import { Loader2, RotateCw, Sparkles, Users } from "lucide-react-native"
import { useCallback, useEffect, useRef, useState } from "react"
import { Pressable, View } from "react-native"

import { ProductGridSkeleton } from "@/components/motion/skeleton"
import { SiteScreen } from "@/components/layout/site-screen"
import { PAGE_PADDING } from "@/components/product/product-grid"
import { ProductList } from "@/components/product/product-list"
import { Button } from "@/components/ui/button"
import { AppText } from "@/components/ui/text"
import { useCity } from "@/context/city-provider"
import { useRequireAuth } from "@/hooks/use-require-auth"
import { formatUserFacingApiError } from "@/lib/api/api-error"
import { mapProductRecordToCatalog } from "@/lib/api/products"
import { fetchProductRecommendations, markProductNotInterested } from "@/lib/api/recommendations"
import { fetchFollowingFeed } from "@/lib/api/store-follows"
import { mergeUniqueProductsById } from "@/lib/catalog/merge-products"
import { t } from "@/lib/i18n/strings"
import { kv } from "@/lib/storage/kv"
import { notifyError } from "@/lib/notifications"
import type { Product } from "@/lib/types/vton"
import { useAppTheme } from "@/theme/theme-provider"

type FeedMode = "for-you" | "following"
const PAGE_SIZE = 24
const MODE_KEY = "vton_feed_mode"

/** /for-you — personalised feed with For You / Following toggle (site ForYouFeed). */
export default function ForYouScreen() {
  const { colors, isDark } = useAppTheme()
  const { ready } = useRequireAuth("/for-you")
  const { selectedCity } = useCity()
  const [mode, setMode] = useState<FeedMode>(() => (kv.get(MODE_KEY) === "following" ? "following" : "for-you"))
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [loadingMore, setLoadingMore] = useState(false)
  const [hasMore, setHasMore] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const offsetRef = useRef(0)
  const sessionRef = useRef<string | undefined>(undefined)
  const fetchingRef = useRef(false)

  const loadPage = useCallback(
    async (feedMode: FeedMode, offset: number, append: boolean, refreshSeed?: number, soft = false) => {
      if (fetchingRef.current) return
      fetchingRef.current = true
      if (append) setLoadingMore(true)
      else if (soft) setRefreshing(true)
      else setLoading(true)
      setError(null)
      try {
        const page =
          feedMode === "following"
            ? await fetchFollowingFeed(offset, PAGE_SIZE, { refreshSeed: append ? undefined : refreshSeed })
            : await fetchProductRecommendations(offset, PAGE_SIZE, {
                refreshSeed: append ? undefined : refreshSeed,
                feedSessionId: append ? sessionRef.current : undefined,
                cityId: selectedCity?.id,
              })
        if ("feed_session_id" in page && page.feed_session_id) sessionRef.current = page.feed_session_id
        const mapped = page.items.map(mapProductRecordToCatalog)
        setProducts((prev) => (append ? mergeUniqueProductsById(prev, mapped) : mapped))
        offsetRef.current = offset + mapped.length
        setHasMore(page.has_more)
      } catch (err) {
        setError(formatUserFacingApiError(err, feedMode === "following" ? t.followingFeedError : t.couldNotLoadRecommendations))
        if (!append && !soft) setProducts([])
      } finally {
        setLoading(false)
        setLoadingMore(false)
        setRefreshing(false)
        fetchingRef.current = false
      }
    },
    [selectedCity?.id],
  )

  useEffect(() => {
    if (ready) void loadPage(mode, 0, false)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, selectedCity?.id])

  const switchMode = (next: FeedMode) => {
    if (next === mode) return
    kv.set(MODE_KEY, next)
    setMode(next)
    setProducts([])
    sessionRef.current = undefined
    void loadPage(next, 0, false)
  }
  const refresh = () => void loadPage(mode, 0, false, Date.now() % 1_000_000, true)
  const notInterested = async (productId: number) => {
    const previous = products
    setProducts(previous.filter((p) => p.id !== productId))
    try {
      await markProductNotInterested(productId)
    } catch (err) {
      setProducts(previous)
      notifyError(err, t.notInterestedError)
    }
  }

  const modeButton = (value: FeedMode, label: string) => (
    <Pressable
      onPress={() => switchMode(value)}
      style={{ borderRadius: 999, paddingHorizontal: 16, paddingVertical: 8, backgroundColor: mode === value ? colors.background : "transparent", shadowColor: "#000", shadowOpacity: mode === value ? 0.06 : 0, shadowRadius: 2, shadowOffset: { width: 0, height: 1 } }}
    >
      <AppText size={14} weight="semibold" color={mode === value ? colors.foreground : colors.mutedForeground}>
        {label}
      </AppText>
    </Pressable>
  )

  const header = (
    <View style={{ paddingHorizontal: 16, paddingTop: 32, paddingBottom: 32, gap: 32 }}>
      <LinearGradient
        colors={[isDark ? "rgba(8,51,68,0.5)" : "rgba(8,145,178,0.1)", colors.background, colors.background]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{ borderRadius: 16, borderWidth: 1, borderColor: isDark ? "#164e63" : "rgba(8,145,178,0.2)", paddingHorizontal: 24, paddingVertical: 32, gap: 16, overflow: "hidden" }}
      >
        <View style={{ gap: 8 }}>
          <View style={{ alignSelf: "flex-start", flexDirection: "row", alignItems: "center", gap: 6, borderRadius: 999, backgroundColor: isDark ? "rgba(24,24,27,0.4)" : "#171717", paddingHorizontal: 12, paddingVertical: 6 }}>
            {mode === "following" ? <Users size={14} color={isDark ? "#22d3ee" : "#0891b2"} /> : <Sparkles size={14} color={isDark ? "#22d3ee" : "#0891b2"} />}
            <AppText size={12} weight="semibold" color={isDark ? "#22d3ee" : "#525252"} style={{ textTransform: "uppercase", letterSpacing: 0.5 }}>
              {mode === "following" ? t.following : t.personalized}
            </AppText>
          </View>
          <AppText size={24} weight="bold" style={{ letterSpacing: -0.4 }}>
            {t.forYou}
          </AppText>
          <AppText size={14} muted>
            {mode === "following" ? t.followingDescription : t.forYouDescription}
          </AppText>
          <AppText size={12} muted style={{ opacity: 0.8 }}>
            {t.forYouRefreshHint}
          </AppText>
        </View>
        <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 8 }}>
          <Button
            variant="outline"
            size="sm"
            label={t.refreshFeed}
            disabled={refreshing || loading}
            leftIcon={<RotateCw size={16} color={colors.foreground} />}
            onPress={refresh}
            style={{ borderColor: isDark ? "#155e75" : "rgba(8,145,178,0.3)" }}
          />
          <View style={{ flexDirection: "row", borderRadius: 999, borderWidth: 1, borderColor: colors.border, backgroundColor: "rgba(240,238,235,0.4)", padding: 4 }}>
            {modeButton("following", t.following)}
            {modeButton("for-you", t.forYou)}
          </View>
        </View>
      </LinearGradient>
      {error ? (
        <View style={{ borderRadius: 8, borderWidth: 1, borderColor: colors.destructive, padding: 12, gap: 8 }}>
          <AppText size={14} color={colors.destructive}>
            {error}
          </AppText>
          <Button variant="outline" size="sm" label={t.retry} onPress={() => void loadPage(mode, 0, false)} />
        </View>
      ) : null}
      {!loading && !error && products.length === 0 ? (
        <View style={{ borderRadius: 12, borderWidth: 1, borderStyle: "dashed", borderColor: colors.border, backgroundColor: "rgba(240,238,235,0.3)", paddingHorizontal: 24, paddingVertical: 64, alignItems: "center" }}>
          <AppText size={14} muted align="center">
            {mode === "following" ? t.followingEmpty : t.forYouEmpty}
          </AppText>
          <Button style={{ marginTop: 16 }} label={mode === "following" ? t.findStores : t.browseCatalog} onPress={() => router.push(mode === "following" ? "/search" : "/shop")} />
        </View>
      ) : null}
      {refreshing ? (
        <View style={{ flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 8 }}>
          <Loader2 size={16} color="#0891b2" />
          <AppText size={14} muted>
            {t.feedRefreshing}
          </AppText>
        </View>
      ) : null}
    </View>
  )

  return (
    <SiteScreen scroll={false}>
      {!ready ? (
        <ProductGridSkeleton rows={3} horizontalPadding={16} />
      ) : (
        <ProductList
          products={products}
          header={header}
          loading={loading}
          loadingMore={loadingMore}
          hasMore={hasMore}
          onEndReached={() => void loadPage(mode, offsetRef.current, true)}
          refreshing={refreshing}
          onRefresh={refresh}
          showEnd={false}
          horizontalPadding={16}
          showNotInterested={mode === "for-you"}
          onNotInterested={(id) => void notInterested(id)}
          footer={
            !hasMore && !loadingMore && products.length > 0 ? (
              <AppText size={14} muted align="center" style={{ paddingBottom: 24, paddingHorizontal: PAGE_PADDING }}>
                {mode === "following" ? t.followingFeedEnd : t.feedEnd}
              </AppText>
            ) : null
          }
        />
      )}
    </SiteScreen>
  )
}
