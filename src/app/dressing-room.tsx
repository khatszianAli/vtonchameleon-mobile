import { Image } from "expo-image"
import { router } from "expo-router"
import { Check, ChevronDown, ChevronRight, ChevronUp, Shirt, Sparkles } from "lucide-react-native"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { Pressable, ScrollView, View, useWindowDimensions } from "react-native"

import { ProductGridSkeleton } from "@/components/motion/skeleton"
import { SiteScreen } from "@/components/layout/site-screen"
import { DemoTryOnBadge } from "@/components/product/product-bits"
import { Button } from "@/components/ui/button"
import { AppText } from "@/components/ui/text"
import { SelfieUploadDialog } from "@/components/vton/selfie-picker"
import { TryOnWidget } from "@/components/vton/try-on-widget"
import { useVton } from "@/context/vton-provider"
import { useDressingRoomAnalytics } from "@/hooks/use-dressing-room-analytics"
import { useDressingRoomProducts, type DressingRoomCategoryFilter, type DressingRoomSizeFilter } from "@/hooks/use-dressing-room-products"
import { useRequireAuth } from "@/hooks/use-require-auth"
import type { DressingRoomEventSection } from "@/lib/api/dressing-room-events"
import { productCatalogThumbnail } from "@/lib/catalog-thumbnail"
import { formatProductPrice } from "@/lib/currency"
import { t } from "@/lib/i18n/strings"
import type { Product } from "@/lib/types/vton"
import { isDemoTryOnProduct } from "@/lib/vton/demo-tryon"
import { extractGarmentImageUrl } from "@/lib/vton/garment-utils"
import { useColors } from "@/theme/theme-provider"

const DOUBLE_TAP_MS = 320
const CATEGORY_FILTERS: { value: DressingRoomCategoryFilter; label: string }[] = [
  { value: "all", label: t.dressingRoomCategoryAll },
  { value: "tops", label: t.dressingRoomCategoryTops },
  { value: "bottoms", label: t.dressingRoomCategoryBottoms },
  { value: "one-pieces", label: t.dressingRoomCategoryOnePieces },
]
const SIZE_FILTERS: { value: DressingRoomSizeFilter; label: string }[] = [
  { value: "all", label: t.dressingRoomFilterSizeAll },
  { value: "S", label: "S" },
  { value: "M", label: "M" },
  { value: "L", label: "L" },
  { value: "XL", label: "XL" },
]

function FilterButton({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  const colors = useColors()
  return (
    <Pressable
      onPress={onPress}
      style={{ height: 32, paddingHorizontal: 12, borderRadius: 6, justifyContent: "center", alignItems: "center", borderWidth: active ? 0 : 1, borderColor: colors.border, backgroundColor: active ? colors.primary : colors.background }}
    >
      <AppText size={14} weight="medium" color={active ? colors.primaryForeground : colors.foreground}>
        {label}
      </AppText>
    </Pressable>
  )
}

function ProductCard({ product, selected, demo, onPress, width }: { product: Product; selected: boolean; demo: boolean; onPress: () => void; width: number }) {
  const colors = useColors()
  return (
    <Pressable
      onPress={onPress}
      accessibilityState={{ selected }}
      style={{ width, borderRadius: 8, borderWidth: 2, borderColor: selected ? colors.primary : colors.border, overflow: "hidden", backgroundColor: colors.background }}
    >
      <View style={{ aspectRatio: 1, backgroundColor: "#ffffff" }}>
        <Image source={{ uri: productCatalogThumbnail(product) }} style={{ width: "100%", height: "100%" }} contentFit="cover" />
        {demo ? (
          <View style={{ position: "absolute", left: 6, top: 6, right: 32 }}>
            <DemoTryOnBadge />
          </View>
        ) : null}
        {selected ? (
          <View style={{ position: "absolute", right: 6, top: 6, width: 24, height: 24, borderRadius: 12, backgroundColor: colors.primary, alignItems: "center", justifyContent: "center" }}>
            <Check size={14} color={colors.primaryForeground} />
          </View>
        ) : null}
      </View>
      <View style={{ padding: 8 }}>
        <AppText size={12} weight="medium" numberOfLines={2}>
          {product.name}
        </AppText>
        <AppText size={12} weight="bold" color={colors.primary}>
          {formatProductPrice(product.price, product.currency)}
        </AppText>
      </View>
    </Pressable>
  )
}

/** /dressing-room — pick a garment and try it on (site DressingRoomPage, phone layout). */
export default function DressingRoomScreen() {
  const colors = useColors()
  const { width } = useWindowDimensions()
  const { ready } = useRequireAuth("/dressing-room")
  const { humanSelfie, selectedProduct, selectedProductId, isHydrated, setSelectedProduct } = useVton()
  const [selfieOpen, setSelfieOpen] = useState(false)
  const [category, setCategory] = useState<DressingRoomCategoryFilter>("all")
  const [size, setSize] = useState<DressingRoomSizeFilter>("all")
  const [tryOnOnly, setTryOnOnly] = useState(false)
  const scrollRef = useRef<{ scrollTo: (o: { y: number; animated?: boolean }) => void } | null>(null)
  const panelY = useRef(0)
  const gridY = useRef(0)
  const [panelVisible, setPanelVisible] = useState(false)
  const lastTap = useRef<{ id: number; time: number } | null>(null)
  const tapTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const filterSnapshot = useMemo(() => ({ category, size, tryOnOnly }), [category, size, tryOnOnly])
  const { logImpression, logSelect, logFilterChange, logTryOnStart, logTryOnSuccess } = useDressingRoomAnalytics(filterSnapshot)
  const feed = useDressingRoomProducts({ enabled: ready, category, size, tryOnOnly })
  const { allProducts, rememberSelectedProduct, getPreservedProductId } = feed

  const activeProduct = useMemo(() => {
    if (selectedProduct) return allProducts.find((p) => p.id === selectedProduct.id) ?? selectedProduct
    if (selectedProductId != null) {
      const match = allProducts.find((p) => p.id === selectedProductId)
      if (match) return match
    }
    return allProducts[0] ?? null
  }, [selectedProduct, selectedProductId, allProducts])

  useEffect(() => {
    if (!isHydrated) return
    const visible = new Set(allProducts.map((p) => p.id))
    const preserved = getPreservedProductId()
    if (preserved != null && visible.has(preserved)) {
      const match = allProducts.find((p) => p.id === preserved)
      if (match) return setSelectedProduct(match)
    }
    if (selectedProductId != null && visible.has(selectedProductId)) {
      const match = allProducts.find((p) => p.id === selectedProductId)
      if (match && (!selectedProduct || selectedProduct.id !== match.id)) setSelectedProduct(match)
      return
    }
    if (selectedProduct && visible.has(selectedProduct.id)) return
    if (allProducts[0]) setSelectedProduct(allProducts[0])
  }, [isHydrated, allProducts, selectedProduct, selectedProductId, setSelectedProduct, getPreservedProductId])

  useEffect(() => {
    allProducts.slice(0, 12).forEach((p, i) => logImpression(p.id, feed.recommendedProducts.some((r) => r.id === p.id) ? "recommended" : "catalog", i))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allProducts])

  const select = useCallback(
    (product: Product, section: DressingRoomEventSection, position: number) => {
      rememberSelectedProduct(product.id)
      setSelectedProduct(product)
      logSelect(product.id, section, position)
    },
    [logSelect, rememberSelectedProduct, setSelectedProduct],
  )
  // Single tap selects, double tap opens the product page (site useDressingRoomCardTap on phones).
  const onCardPress = (product: Product, section: DressingRoomEventSection, position: number) => {
    const now = Date.now()
    if (lastTap.current && lastTap.current.id === product.id && now - lastTap.current.time < DOUBLE_TAP_MS) {
      if (tapTimer.current) clearTimeout(tapTimer.current)
      lastTap.current = null
      router.push(`/product/${product.id}`)
      return
    }
    lastTap.current = { id: product.id, time: now }
    if (tapTimer.current) clearTimeout(tapTimer.current)
    tapTimer.current = setTimeout(() => select(product, section, position), DOUBLE_TAP_MS)
  }
  const changeFilter = (next: { category?: DressingRoomCategoryFilter; size?: DressingRoomSizeFilter; tryOnOnly?: boolean }) => {
    if (activeProduct) rememberSelectedProduct(activeProduct.id)
    const merged = { category: next.category ?? category, size: next.size ?? size, tryOnOnly: next.tryOnOnly ?? tryOnOnly }
    setCategory(merged.category)
    setSize(merged.size)
    setTryOnOnly(merged.tryOnOnly)
    logFilterChange(merged)
  }
  const showFilteredEmpty = !feed.loadingRecommended && !feed.loadingCatalog && allProducts.length === 0 && !feed.catalogError && !feed.recommendedError
  const cardWidth = (width - 32 - 12) / 2

  if (!ready) {
    return (
      <SiteScreen>
        <ProductGridSkeleton rows={3} horizontalPadding={16} />
      </SiteScreen>
    )
  }

  return (
    <SiteScreen
      scrollProps={{
        ...({ ref: scrollRef } as object),
        scrollEventThrottle: 100,
        onScroll: (e) => setPanelVisible(e.nativeEvent.contentOffset.y + 300 > panelY.current),
      }}
      floating={
        allProducts.length > 0 ? (
          <View pointerEvents="box-none" style={{ position: "absolute", left: 0, right: 0, bottom: 16, alignItems: "center" }}>
            <Pressable
              onPress={() => scrollRef.current?.scrollTo({ y: panelVisible ? gridY.current : panelY.current, animated: true })}
              style={{ height: 44, paddingHorizontal: 20, borderRadius: 999, backgroundColor: colors.primary, flexDirection: "row", alignItems: "center", gap: 8, shadowColor: "#000", shadowOpacity: 0.2, shadowRadius: 8, shadowOffset: { width: 0, height: 4 }, elevation: 6 }}
            >
              {panelVisible ? <ChevronUp size={16} color={colors.primaryForeground} /> : <ChevronDown size={16} color={colors.primaryForeground} />}
              <AppText size={14} weight="medium" color={colors.primaryForeground}>
                {panelVisible ? t.dressingRoomBackToProducts : t.dressingRoomGoToTryOn}
              </AppText>
            </Pressable>
          </View>
        ) : null
      }
    >
      <View style={{ backgroundColor: "rgba(8,145,178,0.05)", borderBottomWidth: 1, borderBottomColor: colors.border, paddingHorizontal: 12, paddingVertical: 24, gap: 16 }}>
        <View>
          <AppText size={12} weight="semibold" color={colors.primary} style={{ textTransform: "uppercase", letterSpacing: 2 }}>
            {t.virtualDressingRoom}
          </AppText>
          <AppText size={24} weight="bold" style={{ marginTop: 4 }}>
            {t.yourAiFittingSession}
          </AppText>
          <AppText size={14} muted style={{ marginTop: 8 }}>
            {humanSelfie ? t.dressingRoomSelfieLoaded : t.dressingRoomUploadOnce}
          </AppText>
        </View>
        {!humanSelfie ? <Button fullWidth label={t.uploadSelfie} leftIcon={<Sparkles size={16} color={colors.primaryForeground} />} onPress={() => setSelfieOpen(true)} /> : null}
      </View>

      <View style={{ paddingHorizontal: 16, paddingVertical: 24, paddingBottom: 96, gap: 32 }}>
        <View onLayout={(e) => (gridY.current = e.nativeEvent.layout.y)}>
          <AppText size={14} weight="semibold" style={{ marginBottom: 4 }}>
            {t.selectGarment}
          </AppText>
          <AppText size={12} muted style={{ marginBottom: 16 }}>
            {t.dressingRoomDoubleTapHint}
          </AppText>
          <View style={{ borderBottomWidth: 1, borderBottomColor: colors.border, paddingBottom: 12, marginBottom: 24, gap: 12 }}>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
              {CATEGORY_FILTERS.map((f) => (
                <FilterButton key={f.value} label={f.label} active={category === f.value} onPress={() => changeFilter({ category: f.value })} />
              ))}
            </View>
            <AppText size={12} weight="medium" muted>
              {t.dressingRoomFilterSize}
            </AppText>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
              {SIZE_FILTERS.map((f) => (
                <FilterButton key={f.value} label={f.label} active={size === f.value} onPress={() => changeFilter({ size: f.value })} />
              ))}
            </View>
            <View>
              <FilterButton label={t.dressingRoomTryOnOnly} active={tryOnOnly} onPress={() => changeFilter({ tryOnOnly: !tryOnOnly })} />
            </View>
          </View>

          {feed.cityEmpty && feed.fallbackUsed ? (
            <AppText size={14} muted style={{ marginBottom: 16 }}>
              {t.dressingRoomCityFallback}
            </AppText>
          ) : null}
          {feed.recommendedError ? (
            <View style={{ marginBottom: 16, borderRadius: 8, backgroundColor: colors.muted, paddingHorizontal: 16, paddingVertical: 12 }}>
              <AppText size={14} muted>
                {t.dressingRoomRecommendedEmpty}
              </AppText>
            </View>
          ) : null}
          {feed.loadingRecommended || feed.loadingCatalog ? <ProductGridSkeleton rows={2} horizontalPadding={0} /> : null}

          {!feed.loadingRecommended && feed.recommendedProducts.length > 0 ? (
            <View style={{ marginBottom: 32 }}>
              <AppText size={14} weight="semibold" style={{ marginBottom: 12 }}>
                {t.dressingRoomRecommendedTitle}
              </AppText>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingBottom: 8 }}>
                {feed.recommendedProducts.map((p, i) => (
                  <ProductCard key={p.id} product={p} width={144} selected={activeProduct?.id === p.id} demo={isDemoTryOnProduct(p.id, feed.demoProductId)} onPress={() => onCardPress(p, "recommended", i)} />
                ))}
              </ScrollView>
            </View>
          ) : !feed.loadingRecommended && feed.catalogProducts.length > 0 ? (
            <AppText size={14} muted style={{ marginBottom: 24 }}>
              {t.dressingRoomRecommendedEmpty}
            </AppText>
          ) : null}

          {feed.catalogError ? (
            <View style={{ marginBottom: 16, borderRadius: 8, backgroundColor: "rgba(223,32,46,0.1)", paddingHorizontal: 16, paddingVertical: 12, gap: 8 }}>
              <AppText size={14} color={colors.destructive}>
                {feed.catalogError}
              </AppText>
              <Button size="sm" variant="outline" label={t.dressingRoomRetryLoad} onPress={feed.retryCatalog} />
            </View>
          ) : null}
          {showFilteredEmpty ? (
            <AppText size={14} muted>
              {tryOnOnly ? t.dressingRoomNoTryOnEligible : t.dressingRoomEmptyFiltered}
            </AppText>
          ) : null}

          {!feed.loadingCatalog && feed.catalogProducts.length > 0 ? (
            <View>
              <AppText size={14} weight="semibold" style={{ marginBottom: 12 }}>
                {t.dressingRoomAllItemsTitle}
              </AppText>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12 }}>
                {feed.catalogProducts.map((p, i) => (
                  <ProductCard key={p.id} product={p} width={cardWidth} selected={activeProduct?.id === p.id} demo={isDemoTryOnProduct(p.id, feed.demoProductId)} onPress={() => onCardPress(p, "catalog", i)} />
                ))}
              </View>
              {feed.hasMore ? (
                <View style={{ marginTop: 24, alignItems: "center" }}>
                  <Button variant="outline" label={feed.loadingMore ? t.loadingMore : t.loadMore} disabled={feed.loadingMore} onPress={() => void feed.loadMore()} />
                </View>
              ) : null}
            </View>
          ) : null}
        </View>

        <View onLayout={(e) => (panelY.current = e.nativeEvent.layout.y)} style={{ gap: 20 }}>
          <AppText size={14} weight="semibold">
            {t.tryOn}
          </AppText>
          {activeProduct ? (
            <Pressable
              onPress={() => router.push(`/product/${activeProduct.id}`)}
              style={{ flexDirection: "row", alignItems: "center", gap: 12, borderRadius: 8, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card, padding: 16 }}
            >
              <View style={{ width: 48, height: 48, borderRadius: 8, backgroundColor: "rgba(8,145,178,0.1)", alignItems: "center", justifyContent: "center" }}>
                <Shirt size={24} color={colors.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <AppText size={12} muted>
                  {t.activeItem}
                </AppText>
                <AppText size={16} weight="semibold" numberOfLines={1}>
                  {activeProduct.name}
                </AppText>
                <AppText size={12} weight="medium" color={colors.primary} style={{ marginTop: 2 }}>
                  {t.openProductPage}
                </AppText>
              </View>
              <ChevronRight size={20} color={colors.primary} />
            </Pressable>
          ) : null}
          <TryOnWidget
            productImage={extractGarmentImageUrl(activeProduct)}
            productName={activeProduct?.name ?? t.garmentFallback}
            garmentCategory={activeProduct?.garmentCategory}
            productId={activeProduct?.id}
            isDemoTryOn={isDemoTryOnProduct(activeProduct?.id, feed.demoProductId)}
            onTryOnStart={() => logTryOnStart(activeProduct?.id)}
            onTryOnSuccess={() => logTryOnSuccess(activeProduct?.id)}
          />
        </View>
      </View>
      <SelfieUploadDialog open={selfieOpen} onClose={() => setSelfieOpen(false)} />
    </SiteScreen>
  )
}
