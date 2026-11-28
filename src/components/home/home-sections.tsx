import { Image } from "expo-image"
import { LinearGradient } from "expo-linear-gradient"
import { router, type Href } from "expo-router"
import { ChevronRight, Shirt, Sparkles, Tag, Users } from "lucide-react-native"
import { Pressable, View } from "react-native"

import { PAGE_PADDING, ProductCarousel } from "@/components/product/product-grid"
import { Chip } from "@/components/ui/misc"
import { AppText } from "@/components/ui/text"
import { useAuth } from "@/context/auth-provider"
import type { StorefrontCollection } from "@/lib/api/collections-types"
import { mapProductRecordToCatalog } from "@/lib/api/products"
import { storefrontCoverForProduct } from "@/lib/catalog-thumbnail"
import { displayCategoryLabel } from "@/lib/i18n/category-display"
import { t } from "@/lib/i18n/strings"
import { SHOP_CATEGORY_NAV } from "@/lib/navigation/shop-categories"
import type { Product } from "@/lib/types/vton"
import { useColors } from "@/theme/theme-provider"

export function HomeHero({ hasSelfie }: { hasSelfie?: boolean }) {
  const colors = useColors()
  const { isAuthenticated } = useAuth()
  return (
    <LinearGradient
      colors={[colors.primary, colors.primary, "#0e7490"]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={{ borderBottomWidth: 1, borderBottomColor: "rgba(8,145,178,0.2)" }}
    >
      <View style={{ paddingHorizontal: PAGE_PADDING, paddingVertical: 24, gap: 16 }}>
        <AppText size={24} weight="bold" color={colors.primaryForeground} lineHeight={32} style={{ letterSpacing: -0.4 }}>
          {t.homeHeroTitle}
        </AppText>
        <AppText size={14} color="rgba(255,255,255,0.9)" lineHeight={23}>
          {hasSelfie ? t.heroSelfieSaved : t.homeHeroSubtitle}
        </AppText>
        <View style={{ gap: 8 }}>
          <Pressable
            onPress={() =>
              isAuthenticated ? router.push("/dressing-room") : router.push({ pathname: "/login", params: { next: "/dressing-room" } })
            }
            style={({ pressed }) => ({ height: 40, borderRadius: 6, backgroundColor: colors.card, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, opacity: pressed ? 0.9 : 1 })}
          >
            <Sparkles size={16} color={colors.foreground} />
            <AppText size={14} weight="semibold">
              {t.homeHeroPrimaryCta}
            </AppText>
            <ChevronRight size={16} color={colors.foreground} />
          </Pressable>
          <Pressable
            onPress={() => router.push("/shop")}
            style={({ pressed }) => ({ height: 40, borderRadius: 6, borderWidth: 1, borderColor: "rgba(255,255,255,0.35)", flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, backgroundColor: pressed ? "rgba(255,255,255,0.1)" : "transparent" })}
          >
            <AppText size={14} weight="semibold" color={colors.primaryForeground}>
              {t.homeHeroSecondaryCta}
            </AppText>
            <ChevronRight size={16} color={colors.primaryForeground} />
          </Pressable>
        </View>
      </View>
    </LinearGradient>
  )
}

export function HomeQuickLinks() {
  const colors = useColors()
  return (
    <View accessibilityLabel={t.homeQuickLinksLabel} style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
      <Chip label="Sale" icon={<Tag size={16} color={colors.primary} />} onPress={() => router.push("/shop?category=Sale")} />
      {SHOP_CATEGORY_NAV.filter((c) => c !== "Sale").map((cat) => (
        <Chip
          key={cat}
          label={displayCategoryLabel(cat)}
          icon={<Shirt size={16} color={colors.mutedForeground} />}
          onPress={() => router.push({ pathname: "/shop", params: { category: cat } })}
        />
      ))}
      <Chip tone="primary-soft" label={t.catalog} icon={<Users size={16} color={colors.primary} />} onPress={() => router.push("/shop")} />
    </View>
  )
}

export function HomeCollectionRow({
  title,
  description,
  shopName,
  href,
  linkLabel,
  products,
  sponsored,
}: {
  title: string
  description?: string
  shopName?: string | null
  href: string
  linkLabel: string
  products: Product[]
  sponsored?: boolean
}) {
  const colors = useColors()
  if (products.length === 0) return null
  return (
    <View style={{ gap: 16 }}>
      <View style={{ flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between", gap: 12 }}>
        <View style={{ flex: 1, minWidth: 0 }}>
          {shopName ? (
            <AppText size={12} weight="semibold" muted style={{ textTransform: "uppercase", letterSpacing: 2 }}>
              {shopName}
            </AppText>
          ) : null}
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <AppText size={18} weight="bold">
              {title}
            </AppText>
            {sponsored ? (
              <View style={{ borderRadius: 999, backgroundColor: "rgba(8,145,178,0.1)", paddingHorizontal: 8, paddingVertical: 2 }}>
                <AppText size={10} weight="semibold" color={colors.primary} style={{ textTransform: "uppercase" }}>
                  {t.homeSponsoredLabel}
                </AppText>
              </View>
            ) : null}
          </View>
          {description ? (
            <AppText size={14} muted style={{ marginTop: 4 }}>
              {description}
            </AppText>
          ) : null}
        </View>
        <Pressable onPress={() => router.push(href as Href)} style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
          <AppText size={14} weight="medium" color={colors.primary}>
            {linkLabel}
          </AppText>
          <ChevronRight size={16} color={colors.primary} />
        </Pressable>
      </View>
      <ProductCarousel products={products} />
    </View>
  )
}

export function HomeSpotlight({ collection }: { collection: StorefrontCollection }) {
  const colors = useColors()
  const products = collection.products.map(mapProductRecordToCatalog)
  const cover = products[0] ? storefrontCoverForProduct(products[0]) : null
  const sellerLabel = collection.seller?.shop_name?.trim() || collection.seller?.name?.trim() || null
  const href = collection.seller?.id ? `/sellers/${collection.seller.id}` : `/collections/${collection.slug}`
  return (
    <LinearGradient
      colors={["rgba(8,145,178,0.1)", colors.card, "rgba(6,182,212,0.1)"]}
      start={{ x: 0, y: 0.5 }}
      end={{ x: 1, y: 0.5 }}
      style={{ marginHorizontal: -PAGE_PADDING, borderTopWidth: 1, borderBottomWidth: 1, borderColor: "rgba(8,145,178,0.15)" }}
    >
      <View style={{ paddingHorizontal: PAGE_PADDING, paddingVertical: 16, gap: 16 }}>
        {cover ? (
          <View style={{ height: 112, borderRadius: 12, overflow: "hidden", borderWidth: 1, borderColor: colors.border, backgroundColor: "#fff" }}>
            <Image source={{ uri: cover }} style={{ width: "100%", height: "100%" }} contentFit="cover" />
          </View>
        ) : null}
        <View style={{ gap: 4 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <View style={{ borderRadius: 999, backgroundColor: "rgba(8,145,178,0.15)", paddingHorizontal: 8, paddingVertical: 2 }}>
              <AppText size={10} weight="semibold" color={colors.primary} style={{ textTransform: "uppercase" }}>
                {t.homeSpotlightBadge}
              </AppText>
            </View>
            {sellerLabel ? (
              <AppText size={12} weight="medium" muted>
                {sellerLabel}
              </AppText>
            ) : null}
          </View>
          <AppText size={18} weight="bold" numberOfLines={1}>
            {collection.title}
          </AppText>
          {collection.description ? (
            <AppText size={14} muted numberOfLines={2}>
              {collection.description}
            </AppText>
          ) : null}
        </View>
        <Pressable
          onPress={() => router.push(href as Href)}
          style={{ alignSelf: "flex-start", height: 32, borderRadius: 6, backgroundColor: colors.primary, paddingHorizontal: 12, flexDirection: "row", alignItems: "center", gap: 4 }}
        >
          <AppText size={14} weight="medium" color={colors.primaryForeground}>
            {t.homeCollectionViewShop}
          </AppText>
          <ChevronRight size={16} color={colors.primaryForeground} />
        </Pressable>
      </View>
    </LinearGradient>
  )
}

export function HomeCatalogCta({ cityLabel }: { cityLabel: string | null }) {
  const colors = useColors()
  return (
    <View style={{ borderRadius: 16, borderWidth: 1, borderColor: colors.border, backgroundColor: "rgba(240,238,235,0.3)", padding: 24, alignItems: "center" }}>
      <AppText size={20} weight="bold" align="center">
        {t.homeCatalogCtaTitle}
      </AppText>
      <AppText size={14} muted align="center" style={{ marginTop: 8 }}>
        {cityLabel ? t.homeCatalogCtaDescCity(cityLabel) : t.homeCatalogCtaDesc}
      </AppText>
      <Pressable
        onPress={() => router.push("/shop")}
        style={{ marginTop: 20, height: 40, borderRadius: 6, backgroundColor: colors.primary, paddingHorizontal: 24, flexDirection: "row", alignItems: "center", gap: 8 }}
      >
        <AppText size={14} weight="semibold" color={colors.primaryForeground}>
          {cityLabel ? t.homeCatalogCtaButtonCity(cityLabel) : t.homeCatalogCtaButton}
        </AppText>
        <ChevronRight size={16} color={colors.primaryForeground} />
      </Pressable>
    </View>
  )
}
