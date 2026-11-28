import { router, useLocalSearchParams } from "expo-router"
import { ChevronRight } from "lucide-react-native"
import { Pressable, View } from "react-native"

import { SiteFooter } from "@/components/home/site-footer"
import { SiteScreen } from "@/components/layout/site-screen"
import { PAGE_PADDING } from "@/components/product/product-grid"
import { ProductList } from "@/components/product/product-list"
import { AppText } from "@/components/ui/text"
import { useAuth } from "@/context/auth-provider"
import { useCity } from "@/context/city-provider"
import { useCatalogProducts } from "@/hooks/use-catalog-products"
import { useCategoryBrowseIntentLogger } from "@/hooks/use-search-intent-logger"
import { categoryCollectionTitle } from "@/lib/i18n/category-display"
import { displayCityName } from "@/lib/i18n/city-display"
import { t } from "@/lib/i18n/strings"
import { useColors } from "@/theme/theme-provider"

/** /shop — catalog with category chips and infinite scroll (site ShopContent). */
export default function ShopScreen() {
  const colors = useColors()
  const { category } = useLocalSearchParams<{ category?: string }>()
  const activeCategory = category ?? null
  const { isAuthenticated } = useAuth()
  const { selectedCity } = useCity()
  useCategoryBrowseIntentLogger(activeCategory)
  const catalog = useCatalogProducts({ shopCategory: activeCategory ?? undefined })

  const header = (
    <View style={{ paddingHorizontal: PAGE_PADDING, paddingTop: 24, marginBottom: 16, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
      <View style={{ flex: 1 }}>
        <AppText size={24} weight="bold">
          {categoryCollectionTitle(activeCategory)}
        </AppText>
        <AppText size={14} muted style={{ marginTop: 4 }}>
          {selectedCity ? displayCityName(selectedCity.name) : t.shopPageSubtitle}
        </AppText>
      </View>
      <Pressable
        onPress={() => (isAuthenticated ? router.push("/dressing-room") : router.push({ pathname: "/login", params: { next: "/dressing-room" } }))}
        style={{ flexDirection: "row", alignItems: "center", gap: 4 }}
      >
        <AppText size={14} weight="medium" color={colors.primary}>
          {t.virtualDressingRoom}
        </AppText>
        <ChevronRight size={16} color={colors.primary} />
      </Pressable>
    </View>
  )

  return (
    <SiteScreen scroll={false}>
      <ProductList
        products={catalog.products}
        header={header}
        footer={
          <View style={{ marginTop: 24 }}>
            <SiteFooter />
          </View>
        }
        loading={catalog.loading}
        loadingMore={catalog.loadingMore}
        hasMore={catalog.hasMore}
        onEndReached={catalog.loadMore}
        refreshing={catalog.refreshing}
        onRefresh={catalog.refresh}
        error={catalog.error}
        emptyText={t.noProductsInCategory}
      />
    </SiteScreen>
  )
}
