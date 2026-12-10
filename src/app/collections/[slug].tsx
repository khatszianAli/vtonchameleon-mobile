import { useQuery } from "@tanstack/react-query"
import { useLocalSearchParams } from "expo-router"
import { useEffect } from "react"
import { View } from "react-native"

import { ProductGridSkeleton } from "@/components/motion/skeleton"
import { SiteFooter } from "@/components/home/site-footer"
import { SiteScreen } from "@/components/layout/site-screen"
import { PAGE_PADDING, ProductCarousel } from "@/components/product/product-grid"
import { AppText } from "@/components/ui/text"
import { trackCollectionEvent } from "@/lib/api/collection-stats"
import { fetchCollectionBySlug } from "@/lib/api/collections"
import { mapProductRecordToCatalog } from "@/lib/api/products"
import { t } from "@/lib/i18n/strings"

/** /collections/[slug] — storefront collection landing (site CollectionPage). */
export default function CollectionScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>()
  const query = useQuery({ queryKey: ["collection", slug], queryFn: () => fetchCollectionBySlug(slug ?? "") })
  useEffect(() => {
    if (slug) trackCollectionEvent(slug, "click")
  }, [slug])
  const collection = query.data
  const seller = collection?.seller?.shop_name?.trim() || collection?.seller?.name?.trim() || null
  return (
    <SiteScreen contentPadding={false}>
      <View style={{ paddingHorizontal: PAGE_PADDING, paddingVertical: 32, gap: 32, minHeight: 360 }}>
        {query.isLoading ? <ProductGridSkeleton rows={2} horizontalPadding={0} /> : null}
        {!query.isLoading && !collection ? (
          <AppText size={20} weight="bold" align="center">
            {t.collectionNotFoundTitle}
          </AppText>
        ) : null}
        {collection ? (
          <>
            <View style={{ gap: 8 }}>
              {seller ? (
                <AppText size={12} weight="semibold" muted style={{ textTransform: "uppercase", letterSpacing: 2.4 }}>
                  {seller}
                </AppText>
              ) : null}
              <AppText size={24} weight="bold">
                {collection.title}
              </AppText>
              {collection.description ? (
                <AppText size={14} muted>
                  {collection.description}
                </AppText>
              ) : null}
            </View>
            <ProductCarousel products={collection.products.map(mapProductRecordToCatalog)} />
          </>
        ) : null}
      </View>
      <SiteFooter />
    </SiteScreen>
  )
}
