import { LinearGradient } from "expo-linear-gradient"
import { StyleSheet, View, useWindowDimensions, type DimensionValue, type StyleProp, type ViewStyle } from "react-native"
import Animated, { useReducedMotion } from "react-native-reanimated"

import { useAppTheme } from "@/theme/theme-provider"

/**
 * Skeletons replace spinners: the final layout is known before the content arrives, so nothing
 * jumps when it does. A soft highlight sweeps across each block (linear, constant motion).
 * Reduced motion: static blocks, no sweep.
 */
const SHIMMER = {
  from: { transform: [{ translateX: "-100%" }] },
  to: { transform: [{ translateX: "100%" }] },
} as const

const shimmerStyle = {
  animationName: SHIMMER,
  animationDuration: 1300,
  animationIterationCount: "infinite",
  animationTimingFunction: "linear",
} as const

export function Skeleton({
  width = "100%",
  height = 12,
  radius = 6,
  style,
}: {
  width?: DimensionValue
  height?: DimensionValue
  radius?: number
  style?: StyleProp<ViewStyle>
}) {
  const { isDark } = useAppTheme()
  const reduced = useReducedMotion()
  return (
    <View style={[{ width, height, borderRadius: radius, overflow: "hidden", backgroundColor: isDark ? "#232327" : "#ebe9e5" }, style]}>
      {reduced ? null : (
        <Animated.View style={[StyleSheet.absoluteFill, shimmerStyle]}>
          <LinearGradient
            colors={["transparent", isDark ? "rgba(255,255,255,0.07)" : "rgba(255,255,255,0.75)", "transparent"]}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={StyleSheet.absoluteFill}
          />
        </Animated.View>
      )}
    </View>
  )
}

/** A block that takes its height from an aspect ratio (image placeholders). */
export function SkeletonRatio({ ratio, radius = 0, style }: { ratio: number; radius?: number; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[{ width: "100%", aspectRatio: ratio }, style]}>
      <Skeleton width="100%" height="100%" radius={radius} style={StyleSheet.absoluteFill} />
    </View>
  )
}

/** Same box as ProductGridItem: square image, name, SKU, price. */
export function ProductCardSkeleton({ width }: { width?: number }) {
  const { isDark } = useAppTheme()
  return (
    <View
      style={{
        width,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: isDark ? "rgba(39,39,42,0.6)" : "#e4e4e7",
        backgroundColor: isDark ? "#16161A" : "#ffffff",
        overflow: "hidden",
      }}
    >
      <SkeletonRatio ratio={1} />
      <View style={{ padding: 12, gap: 8 }}>
        <Skeleton width="85%" height={14} />
        <Skeleton width="55%" height={14} />
        <Skeleton width="45%" height={10} />
        <Skeleton width="40%" height={18} style={{ marginTop: 4 }} />
      </View>
    </View>
  )
}

/** Two-column grid placeholder (catalog, «Для вас», search, wishlist). */
export function ProductGridSkeleton({ rows = 2, horizontalPadding = 12, gap = 12 }: { rows?: number; horizontalPadding?: number; gap?: number }) {
  const { width } = useWindowDimensions()
  const cardWidth = (width - horizontalPadding * 2 - gap) / 2
  return (
    <View style={{ gap, paddingHorizontal: horizontalPadding }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {Array.from({ length: rows }, (_, r) => (
        <View key={r} style={{ flexDirection: "row", gap }}>
          <ProductCardSkeleton width={cardWidth} />
          <ProductCardSkeleton width={cardWidth} />
        </View>
      ))}
    </View>
  )
}

/** Horizontal carousel placeholder with the same card width as ProductCarousel. */
export function ProductCarouselSkeleton({ pagePadding = 12, gap = 12 }: { pagePadding?: number; gap?: number }) {
  const { width } = useWindowDimensions()
  const cardWidth = (width - pagePadding * 2 + gap) * 0.44 - gap
  return (
    <View style={{ flexDirection: "row", gap, overflow: "hidden" }}>
      {[0, 1, 2].map((i) => (
        <ProductCardSkeleton key={i} width={cardWidth} />
      ))}
    </View>
  )
}

/** Home section placeholder: title, description, carousel. */
export function HomeRowSkeleton() {
  return (
    <View style={{ gap: 16 }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <View style={{ gap: 8 }}>
        <Skeleton width="45%" height={20} />
        <Skeleton width="65%" height={12} />
      </View>
      <ProductCarouselSkeleton />
    </View>
  )
}

/** Chat inbox rows: avatar, name, product, preview. */
export function ChatListSkeleton({ rows = 6 }: { rows?: number }) {
  const { colors } = useAppTheme()
  return (
    <View style={{ backgroundColor: colors.card }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {Array.from({ length: rows }, (_, i) => (
        <View key={i} style={{ flexDirection: "row", gap: 12, padding: 16, borderBottomWidth: 1, borderBottomColor: colors.border }}>
          <Skeleton width={40} height={40} radius={20} />
          <View style={{ flex: 1, gap: 8 }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
              <Skeleton width="35%" height={14} />
              <Skeleton width={40} height={10} />
            </View>
            <Skeleton width="50%" height={12} />
            <Skeleton width={i % 2 ? "70%" : "85%"} height={12} />
          </View>
        </View>
      ))}
    </View>
  )
}

/** Message bubbles alternating sides, bottom-aligned like the real conversation. */
export function ChatMessagesSkeleton() {
  const bubbles = [
    { mine: false, w: "62%", h: 56 },
    { mine: true, w: "48%", h: 40 },
    { mine: false, w: "70%", h: 72 },
    { mine: true, w: "55%", h: 56 },
  ] as const
  return (
    <View style={{ flex: 1, justifyContent: "flex-end", padding: 16, gap: 12 }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {bubbles.map((b, i) => (
        <View key={i} style={{ alignItems: b.mine ? "flex-end" : "flex-start" }}>
          <Skeleton width={b.w} height={b.h} radius={14} />
        </View>
      ))}
    </View>
  )
}

/** Product page: gallery, title, price, CTA buttons, description lines. */
export function ProductDetailSkeleton() {
  return (
    <View style={{ padding: 16, gap: 16 }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <SkeletonRatio ratio={3 / 4} radius={12} />
      <View style={{ flexDirection: "row", gap: 8 }}>
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} width={56} height={56} radius={8} />
        ))}
      </View>
      <View style={{ gap: 10 }}>
        <Skeleton width="80%" height={22} />
        <Skeleton width="40%" height={12} />
        <Skeleton width="35%" height={26} style={{ marginTop: 4 }} />
      </View>
      <Skeleton height={48} radius={8} />
      <Skeleton height={48} radius={8} />
      <View style={{ gap: 8 }}>
        <Skeleton width="95%" height={12} />
        <Skeleton width="90%" height={12} />
        <Skeleton width="60%" height={12} />
      </View>
    </View>
  )
}

/** Seller storefront: avatar + name, facts, then the product grid. */
export function SellerSkeleton() {
  return (
    <View style={{ paddingVertical: 16, gap: 20 }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <View style={{ flexDirection: "row", gap: 16, alignItems: "center", paddingHorizontal: 16 }}>
        <Skeleton width={72} height={72} radius={36} />
        <View style={{ flex: 1, gap: 8 }}>
          <Skeleton width="60%" height={20} />
          <Skeleton width="40%" height={12} />
        </View>
      </View>
      <View style={{ flexDirection: "row", gap: 8, paddingHorizontal: 16 }}>
        <Skeleton height={40} radius={8} style={{ flex: 1 }} width={undefined} />
        <Skeleton height={40} radius={8} style={{ flex: 1 }} width={undefined} />
      </View>
      <ProductGridSkeleton rows={2} horizontalPadding={16} />
    </View>
  )
}
