import { useQuery } from "@tanstack/react-query"
import { Image } from "expo-image"
import { router, useLocalSearchParams } from "expo-router"
import { ArrowLeft, ChevronRight, Sparkles } from "lucide-react-native"
import { useEffect, useMemo, useRef, useState } from "react"
import { FlatList, Pressable, View, useWindowDimensions } from "react-native"

import { SiteScreen } from "@/components/layout/site-screen"
import {
  ClickableProductRating,
  DemoTryOnBadge,
  ProductSkuBadge,
  ProductTagChips,
  WishlistHeartButton,
} from "@/components/product/product-bits"
import { ShareProductButton } from "@/components/product/share-product-button"
import { SizeGuideModal } from "@/components/product/size-guide-modal"
import { ChatWithSellerButton, DeliveryInfoAlert, ReportSellerDialog, SellerContacts } from "@/components/seller/seller-bits"
import { Button } from "@/components/ui/button"
import { AppText } from "@/components/ui/text"
import { SelfieUploadDialog } from "@/components/vton/selfie-picker"
import { TryOnWidget } from "@/components/vton/try-on-widget"
import { useAuth } from "@/context/auth-provider"
import { useVton } from "@/context/vton-provider"
import { useCatalogProducts } from "@/hooks/use-catalog-products"
import { useProductDwellTracking } from "@/hooks/use-product-dwell-tracking"
import { useWishlistToggle } from "@/hooks/use-wishlist-toggle"
import { logProductView } from "@/lib/api/activities"
import { fetchProduct, mapProductRecordToCatalog } from "@/lib/api/products"
import { formatProductPrice } from "@/lib/currency"
import { t } from "@/lib/i18n/strings"
import { resolveSellerId, sellerProfilePath } from "@/lib/navigation/seller-links"
import { notifyUserMessage } from "@/lib/notifications"
import { colorNamesFromMap } from "@/lib/product-images"
import { isVideoUrl, storefrontImagesForColor } from "@/lib/product-media"
import { hasProductReviews } from "@/lib/product-rating"
import { TRY_ON_TASK_QUERY } from "@/lib/product-routes"
import { sellerDisplayName, type Product } from "@/lib/types/vton"
import { DEFAULT_TRY_ON_SIZE } from "@/lib/vton/default-try-on-size"
import { getFirstCatalogProductId, isDemoTryOnProduct } from "@/lib/vton/demo-tryon"
import { extractGarmentCategory, extractGarmentImageUrl } from "@/lib/vton/garment-utils"
import { onScrollToTryOnWidget } from "@/lib/vton/try-on-navigation"
import { useAppTheme } from "@/theme/theme-provider"

function BackBar({ name }: { name?: string }) {
  const { colors } = useAppTheme()
  return (
    <View style={{ borderBottomWidth: name ? 1 : 0, borderBottomColor: colors.border, paddingHorizontal: 16, paddingVertical: 12 }}>
      <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace("/shop"))} style={{ flexDirection: "row", alignItems: "center", gap: 8, alignSelf: "flex-start", height: 32, marginLeft: -8, paddingHorizontal: 8 }}>
        <ArrowLeft size={16} color={colors.foreground} />
        <AppText size={14} weight="medium">
          {t.back}
        </AppText>
      </Pressable>
      {name ? (
        <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginTop: 8, flexWrap: "wrap" }}>
          <Pressable onPress={() => router.navigate("/")}>
            <AppText size={12} muted>
              {t.home}
            </AppText>
          </Pressable>
          <ChevronRight size={12} color={colors.mutedForeground} />
          <Pressable onPress={() => router.navigate("/shop")}>
            <AppText size={12} muted>
              {t.catalog}
            </AppText>
          </Pressable>
          <ChevronRight size={12} color={colors.mutedForeground} />
          <AppText size={12} numberOfLines={1} style={{ flexShrink: 1 }}>
            {name}
          </AppText>
        </View>
      ) : null}
    </View>
  )
}

function ImageCarousel({ images }: { images: string[] }) {
  const { width } = useWindowDimensions()
  const slideWidth = width - 32
  const [index, setIndex] = useState(0)
  const slides = images.length > 0 ? images : []
  return (
    <View>
      <FlatList
        data={slides}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        keyExtractor={(src, i) => `${src}-${i}`}
        onMomentumScrollEnd={(e) => setIndex(Math.round(e.nativeEvent.contentOffset.x / slideWidth))}
        renderItem={({ item, index: i }) => (
          <View style={{ width: slideWidth, aspectRatio: 3 / 4, borderRadius: 8, overflow: "hidden", backgroundColor: "#ffffff" }}>
            {isVideoUrl(item) ? (
              <View style={{ flex: 1, backgroundColor: "#f4f4f5" }} />
            ) : (
              <Image source={{ uri: item }} style={{ flex: 1 }} contentFit="cover" accessibilityLabel={`Product view ${i + 1}`} />
            )}
          </View>
        )}
      />
      {slides.length > 1 ? (
        <View style={{ flexDirection: "row", justifyContent: "center", gap: 6, marginTop: 8 }}>
          {slides.map((_, i) => (
            <View key={i} style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: i === index ? "#0891b2" : "#d4d4d8" }} />
          ))}
        </View>
      ) : null}
    </View>
  )
}

function ProductDetail({
  product,
  isDemoTryOn,
  onScrollToWidget,
  onWidgetLayout,
}: {
  product: Product
  isDemoTryOn: boolean
  onScrollToWidget: () => void
  onWidgetLayout: (y: number) => void
}) {
  const { colors } = useAppTheme()
  const { isAuthenticated } = useAuth()
  const { requireSelfie, runTryOn, isProcessing, setSelectedProduct } = useVton()
  const colorNames = useMemo(
    () => (product.colors.length > 0 ? product.colors.map((c) => c.name) : colorNamesFromMap(product.imagesByColor)),
    [product.colors, product.imagesByColor],
  )
  const [selectedColorName, setSelectedColorName] = useState(colorNames[0] ?? "Default")
  const [selfieOpen, setSelfieOpen] = useState(false)
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false)
  const { isWishlisted, loading: wishlistLoading, toggle } = useWishlistToggle(product.id, Boolean(product.isFavorite))
  const resolvedSellerId = resolveSellerId(product.sellerId, product.seller)
  const sellerHref = sellerProfilePath(product.sellerId, product.seller)
  const activeImages = useMemo(
    () => storefrontImagesForColor(product.imagesByColor, selectedColorName, product.mediaMeta),
    [product.imagesByColor, product.mediaMeta, selectedColorName],
  )
  const garmentImage = extractGarmentImageUrl(product, undefined, selectedColorName)
  const discount = product.originalPrice ? Math.round((1 - product.price / product.originalPrice) * 100) : 0
  const tryOnUnavailable = product.seller?.tryOnAvailable === false

  useEffect(() => {
    if (!colorNames.includes(selectedColorName) && colorNames[0]) setSelectedColorName(colorNames[0])
  }, [colorNames, selectedColorName])

  const guard = () => {
    if (!isAuthenticated) {
      router.push({ pathname: "/login", params: { next: `/product/${product.id}` } })
      return false
    }
    if (tryOnUnavailable) {
      notifyUserMessage(t.tryOnUnavailableToast)
      return false
    }
    if (product.isCustomSize) {
      notifyUserMessage(t.tryOnCustomSizeToast)
      return false
    }
    return true
  }

  const handleTryOn = async () => {
    if (!guard()) return
    setSelectedProduct(product)
    onScrollToWidget()
    const base = { garmentImageUrl: garmentImage, garmentName: product.name, size: DEFAULT_TRY_ON_SIZE, category: extractGarmentCategory(product), productId: product.id, colorName: selectedColorName }
    if (isDemoTryOn) {
      await runTryOn({ ...base, demoMode: true })
      return
    }
    if (!requireSelfie()) {
      setSelfieOpen(true)
      return
    }
    await runTryOn(base)
  }

  return (
    <View style={{ gap: 24 }}>
      <View>
        <ImageCarousel images={activeImages} />
        {discount > 0 ? (
          <View style={{ position: "absolute", left: 12, top: 12, borderRadius: 4, backgroundColor: "#f07900", paddingHorizontal: 12, paddingVertical: 6 }}>
            <AppText size={14} weight="bold" color="#fff">
              -{discount}%
            </AppText>
          </View>
        ) : null}
        <WishlistHeartButton isWishlisted={isWishlisted} disabled={wishlistLoading} onToggle={() => void toggle()} style={{ position: "absolute", right: 12, top: 12 }} />
      </View>

      <View>
        <Pressable disabled={!sellerHref} onPress={() => sellerHref && router.push(sellerHref as never)}>
          <AppText size={12} weight="semibold" color={colors.primary} style={{ textTransform: "uppercase", letterSpacing: 1 }}>
            {product.seller ? sellerDisplayName(product.seller) : product.brand}
          </AppText>
        </Pressable>
        <AppText size={24} weight="bold" style={{ marginTop: 4 }}>
          {product.name}
        </AppText>
        <ProductSkuBadge sku={product.sku} style={{ marginTop: 8 }} />
        {product.tags && product.tags.length > 0 ? <ProductTagChips tags={product.tags} intentSource="product_detail" style={{ marginTop: 12 }} /> : null}
        {hasProductReviews(product.reviewCount) ? (
          <ClickableProductRating rating={product.rating} reviewCount={product.reviewCount} productId={product.id} style={{ marginTop: 8 }} />
        ) : null}
        <View style={{ marginTop: 16, flexDirection: "row", alignItems: "baseline", gap: 12, flexWrap: "wrap" }}>
          <AppText size={30} weight="bold">
            {formatProductPrice(product.price, product.currency)}
          </AppText>
          {product.originalPrice != null && product.originalPrice > product.price ? (
            <>
              <AppText size={18} muted style={{ textDecorationLine: "line-through" }}>
                {formatProductPrice(product.originalPrice, product.currency)}
              </AppText>
              <View style={{ borderRadius: 4, backgroundColor: "#f07900", paddingHorizontal: 8, paddingVertical: 2 }}>
                <AppText size={14} weight="bold" color="#fff">
                  -{discount}%
                </AppText>
              </View>
            </>
          ) : null}
        </View>

        {colorNames.length > 0 ? (
          <View style={{ marginTop: 24, gap: 8 }}>
            <AppText size={14} weight="semibold">
              {t.color}
            </AppText>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
              {colorNames.map((name) => {
                const selected = selectedColorName === name
                return (
                  <Pressable
                    key={name}
                    onPress={() => setSelectedColorName(name)}
                    style={{ borderRadius: 6, borderWidth: 2, borderColor: selected ? colors.primary : colors.border, backgroundColor: selected ? colors.primary : colors.card, paddingHorizontal: 12, paddingVertical: 6 }}
                  >
                    <AppText size={14} weight="semibold" color={selected ? colors.primaryForeground : colors.foreground}>
                      [{name}]
                    </AppText>
                  </Pressable>
                )
              })}
            </View>
          </View>
        ) : null}

        <View style={{ marginTop: 24 }}>
          <View style={product.isCustomSize ? { gap: 8, borderRadius: 8, borderWidth: 1, borderColor: colors.border, backgroundColor: "rgba(240,238,235,0.3)", padding: 16 } : { gap: 8 }}>
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
              <AppText size={14} weight="semibold">
                {t.size}
              </AppText>
              <Pressable onPress={() => setSizeGuideOpen(true)}>
                <AppText size={12} weight="medium" color={colors.primary} style={{ textDecorationLine: "underline" }}>
                  {t.sizeGuide}
                </AppText>
              </Pressable>
            </View>
            {product.isCustomSize ? (
              <>
                <AppText size={14} weight="medium">
                  {product.customSizeText?.trim() || t.customSizeAskSeller}
                </AppText>
                <AppText size={12} muted>
                  {t.tryOnNotForCustomSize}
                </AppText>
              </>
            ) : product.listingSize?.trim() ? (
              <AppText size={14} weight="medium">
                {product.listingSize}
              </AppText>
            ) : null}
          </View>
        </View>

        {product.seller?.providesDelivery ? (
          <View style={{ marginTop: 24 }}>
            <DeliveryInfoAlert />
          </View>
        ) : null}

        <View style={{ marginTop: 24, gap: 12 }}>
          <Button
            size="lg"
            fullWidth
            style={{ minHeight: 48 }}
            disabled={isProcessing || (product.isCustomSize && !isDemoTryOn)}
            leftIcon={<Sparkles size={16} color={colors.primaryForeground} />}
            label={isProcessing ? t.processing : isDemoTryOn ? t.runDemoTryOn : t.virtualTryOn}
            onPress={() => void handleTryOn()}
          />
          <View style={{ gap: 8 }}>
            {resolvedSellerId != null ? <ChatWithSellerButton sellerId={resolvedSellerId} productId={product.id} variant="secondary" /> : null}
            <ShareProductButton product={{ id: product.id, name: product.name, price: product.price, currency: product.currency }} />
          </View>
        </View>

        {product.description?.trim() ? (
          <View style={{ marginTop: 24, borderRadius: 8, borderWidth: 1, borderColor: colors.border, backgroundColor: "rgba(240,238,235,0.3)", padding: 16 }}>
            <AppText size={14} weight="bold">
              {t.description}
            </AppText>
            <AppText size={14} muted style={{ marginTop: 8 }} lineHeight={22}>
              {product.description}
            </AppText>
          </View>
        ) : null}

        {product.seller && resolvedSellerId != null ? (
          <View style={{ marginTop: 24, gap: 12 }}>
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
              <AppText size={14} weight="medium" muted>
                {t.seller}
              </AppText>
              <ReportSellerDialog sellerId={resolvedSellerId} productId={product.id} />
            </View>
            <SellerContacts seller={product.seller} productId={product.id} />
          </View>
        ) : null}
      </View>

      {!product.isCustomSize ? (
        <View
          onLayout={(e) => onWidgetLayout(e.nativeEvent.layout.y)}
          style={{ borderRadius: 8, borderWidth: 2, borderColor: "rgba(8,145,178,0.2)", backgroundColor: "rgba(8,145,178,0.05)", padding: 16, gap: 16 }}>
          {tryOnUnavailable ? (
            <View style={{ borderRadius: 8, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card, paddingHorizontal: 16, paddingVertical: 24 }}>
              <AppText size={14} weight="medium" align="center">
                {t.tryOnUnavailableSeller}
              </AppText>
              <AppText size={12} muted align="center" style={{ marginTop: 4 }}>
                {t.tryOnUnavailableSellerHint}
              </AppText>
            </View>
          ) : (
            <>
              {isDemoTryOn ? <DemoTryOnBadge /> : null}
              <TryOnWidget
                productImage={garmentImage}
                productName={product.name}
                garmentCategory={product.garmentCategory}
                colorName={selectedColorName}
                productId={product.id}
                isDemoTryOn={isDemoTryOn}
              />
            </>
          )}
        </View>
      ) : null}

      <SelfieUploadDialog open={selfieOpen} onClose={() => setSelfieOpen(false)} onUploaded={() => void handleTryOn()} />
      <SizeGuideModal
        open={sizeGuideOpen}
        onClose={() => setSizeGuideOpen(false)}
        product={{
          garmentCategory: product.garmentCategory,
          shopCategory: product.shopCategory,
          listingSize: product.listingSize,
          isCustomSize: product.isCustomSize,
          customSizeText: product.customSizeText,
          lengthCm: product.lengthCm,
          chestCm: product.chestCm,
          waistCm: product.waistCm,
          insoleCm: product.insoleCm,
        }}
      />
    </View>
  )
}

/** /product/[id] — site ProductPageClient + ProductDetail. */
export default function ProductScreen() {
  const { colors } = useAppTheme()
  const params = useLocalSearchParams<{ id: string; [TRY_ON_TASK_QUERY]?: string }>()
  const productId = Number.parseInt(params.id ?? "", 10)
  const { isAuthenticated } = useAuth()
  const { setSelectedProductById, isProcessing, setSelectedProduct } = useVton()
  const { products: catalogProducts } = useCatalogProducts()
  const scrollRef = useRef<{ scrollTo: (o: { y: number; animated?: boolean }) => void } | null>(null)
  const widgetY = useRef(0)
  const containerY = useRef(0)
  const query = useQuery({
    queryKey: ["product", productId],
    enabled: !Number.isNaN(productId),
    queryFn: async () => mapProductRecordToCatalog(await fetchProduct(productId)),
  })
  const product = query.data ?? null
  useProductDwellTracking(Number.isNaN(productId) ? null : productId, isAuthenticated && product != null)

  useEffect(() => {
    if (Number.isNaN(productId)) return
    setSelectedProductById(productId)
    if (isAuthenticated) void logProductView(productId).catch(() => {})
  }, [productId, isAuthenticated, setSelectedProductById])

  const scrollToWidget = () => scrollRef.current?.scrollTo({ y: Math.max(0, containerY.current + widgetY.current - 12), animated: true })
  useEffect(() => onScrollToTryOnWidget(scrollToWidget), [])
  useEffect(() => {
    if (params[TRY_ON_TASK_QUERY] && product) setTimeout(scrollToWidget, 400)
  }, [params, product])

  if (query.isLoading) {
    return (
      <SiteScreen>
        <BackBar />
        <AppText size={14} muted align="center" style={{ paddingVertical: 96 }}>
          {t.loadingProduct}
        </AppText>
      </SiteScreen>
    )
  }
  if (!product) {
    return (
      <SiteScreen>
        <View style={{ paddingHorizontal: 16, paddingVertical: 96, alignItems: "center" }}>
          <AppText size={20} weight="bold" align="center">
            {t.productNotFound}
          </AppText>
          <AppText size={14} muted align="center" style={{ marginTop: 8 }}>
            {t.productRemoved}
          </AppText>
          <Button style={{ marginTop: 24 }} label={t.backToShop} onPress={() => router.navigate("/shop")} />
        </View>
      </SiteScreen>
    )
  }

  const tryOnBlocked = isProcessing || product.isCustomSize || product.seller?.tryOnAvailable === false
  return (
    <SiteScreen
      scrollProps={{ ref: scrollRef } as never}
      floating={
        <Pressable
          accessibilityLabel={t.virtualTryOn}
          disabled={tryOnBlocked}
          onPress={() => {
            if (!isAuthenticated) {
              router.push({ pathname: "/login", params: { next: `/product/${product.id}` } })
              return
            }
            setSelectedProduct(product)
            scrollToWidget()
          }}
          style={{ position: "absolute", right: 16, bottom: 16, width: 56, height: 56, borderRadius: 28, backgroundColor: colors.primary, alignItems: "center", justifyContent: "center", opacity: tryOnBlocked ? 0.7 : 1, shadowColor: "#000", shadowOpacity: 0.2, shadowRadius: 8, shadowOffset: { width: 0, height: 4 }, elevation: 6 }}
        >
          <Sparkles size={24} color={colors.primaryForeground} />
        </Pressable>
      }
    >
      <BackBar name={product.name} />
      <View style={{ paddingHorizontal: 16, paddingVertical: 24, paddingBottom: 96 }} onLayout={(e) => (containerY.current = e.nativeEvent.layout.y + 24)}>
        <ProductDetail
          product={product}
          isDemoTryOn={isDemoTryOnProduct(product.id, getFirstCatalogProductId(catalogProducts))}
          onWidgetLayout={(y) => (widgetY.current = y)}
          onScrollToWidget={scrollToWidget}
        />
      </View>
    </SiteScreen>
  )
}

