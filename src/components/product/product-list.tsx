import type { ReactElement } from "react"
import { FlatList, RefreshControl, View, useWindowDimensions } from "react-native"

import { ProductGridSkeleton } from "@/components/motion/skeleton"
import { PAGE_PADDING, ProductGridItem } from "@/components/product/product-grid"
import { AppText } from "@/components/ui/text"
import { t } from "@/lib/i18n/strings"
import type { Product } from "@/lib/types/vton"
import { useColors } from "@/theme/theme-provider"

const GAP = 12

/** Virtualized 2-column catalog grid with infinite scroll ("sentinel" on the site). */
export function ProductList({
  products,
  header,
  footer,
  loading,
  loadingMore,
  hasMore,
  onEndReached,
  refreshing,
  onRefresh,
  emptyText,
  error,
  showEnd = true,
  showNotInterested,
  onNotInterested,
  onWishlistChange,
  defaultWishlisted,
  horizontalPadding = PAGE_PADDING,
}: {
  products: Product[]
  header?: ReactElement | null
  footer?: ReactElement | null
  loading?: boolean
  loadingMore?: boolean
  hasMore?: boolean
  onEndReached?: () => void
  refreshing?: boolean
  onRefresh?: () => void
  emptyText?: string
  error?: string | null
  showEnd?: boolean
  showNotInterested?: boolean
  onNotInterested?: (id: number) => void
  onWishlistChange?: (id: number, wishlisted: boolean) => void
  defaultWishlisted?: boolean
  horizontalPadding?: number
}) {
  const colors = useColors()
  const { width } = useWindowDimensions()
  const cardWidth = (width - horizontalPadding * 2 - GAP) / 2
  const first = products[0]?.id
  return (
    <FlatList
      data={products}
      keyExtractor={(p) => String(p.id)}
      numColumns={2}
      columnWrapperStyle={{ gap: GAP, paddingHorizontal: horizontalPadding }}
      contentContainerStyle={{ gap: GAP }}
      onEndReachedThreshold={0.6}
      onEndReached={() => hasMore && onEndReached?.()}
      refreshControl={onRefresh ? <RefreshControl refreshing={Boolean(refreshing)} onRefresh={onRefresh} tintColor={colors.primary} /> : undefined}
      ListHeaderComponent={
        <View>
          {header}
          {error ? (
            <View style={{ marginHorizontal: PAGE_PADDING, borderRadius: 8, backgroundColor: "rgba(223,32,46,0.1)", paddingHorizontal: 16, paddingVertical: 12 }}>
              <AppText size={14} color={colors.destructive}>
                {error}
              </AppText>
            </View>
          ) : null}
          {loading && products.length === 0 ? <ProductGridSkeleton rows={3} horizontalPadding={horizontalPadding} gap={GAP} /> : null}
          {!loading && !error && products.length === 0 && emptyText ? (
            <AppText size={14} muted style={{ paddingHorizontal: PAGE_PADDING }}>
              {emptyText}
            </AppText>
          ) : null}
        </View>
      }
      renderItem={({ item }) => (
        <ProductGridItem
          product={item}
          width={cardWidth}
          firstCatalogProductId={first}
          showNotInterested={showNotInterested}
          onNotInterested={onNotInterested}
          onWishlistChange={onWishlistChange}
          defaultWishlisted={defaultWishlisted}
        />
      )}
      ListFooterComponent={
        <View>
          {products.length > 0 ? (
            hasMore ? (
              <View style={{ minHeight: 64, alignItems: "center", justifyContent: "center", paddingVertical: 24 }}>
                {loadingMore ? (
                  <AppText size={14} muted>
                    {t.loadingMore}
                  </AppText>
                ) : null}
              </View>
            ) : showEnd ? (
              <AppText size={14} muted align="center" style={{ paddingVertical: 24 }}>
                {t.catalogEnd}
              </AppText>
            ) : null
          ) : null}
          {footer}
        </View>
      }
    />
  )
}
