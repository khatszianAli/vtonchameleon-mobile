import { useQuery } from "@tanstack/react-query"
import { useEffect } from "react"
import { View } from "react-native"

import {
  HomeCatalogCta,
  HomeCollectionRow,
  HomeHero,
  HomeQuickLinks,
  HomeSpotlight,
} from "@/components/home/home-sections"
import { SiteFooter } from "@/components/home/site-footer"
import { FadeInView } from "@/components/motion/fade-in"
import { HomeRowSkeleton } from "@/components/motion/skeleton"
import { SiteScreen } from "@/components/layout/site-screen"
import { PAGE_PADDING } from "@/components/product/product-grid"
import { useAuth } from "@/context/auth-provider"
import { useCity } from "@/context/city-provider"
import { fetchRecentViews } from "@/lib/api/activities"
import { trackCollectionEvent } from "@/lib/api/collection-stats"
import { fetchHomeCollections } from "@/lib/api/collections"
import { mapProductRecordToCatalog } from "@/lib/api/products"
import { fetchProductRecommendations } from "@/lib/api/recommendations"
import { fetchCatalogServer } from "@/lib/api/server-catalog"
import { pickTryOnEligibleRecords } from "@/lib/home/try-on-eligible"
import { displayCityName } from "@/lib/i18n/city-display"
import { t } from "@/lib/i18n/strings"

/** Home — same sections and order as the website `app/page.tsx` + HomeShowcase. */
export default function HomeScreen() {
  const { selectedCity } = useCity()
  const { isAuthenticated } = useAuth()
  const cityLabel = selectedCity ? displayCityName(selectedCity.name) : null

  const home = useQuery({
    queryKey: ["home"],
    queryFn: async () => {
      const [newest, sale, pool, storefront] = await Promise.all([
        fetchCatalogServer({ page: 1, pageSize: 8 }),
        fetchCatalogServer({ shopCategory: "Sale", page: 1, pageSize: 8 }),
        fetchCatalogServer({ page: 1, pageSize: 32 }),
        fetchHomeCollections().catch(() => ({ collections: [], hero: null })),
      ])
      return {
        newArrivals: newest.map(mapProductRecordToCatalog),
        saleProducts: sale.map(mapProductRecordToCatalog),
        tryOnProducts: pickTryOnEligibleRecords(pool, 8).map(mapProductRecordToCatalog),
        hero: storefront.hero,
        collections: storefront.collections,
      }
    },
  })
  const forYou = useQuery({
    queryKey: ["home-for-you", isAuthenticated],
    enabled: isAuthenticated,
    queryFn: async () => (await fetchProductRecommendations(0, 8)).items.map(mapProductRecordToCatalog),
  })
  const recent = useQuery({
    queryKey: ["home-recent", isAuthenticated],
    enabled: isAuthenticated,
    queryFn: async () => (await fetchRecentViews(8)).map(mapProductRecordToCatalog),
  })

  const data = home.data
  useEffect(() => {
    if (data?.hero) trackCollectionEvent(data.hero.slug, "impression")
    data?.collections.forEach((c) => trackCollectionEvent(c.slug, "impression"))
  }, [data])

  return (
    <SiteScreen
      contentPadding={false}
      refreshing={home.isRefetching}
      onRefresh={() => {
        void home.refetch()
        void forYou.refetch()
        void recent.refetch()
      }}
    >
      <HomeHero />
      <View style={{ paddingHorizontal: PAGE_PADDING, paddingVertical: 32, gap: 40 }}>
        <HomeQuickLinks />
        {data?.hero ? <HomeSpotlight collection={data.hero} /> : null}
        {isAuthenticated && forYou.data?.length ? (
          <HomeCollectionRow title={t.forYou} description={t.homeForYouTeaserDesc} href="/for-you" linkLabel={t.openForYouFeed} products={forYou.data} />
        ) : null}
        {isAuthenticated && recent.data?.length ? (
          <HomeCollectionRow
            title={t.homeRecentlyViewedTitle}
            description={t.homeRecentlyViewedDesc}
            href="/shop"
            linkLabel={t.homeViewAll}
            products={recent.data}
          />
        ) : null}
        {data?.collections.map((collection) => (
          <HomeCollectionRow
            key={collection.id}
            title={collection.title}
            description={collection.description || undefined}
            shopName={collection.seller?.shop_name?.trim() || collection.seller?.name?.trim() || null}
            href={collection.seller?.id ? `/sellers/${collection.seller.id}` : `/collections/${collection.slug}`}
            linkLabel={t.homeCollectionViewShop}
            products={collection.products.map(mapProductRecordToCatalog)}
            sponsored={collection.is_sponsored}
          />
        ))}
        {home.isLoading ? (
          <>
            <HomeRowSkeleton />
            <HomeRowSkeleton />
          </>
        ) : (
          <FadeInView style={{ gap: 40 }}>
        <HomeCollectionRow
          title={t.homeCollectionNewTitle}
          description={cityLabel ? t.homeCollectionNewDescCity(cityLabel) : t.homeCollectionNewDesc}
          href="/shop"
          linkLabel={t.homeViewAll}
          products={data?.newArrivals ?? []}
        />
        <HomeCollectionRow
          title={t.homeCollectionTryOnTitle}
          description={t.homeCollectionTryOnDesc}
          href="/dressing-room"
          linkLabel={t.openDressingRoom}
          products={data?.tryOnProducts ?? []}
        />
        <HomeCollectionRow
          title={t.homeCollectionSaleTitle}
          description={t.homeCollectionSaleDesc}
          href="/shop?category=Sale"
          linkLabel={t.homeViewAll}
          products={data?.saleProducts ?? []}
        />
          </FadeInView>
        )}
        <HomeCatalogCta cityLabel={cityLabel} />
      </View>
      <SiteFooter />
    </SiteScreen>
  )
}
