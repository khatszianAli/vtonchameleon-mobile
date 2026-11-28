import { useQuery } from "@tanstack/react-query"
import { LinearGradient } from "expo-linear-gradient"
import { router, useLocalSearchParams } from "expo-router"
import { Calendar, ChevronRight, Loader2, MapPin, MessageCircle, Package, Star, Truck, UserCheck, UserPlus, type LucideIcon } from "lucide-react-native"
import { useEffect, useState, type ReactNode } from "react"
import { Pressable, View } from "react-native"

import { SiteScreen } from "@/components/layout/site-screen"
import { ProductGrid } from "@/components/product/product-grid"
import { ReportSellerDialog, SellerAvatar, SellerContactBadges } from "@/components/seller/seller-bits"
import { Button } from "@/components/ui/button"
import { AppText } from "@/components/ui/text"
import { useAuth } from "@/context/auth-provider"
import { ApiRequestError, formatUserFacingApiError } from "@/lib/api/api-error"
import { initiateChat } from "@/lib/api/chats"
import { mapProductRecordToCatalog } from "@/lib/api/products"
import { fetchSeller, fetchSellerProducts } from "@/lib/api/sellers"
import { followStore, unfollowStore } from "@/lib/api/store-follows"
import { isVendorRole } from "@/lib/auth/roles"
import { t } from "@/lib/i18n/strings"
import { notifyError } from "@/lib/notifications"
import { mapApiContactLinks } from "@/lib/seller-contact-platforms"
import { formatStoreCreatedAt, formatStoreFollowerCount, hasStoreContacts, isNewSeller } from "@/lib/seller-storefront"
import { sellerDisplayName, type SellerProfile } from "@/lib/types/vton"
import { useAppTheme } from "@/theme/theme-provider"

function FollowButton({ sellerId, following, onChange }: { sellerId: number; following: boolean; onChange: (v: boolean) => void }) {
  const { colors } = useAppTheme()
  const { isAuthenticated } = useAuth()
  const [loading, setLoading] = useState(false)
  const toggle = async () => {
    if (!isAuthenticated) return router.push({ pathname: "/login", params: { next: `/sellers/${sellerId}` } })
    setLoading(true)
    try {
      if (following) await unfollowStore(sellerId)
      else await followStore(sellerId)
      onChange(!following)
    } catch (err) {
      notifyError(err, t.followError)
    } finally {
      setLoading(false)
    }
  }
  const Icon = loading ? Loader2 : following ? UserCheck : UserPlus
  return (
    <Button
      size="lg"
      variant={following ? "outline" : "primary"}
      disabled={loading}
      leftIcon={<Icon size={16} color={following ? colors.foreground : colors.primaryForeground} />}
      label={following ? t.followingStore : t.followStore}
      onPress={() => void toggle()}
      fullWidth
    />
  )
}

function StoreChatButton({ sellerId, productId, variant = "outline" }: { sellerId: number; productId?: number; variant?: "outline" | "primary" }) {
  const { colors } = useAppTheme()
  const { isAuthenticated } = useAuth()
  const [loading, setLoading] = useState(false)
  const open = async () => {
    if (!isAuthenticated) return router.push({ pathname: "/login", params: { next: `/sellers/${sellerId}` } })
    setLoading(true)
    try {
      const { room_id } = await initiateChat({ seller_id: sellerId, product_id: productId })
      router.push({ pathname: "/chats/[roomId]", params: productId ? { roomId: String(room_id), product_id: String(productId) } : { roomId: String(room_id) } })
    } catch (err) {
      notifyError(err, t.couldNotOpenChat)
    } finally {
      setLoading(false)
    }
  }
  return (
    <Button
      size="lg"
      variant={variant}
      disabled={loading}
      leftIcon={<MessageCircle size={16} color={variant === "primary" ? colors.primaryForeground : colors.foreground} />}
      label={loading ? t.openingChat : t.messageSeller}
      onPress={() => void open()}
      fullWidth
    />
  )
}

function Fact({ icon: Icon, label, value }: { icon: LucideIcon; label: string; value: ReactNode }) {
  const { colors, isDark } = useAppTheme()
  return (
    <View style={{ flexBasis: "47%", flexGrow: 1, borderRadius: 12, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card, paddingHorizontal: 12, paddingVertical: 10 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
        <Icon size={14} color={isDark ? "#22d3ee" : "#0e7490"} />
        <AppText size={11} weight="medium" muted>
          {label}
        </AppText>
      </View>
      <View style={{ marginTop: 4 }}>{typeof value === "string" ? <AppText size={14} weight="semibold">{value}</AppText> : value}</View>
    </View>
  )
}

/** /sellers/[id] — public storefront (site SellerCatalogPage). */
export default function SellerScreen() {
  const { colors, isDark } = useAppTheme()
  const params = useLocalSearchParams<{ id: string }>()
  const sellerId = Number.parseInt(params.id ?? "", 10)
  const { user } = useAuth()
  const isOwner = user?.id === sellerId && isVendorRole(user?.role)
  const query = useQuery({
    queryKey: ["seller", sellerId],
    enabled: !Number.isNaN(sellerId),
    queryFn: async () => {
      const record = await fetchSeller(sellerId)
      const seller: SellerProfile = {
        id: record.id,
        name: record.name,
        shopName: record.shop_name ?? null,
        shopDescription: record.shop_description ?? null,
        avatarUrl: record.avatar_url ?? null,
        contactLinks: mapApiContactLinks(record.contact_links),
        instagram: record.instagram ?? null,
        whatsapp: record.whatsapp ?? null,
        location2gis: record.location_2gis ?? null,
        providesDelivery: Boolean(record.provides_delivery),
        tryOnAvailable: record.try_on_available !== false,
        followerCount: record.follower_count ?? 0,
        sellerTrustRating: record.seller_trust_rating ?? 0,
        sellerReviewCount: record.seller_review_count ?? 0,
        cities: record.cities ?? [],
        createdAt: record.created_at ?? null,
      }
      let products: ReturnType<typeof mapProductRecordToCatalog>[] = []
      let productsError: string | null = null
      try {
        products = (await fetchSellerProducts(sellerId)).filter((r) => r.is_active !== false).map(mapProductRecordToCatalog)
      } catch (err) {
        productsError = formatUserFacingApiError(err, t.sellerLoadError)
      }
      return { seller, following: Boolean(record.is_following), products, productsError }
    },
  })
  const [following, setFollowing] = useState(false)
  const [followers, setFollowers] = useState(0)
  useEffect(() => {
    if (query.data) {
      setFollowing(query.data.following)
      setFollowers(query.data.seller.followerCount ?? 0)
    }
  }, [query.data])

  if (query.isLoading) {
    return (
      <SiteScreen>
        <AppText size={14} muted align="center" style={{ paddingVertical: 96 }}>
          {t.loadingSeller}
        </AppText>
      </SiteScreen>
    )
  }
  const notFound = query.error instanceof ApiRequestError && query.error.status === 404
  if (!query.data || notFound) {
    return (
      <SiteScreen>
        <View style={{ paddingHorizontal: 16, paddingVertical: 96, alignItems: "center" }}>
          <AppText size={20} weight="bold">
            {t.sellerNotFound}
          </AppText>
          <AppText size={14} muted align="center" style={{ marginTop: 8 }}>
            {query.error && !notFound ? formatUserFacingApiError(query.error, t.sellerLoadError) : t.sellerUnavailable}
          </AppText>
          <Button style={{ marginTop: 24 }} label={t.backToShop} onPress={() => router.navigate("/")} />
        </View>
      </SiteScreen>
    )
  }
  const { seller, products, productsError } = query.data
  const title = sellerDisplayName(seller)
  const messageProductId = products[0]?.id
  const cityNames = Array.from(new Set((seller.cities ?? []).map((c) => c.name.trim()).filter(Boolean)))
  const createdAt = formatStoreCreatedAt(seller.createdAt)
  const reviewCount = Math.max(0, Math.floor(seller.sellerReviewCount ?? 0))
  const rating = Math.min(5, Math.max(0, seller.sellerTrustRating ?? 0))
  const facts: { id: string; icon: LucideIcon; label: string; value: ReactNode }[] = []
  if (products.length > 0) facts.push({ id: "p", icon: Package, label: t.storeProductsShort, value: String(products.length) })
  if (createdAt) facts.push({ id: "c", icon: Calendar, label: t.storeOnVtonSince, value: createdAt })
  if (cityNames.length)
    facts.push({
      id: "cities",
      icon: MapPin,
      label: t.storeSalesCities,
      value: (
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          {cityNames.map((n) => (
            <View key={n} style={{ borderRadius: 999, backgroundColor: colors.secondary, paddingHorizontal: 8, paddingVertical: 2 }}>
              <AppText size={12}>{n}</AppText>
            </View>
          ))}
        </View>
      ),
    })
  if (seller.providesDelivery) facts.push({ id: "d", icon: Truck, label: t.delivery, value: t.deliveryAvailable })
  if (hasStoreContacts(seller)) facts.push({ id: "contacts", icon: MessageCircle, label: t.storeContactsShort, value: t.storeContactsAvailable })
  if (reviewCount > 0 && rating > 0) facts.push({ id: "r", icon: Star, label: t.storeRatingShort, value: t.storeRatingValue(rating, reviewCount) })

  return (
    <SiteScreen refreshing={query.isRefetching} onRefresh={() => void query.refetch()}>
      <View style={{ borderBottomWidth: 1, borderBottomColor: colors.border, paddingHorizontal: 16, paddingVertical: 12, flexDirection: "row", alignItems: "center", gap: 6 }}>
        <Pressable onPress={() => router.navigate("/")}>
          <AppText size={12} muted>
            {t.home}
          </AppText>
        </Pressable>
        <ChevronRight size={12} color={colors.mutedForeground} />
        <AppText size={12} numberOfLines={1} style={{ flexShrink: 1 }}>
          {title}
        </AppText>
      </View>
      <View style={{ paddingHorizontal: 16, paddingVertical: 24, gap: 24 }}>
        {productsError ? (
          <View style={{ borderRadius: 8, backgroundColor: "rgba(223,32,46,0.1)", paddingHorizontal: 16, paddingVertical: 12 }}>
            <AppText size={14} color={colors.destructive}>
              {productsError}
            </AppText>
          </View>
        ) : null}
        <LinearGradient
          colors={isDark ? ["#09090b", "#09090b", "rgba(24,24,27,0.8)"] : ["rgba(8,145,178,0.05)", colors.background, "rgba(240,238,235,0.4)"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{ borderRadius: 16, borderWidth: 1, borderColor: isDark ? "#27272a" : "#e4e4e7", padding: 20, gap: 16 }}
        >
          <SellerAvatar avatarUrl={seller.avatarUrl} size={80} />
          <View>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
              <AppText size={24} weight="bold" style={{ letterSpacing: -0.4 }}>
                {title}
              </AppText>
              {isNewSeller(seller.createdAt) ? (
                <View style={{ borderRadius: 999, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 8, paddingVertical: 2 }}>
                  <AppText size={12} muted>
                    {t.newSeller}
                  </AppText>
                </View>
              ) : null}
            </View>
            <AppText size={14} muted style={{ marginTop: 8 }} lineHeight={22}>
              {seller.shopDescription?.trim() || t.curatedFrom(seller.name)}
            </AppText>
            {followers > 0 ? (
              <AppText size={14} weight="medium" style={{ marginTop: 12, opacity: 0.8 }}>
                {formatStoreFollowerCount(followers)}
              </AppText>
            ) : null}
          </View>
        </LinearGradient>
        {!isOwner ? (
          <View style={{ gap: 8 }}>
            <FollowButton
              sellerId={seller.id}
              following={following}
              onChange={(v) => {
                setFollowing(v)
                setFollowers((c) => Math.max(0, c + (v ? 1 : -1)))
              }}
            />
            <StoreChatButton sellerId={seller.id} productId={messageProductId} variant="primary" />
          </View>
        ) : null}
        {facts.length > 0 ? (
          <View style={{ gap: 12 }}>
            <AppText size={14} weight="semibold">
              {t.aboutStore}
            </AppText>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
              {facts.map((f) => (
                <Fact key={f.id} icon={f.icon} label={f.label} value={f.value} />
              ))}
            </View>
          </View>
        ) : null}
        {!isOwner && hasStoreContacts(seller) ? (
          <View style={{ borderRadius: 12, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card, padding: 16, gap: 16 }}>
            <View>
              <AppText size={14} weight="semibold">
                {t.storeContactsTitle}
              </AppText>
              <AppText size={12} muted style={{ marginTop: 4 }}>
                {t.storeContactsPublicHint}
              </AppText>
            </View>
            <SellerContactBadges seller={seller} productId={messageProductId} />
            <StoreChatButton sellerId={seller.id} productId={messageProductId} variant="primary" />
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <MessageCircle size={14} color={colors.mutedForeground} />
              <AppText size={12} muted style={{ flex: 1 }}>
                {t.storeMessageHint}
              </AppText>
            </View>
          </View>
        ) : null}
        {!isOwner ? (
          <View style={{ alignItems: "flex-end" }}>
            <ReportSellerDialog sellerId={seller.id} />
          </View>
        ) : null}
        {products.length > 0 ? (
          <ProductGrid products={products} />
        ) : (
          <View style={{ borderRadius: 8, borderWidth: 1, borderStyle: "dashed", borderColor: colors.border, paddingHorizontal: 16, paddingVertical: 48 }}>
            <AppText size={14} muted align="center">
              {t.noSellerProducts}
            </AppText>
          </View>
        )}
      </View>
    </SiteScreen>
  )
}
