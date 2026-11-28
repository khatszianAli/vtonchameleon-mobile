import type { ReactNode } from "react"
import { RefreshControl, ScrollView, View, type ScrollViewProps } from "react-native"

import { BottomNav } from "@/components/layout/bottom-nav"
import { SiteHeader } from "@/components/layout/site-header"
import { useColors } from "@/theme/theme-provider"

/**
 * Page shell matching the website on phones: fixed header on top, scrollable
 * content, fixed bottom navigation.
 */
export function SiteScreen({
  children,
  scroll = true,
  searchQuery,
  hideHeader,
  hideBottomNav,
  refreshing,
  onRefresh,
  contentPadding = true,
  scrollProps,
  floating,
}: {
  children: ReactNode
  scroll?: boolean
  searchQuery?: string
  hideHeader?: boolean
  hideBottomNav?: boolean
  refreshing?: boolean
  onRefresh?: () => void
  contentPadding?: boolean
  scrollProps?: ScrollViewProps
  floating?: ReactNode
}) {
  const colors = useColors()
  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      {hideHeader ? null : <SiteHeader searchQuery={searchQuery} />}
      <View style={{ flex: 1 }}>
        {scroll ? (
          <ScrollView
            {...scrollProps}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={[contentPadding ? { paddingBottom: 24 } : null, scrollProps?.contentContainerStyle]}
            refreshControl={
              onRefresh ? <RefreshControl refreshing={Boolean(refreshing)} onRefresh={onRefresh} tintColor={colors.primary} /> : undefined
            }
          >
            {children}
          </ScrollView>
        ) : (
          children
        )}
        {floating}
      </View>
      {hideBottomNav ? null : <BottomNav />}
    </View>
  )
}
