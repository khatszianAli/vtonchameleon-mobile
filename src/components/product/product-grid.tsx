import { Image } from "expo-image"
import { router } from "expo-router"
import { MoreHorizontal, Play } from "lucide-react-native"
import { useState } from "react"
import { Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from "react-native"
import Animated from "react-native-reanimated"

import { usePressScale } from "@/components/motion/press-scale"
import { Skeleton } from "@/components/motion/skeleton"

import {
  ClickableProductRating,
  DemoTryOnBadge,
  ProductSkuBadge,
  ProductTagChips,
  WishlistHeartButton,
} from "@/components/product/product-bits"
import { AppText } from "@/components/ui/text"
import { useAuth } from "@/context/auth-provider"
import { useWishlistToggle } from "@/hooks/use-wishlist-toggle"
import { logProductView } from "@/lib/api/activities"
import { productCatalogThumbnail } from "@/lib/catalog-thumbnail"
import { formatProductPrice } from "@/lib/currency"
import { t } from "@/lib/i18n/strings"
import { galleryHasVideo, isVideoUrl } from "@/lib/product-media"
import { hasProductReviews } from "@/lib/product-rating"
import type { Product } from "@/lib/types/vton"
import { isDemoTryOnProduct } from "@/lib/vton/demo-tryon"
import { useAppTheme } from "@/theme/theme-provider"

export const PAGE_PADDING = 12
const GRID_GAP = 12

export interface ProductGridItemProps {
  product: Product
  firstCatalogProductId?: number
  defaultWishlisted?: boolean
  onWishlistChange?: (productId: number, wishlisted: boolean) => void
  onProductNavigate?: () => void
  showNotInterested?: boolean
  onNotInterested?: (productId: number) => void
  width?: number
}

/** Catalog card — square white image, wishlist heart, name, SKU, price (site ProductGridItem). */
export function ProductGridItem({
  product,
  firstCatalogProductId,
  defaultWishlisted,
  onWishlistChange,
  onProductNavigate,
  showNotInterested,
  onNotInterested,
  width,
}: ProductGridItemProps) {
  const { isDark } = useAppTheme()
  const { isAuthenticated } = useAuth()
  const [menuOpen, setMenuOpen] = useState(false)
  const [imageLoaded, setImageLoaded] = useState(false)
  const press = usePressScale()
  const showDemoBadge = isDemoTryOnProduct(product.id, firstCatalogProductId)
  const { isWishlisted, loading, toggle } = useWishlistToggle(
    product.id,
    Boolean(product.isFavorite ?? defaultWishlisted),
    onWishlistChange,
  )
  const discount = product.originalPrice ? Math.round((1 - product.price / product.originalPrice) * 100) : 0
  const src = productCatalogThumbnail(product)
  const hasVideo = galleryHasVideo(product.images)
  const textColor = isDark ? "#e4e4e7" : "#18181b"

  const open = () => {
    onProductNavigate?.()
    if (isAuthenticated) void logProductView(product.id).catch(() => {})
    router.push(`/product/${product.id}`)
  }

  return (
    <Animated.View
      style={[
        {
          width,
          borderRadius: 8,
          borderWidth: 1,
          borderColor: isDark ? "rgba(39,39,42,0.6)" : "#e4e4e7",
          backgroundColor: isDark ? "#16161A" : "#ffffff",
          overflow: "hidden",
        },
        press.style,
      ]}
    >
      <View style={{ aspectRatio: 1, backgroundColor: "#ffffff" }}>
        <Pressable onPress={open} {...press.handlers} pressRetentionOffset={16} style={{ flex: 1 }} accessibilityRole="link" accessibilityLabel={product.name}>
          {src && !isVideoUrl(src) ? (
            <>
              {/* Placeholder sweeps until the photo arrives, then the photo dissolves in over it. */}
              {imageLoaded ? null : <Skeleton radius={0} height="100%" style={StyleSheet.absoluteFill} />}
              <Image
                source={{ uri: src }}
                style={{ width: "100%", height: "100%" }}
                contentFit="cover"
                transition={{ duration: 250, effect: "cross-dissolve" }}
                onLoad={() => setImageLoaded(true)}
                onError={() => setImageLoaded(true)}
              />
            </>
          ) : (
            <View style={{ flex: 1, backgroundColor: "#f4f4f5" }} />
          )}
          {hasVideo ? (
            <View style={{ position: "absolute", left: 8, bottom: 8, borderRadius: 999, backgroundColor: "rgba(0,0,0,0.6)", padding: 6 }}>
              <Play size={12} color="#fff" fill="#fff" />
            </View>
          ) : null}
        </Pressable>
        {showDemoBadge ? (
          <View pointerEvents="none" style={{ position: "absolute", left: 8, top: 8, right: 8 }}>
            <DemoTryOnBadge />
          </View>
        ) : null}
        {discount > 0 ? (
          <View pointerEvents="none" style={{ position: "absolute", left: 8, top: showDemoBadge ? 36 : 8, borderRadius: 4, backgroundColor: "#f07900", paddingHorizontal: 8, paddingVertical: 4 }}>
            <AppText size={12} weight="bold" color="#ffffff">
              -{discount}%
            </AppText>
          </View>
        ) : null}
        <View style={{ position: "absolute", right: 8, top: 8, flexDirection: "row", gap: 4 }}>
          {showNotInterested && onNotInterested ? (
            <View>
              <Pressable
                accessibilityLabel={t.notInterested}
                onPress={() => setMenuOpen((v) => !v)}
                style={{ width: 32, height: 32, borderRadius: 16, alignItems: "center", justifyContent: "center", backgroundColor: isDark ? "rgba(22,22,26,0.9)" : "rgba(255,255,255,0.9)" }}
              >
                <MoreHorizontal size={16} color={isDark ? "#d4d4d8" : "#52525b"} />
              </Pressable>
              {menuOpen ? (
                <Pressable
                  onPress={() => {
                    setMenuOpen(false)
                    onNotInterested(product.id)
                  }}
                  style={{ position: "absolute", top: 36, right: 0, width: 176, borderRadius: 6, borderWidth: 1, borderColor: isDark ? "#3f3f46" : "#e4e4e7", backgroundColor: isDark ? "#18181b" : "#ffffff", padding: 8, zIndex: 20 }}
                >
                  <AppText size={14} color={isDark ? "#e4e4e7" : "#3f3f46"}>
                    {t.notInterested}
                  </AppText>
                </Pressable>
              ) : null}
            </View>
          ) : null}
          <WishlistHeartButton size="sm" isWishlisted={isWishlisted} disabled={loading} onToggle={() => void toggle()} />
        </View>
      </View>
      <View style={{ padding: 12, flex: 1 }}>
        <Pressable onPress={open} {...press.handlers} pressRetentionOffset={16} style={{ flex: 1 }}>
          {hasProductReviews(product.reviewCount) ? (
            <ClickableProductRating rating={product.rating} reviewCount={product.reviewCount} productId={product.id} size="sm" style={{ marginBottom: 4 }} />
          ) : null}
          <AppText size={14} weight="medium" color={textColor} numberOfLines={2} lineHeight={17}>
            {product.name}
          </AppText>
          <ProductSkuBadge sku={product.sku} style={{ marginTop: 4 }} />
          <View style={{ marginTop: 8, flexDirection: "row", alignItems: "baseline", gap: 8, flexWrap: "wrap" }}>
            <AppText size={16} weight="bold" color={textColor}>
              {formatProductPrice(product.price, product.currency)}
            </AppText>
            {product.originalPrice != null && product.originalPrice > product.price ? (
              <AppText size={14} color={isDark ? "#a1a1aa" : "#71717a"} style={{ textDecorationLine: "line-through" }}>
                {formatProductPrice(product.originalPrice, product.currency)}
              </AppText>
            ) : null}
          </View>
        </Pressable>
        {product.tags && product.tags.length > 0 ? <ProductTagChips tags={product.tags} style={{ marginTop: 8 }} /> : null}
      </View>
    </Animated.View>
  )
}

/** Two-column grid (grid-cols-2 gap-3) for phone width. */
export function ProductGrid({
  products,
  defaultWishlisted,
  onWishlistChange,
  onProductNavigate,
  showNotInterested,
  onNotInterested,
  columns = 2,
  horizontalPadding = 16,
}: Omit<ProductGridItemProps, "product" | "firstCatalogProductId" | "width"> & { products: Product[]; columns?: number; horizontalPadding?: number }) {
  const { width } = useWindowDimensions()
  const cardWidth = (Math.min(width, 640) - horizontalPadding * 2 - GRID_GAP * (columns - 1)) / columns
  const first = products[0]?.id
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: GRID_GAP }}>
      {products.map((product) => (
        <ProductGridItem
          key={product.id}
          product={product}
          width={cardWidth}
          firstCatalogProductId={first}
          defaultWishlisted={defaultWishlisted}
          onWishlistChange={onWishlistChange}
          onProductNavigate={onProductNavigate}
          showNotInterested={showNotInterested}
          onNotInterested={onNotInterested}
        />
      ))}
    </View>
  )
}

/** Horizontal row — each card is 44% of the viewport like `basis-[44%]`. */
export function ProductCarousel({ products }: { products: Product[] }) {
  const { width } = useWindowDimensions()
  if (products.length === 0) return null
  const cardWidth = (width - PAGE_PADDING * 2 + GRID_GAP) * 0.44 - GRID_GAP
  const first = products[0]?.id
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={{ marginHorizontal: -PAGE_PADDING }}
      contentContainerStyle={{ paddingHorizontal: PAGE_PADDING, gap: GRID_GAP, alignItems: "stretch" }}
    >
      {products.map((product) => (
        <ProductGridItem key={product.id} product={product} width={cardWidth} firstCatalogProductId={first} />
      ))}
    </ScrollView>
  )
}
