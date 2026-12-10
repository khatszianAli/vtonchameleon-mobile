import { router } from "expo-router"
import { Heart, Sparkles, Star } from "lucide-react-native"
import * as Haptics from "expo-haptics"
import { Pressable, View, type StyleProp, type ViewStyle } from "react-native"
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withSpring, withTiming } from "react-native-reanimated"

import { EASE_OUT, SPRING } from "@/components/motion/tokens"

import { AppText } from "@/components/ui/text"
import { useAuth } from "@/context/auth-provider"
import { logTagClickIntentNow } from "@/hooks/use-search-intent-logger"
import { t } from "@/lib/i18n/strings"
import { MAX_PRODUCT_RATING, normalizeProductRating, normalizeProductReviewCount } from "@/lib/product-rating"
import { productReviewsPath } from "@/lib/product-routes"
import { useAppTheme } from "@/theme/theme-provider"

/** "Код: VT-…" — text-[11px] zinc-500 with mono SKU (ProductSkuBadge). */
export function ProductSkuBadge({ sku, style }: { sku?: string | null; style?: StyleProp<ViewStyle> }) {
  if (!sku?.trim()) return null
  return (
    <View style={style}>
      <AppText size={11} color="#71717a">
        {t.skuLabel} <AppText size={11} color="#71717a" style={{ fontFamily: "monospace", letterSpacing: 0.5 }}>{sku.trim()}</AppText>
      </AppText>
    </View>
  )
}

export interface ProductTagChip {
  name: string
  slug: string
}

/** #tag chips (PRODUCT_TAG_CHIP) → /search?tag=… */
export function ProductTagChips({ tags, intentSource = "product_card", style }: { tags: ProductTagChip[]; intentSource?: string; style?: StyleProp<ViewStyle> }) {
  const { isDark } = useAppTheme()
  const { isAuthenticated } = useAuth()
  if (!tags.length) return null
  return (
    <View style={[{ flexDirection: "row", flexWrap: "wrap", gap: 8 }, style]}>
      {tags.map((tag) => (
        <Pressable
          key={tag.slug}
          onPress={() => {
            logTagClickIntentNow(tag.slug, intentSource, isAuthenticated)
            router.push({ pathname: "/search", params: { tag: tag.slug } })
          }}
          style={{
            borderRadius: 4,
            borderWidth: 1,
            borderColor: isDark ? "#083344" : "#e5e7eb",
            backgroundColor: isDark ? "#18181b" : "#f3f4f6",
            paddingHorizontal: 8,
            paddingVertical: 4,
          }}
        >
          <AppText size={14} color={isDark ? "#22d3ee" : "#1f2937"}>
            #{tag.name}
          </AppText>
        </Pressable>
      ))}
    </View>
  )
}

/** ★★★★☆ 4.2 (12) — amber stars in light, cyan in dark. */
export function ClickableProductRating({
  rating,
  reviewCount,
  size = "md",
  productId,
  onPress,
  style,
}: {
  rating: number
  reviewCount: number
  size?: "sm" | "md"
  productId?: number
  onPress?: () => void
  style?: StyleProp<ViewStyle>
}) {
  const { isDark } = useAppTheme()
  const count = normalizeProductReviewCount(reviewCount)
  const value = normalizeProductRating(rating)
  if (count === 0) return null
  const filled = isDark ? "#22d3ee" : "#f59e0b"
  const empty = isDark ? "#3f3f46" : "#e4e4e7"
  const starSize = size === "sm" ? 14 : 16
  return (
    <Pressable
      accessibilityLabel={t.productRatingAria(value, count)}
      onPress={() => (onPress ? onPress() : productId != null ? router.push(productReviewsPath(productId) as never) : undefined)}
      style={[{ flexDirection: "row", alignItems: "center", gap: 4 }, style]}
    >
      <View style={{ flexDirection: "row", gap: 2 }}>
        {Array.from({ length: MAX_PRODUCT_RATING }, (_, i) => {
          const on = i < Math.round(value)
          return <Star key={i} size={starSize} color={on ? filled : empty} fill={on ? filled : empty} />
        })}
      </View>
      <AppText size={12} weight="semibold" color={isDark ? "#f4f4f5" : "#18181b"}>
        {value}
      </AppText>
      <AppText size={12} color={isDark ? "#a1a1aa" : "#71717a"}>
        ({count})
      </AppText>
    </Pressable>
  )
}

export function DemoTryOnBadge() {
  const { isDark } = useAppTheme()
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 4,
        borderRadius: 999,
        borderWidth: 1,
        borderColor: "rgba(6,182,212,0.4)",
        backgroundColor: "rgba(6,182,212,0.1)",
        paddingHorizontal: 6,
        paddingVertical: 2,
        alignSelf: "flex-start",
        maxWidth: "100%",
      }}
    >
      <Sparkles size={12} color={isDark ? "#67e8f9" : "#155e75"} />
      <AppText size={8} weight="semibold" color={isDark ? "#67e8f9" : "#155e75"} lineHeight={10} style={{ textTransform: "uppercase", letterSpacing: 0.4, flexShrink: 1 }}>
        {t.demoTryOnAvailable}
      </AppText>
    </View>
  )
}

export function WishlistHeartButton({
  isWishlisted,
  disabled,
  onToggle,
  size = "md",
  style,
}: {
  isWishlisted: boolean
  disabled?: boolean
  onToggle: () => void
  size?: "sm" | "md"
  style?: StyleProp<ViewStyle>
}) {
  const { isDark, colors } = useAppTheme()
  const dim = size === "sm" ? 32 : 40
  const reduced = useReducedMotion()
  const scale = useSharedValue(1)
  const heartStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }))
  // Adding to favourites is a rare, user-caused moment: the heart pops (delight budget) with a
  // light haptic on the same frame. Removing just ticks.
  const press = () => {
    if (!isWishlisted) {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {})
      if (!reduced) scale.set(withSequence(withTiming(0.8, { duration: 90, easing: EASE_OUT }), withSpring(1, SPRING.pop)))
    } else {
      void Haptics.selectionAsync().catch(() => {})
    }
    onToggle()
  }
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={isWishlisted ? t.removedFromWishlist : t.wishlist}
      disabled={disabled}
      onPress={press}
      hitSlop={6}
      style={[
        {
          width: dim,
          height: dim,
          borderRadius: dim / 2,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: isDark ? "rgba(22,22,26,0.9)" : "rgba(255,255,255,0.9)",
          shadowColor: "#000",
          shadowOpacity: 0.08,
          shadowRadius: 2,
          shadowOffset: { width: 0, height: 1 },
          elevation: 1,
          opacity: disabled ? 0.6 : 1,
        },
        style,
      ]}
    >
      <Animated.View style={heartStyle}>
        <Heart
          size={size === "sm" ? 16 : 20}
          color={isWishlisted ? colors.red500 : isDark ? "#d4d4d8" : "#3f3f46"}
          fill={isWishlisted ? colors.red500 : "transparent"}
          strokeWidth={1.75}
        />
      </Animated.View>
    </Pressable>
  )
}
